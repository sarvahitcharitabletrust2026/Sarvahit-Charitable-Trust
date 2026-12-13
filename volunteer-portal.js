const SUPABASE_URL = "https://oqumyvitsaflllgihlgi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tGTPBACxYOVNqQsQubUeaQ_GII9Q_Jt";
const GOOGLE_DRIVE_UPLOAD_URL = "https://script.google.com/macros/s/AKfycbzrE483nsCIyPJ1_E3oPkEkXTEAcCiDJU9H-2153ICGDS5jqA9PUDKBUpIKtmLID6s/exec";

const byId = (id) => document.getElementById(id);
const status = (message) => { byId("status").textContent = message; };
let accessToken = "";
let photoUrl = "";
let setupToken = "";
const setupLink = new URLSearchParams(location.hash.slice(1));
const hasSetupLink = Boolean(setupLink.get("setup")) && ["invite", "recovery"].includes(setupLink.get("type"));
const recoveryToken = setupLink.get("type") === "recovery" ? setupLink.get("access_token") : "";
if (hasSetupLink || recoveryToken) {
  setupToken = recoveryToken || "";
  history.replaceState(null, "", location.pathname + location.search);
  byId("login").hidden = true;
  byId("setup").hidden = false;
}

async function request(path, body, method = "POST", token = accessToken) {
  const response = await fetch(SUPABASE_URL + path, {
    method,
    headers: { apikey: SUPABASE_ANON_KEY, ...(token ? { Authorization: "Bearer " + token } : {}), "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const raw = await response.text();
  const result = raw ? JSON.parse(raw) : null;
  if (!response.ok) throw new Error(result?.msg || result?.message || result?.error_description || "Request failed.");
  return result;
}

function driveRequest(type, fields = {}) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    const form = document.createElement("form");
    const input = document.createElement("input");
    const requestId = crypto.randomUUID();
    frame.name = "volunteer-drive-" + requestId;
    frame.hidden = form.hidden = true;
    form.method = "POST";
    form.action = GOOGLE_DRIVE_UPLOAD_URL;
    form.target = frame.name;
    input.name = "uploadPayload";
    input.value = JSON.stringify({ ...fields, type, requestId, accessToken });
    input.type = "hidden";
    form.append(input);
    function finish(error, result) {
      clearTimeout(timeout);
      window.removeEventListener("message", onMessage);
      frame.remove();
      form.remove();
      if (error) reject(error);
      else resolve(result);
    }
    function onMessage(event) {
      if (!/^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com)$/.test(event.origin) ||
          event.data?.channel !== "sarvahit-drive-upload" || event.data.requestId !== requestId) return;
      const result = event.data.result;
      finish(result?.ok ? null : new Error(result?.error || "Drive request failed."), result);
    }
    const timeout = setTimeout(() => finish(new Error("Drive request timed out.")), 90000);
    window.addEventListener("message", onMessage);
    document.body.append(frame, form);
    form.submit();
  });
}

function filePayload(file) {
  if (!file?.size) return null;
  if (file.size > 5 * 1024 * 1024) throw new Error("Choose a file up to 5 MB.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ mimeType: file.type, base64: reader.result.split(",")[1] });
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

function objectUrl(file) {
  const bytes = Uint8Array.from(atob(file.base64), (character) => character.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
}

async function run(button, action) {
  if (button.disabled) return;
  button.disabled = true;
  status("Processing…");
  try { await action(); }
  catch (error) { status(error.message); }
  finally { button.disabled = false; }
}

const tabs = {
  profile: "My Profile", "digital-id": "Digital ID Card", event: "Upcoming Events",
  attendance: "Attendance", service: "Service History", certificate: "Certificates",
  hours: "Service Hours", notification: "Notifications", settings: "Account Settings"
};
for (const [id, label] of Object.entries(tabs)) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.tab = id;
  button.setAttribute("aria-pressed", String(id === "profile"));
  button.addEventListener("click", () => {
    for (const item of byId("tabs").children) {
      const selected = item === button;
      item.setAttribute("aria-pressed", String(selected));
      byId(item.dataset.tab).hidden = !selected;
    }
    byId("volunteer-dashboard-content").scrollTop = 0;
  });
  byId("tabs").append(button);
}

async function updateChangeStatus() {
  const rows = await request("/rest/v1/volunteer_profile_requests?select=status,requested_at&order=requested_at.desc&limit=1", undefined, "GET");
  byId("change-status").textContent = rows[0] ? "Latest profile request: " + rows[0].status : "";
}

const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
function renderActivity(rows) {
  const today = dateFormat.format(new Date());
  for (const kind of ["event", "attendance", "service", "certificate", "notification"]) {
    const container = byId(kind).querySelector("[data-records]");
    const items = rows.filter((row) => row.kind === kind && (kind !== "event" || row.activity_date >= today));
    if (kind === "event") items.reverse();
    container.replaceChildren();
    if (!items.length) container.textContent = "No records yet.";
    for (const row of items) {
      const entry = document.createElement("article");
      entry.className = "record";
      const title = document.createElement("strong");
      title.textContent = row.title;
      const details = document.createElement("p");
      details.textContent = [row.activity_date, row.details, kind === "service" ? Number(row.hours) + " hours" : ""].filter(Boolean).join(" · ");
      entry.append(title, details);
      if (kind === "certificate") {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Download PDF";
        button.addEventListener("click", () => run(button, async () => {
          const file = await driveRequest("volunteer_portal_file", { certificateId: row.id });
          const url = objectUrl(file);
          const link = document.createElement("a");
          link.href = url;
          link.download = file.name;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          status("Certificate download started.");
        }));
        entry.append(button);
      }
      container.append(entry);
    }
  }
  const monthTotals = new Map();
  const yearTotals = new Map();
  for (const row of rows.filter((item) => item.kind === "service")) {
    const month = row.activity_date.slice(0, 7);
    const year = row.activity_date.slice(0, 4);
    monthTotals.set(month, (monthTotals.get(month) || 0) + Number(row.hours));
    yearTotals.set(year, (yearTotals.get(year) || 0) + Number(row.hours));
  }
  const hours = byId("hour-totals");
  hours.replaceChildren();
  for (const [label, totals] of [["Monthly", monthTotals], ["Yearly", yearTotals]]) {
    const title = document.createElement("h3");
    title.textContent = label;
    hours.append(title);
    for (const [period, total] of totals) {
      const line = document.createElement("p");
      line.textContent = period + " · " + Number(total.toFixed(2)) + " hours";
      hours.append(line);
    }
    if (!totals.size) hours.append(document.createTextNode("No service hours recorded."));
  }
}

const downloadVolunteerCard = byId("download-volunteer-card");
let currentVolunteerCard;

downloadVolunteerCard.addEventListener("click", () => run(downloadVolunteerCard, async () => {
  if (!currentVolunteerCard) return;
  await window.downloadVolunteerIdPdf(currentVolunteerCard.canvas, currentVolunteerCard.code);
  status("Digital ID download started.");
}));

async function renderVolunteerCard(profile, joined, photo = "") {
  const card = await window.createVolunteerIdCard({
    name: profile.name, code: profile.volunteer_code, joined, phone: profile.phone, gender: profile.gender,
    location: [profile.city, profile.state].filter(Boolean).join(", ")
  }, photo);
  const sides = ["Front", "Back"].map((label, index) => {
    const side = document.createElement("canvas");
    const inset = Number(card.dataset.sideInset);
    side.width = Number(card.dataset.sideWidth);
    side.height = card.height - 2 * inset;
    const x = index === 0 ? inset : card.width - inset - side.width;
    side.getContext("2d").drawImage(card, x, inset, side.width, side.height, 0, 0, side.width, side.height);
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    side.setAttribute("role", "img");
    side.setAttribute("aria-label", label + " of the volunteer identity card for " + profile.name);
    figure.append(caption, side);
    return figure;
  });
  byId("digital-id-sides").replaceChildren(...sides);
  currentVolunteerCard = { canvas: card, code: profile.volunteer_code };
  downloadVolunteerCard.disabled = false;
}

async function loadDashboard() {
  const profile = await request("/rest/v1/rpc/volunteer_portal_profile", {});
  if (!profile?.id) throw new Error("Your volunteer registration is awaiting admin approval.");
  await request("/rest/v1/rpc/volunteer_confirm_portal_email", {});
  const rows = [];
  for (let offset = 0; ; offset += 100) {
    const page = await request("/rest/v1/volunteer_portal_activity?select=id,kind,title,details,activity_date,hours&order=activity_date.desc,id.asc&limit=100&offset=" + offset, undefined, "GET");
    rows.push(...page);
    if (page.length < 100) break;
  }
  const fields = {
    volunteer_code: "Volunteer ID", name: "Full Name", email: "Email", phone: "Mobile Number", date_of_birth: "Date of Birth",
    gender: "Gender", city: "City", state: "State", country: "Country", pin_code: "PIN Code", interest: "Interested Work",
    availability: "Available Time", joined_at: "Joined On"
  };
  const details = byId("profile-details");
  details.replaceChildren();
  const joined = dateFormat.format(new Date(profile.joined_at));
  for (const [key, label] of Object.entries(fields)) {
    const pair = document.createElement("div");
    const term = document.createElement("dt");
    const value = document.createElement("dd");
    term.textContent = label;
    value.textContent = key === "joined_at" ? joined : profile[key] || "—";
    pair.append(term, value);
    details.append(pair);
  }
  byId("welcome").textContent = "Welcome, " + profile.name + " · " + profile.volunteer_code;
  renderActivity(rows);
  await updateChangeStatus();
  byId("login").hidden = byId("setup").hidden = true;
  byId("dashboard").hidden = false;
  status("");
  await renderVolunteerCard(profile, joined);
  if (profile.has_photo) {
    const token = accessToken;
    driveRequest("volunteer_portal_file").then(async (file) => {
      if (accessToken !== token) return;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      photoUrl = objectUrl(file);
      document.querySelectorAll("[data-volunteer-photo]").forEach((image) => {
        image.src = photoUrl;
        image.hidden = false;
      });
      await renderVolunteerCard(profile, joined, photoUrl);
    }).catch(() => {
      if (accessToken === token) status("Profile photo could not be loaded from Drive.");
    });
  }
}

function onSubmit(id, handler) {
  byId(id).addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    run(event.submitter || form.querySelector("button"), () => handler(form, Object.fromEntries(new FormData(form))));
  });
}

function checkPassword(data) {
  if (data.password.length < 8) throw new Error("Use at least 8 characters.");
  if (data.password !== data.confirm) throw new Error("The passwords must match.");
}

onSubmit("login", async (form, data) => {
  const session = await request("/auth/v1/token?grant_type=password", data, "POST", "");
  accessToken = session.access_token;
  try { await loadDashboard(); }
  catch (error) { accessToken = ""; throw error; }
  finally { form.reset(); }
});

const recoveryForm = byId("volunteer-recovery");
byId("open-volunteer-recovery").addEventListener("click", () => {
  recoveryForm.elements.email.value = byId("login").elements.email.value;
  byId("login").hidden = true;
  recoveryForm.hidden = false;
  recoveryForm.elements.email.focus();
  status("");
});
document.querySelectorAll("[data-back-to-login]").forEach((button) => {
  button.addEventListener("click", () => {
    setupToken = "";
    setupLink.delete("setup");
    byId("setup").reset();
    byId("setup").hidden = recoveryForm.hidden = true;
    byId("login").hidden = false;
    byId("login").elements.email.focus();
    status("");
  });
});
onSubmit("volunteer-recovery", async (form, data) => {
  if (location.protocol !== "https:") throw new Error("Open the live website to request a reset link.");
  const redirect = new URL("volunteer-portal.html", location.href);
  await request("/auth/v1/recover?" + new URLSearchParams({redirect_to: redirect.href}), {email: data.email.trim()}, "POST", "");
  status("If the email is registered, a password reset link will be sent. Check your inbox and spam folder.");
});

document.querySelectorAll('input[type="password"]').forEach((input) => {
  const field = document.createElement("span");
  field.className = "volunteer-password-field";
  const toggle = document.createElement("button");
  toggle.type = "button";
  input.id = input.id || input.form.id + "-" + input.name;
  toggle.setAttribute("aria-controls", input.id);
  const setVisibility = (shown) => {
    input.type = shown ? "text" : "password";
    toggle.setAttribute("aria-label", shown ? "Hide password" : "Show password");
    toggle.setAttribute("aria-pressed", String(shown));
  };
  toggle.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/><path class="eye-slash" d="m3 3 18 18"/></svg>';
  const label = input.closest("label");
  label.htmlFor = input.id;
  label.classList.add("password-label");
  label.after(field);
  field.append(input, toggle);
  setVisibility(false);
  toggle.addEventListener("click", () => setVisibility(input.type === "password"));
  input.form.addEventListener("reset", () => setVisibility(false));
});

onSubmit("setup", async (form, data) => {
  checkPassword(data);
  if (!setupToken) {
    if (!setupLink.get("setup")) throw new Error("Request a fresh password reset link.");
    const session = await request("/auth/v1/verify", { token_hash: setupLink.get("setup"), type: setupLink.get("type") }, "POST", "");
    setupToken = session.access_token;
  }
  const profile = await request("/rest/v1/rpc/volunteer_portal_profile", {}, "POST", setupToken);
  if (!profile?.id) throw new Error("This account is awaiting admin approval.");
  await request("/auth/v1/user", { password: data.password }, "PUT", setupToken);
  await request("/rest/v1/rpc/volunteer_confirm_portal_email", {}, "POST", setupToken).catch(() => {});
  setupToken = "";
  form.reset();
  form.hidden = true;
  byId("login").hidden = false;
  status("Password set. Sign in with your registered email.");
});

onSubmit("change-password", async (form, data) => {
  checkPassword(data);
  await request("/auth/v1/user", { password: data.password }, "PUT");
  form.reset();
  status("Password changed.");
});

onSubmit("profile-change", async (form, data) => {
  await driveRequest("volunteer_profile_change", { phone: data.phone, photo: await filePayload(data.photo) });
  form.reset();
  await updateChangeStatus();
  status("Profile change submitted for approval.");
});

byId("logout").addEventListener("click", () => {
  const token = accessToken;
  accessToken = "";
  currentVolunteerCard = undefined;
  downloadVolunteerCard.disabled = true;
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  request("/auth/v1/logout", undefined, "POST", token).catch(() => {}).finally(() => location.reload());
  byId("dashboard").hidden = true;
});