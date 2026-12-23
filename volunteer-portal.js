const SUPABASE_URL = "https://oqumyvitsaflllgihlgi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tGTPBACxYOVNqQsQubUeaQ_GII9Q_Jt";
const GOOGLE_DRIVE_UPLOAD_URL = "https://script.google.com/macros/s/AKfycbyXWFN0Jn9AeKaXJ9TIAawDX7jjjc7VXRHBmNmclMrmwXyGFUOG-vGyLFQl2YJjB9uh/exec";

const byId = (id) => document.getElementById(id);
const status = (message) => { byId("status").textContent = message; };
let accessToken = "";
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

async function request(path, body, method = "POST", token = accessToken, extraHeaders = {}) {
  const response = await fetch(SUPABASE_URL + path, {
    method,
    headers: { apikey: SUPABASE_ANON_KEY, ...(token ? { Authorization: "Bearer " + token } : {}), "Content-Type": "application/json", ...extraHeaders },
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

async function run(button, action, progress) {
  if (button.disabled) return;
  button.disabled = true;
  const finish = window.beginTrustProcessing?.();
  if (progress) progress.textContent = "Processing…";
  else status("Processing…");
  try { await action(); }
  catch (error) { status(error.message); }
  finally {
    finish?.();
    if (progress) progress.textContent = "";
    button.disabled = false;
  }
}

const tabs = {
  profile: "My Profile", "digital-id": "Digital ID Card", event: "Upcoming Events",
  attendance: "Attendance", service: "Service History", certificate: "Certificates",
  notification: "Notifications", "support-requests": "Support Requests", "assigned-tasks": "Assigned Tasks", "qr-attendance": "QR Attendance", settings: "Account Settings"
};
const volunteerMenuToggle = document.querySelector(".portal-tabs-toggle");
const volunteerTabIcons = ["♟","▣","▦","✓","◷","▤","♢","♡","☑","▦","⚙"];
const volunteerNav = byId("tabs");
const volunteerMenuLayout = window.matchMedia("(pointer: coarse) and (max-width: 700px)");
const volunteerNavPosition = document.createComment("Volunteer dashboard navigation position");
volunteerNav.before(volunteerNavPosition);
function placeVolunteerNavigation() {
  volunteerMenuToggle.setAttribute("aria-expanded", "false");
  if (volunteerMenuLayout.matches) document.querySelector(".volunteer-topbar").append(volunteerNav);
  else volunteerNavPosition.after(volunteerNav);
}
volunteerMenuLayout.addEventListener("change", placeVolunteerNavigation);
placeVolunteerNavigation();
volunteerMenuToggle.addEventListener("click", () => {
  volunteerMenuToggle.setAttribute("aria-expanded", String(volunteerMenuToggle.getAttribute("aria-expanded") !== "true"));
});
document.addEventListener("click", event => {
  if (!volunteerMenuToggle.contains(event.target) && !volunteerNav.contains(event.target)) {
    volunteerMenuToggle.setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || volunteerMenuToggle.getAttribute("aria-expanded") !== "true") return;
  volunteerMenuToggle.setAttribute("aria-expanded", "false");
  volunteerMenuToggle.focus();
});
for (const [id, label] of Object.entries(tabs)) {
  const button = document.createElement("button");
  button.type = "button";
  const icon = document.createElement("span");
  icon.textContent = volunteerTabIcons[Object.keys(tabs).indexOf(id)];
  icon.setAttribute("aria-hidden", "true");
  const caption = document.createElement("span");
  caption.textContent = label;
  button.append(icon, caption);
  button.dataset.tab = id;
  button.setAttribute("aria-pressed", String(id === "profile"));
  button.addEventListener("click", () => {
    for (const item of volunteerNav.querySelectorAll("[data-tab]")) {
      const selected = item === button;
      item.setAttribute("aria-pressed", String(selected));
      byId(item.dataset.tab).hidden = !selected;
    }
    byId("volunteer-dashboard-content").scrollTop = 0;
    volunteerMenuToggle.setAttribute("aria-expanded", "false");
    if (volunteerMenuToggle.getClientRects().length) volunteerMenuToggle.focus();
  });
  byId("tabs").append(button);
}
const volunteerMenuLogout = document.createElement("button");
volunteerMenuLogout.type = "button";
volunteerMenuLogout.className = "portal-menu-logout";
volunteerMenuLogout.textContent = "↪  Logout";
volunteerMenuLogout.addEventListener("click", () => byId("logout").click());
volunteerNav.append(volunteerMenuLogout);

async function updateChangeStatus() {
  const rows = await request("/rest/v1/volunteer_profile_requests?select=status,requested_at&order=requested_at.desc&limit=1", undefined, "GET");
  byId("change-status").textContent = rows[0] ? "Latest profile request: " + rows[0].status : "";
}

const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
function renderYearFilter(section, rows, render) {
  const years = [...new Set(rows.map(row => row.activity_date.slice(0, 4)))].sort().reverse();
  let label = section.querySelector(".record-year-filter");
  if (!label) {
    label = document.createElement("label");
    label.className = "record-year-filter";
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Filter by year");
    label.append(select);
    section.querySelector("h2").after(label);
  }
  const select = label.querySelector("select");
  const previous = select.value;
  select.replaceChildren(new Option("All Years", ""), ...years.map(year => new Option(year, year)));
  select.value = years.includes(previous) ? previous : "";
  let monthSelect;
  if (section.id === "service") {
    let monthLabel = section.querySelector(".record-month-filter");
    if (!monthLabel) {
      monthLabel = document.createElement("label");
      monthLabel.className = "record-month-filter";
      const control = document.createElement("select");
      const monthName = new Intl.DateTimeFormat("en-IN", {month:"long", timeZone:"UTC"});
      control.append(new Option("All Months", ""));
      for (let month = 1; month <= 12; month++) {
        control.append(new Option(monthName.format(new Date(Date.UTC(2000, month - 1, 1))), String(month).padStart(2, "0")));
      }
      control.setAttribute("aria-label", "Filter by month");
      monthLabel.append(control);
      const filters = document.createElement("div");
      filters.className = "service-period-filters";
      label.before(filters);
      filters.append(label, monthLabel);
    }
    monthSelect = monthLabel.querySelector("select");
  }
  const update = () => render(rows.filter(row =>
    (!select.value || row.activity_date.slice(0, 4) === select.value) &&
    (!monthSelect?.value || row.activity_date.slice(5, 7) === monthSelect.value)));
  if (monthSelect) monthSelect.onchange = update;
  select.onchange = update;
  update();
}

let savedVolunteerActivity = [];
const updateVolunteerNotifications = createPortalNotifications("volunteer");
let volunteerWorkflowNotices = [];
function openVolunteerNotice(tab, row, acknowledge) {
  volunteerNav.querySelector('[data-tab="' + tab + '"]')?.click();
  const panel = byId(tab);
  for (const select of panel.querySelectorAll(".record-year-filter select, .record-month-filter select")) {
    if (!select.value) continue;
    select.value = "";
    select.dispatchEvent(new Event("change"));
  }
  if (!focusPortalRecord(panel, row.id, acknowledge)) {
    byId("volunteer-record-detail-title").textContent = row.title;
    byId("volunteer-record-detail-text").textContent = row.details || row.activity_date || row.status || "";
    byId("volunteer-record-detail").showModal();
  }
}
function renderVolunteerNotifications() {
  if (!workflowVolunteerId) return;
  const titles = {event:"Upcoming event", certificate:"Certificate available", notification:"Volunteer notice"};
  updateVolunteerNotifications(workflowVolunteerId, [
    ...savedVolunteerActivity.filter(row => titles[row.kind]).map(row => ({
      id:row.kind + ":" + row.id, title:titles[row.kind] + ": " + row.title, detail:row.activity_date, open:acknowledge => openVolunteerNotice(row.kind, row, acknowledge)
    })),
    ...volunteerWorkflowNotices
  ]);
}

function labelVolunteerTable(table) {
  table.setAttribute("role", "table");
  const columns = Array.from(table.tHead.rows[0].cells);
  for (const group of [table.tHead, ...table.tBodies]) {
    group.setAttribute("role", "rowgroup");
    for (const row of group.rows) {
      row.setAttribute("role", "row");
      for (const [index, cell] of Array.from(row.cells).entries()) {
        cell.setAttribute("role", cell.tagName === "TH" ? "columnheader" : "cell");
        if (cell.tagName === "TD" && cell.colSpan === 1) cell.dataset.column = columns[index].textContent;
      }
    }
  }
}

function volunteerRecordsTable(container, label, columns, rows, renderRow, emptyMessage) {
  const table = document.createElement("table");
  table.className = "volunteer-records-table";
  const header = table.createTHead().insertRow();
  for (const name of columns) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = name;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const record of rows) {
    const row = body.insertRow();
    if (record.id != null) row.dataset.portalRecord = record.id;
    for (const [index, value] of renderRow(record).entries()) {
      const cell = row.insertCell();
      if (value instanceof Node) cell.append(value);
      else {
        const text = document.createElement("span");
        text.className = "volunteer-record-value";
        text.textContent = value ?? "-";
        cell.append(text);
        if (value == null || /^[-–—]$/.test(String(value)) || /^actions?$/i.test(columns[index])) continue;
        const preview = document.createElement("button");
        preview.type = "button";
        preview.className = "volunteer-record-preview";
        preview.setAttribute("aria-haspopup", "dialog");
        preview.textContent = text.textContent;
        preview.addEventListener("click", () => {
          byId("volunteer-record-detail-title").textContent = columns[index];
          byId("volunteer-record-detail-text").textContent = text.textContent;
          byId("volunteer-record-detail").showModal();
        });
        cell.append(preview);
      }
    }
  }
  if (!rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = columns.length;
    cell.textContent = emptyMessage;
  }
  container.classList.add("volunteer-records-table-wrap");
  container.tabIndex = 0;
  container.setAttribute("role", "region");
  labelVolunteerTable(table);
  container.setAttribute("aria-label", label);
  container.replaceChildren(table);
}

function renderActivity(rows) {
  const today = dateFormat.format(new Date());
  byId("summary-events").textContent = rows.filter(row => row.kind === "event" && row.activity_date >= today).length;
  byId("summary-certificates").textContent = rows.filter(row => row.kind === "certificate").length;
  for (const kind of ["event", "attendance", "service", "certificate", "notification"]) {
    const container = byId(kind).querySelector("[data-records]");
    const items = rows.filter((row) => row.kind === kind && (kind !== "event" || row.activity_date >= today));
    if (kind === "event") items.reverse();
    renderYearFilter(byId(kind), items, renderRecords);
    function renderRecords(filtered) {
      if (kind === "service") {
        const total = filtered.reduce((hours, row) => hours + (Number(row.hours) || 0), 0);
        byId("summary-hours").textContent = total.toLocaleString("en-IN", {maximumFractionDigits:2});
      }
      if (kind !== "certificate") {
        const columns = ["Date", {event:"Event", attendance:"Attendance Record", service:"Service", notification:"Notification"}[kind], "Details"];
        if (kind === "service") columns.push("Hours");
        volunteerRecordsTable(container, byId(kind).querySelector("h2").textContent, columns, filtered, row => {
          const cells = [row.activity_date, row.title, row.details || "—"];
          if (kind === "service") cells.push(Number(row.hours).toLocaleString("en-IN", {maximumFractionDigits:2}));
          return cells;
        }, "No records for the selected period.");
        return;
      }
      volunteerRecordsTable(container, "Certificates", ["Name", "Date", "Download"], filtered, row => {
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
        return [row.title, row.activity_date, button];
      }, "No records for the selected period.");
      container.querySelector("table").classList.add("volunteer-certificate-table");
    }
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

let workflowVolunteerId = "";
const initialAttendanceCode = new URLSearchParams(location.hash.slice(1)).get("attendance") || "";

function workflowVolunteerAction(entry, kind, id, nextStatus, label, needsNote = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", () => {
    const note = needsNote ? prompt("Enter completion details or a proof reference.", "") : "";
    if (note === null || (needsNote && !note.trim())) return;
    run(button, async () => {
      await request("/rest/v1/rpc/trust_workflow_transition", {
        p_kind: kind, p_id: id, p_status: nextStatus, p_note: note
      });
      await loadVolunteerWorkflows();
      status("Record updated.");
    });
  });
  entry.append(button);
}

function showVolunteerWorkflow(id, rows, render) {
  const list = byId(id);
  list.replaceChildren();
  if (!rows.length) list.textContent = "No records yet.";
  for (const row of rows) {
    const item = document.createElement("article");
    item.className = "record";
    const add = (tag, text) => {
      const element = document.createElement(tag);
      element.textContent = text;
      item.append(element);
    };
    render(row, item, add);
    list.append(item);
  }
}

async function loadVolunteerWorkflows() {
  const token = accessToken;
  const endpoints = [
    "volunteer_support_requests?select=*&order=created_at.desc",
    "volunteer_assigned_tasks?select=*&order=created_at.desc",
    "rpc/trust_qr_attendance_records?order=checked_in.desc"
  ];
  const result = await Promise.allSettled(endpoints.map(endpoint => request("/rest/v1/" + endpoint, undefined, "GET", token)));
  if (!token || token !== accessToken) return;
  const [support, tasks, attendance] = result;
  volunteerWorkflowNotices = [
    ...(tasks.status === "fulfilled" ? tasks.value.map(row => ({
      id:"task:" + row.id, title:"Task: " + row.title, detail:row.status, open:acknowledge => openVolunteerNotice("assigned-tasks", row, acknowledge)
    })) : []),
    ...(support.status === "fulfilled" ? support.value.map(row => ({
      id:"support:" + row.id, title:"Support request: " + row.title, detail:row.status, open:acknowledge => openVolunteerNotice("support-requests", row, acknowledge)
    })) : [])
  ];
  renderVolunteerNotifications();
  byId("summary-tasks").textContent = tasks.status === "fulfilled"
    ? tasks.value.filter(row => row.status !== "Completed").length : "—";
  byId("summary-attendance").textContent = attendance.status === "fulfilled" ? attendance.value.length : "—";
  if (support.status === "fulfilled") {
    const list = byId("volunteer-support-list");
    list.tabIndex = 0;
    list.setAttribute("role", "region");
    list.setAttribute("aria-label", "Submitted support requests");
    list.innerHTML = `<table class="support-request-table"><thead><tr><th>Date</th><th>Request Title</th><th>Beneficiary</th><th>Category</th>
      <th>Amount</th><th>Status</th><th>Details</th></tr></thead><tbody></tbody></table>`;
    const body = list.querySelector("tbody");
    const money = new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR"});
    if (!support.value.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan = 7;
      cell.textContent = "No support requests yet.";
    }
    for (const record of support.value) {
      const row = body.insertRow();
      row.dataset.portalRecord = record.id;
      for (const value of [dateFormat.format(new Date(record.created_at)), record.title, record.beneficiary, record.category, money.format(record.goal)]) {
        row.insertCell().textContent = value;
      }
      const badge = document.createElement("span");
      badge.className = "request-status";
      badge.textContent = record.status;
      row.insertCell().append(badge);
      const open = document.createElement("button");
      open.type = "button";
      open.className = "btn btn-light";
      open.textContent = "View details";
      open.setAttribute("aria-haspopup", "dialog");
      const details = document.createElement("div");
      const table = document.createElement("table");
      table.className = "support-detail-fields";
      details.append(table);
      for (const [label,value] of [["Beneficiary type",record.beneficiary_type],["Beneficiary",record.beneficiary],
        ["Mobile",record.phone],["City / District",record.city],["Priority",record.priority],["Requirement",record.description],
        ["Proof reference",record.proof],["Admin remarks",record.remarks],["Completion",record.completion]]) {
        if (!value) continue;
        const line = table.insertRow();
        const heading = document.createElement("th");
        heading.scope = "row";
        heading.textContent = label;
        line.append(heading);
        line.insertCell().textContent = value;
      }
      if (record.status === "In Progress") workflowVolunteerAction(details, "support", record.id, "Completion Submitted", "Submit Completion Details", true);
      open.addEventListener("click", () => {
        byId("volunteer-support-detail-title").textContent = record.title;
        byId("volunteer-support-detail-body").replaceChildren(details);
        byId("volunteer-support-details").showModal();
      });
      row.insertCell().append(open);
    }
    labelVolunteerTable(list.querySelector("table"));
  }
  if (tasks.status === "fulfilled") {
    volunteerRecordsTable(byId("volunteer-task-list"), "Assigned tasks",
      ["Task", "Due Date", "Status", "Instructions", "Completion", "Action"], tasks.value, row => {
        const action = document.createElement("div");
        if (row.status === "Assigned") workflowVolunteerAction(action, "task", row.id, "In Progress", "Accept Task");
        if (row.status === "In Progress") workflowVolunteerAction(action, "task", row.id, "Completion Submitted", "Submit Completion", true);
        return [row.title, row.due, row.status, row.details || "—", row.completion || "—", action.childElementCount ? action : "—"];
      }, "No assigned tasks yet.");
  }
  if (attendance.status === "fulfilled") {
    renderQrAttendance(attendance.value);
  }
  ["volunteer-support-list","volunteer-task-list","volunteer-qr-list"].forEach((id, index) => {
    if (result[index].status === "rejected") byId(id).textContent = "Could not load these records.";
  });
}

const supportPhone = byId("volunteer-support-form").elements.phone;
supportPhone.addEventListener("input", () => {
  supportPhone.value = supportPhone.value.replace(/[^0-9]/g, "").slice(0, 10);
});

function validateSupportRequest(record) {
  if (!/^[0-9]{10}$/.test(record.phone)) throw new Error("Enter a 10-digit mobile number.");
  if (!/\p{L}/u.test(record.title)) throw new Error("Enter a request title with words.");
  if (!/\p{L}/u.test(record.beneficiary) || /\p{N}/u.test(record.beneficiary)) {
    throw new Error("Enter the beneficiary or institution name without digits.");
  }
  if (!/\p{L}/u.test(record.city) || /\p{N}/u.test(record.city)) {
    throw new Error("Enter the city or district name without digits.");
  }
  if (!/\p{L}/u.test(record.description)) throw new Error("Describe the requirement in words.");
  if (!Number.isFinite(record.goal) || record.goal < 1 || record.goal > 9999999999.99) {
    throw new Error("Enter a valid estimated amount of at least ₹1.");
  }
}

onSubmit("volunteer-support-form", async (form, data) => {
  if (!workflowVolunteerId) throw new Error("Sign in to submit a support request.");
  const {proof_photo, ...fields} = data;
  const record = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]));
  record.goal = Number(data.goal);
  record.consent = data.consent === "on";
  if (!form.dataset.supportRequestId) validateSupportRequest(record);
  if (proof_photo?.size && !["image/jpeg", "image/png"].includes(proof_photo.type)) {
    throw new Error("Choose a JPG or PNG photo.");
  }
  const photo = await filePayload(proof_photo);
  if (!form.dataset.supportRequestId) {
    const [saved] = await request("/rest/v1/volunteer_support_requests?select=id",
      {...record, volunteer_id: workflowVolunteerId}, "POST", accessToken, {Prefer:"return=representation"});
    form.dataset.supportRequestId = saved.id;
  }
  const button = form.querySelector("[type=submit]");
  try {
    await driveRequest("volunteer_support_request_photo", {supportRequestId: form.dataset.supportRequestId, photo});
  } catch (error) {
    button.textContent = "Retry Drive Save";
    await loadVolunteerWorkflows();
    throw new Error("Request saved in Supabase. Drive save failed: " + error.message);
  }
  delete form.dataset.supportRequestId;
  button.textContent = "Submit Support Request";
  form.reset();
  await loadVolunteerWorkflows();
  status("Support request submitted.");
});

const volunteerQrForm = byId("volunteer-qr-form");
const qrVideo = byId("volunteer-qr-video");
const qrCameraStatus = byId("volunteer-qr-camera-status");
const qrStartButton = byId("start-volunteer-qr-camera");
const qrStopButton = byId("stop-volunteer-qr-camera");
const qrExample = byId("volunteer-qr-example");
const qrExampleValue = "SARVAHIT-ATTENDANCE-EXAMPLE";
let qrStream;
let qrCameraSession = 0;
let qrCloseTimer;
const qrTime = value => new Date(value).toLocaleString("en-IN", {timeZone:"Asia/Kolkata"});

function drawVolunteerQrExample() {
  const canvas = byId("volunteer-qr-example-image");
  const matrix = volunteerQrMatrix(qrExampleValue);
  const scale = 5;
  const quietZone = 4;
  canvas.width = canvas.height = (matrix.length + 2 * quietZone) * scale;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#142d25";
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) context.fillRect((x + quietZone) * scale, (y + quietZone) * scale, scale, scale);
  }));
}
drawVolunteerQrExample();

function stopVolunteerQrCamera() {
  qrCameraSession++;
  qrStream?.getTracks().forEach(track => track.stop());
  qrStream = undefined;
  qrVideo.srcObject = null;
  qrVideo.hidden = qrStopButton.hidden = true;
  qrExample.hidden = false;
  qrStartButton.disabled = false;
}

function volunteerQrEventCode(raw) {
  const value = String(raw || "").trim();
  const fromLink = value.includes("#") ? new URLSearchParams(value.split("#")[1]).get("attendance") : value;
  if (/^SCT[0-9]{7}$/i.test(fromLink || "")) return fromLink.toUpperCase();
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(fromLink || "")) throw new Error("Scan a valid Trust attendance QR or enter its event code.");
  return fromLink.toLowerCase();
}

async function recordVolunteerQr(raw, checkout) {
  const code = volunteerQrEventCode(raw);
  if (code.startsWith("SCT")) {
    await request("/rest/v1/rpc/trust_record_qr_attendance_code", {p_code: code, p_checkout: checkout});
  } else {
    await request("/rest/v1/rpc/trust_record_qr_attendance", {p_event: code, p_checkout: checkout});
  }
  volunteerQrForm.reset();
  await loadVolunteerWorkflows();
  status(checkout ? "Attendance ended." : "Attendance started.");
}

function renderQrAttendance(rows) {
  clearTimeout(qrCloseTimer);
  const now = Date.now();
  let nextClose = Infinity;
  const active = [];
  const completed = [];
  for (const row of rows) {
    const closeAt = Date.parse(row.closes_at);
    const ended = row.checked_out || (closeAt <= now ? row.closes_at : null);
    if (!ended) { active.push(row); continue; }
    const seconds = row.duration_seconds ?? (Date.parse(ended) - Date.parse(row.checked_in)) / 1000;
    completed.push({
      id: row.event_id, kind:"service", title:row.event_title,
      activity_date:dateFormat.format(new Date(row.checked_in)),
      details:"QR attendance · " + qrTime(row.checked_in) + " to " + qrTime(ended) + " IST",
      hours:Math.max(0, Number(seconds)) / 3600
    });
  }
  renderActivity([...savedVolunteerActivity, ...completed].sort((a,b) => b.activity_date.localeCompare(a.activity_date)));
  showVolunteerWorkflow("volunteer-qr-list", active, (row, item, add) => {
    const closeAt = Date.parse(row.closes_at);
    add("strong", row.event_title);
    add("p", "Start: " + qrTime(row.checked_in) + " IST");
    add("p", "In progress · closes " + qrTime(row.closes_at) + " IST");
    nextClose = Math.min(nextClose, closeAt);
    const end = document.createElement("button");
    end.type = "button";
    end.textContent = "End Attendance";
    end.addEventListener("click", () => run(end, () => recordVolunteerQr(row.event_id, true)));
    item.append(end);
  });
  if (Number.isFinite(nextClose)) {
    qrCloseTimer = setTimeout(() => renderQrAttendance(rows), Math.min(2147483647, nextClose - now + 100));
  }
}

const attendanceStartDialog = byId("volunteer-attendance-start");
const attendanceStartForm = byId("attendance-start-form");
const attendanceStartError = byId("attendance-start-error");
let pendingAttendanceCode = "";

function openAttendanceStart(raw) {
  pendingAttendanceCode = volunteerQrEventCode(raw);
  stopVolunteerQrCamera();
  qrCameraStatus.textContent = "";
  attendanceStartError.textContent = "";
  attendanceStartDialog.showModal();
}

byId("cancel-attendance-start").addEventListener("click", () => attendanceStartDialog.close());
attendanceStartDialog.addEventListener("cancel", event => {
  if (attendanceStartForm.querySelector("[type=submit]").disabled) event.preventDefault();
});
attendanceStartDialog.addEventListener("close", () => { pendingAttendanceCode = ""; });
attendanceStartForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = attendanceStartForm.querySelector("[type=submit]");
  const cancel = byId("cancel-attendance-start");
  if (submit.disabled || !pendingAttendanceCode) return;
  submit.disabled = cancel.disabled = true;
  attendanceStartError.textContent = "";
  try {
    await recordVolunteerQr(pendingAttendanceCode, false);
    attendanceStartDialog.close();
  } catch (error) {
    attendanceStartError.textContent = error.message;
  } finally {
    submit.disabled = cancel.disabled = false;
  }
});

volunteerQrForm.addEventListener("submit", event => {
  event.preventDefault();
  try { openAttendanceStart(volunteerQrForm.elements.code.value); }
  catch (error) { status(error.message); }
});

qrStartButton.addEventListener("click", async () => {
  const session = ++qrCameraSession;
  qrStartButton.disabled = true;
  qrStopButton.hidden = false;
  qrCameraStatus.textContent = "Opening camera…";
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access requires HTTPS. You can enter the event code manually.");
    let detector;
    if (!window.jsQR && "BarcodeDetector" in window &&
        (await window.BarcodeDetector.getSupportedFormats?.() || []).includes("qr_code")) {
      detector = new window.BarcodeDetector({formats:["qr_code"]});
    }
    if (!detector && !window.jsQR) throw new Error("QR scanning is unavailable here. Enter the event code manually.");
    const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}}, audio:false});
    if (session !== qrCameraSession) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    qrStream = stream;
    qrVideo.srcObject = stream;
    qrExample.hidden = true;
    qrVideo.hidden = false;
    await qrVideo.play();
    if (session !== qrCameraSession) return;
    qrCameraStatus.textContent = "Point the camera at the event QR.";
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", {willReadFrequently:true});
    async function scan() {
      if (session !== qrCameraSession) return;
      try {
        let value;
        if (qrVideo.readyState >= 2 && qrVideo.videoWidth) {
          if (detector) value = (await detector.detect(qrVideo))[0]?.rawValue;
          else {
            canvas.width = Math.min(720, qrVideo.videoWidth);
            canvas.height = Math.round(qrVideo.videoHeight * canvas.width / qrVideo.videoWidth);
            context.drawImage(qrVideo, 0, 0, canvas.width, canvas.height);
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
            value = window.jsQR(pixels.data, canvas.width, canvas.height)?.data;
          }
        }
        if (session !== qrCameraSession) return;
        if (value === qrExampleValue) {
          qrCameraStatus.textContent = "Example QR detected. Scan the QR provided for your event.";
        } else if (value) {
          openAttendanceStart(value);
          return;
        }
        setTimeout(scan, 160);
      } catch (error) {
        if (session === qrCameraSession) stopVolunteerQrCamera();
        qrCameraStatus.textContent = error.message;
      }
    }
    void scan();
  } catch (error) {
    if (session !== qrCameraSession) return;
    stopVolunteerQrCamera();
    qrCameraStatus.textContent = error.message;
  }
});
qrStopButton.addEventListener("click", () => {
  stopVolunteerQrCamera();
  qrCameraStatus.textContent = "";
});
byId("tabs").addEventListener("click", event => {
  if (event.target.closest("button")?.dataset.tab !== "qr-attendance") {
    stopVolunteerQrCamera();
    qrCameraStatus.textContent = "";
  }
});
window.addEventListener("pagehide", stopVolunteerQrCamera);

async function loadDashboard({refresh = false} = {}) {
  const profile = await request("/rest/v1/rpc/volunteer_portal_profile", {});
  if (!profile?.id) throw new Error("Your volunteer registration is awaiting admin approval.");
  if (!refresh) await request("/rest/v1/rpc/volunteer_confirm_portal_email", {});
  const rows = [];
  for (let offset = 0; ; offset += 100) {
    const page = await request("/rest/v1/volunteer_portal_activity?select=id,kind,title,details,activity_date,hours&order=activity_date.desc,id.asc&limit=100&offset=" + offset, undefined, "GET");
    rows.push(...page);
    if (page.length < 100) break;
  }
  try {
    const assignedEvents = await request("/rest/v1/rpc/trust_my_public_event_assignments", {});
    rows.push(...assignedEvents);
    rows.sort((a, b) => b.activity_date.localeCompare(a.activity_date));
  } catch (error) {
    console.warn("Assigned public events could not be loaded.", error);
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
  savedVolunteerActivity = rows;
  renderActivity(savedVolunteerActivity);
  await updateChangeStatus();
  byId("login").hidden = byId("setup").hidden = true;
  byId("dashboard").hidden = byId("logout").hidden = false;
  workflowVolunteerId = profile.id;
  volunteerWorkflowNotices = [];
  renderVolunteerNotifications();
  byId("summary-tasks").textContent = byId("summary-attendance").textContent = "—";
  if (!refresh && initialAttendanceCode) {
    volunteerQrForm.elements.code.value = initialAttendanceCode;
    byId("tabs").querySelector('[data-tab="qr-attendance"]')?.click();
  }
  if (refresh) await loadVolunteerWorkflows();
  else void loadVolunteerWorkflows();
  status("");
  const token = accessToken;
  downloadVolunteerCard.disabled = true;
  currentVolunteerCard = undefined;
  let photo = "";
  if (profile.has_photo) {
    try {
      const file = await driveRequest("volunteer_portal_file");
      if (accessToken !== token) return;
      if (!["image/jpeg", "image/png"].includes(file.mimeType) || !file.base64) throw new Error("Invalid profile photo.");
      photo = "data:" + file.mimeType + ";base64," + file.base64;
    } catch (error) {
      if (accessToken !== token) return;
      status("Profile photo could not be loaded: " + error.message);
    }
  }
  if (accessToken === token) await renderVolunteerCard(profile, joined, photo);
}

function onSubmit(id, handler) {
  byId(id).addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = event.submitter || form.querySelector("button:not([type]), button[type=submit]");
    const errorBox = form.querySelector("[data-auth-error]");
    if (errorBox && !button.disabled) errorBox.textContent = "";
    run(button, async () => {
      try { await handler(form, Object.fromEntries(new FormData(form))); }
      catch (error) {
        if (!errorBox) throw error;
        status("");
        errorBox.textContent = error instanceof TypeError ? "Unable to connect. Check your connection and try again." :
          error instanceof SyntaxError ? "The server returned an unexpected response. Please try again." : error.message;
      }
    }, form.querySelector("[data-login-progress]"));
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
  status("");
  byId("volunteer-login-result").textContent = "Password set successfully. Sign in with your registered email.";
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

const refreshVolunteer = byId("refresh-volunteer");
refreshVolunteer.addEventListener("click", () => {
  if (!accessToken || byId("dashboard").hidden) {
    const activeForm = ["setup", "volunteer-recovery"].map(byId).find(form => !form.hidden);
    if (activeForm) {
      activeForm.reset();
      activeForm.querySelector("[data-auth-error]").textContent = "";
      status("");
    } else location.reload();
    return;
  }
  run(refreshVolunteer, () => loadDashboard({refresh:true}));
});

byId("logout").addEventListener("click", () => {
  const token = accessToken;
  accessToken = "";
  currentVolunteerCard = undefined;
  downloadVolunteerCard.disabled = true;
  request("/auth/v1/logout", undefined, "POST", token).catch(() => {}).finally(() => location.reload());
  byId("dashboard").hidden = byId("logout").hidden = true;
});
