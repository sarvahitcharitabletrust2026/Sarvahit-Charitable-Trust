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
  const {action, identifier, password} = req.body || {};
  const input = typeof identifier === "string" ? identifier.trim() : "";
  if (!["login","activate","reset"].includes(action) || !input || input.length > 254 ||
      (action === "login" && (typeof password !== "string" || !password || password.length > 1024))) {
    return res.status(400).json({error:"Enter your registered email or Donor ID."});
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
