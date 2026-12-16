const {createHmac,timingSafeEqual} = require("node:crypto");

const project = () => process.env.SUPABASE_URL?.replace(/\/$/, "");

async function supabase(path, key, payload) {
  return fetch(project() + path, {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

module.exports = async function donorAuth(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({error:"Method not allowed."});
  if (!project() || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.SUPABASE_ANON_KEY) {
    return res.status(503).json({error:"Donor sign-in is being configured."});
  }
  const {action, identifier, password, invitation} = req.body || {};
  if (action === "set-password") {
    const authorization = req.headers.authorization || "";
    if (!authorization.startsWith("Bearer ") || typeof password !== "string" || password.length < 8 || password.length > 1024) {
      return res.status(400).json({error:"Use a valid email link and a password of at least 8 characters."});
    }
    try {
      const headers = {apikey:process.env.SUPABASE_ANON_KEY, Authorization:authorization, "Content-Type":"application/json"};
      const current = await fetch(project() + "/auth/v1/user", {headers});
      if (!current.ok) return res.status(401).json({error:"This email link is invalid or expired."});
      const {id,email} = await current.json();
      if (!id || !email) return res.status(401).json({error:"This email link is invalid or expired."});
      const lookup = await supabase("/rest/v1/rpc/trust_resolve_donor_login", process.env.SUPABASE_SERVICE_ROLE_KEY,
        {p_identifier:email,p_activate:false});
      if (!lookup.ok || await lookup.json() !== email.trim().toLowerCase()) {
        return res.status(403).json({error:"Donor Portal access is unavailable for this account."});
      }
      const change = await fetch(project() + "/auth/v1/user", {method:"PUT",headers,body:JSON.stringify({password})});
      if (!change.ok) {
        const detail = await change.json();
        if (detail.error_code !== "same_password") {
          return res.status(400).json({error:detail.msg || detail.message || "Unable to set your password."});
        }
      }
      const complete = await supabase("/rest/v1/rpc/trust_complete_donor_activation", process.env.SUPABASE_SERVICE_ROLE_KEY, {p_user_id:id});
      if (!complete.ok) throw new Error("Activation could not be saved.");
      return res.status(200).json({ok:true});
    } catch {
      return res.status(503).json({error:"Unable to finish password setup. Please try again."});
    }
  }
  const input = typeof identifier === "string" ? identifier.trim() : "";
  if (!["login","activate","reset"].includes(action) || !input || input.length > 254 ||
      (action === "login" && (typeof password !== "string" || !password || password.length > 1024))) {
    return res.status(400).json({error:"Enter your registered email or Donor ID."});
  }
  if (action === "activate" && !validInvitation(invitation, input)) {
    return res.status(403).json({error:"Use a current activation link sent to your registered donation email."});
  }
  try {
    const lookup = await supabase("/rest/v1/rpc/trust_resolve_donor_login", process.env.SUPABASE_SERVICE_ROLE_KEY,
      {p_identifier:input,p_activate:action === "activate"});
    if (!lookup.ok) throw new Error("Donor lookup failed.");
    const email = await lookup.json();
    if (action === "login") {
      if (!email) return res.status(401).json({error:"Invalid credentials or inactive Donor Portal account."});
      const auth = await supabase("/auth/v1/token?grant_type=password",process.env.SUPABASE_ANON_KEY,{email,password});
      if (auth.status === 429) return res.status(429).json({error:"Too many attempts. Please try again later."});
      if (!auth.ok) return res.status(401).json({error:"Invalid credentials or inactive Donor Portal account."});
      const {access_token} = await auth.json();
      return res.status(200).json({access_token});
    }
    if (email) {
      const redirect = process.env.DONOR_PORTAL_REDIRECT_URL || "https://sarvahitcharitabletrust.vercel.app/donor-portal.html";
      const endpoint = action === "activate" ? "otp" : "recover";
      const response = await supabase("/auth/v1/" + endpoint + "?redirect_to=" + encodeURIComponent(redirect),
        process.env.SUPABASE_ANON_KEY, action === "activate" ? {email,create_user:true} : {email});
      // Give the same acknowledgement whether or not the identifier exists.
      if (!response.ok) console.warn("Donor email request failed with status", response.status);
    }
    return res.status(200).json({ok:true});
  } catch {
    return res.status(503).json({error:"Donor sign-in is temporarily unavailable."});
  }
};

function validInvitation(invitation, email) {
  if (typeof invitation !== "string") return false;
  const match = /^(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(invitation);
  if (!match || Number(match[1]) <= Date.now()) return false;
  const payload = "donor-activation:" + match[1] + ":" + email.toLowerCase();
  const expected = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY).update(payload).digest("base64url");
  return timingSafeEqual(Buffer.from(match[2]), Buffer.from(expected));
}
