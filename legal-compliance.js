
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const adminPage = Boolean($("legal-admin"));
  const bucket = "trust-legal-documents";
  const catalog = new Map(Object.entries({
    "Trust Registration & Legal Identity": [
      ["Trust Registration Certificate", "Public"],
      ["Public Trust Registration (PTR) Certificate", "Public"],
      ["Trust Deed", "Private"],
      ["Supplementary Trust Deed", "Private"],
      ["Trust Amendment Documents", "Private"],
      ["Schedule I – Public Trust Register Extract", "Restricted"],
      ["Charity Commissioner Change Report", "Restricted"],
      ["Charity Commissioner Approval Order", "Restricted"],
    ],
    "Income Tax Registration & Compliance": [
      ["Trust PAN Card", "Private"],
      ["TAN Registration Certificate", "Private"],
      ["12A Registration Certificate (Old)", "Public"],
      ["12AA Registration Certificate (Old)", "Public"],
      ["12AB Registration Certificate", "Public"],
      ["80G Approval Certificate", "Public"],
      ["Form 10AC – Registration / Approval Order", "Public"],
      ["Form 10AD – Registration / Approval Order", "Public"],
      ["Income Tax Exemption Orders", "Restricted"],
    ],
    "Government Registration & Recognition": [
      ["NGO DARPAN Registration", "Public"],
      ["Government Recognition Certificate", "Public"],
      ["Government Empanelment Certificate", "Public"],
      ["State Government Approval Certificate", "Public"],
      ["Government Grant Sanction Letter", "Restricted"],
      ["Government Authorization Letter", "Restricted"],
    ],
    "CSR Registration & Corporate Compliance": [
      ["CSR-1 Registration Certificate / Acknowledgement", "Public"],
      ["CSR Registration Number", "Public"],
      ["Corporate Partnership Agreement", "Restricted"],
      ["CSR Funding Agreement", "Private"],
      ["Corporate Memorandum of Understanding (MoU)", "Restricted"],
      ["CSR Project Approval Letter", "Restricted"],
    ],
    "FCRA & Foreign Contribution Compliance": [
      ["FCRA Registration Certificate", "Public"],
      ["FCRA Prior Permission Approval", "Public"],
      ["FCRA Renewal Certificate", "Public"],
      ["FCRA Registration Amendment", "Restricted"],
      ["FCRA Bank Account Approval Documents", "Private"],
      ["Foreign Contribution Authorization", "Restricted"],
    ],
    "GST & Other Tax Registrations": [
      ["GST Registration Certificate", "Restricted"],
      ["PTEC Registration Certificate", "Restricted"],
      ["PTRC Registration Certificate", "Restricted"],
      ["Tax Registration Amendment Documents", "Private"],
      ["GST Cancellation / Revocation Order", "Restricted"],
    ],
    "Government Licenses & Operational Permits": [
      ["Shop & Establishment Registration", "Restricted"],
      ["FSSAI Registration / Food License", "Public"],
      ["Municipal Corporation License", "Restricted"],
      ["Fire Safety Certificate / NOC", "Public"],
      ["Health Department Approval", "Public"],
      ["Local Authority Permission", "Restricted"],
      ["Building Safety Certificate", "Restricted"],
      ["Other Operational Licenses", "Restricted"],
    ],
    "Trustee & Governance Documents": [
      ["Founder Appointment Documents", "Private"],
      ["Trustee Appointment Letter", "Private"],
      ["Trustee Resignation Letter", "Private"],
      ["Trustee Authorization Letter", "Private"],
      ["Board Meeting Resolutions", "Private"],
      ["Meeting Minutes", "Private"],
      ["Trust Rules & Regulations", "Restricted"],
      ["Trustee Identity Documents", "Private"],
      ["Power of Attorney", "Private"],
      ["Code of Conduct", "Restricted"],
    ],
    "Banking & Financial Authorization": [
      ["Bank Account Opening Documents", "Private"],
      ["Bank Account Verification Letter", "Private"],
      ["Cancelled Cheque", "Private"],
      ["Bank Authorization Resolution", "Private"],
      ["Authorized Signatory Documents", "Private"],
      ["Bank KYC Documents", "Private"],
    ],
    "Awards, Accreditation & Recognition": [
      ["ISO Certification", "Public"],
      ["NGO Accreditation Certificate", "Public"],
      ["Government Appreciation Certificate", "Public"],
      ["Social Service Award", "Public"],
      ["Achievement Certificate", "Public"],
      ["Institutional Recognition Certificate", "Public"],
      ["Quality Certification", "Public"],
    ],
    "Other Legal Documents": [
      ["Legal Agreements", "Private"],
      ["Affidavits", "Private"],
      ["Indemnity Bond", "Private"],
      ["Property Ownership Documents", "Private"],
      ["Rent / Lease Agreement", "Private"],
      ["Insurance Policy Documents", "Private"],
      ["Legal Notices", "Private"],
      ["Other Supporting Documents", "Restricted"],
    ],
  }));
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
    if (adminPage) control.dataset.portalAction = label.toLowerCase();
    control.type = "button";
    control.addEventListener("click", action);
    return control;
  }
  function listOptions(select, all) {
    const selected = select.value;
    const options = new Set([...catalog.keys(), ...categories, ...records.map(row => row.category)]);
    if (all && selected) options.add(selected);
    select.replaceChildren(...(all ? [new Option("All Categories", "")] : []), ...Array.from(options, value => new Option(value)));
    select.value = selected;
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
    catch (error) { status.textContent = error.message || "The legal document operation failed."; return false; }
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
  async function view(row, sample = false) {
    const request = ++previewRequest;
    const sampleLabel = $("legal-preview-sample");
    if (sampleLabel) sampleLabel.hidden = !sample;
    $("legal-preview-title").textContent = row.name;
    $("legal-preview-meta").textContent = [row.authority, row.number, row.issue, row.expiry ? "Valid until " + row.expiry : ""].filter(Boolean).join(" · ");
    fileView.textContent = "Loading document…";
    if (!dialog.open) dialog.showModal();
    if (sample) {
      fileView.textContent = "The public certificate preview is unavailable.";
      return;
    }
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
    target.replaceChildren(...rows.map((row, index) => {
      const card = node("article", null, "card cert");
      const symbol = node("span", ["\u2713", "\u2667", "\u25a4"][index % 3], "symbol");
      symbol.setAttribute("aria-hidden", "true");
      card.append(symbol, node("h3", row.name), node("p", row.authority));
      if (row.number) card.append(node("small", row.number));
      const actions = node("div", null, "legal-actions");
      if (row.preview && row.storage_path) actions.append(button("View Certificate", () => void view(row), "legal-cert-view"));
      if (row.download && row.storage_path) actions.append(button("Download", () => run(async () => {
        const link = node("a");
        link.href = await signedUrl(row, true);
        link.click();
      }), "legal-cert-download"));
      card.append(actions);
      return card;
    }));
    if (!rows.length) target.append(node("p", "No documents to display."));
  }
  const requiredDocuments = [
    "Trust Registration Certificate", "12AB Registration", "80G Approval",
    "NGO DARPAN", "CSR-1 Registration", "Other Certifications"
  ];
  const publicMenuAliases = new Map([
    ["12AB Registration", "12AB Registration Certificate"],
    ["80G Approval", "80G Approval Certificate"],
    ["NGO DARPAN", "NGO DARPAN Registration"],
    ["CSR-1 Registration", "CSR-1 Registration Certificate / Acknowledgement"]
  ]);
  function renderPublic() {
    const category = $("publicCategory");
    const selected = category.value;
    const listing = records.filter(row => row.listing || row.home);
    const publicCategories = new Set(listing.map(row => row.category).filter(Boolean));
    category.replaceChildren(new Option("All Categories", ""),
      ...Array.from(publicCategories, value => new Option(value)));
    category.value = publicCategories.has(selected) ? selected : "";
    cards(filter(listing, $("publicSearch"), category), $("allCards"));
    const items = [];
    for (const label of requiredDocuments) {
      const names = [label, publicMenuAliases.get(label)].filter(Boolean).map(name => name.toLowerCase());
      const matches = listing.filter(row => row.home && names.includes(row.name.toLowerCase()));
      if (!matches.length) continue;
      const certificate = matches.find(row => row.preview && row.storage_path);
      const link = node("a", label, "involved-option");
      link.href = certificate ? "#legal-preview" : "#all-legal-documents";
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", event => {
        event.preventDefault();
        if (certificate) {
          closeMenu();
          void view(certificate);
        } else openAll(matches[0].category);
      });
      items.push(link);
    }
    const all = node("a", "All Documents", "involved-option");
    all.href = "#all-legal-documents";
    all.setAttribute("aria-haspopup", "dialog");
    all.addEventListener("click", event => {
      event.preventDefault();
      openAll();
    });
    $("legal-menu").replaceChildren(...items, all);
  }
  function renderAdmin() {
    listOptions($("category"), true);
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
      tr.dataset.portalRecord = row.id;
      for (const value of [index + 1, row.name, row.category, row.access]) tr.append(node("td", value));
      const badge = node("td");
      badge.append(node("span", row.status, "tag legal-" + row.status.toLowerCase()));
      const actions = node("td");
      actions.className = "legal-actions";
      actions.append(button("View", () => void view(row), "legal-view"));
      if (editable) actions.append(
        button("Edit", () => edit(row), "legal-edit"),
        button(row.status === "Published" ? "Unpublish" : "Publish", event => changeStatus(event.currentTarget, row, row.status === "Published" ? "Draft" : "Published"), row.status === "Published" ? "legal-unpublish" : "legal-published"),
        button("Delete", event => {
          if (confirm("Delete this legal document and move its Drive copy to Trash?")) void runAdminAction(event.currentTarget, async () => {
            const removed = await deleteEntryWithDrive("legal", row.id);
            await load();
            return removed;
          }, "Legal document deleted successfully.");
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
      return await run(async () => {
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
  function openAll(category = "") {
    $("publicSearch").value = "";
    $("publicCategory").value = category;
    closeMenu();
    renderPublic();
    const list = $("all-legal-documents");
    if (!list.open) list.showModal();
    $("publicSearch").focus();
  }
  if (!adminPage) {
    listOptions($("publicCategory"), true);
    $("publicSearch").addEventListener("input", renderPublic);
    $("publicCategory").addEventListener("change", renderPublic);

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
  const saveSuccess = $("legal-save-success");
  let successTimer;
  const fields = form.elements;
  listOptions($("category"), true);
  const addOption = "__add__";
  const catalogKey = "sarvahit-legal-document-custom-v1";
  const additions = new Map();
  const catalogEditor = $("legal-catalog-editor");
  const catalogForm = $("legal-catalog-form");
  const catalogFields = catalogForm.elements;
  let addKind;
  let selectedCategory = "";
  let selectedName = "";
  try {
    for (const [category, names] of JSON.parse(localStorage.getItem(catalogKey) || "[]")) {
      additions.set(category, names);
    }
  } catch { /* Existing options remain available when browser storage is unavailable. */ }

  function fillCategory(value) {
    const options = new Set([...catalog.keys(), ...additions.keys()]);
    if (value) options.add(value);
    fields.category.replaceChildren(new Option("Select Document Category", ""),
      ...Array.from(options, option => new Option(option)),
      new Option("+ Add Document Category", addOption));
    fields.category.value = value;
    selectedCategory = value;
  }

  function documentOptions(category) {
    return new Map([...(catalog.get(category) || []), ...(additions.get(category) || [])]);
  }

  function fillNames(value) {
    const options = documentOptions(selectedCategory);
    if (value && !options.has(value)) options.set(value, "Private");
    fields.name.replaceChildren(new Option("Select Document Name", ""),
      ...Array.from(options.keys(), option => new Option(option)),
      new Option("+ Add Document Name", addOption));
    fields.name.disabled = !selectedCategory;
    fields.name.value = value;
    selectedName = value;
  }

  function openCatalogEditor(kind) {
    addKind = kind;
    const addingCategory = kind === "category";
    $("legal-catalog-title").textContent = addingCategory ? "Add Document Category" : "Add Document Name";
    $("legal-catalog-access").hidden = addingCategory;
    $("legal-catalog-status").textContent = "";
    catalogForm.reset();
    catalogEditor.showModal();
  }

  fields.category.addEventListener("change", () => {
    if (fields.category.value === addOption) {
      fields.category.value = selectedCategory;
      openCatalogEditor("category");
      return;
    }
    selectedCategory = fields.category.value;
    fillNames("");
    fields.access.value = "Private";
  });
  fields.name.addEventListener("change", () => {
    if (fields.name.value === addOption) {
      fields.name.value = selectedName;
      openCatalogEditor("name");
      return;
    }
    selectedName = fields.name.value;
    fields.access.value = documentOptions(selectedCategory).get(selectedName) || "Private";
  });
  function saveCatalog() {
    try { localStorage.setItem(catalogKey, JSON.stringify([...additions])); }
    catch { formStatus.textContent = "Custom choices are available for this session."; }
  }

  $("legal-catalog-close").addEventListener("click", () => catalogEditor.close());
  $("delete-legal-category").addEventListener("click", () => {
    if (!manager() || saving || !additions.has(selectedCategory) || catalog.has(selectedCategory)) return;
    if (!confirm("Remove this custom category and its custom names from the dropdowns? Saved legal records will be kept.")) return;
    additions.delete(selectedCategory);
    fillCategory("");
    fillNames("");
    fields.access.value = "Private";
    saveCatalog();
    syncForm();
    fields.category.focus();
  });
  $("delete-legal-name").addEventListener("click", () => {
    const names = additions.get(selectedCategory) || [];
    if (!manager() || saving || !names.some(([name]) => name === selectedName)) return;
    if (!confirm("Remove this custom document name from the dropdown? Saved legal records will be kept.")) return;
    additions.set(selectedCategory, names.filter(([name]) => name !== selectedName));
    fillNames("");
    fields.access.value = "Private";
    saveCatalog();
    syncForm();
    fields.name.focus();
  });
  catalogForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!manager()) return;
    const label = catalogFields.label.value.trim();
    const addingCategory = addKind === "category";
    const existing = addingCategory ? Array.from(fields.category.options, option => option.value) : [...documentOptions(selectedCategory).keys()];
    if (!label || label.length > 140 || label === addOption || /[\u0000-\u001f]/.test(label) || existing.some(value => value.toLowerCase() === label.toLowerCase())) {
      $("legal-catalog-status").textContent = "Enter a unique name of up to 140 characters.";
      return;
    }
    if (addingCategory) {
      additions.set(label, []);
      fillCategory(label);
      fillNames("");
      fields.access.value = "Private";
    } else {
      additions.set(selectedCategory, [...(additions.get(selectedCategory) || []), [label, catalogFields.access.value]]);
      fillNames(label);
      fields.access.value = catalogFields.access.value;
    }
    saveCatalog();
    syncForm();
    catalogEditor.close();
  });
  window.loadLegalRecords = load;
  $("search").addEventListener("input", renderAdmin);
  $("category").addEventListener("change", renderAdmin);
  $("admin-logout").addEventListener("click", () => {
    requestId++;
    loadingToken = loadedToken = null;
    editing = staged = null;
    records = [];
    dialog.close();
    clearTimeout(successTimer);
    saveSuccess.textContent = "";
    catalogEditor.close();
    editor.close();
    renderAdmin();
    legalStatus.textContent = "";
  });
  function syncForm() {
    const fixed = fields.validity.value === "Fixed Validity";
    $("expiryField").hidden = !fixed;
    $("legal-renewal-reminder").hidden = !fixed;
    $("delete-legal-category").hidden = !additions.has(selectedCategory) || catalog.has(selectedCategory);
    $("delete-legal-name").hidden = !(additions.get(selectedCategory) || []).some(([name]) => name === selectedName);
    fields.expiry.required = fixed;
    fields.expiry.min = fields.issue.value;
    $("displaySettings").hidden = fields.access.value !== "Public";
  }
  function restoreForm(row) {
    staged = null;
    fillCategory(row?.category || "");
    fillNames(row?.name || "");
    for (const field of fields) {
      if (!row || !field.name || field.type === "file") continue;
      if (field.type === "checkbox") field.checked = row[field.name];
      else field.value = row[field.name] ?? "";
    }
    $("formTitle").textContent = row ? "Edit Legal Document" : "Add New Legal Document";
    formStatus.textContent = "";
    syncForm();
  }
  function edit(row = null) {
    if (!manager() || saving) return;
    editing = row;
    form.reset();
    restoreForm(row);
    editor.showModal();
  }
  function changeStatus(button, row, status) {
    if (!manager()) return;
    return runAdminAction(button, async () => {
      if (status === "Published" && !row.drive_file_id) throw new Error("Upload a document before publishing.");
      await supabaseRequest("trust_legal_documents?id=eq." + row.id, {
        method: "PATCH", body: JSON.stringify({ status })
      });
      await load();
    }, status === "Published" ? "Document published successfully." : status === "Archived" ? "Document archived successfully." : "Document unpublished successfully.");
  }
  form.addEventListener("change", syncForm);
  form.addEventListener("reset", event => {
    if (saving) {
      event.preventDefault();
      return;
    }
    queueMicrotask(() => restoreForm(editing));
  });
  $("legal-editor-close").addEventListener("click", () => editor.close());
  editor.addEventListener("cancel", event => { if (saving) event.preventDefault(); });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!manager() || saving) return;
    saving = true;
    const submitter = event.submitter || form.querySelector('button[value="Draft"]');
    const publish = submitter.value === "Published";
    const buttonContent = [...submitter.childNodes];
    const spinner = node("span", null, "button-spinner");
    spinner.setAttribute("aria-hidden", "true");
    submitter.replaceChildren(spinner, node("span", "Processing..."));
    submitter.classList.add("legal-submit-processing");
    clearTimeout(successTimer);
    saveSuccess.textContent = "";
    const controls = [...editor.querySelectorAll("button")];
    const values = Object.fromEntries(new FormData(form));
    const file = fields.file.files[0];
    controls.forEach(control => { control.disabled = true; });
    void run(async () => {
      formStatus.textContent = "Processing…";
      const token = auth();
      const original = editing;
      const row = {
        ...values,
        name: values.name.trim(),
        authority: values.authority.trim(),
        expiry: values.validity === "Fixed Validity" ? values.expiry : null,
        order: Number(values.order),
        status: publish ? "Published" : "Draft",
        storage_path: original?.storage_path || null,
        drive_file_id: original?.drive_file_id || null
      };
      delete row.file;
      for (const flag of displayFlags) row[flag] = row.access === "Public" && fields[flag].checked;
      if (!row.category || row.category === addOption || !row.name || row.name === addOption || !row.authority) throw new Error("Enter the document name and issuing authority.");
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
      formStatus.textContent = publish ? "Publishing document…" : "Saving draft…";
      await supabaseRequest("trust_legal_documents" + (original ? "?id=eq." + original.id : ""), {
        method: original ? "PATCH" : "POST", body: JSON.stringify(row)
      });
      if (auth() !== token) return;
      await load();
      if (auth() !== token) return;
      editor.close();
      saveSuccess.textContent = publish ? "Document published successfully." : "Draft saved successfully.";
      showAdminSuccess(saveSuccess.textContent);
      successTimer = setTimeout(() => { saveSuccess.textContent = ""; }, 6000);
    }, formStatus).finally(() => {
      submitter.replaceChildren(...buttonContent);
      submitter.classList.remove("legal-submit-processing");
      controls.forEach(control => { control.disabled = false; });
      saving = false;
    });
  });
  window.legalEdit = edit;
  window.legalToggle = syncForm;
  window.legalExport = button => {
    if (!manager()) return;
    void runAdminAction(button, async () => {
      if (!window.XLSX) throw new Error("Excel export is unavailable. Reload the admin page and try again.");
      if (!records.length) throw new Error("No legal records to export.");
      const rows = records.map((row, index) => ({
        "Sr.No": index + 1,
        Document: row.name,
        Category: row.category,
        Access: row.access,
        Status: row.status,
        "Valid until": row.expiry || ""
      }));
      writeStyledReport(rows, "Legal Records", "Sarvahit-Legal-Records.xlsx");
    });
  };
})();
