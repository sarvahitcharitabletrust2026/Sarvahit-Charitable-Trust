(() => {
  let nextMenuId = 0;

  function attachFloatingActions(cell, menu) {
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "btn btn-light portal-action-trigger";
    trigger.textContent = "Actions";
    menu.id = "admin-row-actions-" + ++nextMenuId;
    menu.classList.add("portal-row-action-floating");
    menu.setAttribute("popover", "auto");
    trigger.setAttribute("popovertarget", menu.id);
    menu.addEventListener("toggle", () => {
      if (!menu.matches(":popover-open")) return;
      const anchor = trigger.getBoundingClientRect();
      const bounds = menu.getBoundingClientRect();
      const below = anchor.bottom + 5;
      menu.style.left = Math.max(8, Math.min(anchor.right - bounds.width, document.documentElement.clientWidth - bounds.width - 8)) + "px";
      menu.style.top = (below + bounds.height <= window.innerHeight - 8
        ? below : Math.max(8, anchor.top - bounds.height - 5)) + "px";
    });
    menu.addEventListener("click", event => {
      if (!event.target.closest("button, a[href]")) return;
      queueMicrotask(() => { if (menu.matches(":popover-open")) menu.hidePopover(); });
    });
    cell.append(trigger, menu);
  }

  function installActions(cell) {
    if (cell.classList.contains("portal-action-cell") ||
        !cell.querySelector("button:not(.volunteer-record-preview), a[href]")) return false;
    const dropdown = document.createElement("details");
    dropdown.className = "portal-row-action-dropdown";
    dropdown.name = "portal-table-actions";
    const menu = document.createElement("div");
    menu.className = "portal-row-action-list";
    menu.setAttribute("role", "group");
    menu.setAttribute("aria-label", "Row actions");
    menu.append(...cell.childNodes);
    for (const control of menu.querySelectorAll("button, a[href]")) {
      const label = control.textContent.trim();
      if (/^(delete|remove|reject)/i.test(label)) control.dataset.actionTone = "danger";
      else if (/^(disable|close|cancel|archive)/i.test(label)) control.dataset.actionTone = "warning";
      else if (/^(resend|send|verify)/i.test(label)) control.dataset.actionTone = "attention";
      else if (/^(edit|rename)/i.test(label)) control.dataset.actionTone = "edit";
      else if (/^(download|view|open|preview|history)/i.test(label)) control.dataset.actionTone = "info";
    }
    cell.classList.add("portal-action-cell");
    if (HTMLElement.prototype.showPopover) {
      attachFloatingActions(cell, menu);
      return true;
    }

    const trigger = document.createElement("summary");
    trigger.className = "btn btn-light portal-action-trigger";
    trigger.textContent = "Actions";
    menu.addEventListener("click", event => {
      if (!event.target.closest("button, a[href]")) return;
      queueMicrotask(() => { dropdown.open = false; });
    });
    dropdown.append(trigger, menu);
    cell.append(dropdown);
    return true;
  }

  function installTableActions(table) {
    const headings = table.tHead?.rows[table.tHead.rows.length - 1];
    if (!headings) return;
    for (const [index, heading] of Array.from(headings.cells).entries()) {
      if (!/\bactions?\b/i.test(heading.textContent)) continue;
      for (const body of table.tBodies) for (const row of body.rows) {
        const cell = row.cells[index];
        if (cell?.colSpan === 1 && installActions(cell)) heading.classList.add("portal-action-heading");
      }
    }
  }

  document.querySelectorAll("table").forEach(installTableActions);
  document.querySelectorAll(".financial-doc-actions").forEach(installActions);
  window.addEventListener("scroll", event => {
    const source = event.target;
    if (source instanceof Element && source.closest(".portal-row-action-list")) return;
    if (HTMLElement.prototype.showPopover) {
      for (const menu of document.querySelectorAll(".portal-row-action-floating:popover-open")) {
        menu.hidePopover();
      }
    }
    for (const dropdown of document.querySelectorAll(".portal-row-action-dropdown[open]")) {
      dropdown.open = false;
    }
  }, {capture:true, passive:true});
  new MutationObserver(changes => {
    const tables = new Set();
    const groups = new Set();
    for (const change of changes) {
      if (change.target.closest?.(".portal-action-cell")) continue;
      const table = change.target.closest?.("table");
      if (table) tables.add(table);
      const group = change.target.closest?.(".financial-doc-actions");
      if (group) groups.add(group);
      for (const node of change.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches("table")) tables.add(node);
        if (node.matches(".financial-doc-actions")) groups.add(node);
        node.querySelectorAll("table").forEach(item => tables.add(item));
        node.querySelectorAll(".financial-doc-actions").forEach(item => groups.add(item));
      }
    }
    tables.forEach(installTableActions);
    groups.forEach(installActions);
  }).observe(document.body, {childList:true, subtree:true});
})();
