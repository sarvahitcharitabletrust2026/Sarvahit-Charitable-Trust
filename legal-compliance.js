
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const adminPage = Boolean($("legal-admin"));
  const bucket = "trust-legal-documents";
  const categories = ["Trust Registration", "Income Tax Compliance", "Government Registration", "CSR & FCRA", "Internal Legal Records", "Other Documents"];
  const displayFlags = ["home", "listing", "preview", "download", "showNumber"];
  const manager = () => adminPage && portalRole === "admin";
  const legalStatus = $("legal-status");
  const dialog = $("legal-preview");
  const fileView = $("legal-preview-file");
  let records = [];
  let loadedToken;
  let loadingToken;
  let requestId = 0;
  let previewRequest = 0;
  let editing = null;
  let staged = null;
  let saving = false;
  const cacheKey = () => adminPage ? adminAccessToken : "public";
  const bucketUrl = operation => SUPABASE_URL + "/storage/v1/object/" + operation + "/" + bucket;
  const auth = () => adminPage ? adminAccessToken : SUPABASE_ANON_KEY;
  const headers = () => ({ apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + auth() });
  const node = (tag, value, className) => {
    const element = document.createElement(tag);
    if (value != null) element.textContent = value;
    if (className) element.className = className;
    return element;
  };
  function button(label, action, className) {
    const control = node("button", label, className);
    control.type = "button";
    control.addEventListener("click", action);
    return control;
  }
  function listOptions(select, all) {
    select.replaceChildren(...(all ? [new Option("All Categories", "")] : []), ...categories.map(value => new Option(value)));
  }
  function filter(rows, search, category) {
    const query = search.value.trim().toLowerCase();
    return rows.filter(row => (!category.value || row.category === category.value) &&
      [row.name, row.authority, row.category].some(value => String(value).toLowerCase().includes(query)));
  }
  function daysLeft(row) {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const part = type => Number(today.find(item => item.type === type).value);
    return row.expiry ? (Date.parse(row.expiry) - Date.UTC(part("year"), part("month") - 1, part("day"))) / 86400000 : Infinity;
  }
  function renewalStatus(row) {
    if (!row.expiry) return row.validity === "Permanent" ? "Permanent" : "Not applicable";
    const remaining = daysLeft(row);
    return remaining < 0 ? "Expired" : remaining <= parseInt(row.reminder, 10) ? "Expiring Soon" : "Valid";
  }
  async function run(task, status = legalStatus) {
    status.textContent = "";
    try { await task(); }
    catch (error) { status.textContent = error.message || "The legal document operation failed."; }
  }
  async function signedUrl(row, download = false) {
    if (!/^[0-9a-f-]{36}\.(pdf|jpg|jpeg|png)$/.test(row.storage_path || "")) throw new Error("No file has been uploaded.");
    const response = await fetch(bucketUrl("sign") + "/" + row.storage_path, {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 90 })
    });
    if (!response.ok) throw new Error("This document is unavailable or you do not have access.");
    const payload = await response.json();
    if (typeof payload.signedURL !== "string" || !payload.signedURL.startsWith("/object/sign/")) throw new Error("Could not open this document.");
    const url = new URL(SUPABASE_URL + "/storage/v1" + payload.signedURL);
    if (download) url.searchParams.set("download", row.name + "." + row.storage_path.split(".").pop());
    return url.href;
  }
  async function view(row) {
    const request = ++previewRequest;
    $("legal-preview-title").textContent = row.name;
    $("legal-preview-meta").textContent = [row.authority, row.number, row.issue, row.expiry ? "Valid until " + row.expiry : ""].filter(Boolean).join(" · ");
    fileView.textContent = "Loading document…";
    if (!dialog.open) dialog.showModal();
    if (!row.storage_path) {
      fileView.textContent = "No file has been uploaded.";
      return;
    }
    try {
      const url = await signedUrl(row);
      if (request !== previewRequest || !dialog.open) return;
      const pdf = row.storage_path.endsWith(".pdf");
      const frame = node(pdf ? "iframe" : "img");
      frame.src = url;
      if (pdf) frame.title = row.name;
      else frame.alt = row.name;
      fileView.replaceChildren(frame);
    } catch (error) {
      if (request === previewRequest) fileView.textContent = error.message;
    }
  }
  dialog.addEventListener("close", () => {
    previewRequest++;
    fileView.replaceChildren();
  });
  function cards(rows, target) {
    target.replaceChildren(...rows.map(row => {
      const card = node("article", null, "card cert");
      const symbol = node("span", "▤", "symbol");
      symbol.setAttribute("aria-hidden", "true");
      card.append(symbol, node("h3", row.name), node("p", row.authority));
      if (row.number) card.append(node("small", row.number));
      const actions = node("div", null, "legal-actions");
      if (row.preview && row.storage_path) actions.append(button("View Certificate", () => void view(row)));
      if (row.download && row.storage_path) actions.append(button("Download", () => run(async () => {
        const link = node("a");
        link.href = await signedUrl(row, true);
        link.click();
      })));
      card.append(actions);
      return card;
    }));
    if (!rows.length) target.append(node("p", "No documents to display."));
  }
  function renderPublic() {
    cards(records.filter(row => row.home).slice(0, 6), $("homeCards"));
    cards(filter(records.filter(row => row.listing), $("publicSearch"), $("publicCategory")), $("allCards"));
    const menu = $("legal-menu");
    menu.replaceChildren(...records.filter(row => row.home || row.listing).slice(0, 6).map(row => {
      const link = node("a", row.name, "involved-option");
      link.href = "#legal-documents";
      link.addEventListener("click", event => {
        closeMenu();
        if (row.preview && row.storage_path) {
          event.preventDefault();
          void view(row);
        }
      });
      return link;
    }));
    const all = node("a", "All Legal Documents", "involved-option");
    all.href = "#all-legal-documents";
    all.addEventListener("click", openAll);
    menu.append(all);
  }
  function renderAdmin() {
    const editable = manager();
    const visible = filter(records, $("search"), $("category"));
    $("count").textContent = "[" + records.length + "]";
    const counts = [
      ["Total Documents", records.length],
      ["Published", records.filter(row => row.status === "Published").length],
      ["Private / Restricted", records.filter(row => row.access !== "Public").length],
      ["Draft", records.filter(row => row.status === "Draft").length],
      ["Expiring Soon", records.filter(row => renewalStatus(row) === "Expiring Soon").length],
      ["Expired", records.filter(row => renewalStatus(row) === "Expired").length]
    ];
    $("stats").replaceChildren(...counts.map(([label, count]) => {
      const stat = node("div", null, "stat");
      stat.append(node("b", count), node("small", label));
      return stat;
    }));
    $("rows").replaceChildren(...visible.map((row, index) => {
      const tr = node("tr");
      for (const value of [index + 1, row.name, row.category, row.access]) tr.append(node("td", value));
      const badge = node("td");
      badge.append(node("span", row.status, "tag"));
      const actions = node("td");
      actions.className = "legal-actions";
      actions.append(button("View", () => void view(row)));
      if (editable) actions.append(
        button("Edit", () => edit(row)),
        button(row.status === "Published" ? "Unpublish" : "Publish", () => changeStatus(row, row.status === "Published" ? "Draft" : "Published")),
        button("Delete", () => {
          if (confirm("Remove this record from the website and portal? The Drive copy will be retained.")) void changeStatus(row, "Archived");
        }, "danger")
      );
      tr.append(badge, node("td", row.expiry || "—"), actions);
      return tr;
    }));
    $("renewRows").replaceChildren(...[...records].sort((a, b) => daysLeft(a) - daysLeft(b)).map(row => {
      const item = node("div", null, "renew");
      const heading = node("div", null, "row");
      heading.append(node("strong", row.name), node("span", renewalStatus(row), "tag"));
      item.append(heading, node("small", row.expiry || "No expiry recorded"));
      return item;
    }));
    for (const control of $("legal-admin").querySelectorAll("[data-legal-admin]")) control.hidden = !editable;
  }
  async function load(force = true) {
    const token = cacheKey();
    if (!token || loadingToken === token || (!force && loadedToken === token)) return;
    const request = ++requestId;
    loadingToken = token;
    try {
      await run(async () => {
        legalStatus.textContent = "Loading legal documents…";
        const result = await supabaseRequest(adminPage
          ? "trust_legal_documents?select=*&status=neq.Archived&order=order.asc,id.asc"
          : "rpc/list_public_legal_documents", adminPage ? {} : { method: "POST", body: "{}" });
        if (request !== requestId || cacheKey() !== token) return;
        records = result;
        loadedToken = token;
        (adminPage ? renderAdmin : renderPublic)();
        legalStatus.textContent = result.length ? "" : "No legal documents available.";
      });
    } finally {
      if (request === requestId) loadingToken = null;
    }
  }
  function closeMenu() {
    $("legal-menu").hidden = true;
    $("legal-nav-toggle").setAttribute("aria-expanded", "false");
  }
  function openAll() {
    $("all-legal-documents").open = true;
    closeMenu();
  }
  if (!adminPage) {
    listOptions($("publicCategory"), true);
    $("publicSearch").addEventListener("input", renderPublic);
    $("publicCategory").addEventListener("change", renderPublic);
    $("legal-all-link").addEventListener("click", openAll);
    const toggle = $("legal-nav-toggle");
    const menu = $("legal-menu");
    toggle.addEventListener("click", event => {
      if (!menu.hidden) return closeMenu();
      menu.hidden = false;
      const nav = toggle.closest("nav").getBoundingClientRect();
      const rect = toggle.getBoundingClientRect();
      menu.style.left = Math.max(0, Math.min(rect.left - nav.left, nav.width - menu.offsetWidth)) + "px";
      toggle.setAttribute("aria-expanded", "true");
      if (event.detail === 0) menu.querySelector("a")?.focus();
    });
    document.addEventListener("click", event => {
      if (!toggle.contains(event.target) && !menu.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !menu.hidden) {
        closeMenu();
        toggle.focus();
      }
    });
    window.addEventListener("resize", closeMenu);
    toggle.closest(".nav-links").addEventListener("scroll", closeMenu, { passive: true });
    if (location.hash === "#all-legal-documents") openAll();
    renderPublic();
    void load();
    return;
  }
  const form = $("docForm");
  const editor = $("legal-editor");
  const formStatus = $("legal-form-status");
  const fields = form.elements;
  listOptions($("category"), true);
  listOptions($("formCategory"), false);
  window.loadLegalRecords = load;
  $("search").addEventListener("input", renderAdmin);
  $("category").addEventListener("change", renderAdmin);
  $("admin-logout").addEventListener("click", () => {
    requestId++;
    loadingToken = loadedToken = null;
    editing = staged = null;
    records = [];
    dialog.close();
    editor.close();
    renderAdmin();
    legalStatus.textContent = "";
  });
  function syncForm() {
    const fixed = fields.validity.value === "Fixed Validity";
    $("expiryField").hidden = !fixed;
    fields.expiry.required = fixed;
    fields.expiry.min = fields.issue.value;
    $("displaySettings").hidden = fields.access.value !== "Public";
  }
  function edit(row = null) {
    if (!manager() || saving) return;
    editing = row;
    staged = null;
    form.reset();
    for (const field of fields) {
      if (!row || !field.name || field.type === "file") continue;
      if (field.type === "checkbox") field.checked = row[field.name];
      else field.value = row[field.name] ?? "";
    }
    $("formTitle").textContent = row ? "Edit Legal Document" : "Add New Legal Document";
    formStatus.textContent = "";
    syncForm();
    editor.showModal();
  }
  function changeStatus(row, status) {
    if (!manager()) return;
    return run(async () => {
      if (status === "Published" && !row.drive_file_id) throw new Error("Upload a document before publishing.");
      await supabaseRequest("trust_legal_documents?id=eq." + row.id, {
        method: "PATCH", body: JSON.stringify({ status })
      });
      await load();
    });
  }
  form.addEventListener("change", syncForm);
  editor.addEventListener("cancel", event => { if (saving) event.preventDefault(); });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!manager() || saving) return;
    saving = true;
    const controls = [...form.querySelectorAll("button")];
    const values = Object.fromEntries(new FormData(form));
    const file = fields.file.files[0];
    controls.forEach(control => { control.disabled = true; });
    void run(async () => {
      const token = auth();
      const original = editing;
      const row = {
        ...values,
        name: values.name.trim(),
        authority: values.authority.trim(),
        expiry: values.validity === "Fixed Validity" ? values.expiry : null,
        order: Number(values.order),
        status: event.submitter?.value === "Published" ? "Published" : "Draft",
        storage_path: original?.storage_path || null,
        drive_file_id: original?.drive_file_id || null
      };
      delete row.file;
      for (const flag of displayFlags) row[flag] = row.access === "Public" && fields[flag].checked;
      if (!row.name || !row.authority) throw new Error("Enter the document name and issuing authority.");
      if (file) {
        const extension = file.name.split(".").pop().toLowerCase();
        const mime = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" }[extension];
        if (!mime || file.type !== mime || !file.size || file.size > 10485760) throw new Error("Choose a PDF, JPG or PNG file up to 10 MB.");
        if (staged?.file !== file) {
          formStatus.textContent = "Uploading document…";
          const path = crypto.randomUUID() + "." + extension;
          const result = await fetch(SUPABASE_URL + "/storage/v1/object/" + bucket + "/" + path, {
            method: "POST", headers: { ...headers(), "Content-Type": mime }, body: file
          });
          if (!result.ok) throw new Error("File upload failed. Verify the legal documents storage setup.");
          staged = { file, path };
        }
        row.storage_path = staged.path;
        row.drive_file_id = null;
      }
      if (row.storage_path && (!row.drive_file_id || row.category !== original?.category || row.name !== original?.name)) {
        formStatus.textContent = "Saving the Drive copy…";
        const result = await sendFinanceDriveUpload({
          type: "legal_document_backup", documentName: row.name, category: row.category, storagePath: row.storage_path, accessToken: token
        });
        row.drive_file_id = result.driveFileId;
        if (!row.drive_file_id) throw new Error("Drive did not confirm the document copy.");
      }
      if (row.status === "Published" && !row.drive_file_id) throw new Error("Choose a document before publishing.");
      if (auth() !== token) return;
      await supabaseRequest("trust_legal_documents" + (original ? "?id=eq." + original.id : ""), {
        method: original ? "PATCH" : "POST", body: JSON.stringify(row)
      });
      editor.close();
      await load();
    }, formStatus).finally(() => {
      controls.forEach(control => { control.disabled = false; });
      saving = false;
    });
  });
  window.legalEdit = edit;
  window.legalToggle = syncForm;
  window.legalExport = () => {
    if (!manager()) return;
    const quote = value => '"' + String(value ?? "").replace(/^[\s]*[=+\-@]/, match => "'" + match).replace(/"/g, '""') + '"';
    const csv = ["Name,Category,Access,Status,Expiry", ...records.map(row => [row.name, row.category, row.access, row.status, row.expiry].map(quote).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = node("a");
    link.href = url;
    link.download = "legal-records.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
})();

