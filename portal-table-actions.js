(() => {
  if (!HTMLElement.prototype.showPopover) return;
  let nextId = 0;

  function installTableActions(table) {
    const headings = table.tHead?.rows[table.tHead.rows.length - 1];
    if (!headings) return;
    for (const [index, heading] of Array.from(headings.cells).entries()) {
      if (!/\bactions?\b/i.test(heading.textContent)) continue;
      for (const body of table.tBodies) for (const row of body.rows) {
        const cell = row.cells[index];
        if (!cell || cell.colSpan !== 1 || cell.classList.contains("portal-action-cell")) continue;
        if (!cell.querySelector("button, a[href]")) continue;

        const menu = document.createElement("div");
        menu.id = "portal-row-actions-" + ++nextId;
        menu.className = "portal-row-action-list";
        menu.setAttribute("popover", "auto");
        menu.setAttribute("role", "group");
        menu.setAttribute("aria-label", "Row actions");
        menu.append(...cell.childNodes);

        const trigger = document.createElement("button");
        trigger.className = "btn btn-light portal-action-trigger";
        trigger.type = "button";
        trigger.textContent = "Actions ▾";
        trigger.setAttribute("popovertarget", menu.id);
        menu.addEventListener("toggle", () => {
          if (!menu.matches(":popover-open")) return;
          const anchor = trigger.getBoundingClientRect();
          const bounds = menu.getBoundingClientRect();
          menu.style.left = Math.max(8, Math.min(anchor.right - bounds.width, document.documentElement.clientWidth - bounds.width - 8)) + "px";
          const below = anchor.bottom + 4;
          menu.style.top = (below + bounds.height <= window.innerHeight - 8
            ? below : Math.max(8, anchor.top - bounds.height - 4)) + "px";
        });
        menu.addEventListener("click", event => {
          if (!event.target.closest("button, a[href]")) return;
          queueMicrotask(() => {
            if (menu.matches(":popover-open")) menu.hidePopover();
          });
        });
        cell.classList.add("portal-action-cell");
        heading.classList.add("portal-action-heading");
        cell.append(trigger, menu);
      }
    }
  }

  document.querySelectorAll("table").forEach(installTableActions);
  new MutationObserver(changes => {
    const tables = new Set();
    for (const change of changes) {
      if (change.target.closest?.(".portal-action-cell")) continue;
      const table = change.target.closest?.("table");
      if (table) tables.add(table);
      for (const node of change.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches("table")) tables.add(node);
        node.querySelectorAll("table").forEach(item => tables.add(item));
      }
    }
    tables.forEach(installTableActions);
  }).observe(document.body, {childList:true, subtree:true});
})();
