const SUPABASE_URL = "https://oqumyvitsaflllgihlgi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tGTPBACxYOVNqQsQubUeaQ_GII9Q_Jt";
const GOOGLE_DRIVE_UPLOAD_URL = "https://script.google.com/macros/s/AKfycbyjP8NeYUNaz6ojX7kfVVyuwSIbgSN6RyXsxJkmFxxutN8SR4N9xGzCxQJ9mBuuy8FA/exec";

let accessToken = '';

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
      if (event.data?.channel !== "sarvahit-drive-upload" || event.data.requestId !== requestId) return;
      // Apps Script can respond from a nested iframe inside the form target.
      let source = event.source;
      while (source && source !== frame.contentWindow && source !== window) {
        const parent = source.parent;
        if (parent === source) break;
        source = parent;
      }
      if (source !== frame.contentWindow) return;
      const result = event.data.result;
      finish(result?.ok ? null : new Error(result?.error || "Drive request failed."), result);
    }
    const timeout = setTimeout(() => finish(new Error("Drive request timed out.")), 90000);
    window.addEventListener("message", onMessage);
    document.body.append(frame, form);
    form.submit();
  });
}

const byId = id => document.getElementById(id);
const login = byId("donor-login");
const recovery = byId("donor-recovery");
const setup = byId("donor-setup");
const dashboard = byId("donor-dashboard");
const money = new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR"});
const date = new Intl.DateTimeFormat("en-IN", {dateStyle:"medium",timeZone:"Asia/Kolkata"});
let recoveryAction = "reset";
const recoveryDialog = byId("donor-recovery-dialog");
const invitation = new URLSearchParams(location.hash.slice(1)).get("invitation");

async function request(path, body, method = "POST") {
  const local = path.startsWith("/api/");
  const response = await fetch(local ? path : SUPABASE_URL + path, {
    method, headers: {"Content-Type":"application/json", ...(local ? (accessToken ? {Authorization:"Bearer " + accessToken} : {}) : {
      apikey:SUPABASE_ANON_KEY, Authorization:"Bearer " + accessToken
    })}, body:JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || data.message || data.msg || "Unable to complete the request.");
  return data;
}
function message(target, text, error = false) {
  target.textContent = text;
  target.toggleAttribute("data-error", error);
}
function show(target) {
  byId("refresh-donor").hidden = target !== dashboard;
  byId("donor-signout").hidden = target !== dashboard;
  for (const view of [login,setup,dashboard]) view.hidden = view !== target;
}
function bind(form, action) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("[type=submit]");
    const status = form.querySelector(".donor-message");
    if (button.disabled) return;
    button.disabled = true;
    message(status, "Processing…");
    const finish = window.beginTrustProcessing?.();
    try { await action(Object.fromEntries(new FormData(form)), status); }
    catch (error) { message(status, error.message, true); }
    finally { finish?.(); button.disabled = false; }
  });
}
document.querySelectorAll("[data-password]").forEach(button => button.addEventListener("click", () => {
  const input = byId(button.dataset.password);
  const showPassword = input.type === "password";
  input.type = showPassword ? "text" : "password";
  button.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
  button.setAttribute("aria-pressed", String(showPassword));
}));
document.querySelectorAll("[data-auth]").forEach(button => button.addEventListener("click", () => {
  const mode = button.dataset.auth;
  if (mode === "login") {
    accessToken = "";
    show(login);
    return;
  }
  openRecovery("reset");
}));
function openRecovery(mode) {
  recoveryAction = mode;
  const activation = mode === "activate";
  byId("donor-recovery-title").textContent = activation ? "Activate Donor Portal" : "Reset Password";
  byId("donor-recovery-label").textContent = activation ? "Registered Email" : "Email ID / Donor ID";
  recovery.elements.identifier.type = activation ? "email" : "text";
  recovery.elements.identifier.value = activation ? "" : login.elements.identifier.value;
  recovery.querySelector('[type="submit"]').textContent = activation ? "Send Activation Link" : "Send Reset Link";
  message(recovery.querySelector(".donor-message"), "");
  recoveryDialog.showModal();
}
recovery.querySelectorAll("[data-close-recovery]").forEach(button => {
  button.addEventListener("click", () => recoveryDialog.close());
});
bind(login, async (fields, status) => {
  accessToken = (await request("/api/donor-auth", {...fields,action:"login"})).access_token;
  try { renderDashboard(await request("/rest/v1/rpc/trust_donor_profile", {})); }
  catch (error) { accessToken = ""; throw error; }
  login.reset();
  message(status, "");
});
bind(recovery, async (fields, status) => {
  const action = recoveryAction;
  await request("/api/donor-auth", {...fields,action,invitation:action === "activate" ? invitation : undefined});
  message(status, "If this account is eligible, check your inbox and spam folder for the email link.");
});
bind(setup, async ({password,confirmation}, status) => {
  if (password !== confirmation) throw new Error("The passwords must match.");
  await request("/api/donor-auth", {action:"set-password",password});
  renderDashboard(await request("/rest/v1/rpc/trust_donor_profile", {}));
  setup.reset();
  message(status, "");
});
byId("donor-signout").addEventListener("click", async () => {
  const token = accessToken;
  accessToken = "";
  byId("donor-navigation").replaceChildren();
  byId("donor-content").replaceChildren();
  show(login);
  if (token) await fetch(SUPABASE_URL + "/auth/v1/logout", {
    method:"POST",headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer " + token}
  }).catch(() => {});
});

byId("refresh-donor").addEventListener("click", async event => {
  if (dashboard.hidden) {
    const form = [login, recovery, setup].find(view => !view.hidden);
    form?.reset();
    if (form) message(form.querySelector(".donor-message"), "");
    return;
  }
  const button = event.currentTarget;
  const token = accessToken;
  button.disabled = true;
  try {
    const profile = await request("/rest/v1/rpc/trust_donor_profile", {});
    if (token === accessToken) renderDashboard(profile);
  } catch (error) {
    if (token === accessToken) message(byId("donor-dashboard-status"), error.message, true);
  } finally {
    button.disabled = false;
  }
});

function element(tag, value) {
  const node = document.createElement(tag);
  if (value != null) node.textContent = value;
  return node;
}
const donorMenuToggle = document.querySelector(".portal-tabs-toggle");
const donorNav = byId("donor-navigation");
const donorMenuLayout = window.matchMedia("(pointer: coarse) and (max-width: 700px)");
const donorNavPosition = document.createComment("Donor dashboard navigation position");
donorNav.before(donorNavPosition);
function placeDonorNavigation() {
  donorMenuToggle.setAttribute("aria-expanded", "false");
  if (donorMenuLayout.matches) document.querySelector(".donor-top .topbar-inner").append(donorNav);
  else donorNavPosition.after(donorNav);
}
donorMenuLayout.addEventListener("change", placeDonorNavigation);
placeDonorNavigation();
donorMenuToggle.addEventListener("click", () => {
  donorMenuToggle.setAttribute("aria-expanded", String(donorMenuToggle.getAttribute("aria-expanded") !== "true"));
});
document.addEventListener("click", event => {
  if (!donorMenuToggle.contains(event.target) && !donorNav.contains(event.target)) donorMenuToggle.setAttribute("aria-expanded", "false");
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || donorMenuToggle.getAttribute("aria-expanded") !== "true") return;
  donorMenuToggle.setAttribute("aria-expanded", "false");
  donorMenuToggle.focus();
});
const updateDonorNotifications = createPortalNotifications("donor");

function table(container, heads, records, recordIds = []) {
  if (!records.length) { container.append(element("p","No records available.")); return; }
  const grid = element("table");
  grid.className = "donor-record-table";
  grid.setAttribute("role", "table");
  const head = grid.createTHead();
  head.setAttribute("role", "rowgroup");
  const heading = head.insertRow();
  heading.setAttribute("role", "row");
  for (const title of heads) {
    const th = element("th",title);
    th.scope = "col";
    th.setAttribute("role", "columnheader");
    heading.append(th);
  }
  const body = grid.createTBody();
  body.setAttribute("role", "rowgroup");
  for (const [recordIndex, record] of records.entries()) {
    const row = body.insertRow();
    if (recordIds[recordIndex] != null) row.dataset.portalRecord = recordIds[recordIndex];
    row.setAttribute("role", "row");
    for (const [index, value] of record.entries()) {
      const cell = row.insertCell();
      cell.setAttribute("role", "cell");
      cell.dataset.column = heads[index] || "";
      if (value instanceof Node) cell.append(value);
      else cell.textContent = value ?? "—";
    }
  }
  container.append(grid);
}
function documentButton(record, kind) {
  const button = element("button","Download PDF");
  button.type = "button";
  button.className = "btn btn-primary";
  button.addEventListener("click", async () => {
    const token = accessToken;
    button.disabled = true;
    const status = byId("donor-dashboard-status");
    message(status,"Preparing your PDF…");
    try {
      const file = await driveRequest("donor_portal_document", {donationId:record.id,manual:record.manual,kind});
      if (!token || token !== accessToken) return;
      if (file.mimeType !== "application/pdf") throw new Error("Invalid PDF response.");
      const bytes = Uint8Array.from(atob(file.base64),character => character.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes],{type:file.mimeType}));
      const link = element("a");
      link.href = url;
      link.download = file.name;
      link.click();
      message(status,"");
      setTimeout(() => URL.revokeObjectURL(url),1000);
    } catch (error) {
      if (token === accessToken) message(status, error.message === "Unsupported upload type."
        ? "PDF downloads are temporarily unavailable. Please contact the Trust." : error.message, true);
    } finally { button.disabled = false; }
  });
  return button;
}
function renderDashboard(profile) {
  if (profile.activation_confirmation_pending) {
    void driveRequest("donor_activation_confirmation").catch(() => {
      // A subsequent sign-in or refresh retries delivery.
    });
  }
  const rows = profile.donations;
  function openDonorRecord(section, id, acknowledge) {
    [...byId("donor-navigation").querySelectorAll("[data-section]")]
      .find(button => button.dataset.section === section)?.click();
    focusPortalRecord(byId("donor-content").querySelector("section:not([hidden])"), id, acknowledge);
  }
  updateDonorNotifications(profile.donor_id, rows.flatMap(row => {
    const detail = row.date + " · " + (row.purpose || "Donation");
    return [
      {id:"donation:" + row.id, title:"Donation received", detail, open:acknowledge => openDonorRecord("Donation History", row.id, acknowledge)},
      ...(row.appreciation ? [{id:"appreciation:" + row.id, title:"Appreciation certificate available", detail, open:acknowledge => openDonorRecord("Appreciation Certificates", row.id, acknowledge)}] : []),
      ...(row.eighty_g ? [{id:"80g:" + row.id, title:"80G certificate available", detail, open:acknowledge => openDonorRecord("80G Certificates", row.id, acknowledge)}] : [])
    ];
  }));
  byId("donor-welcome-name").textContent = "Donor Dashboard";
  const fullName = byId("donor-header-full-name");
  fullName.textContent = String(profile.name || "").trim();
  fullName.hidden = !fullName.textContent;
  byId("donor-code").textContent = "Donor ID: " + profile.donor_id;
  byId("donor-count").textContent = rows.length;
  byId("donor-total").textContent = money.format(rows.reduce((sum,row) => sum + Number(row.amount),0));
  byId("donor-80g").textContent = rows.filter(row => row.eighty_g).length;
  const navigation = byId("donor-navigation");
  const sections = byId("donor-content");
  const previousSection = navigation.querySelector('[aria-pressed="true"]')?.dataset.section;
  navigation.replaceChildren();
  sections.replaceChildren();
  message(byId("donor-dashboard-status"),"");
  const profileBody = addSection("♙", "My Profile");
  const fields = element("dl");
  fields.className = "donor-profile-fields";
  for (const [label,value] of [["Donor ID",profile.donor_id],["Full Name",profile.name],["PAN",profile.pan],["Email",profile.email],
    ["Mobile Number",profile.phone],["Address",profile.address],["Activation Date",date.format(new Date(profile.activated_at))],["Status","Active"]]) {
    const pair = element("div");
    pair.append(element("dt",label),element("dd",value || "—"));
    fields.append(pair);
  }
  profileBody.append(fields);
  const history = records => records.map(row => [row.date,row.purpose,money.format(row.amount)]);
  table(addSection("◷","Donation History"),["Date","Purpose","Amount"],history(rows),rows.map(row => row.id));
  table(addSection("▤","Donation Receipts"),["Date","Receipt Number","Receipt"],rows.map(row => [row.date,row.receipt_number || "—",documentButton(row,"receipt")]));
  for (const [icon,title,kind,filter] of [["♧","Appreciation Certificates","appreciation","appreciation"],["✓","80G Certificates","80g","eighty_g"]]) {
    const docs = rows.filter(row => row[filter]);
    table(addSection(icon,title),["Date","Purpose","PDF"],docs.map(row => [row.date,row.purpose,documentButton(row,kind)]),docs.map(row => row.id));
  }
  const statement = addSection("▥","Annual Donation Statement");
  const filter = element("select");
  filter.setAttribute("aria-label","Statement year");
  filter.className = "no-print";
  filter.add(new Option("All Years", ""));
  for (const year of [...new Set(rows.map(row => row.date.slice(0,4)))].sort().reverse()) filter.add(new Option(year,year));
  const print = element("button","Print / Save PDF");
  print.type = "button";
  print.className = "btn btn-primary";
  print.disabled = !rows.length;
  print.onclick = () => window.print();
  const statementRows = element("div");
  function renderStatement() {
    const yearRows = rows.filter(row => row.date.startsWith(filter.value));
    const period = filter.value ? "Year " + filter.value : "All Years";
    statementRows.replaceChildren(element("p", period + " · Total " + money.format(yearRows.reduce((sum,row) => sum + Number(row.amount),0))));
    table(statementRows,["Date","Purpose","Amount","Status"],history(yearRows).map(row => {
      const status = element("span","Approved");
      status.className = "donor-statement-status";
      return [...row,status];
    }));
  }
  filter.addEventListener("change",renderStatement);
  const toolbar = element("div");
  toolbar.className = "donor-statement-toolbar no-print";
  toolbar.append(filter,print);
  statementRows.className = "donor-statement-records";
  statement.append(toolbar,statementRows);
  renderStatement();
  const menuLogout = element("button", "↪  Logout");
  menuLogout.type = "button";
  menuLogout.className = "portal-menu-logout";
  menuLogout.addEventListener("click", () => byId("donor-signout").click());
  navigation.append(menuLogout);
  show(dashboard);
  function addSection(icon,title) {
    const button = element("button");
    button.type = "button";
    button.dataset.section = title;
    const badge = element("span",icon);
    badge.setAttribute("aria-hidden","true");
    button.append(badge,element("span",title));
    const panel = element("section");
    panel.append(element("h2",title));
    const body = element("div");
    body.className = "donor-section-body";
    panel.append(body);
    navigation.append(button);
    sections.append(panel);
    function select() {
      for (const item of navigation.querySelectorAll("[data-section]")) item.setAttribute("aria-pressed", String(item === button));
      for (const item of sections.children) item.hidden = item !== panel;
    }
    panel.hidden = true;
    button.setAttribute("aria-pressed","false");
    button.addEventListener("click", () => {
      select();
      donorMenuToggle.setAttribute("aria-expanded", "false");
      if (donorMenuToggle.getClientRects().length) donorMenuToggle.focus();
    });
    if (title === (previousSection || "My Profile")) select();
    return body;
  }
}

const callback = new URLSearchParams(location.hash.slice(1));
if (callback.has("access_token") || callback.has("error")) {
  history.replaceState(null,"",location.pathname);
  accessToken = callback.get("access_token") || "";
  if (accessToken && ["signup","magiclink","recovery","invite"].includes(callback.get("type"))) {
    show(setup);
  } else {
    accessToken = "";
    message(login.querySelector(".donor-message"),"This email link is invalid or expired. Request a new one.",true);
  }
} else if (invitation) {
  history.replaceState(null,"",location.pathname);
  openRecovery("activate");
}
