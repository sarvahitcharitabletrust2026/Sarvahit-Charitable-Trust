function createPortalNotifications(portal) {
  const bell = document.querySelector(".portal-notification-toggle");
  const badge = bell.querySelector("span");
  const dialog = document.createElement("dialog");
  dialog.id = "portal-notifications";
  dialog.className = "portal-notifications";
  dialog.setAttribute("aria-labelledby", "portal-notifications-title");
  dialog.innerHTML = '<div class="portal-notifications-header"><h2 id="portal-notifications-title">Notifications</h2>' +
    '<form method="dialog"><button class="btn btn-light" aria-label="Close notifications">&times;</button></form></div>' +
    '<div class="portal-notification-list"></div>';
  document.body.append(dialog);
  bell.setAttribute("aria-controls", dialog.id);
  bell.addEventListener("click", () => dialog.showModal());
  const list = dialog.querySelector(".portal-notification-list");
  let accountKey;
  let read = new Set();
  let currentItems = [];

  function updateBadge(items) {
    const unread = items.filter(item => !read.has(item.id)).length;
    badge.hidden = portal !== "donor" && !unread;
    badge.textContent = unread > 99 ? "99+" : unread;
    bell.setAttribute("aria-label", "Notifications, " + unread + " unread");
  }

  function update(items) {
    currentItems = items;
    updateBadge(items);
    list.replaceChildren();
    for (const item of items.filter(item => !read.has(item.id))) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "portal-notification-row is-unread";
      const title = document.createElement("strong");
      title.textContent = item.title;
      const detail = document.createElement("span");
      detail.textContent = item.detail || "";
      row.append(title, detail);
      row.addEventListener("click", () => {
        if (!item.open) return;
        const openedAccount = accountKey;
        dialog.close();
        item.open(() => {
          if (accountKey !== openedAccount || read.has(item.id)) return;
          read.add(item.id);
          try { localStorage.setItem(accountKey, JSON.stringify([...read])); } catch {}
          update(currentItems);
        });
      });
      list.append(row);
    }
    if (!list.children.length) list.textContent = "No new notifications.";
  }

  return (account, items) => {
    const key = "trust-notifications:" + portal + ":" + account;
    if (key !== accountKey) {
      accountKey = key;
      read = new Set();
      try { read = new Set(JSON.parse(localStorage.getItem(key) || "[]").map(id => id.replace(/^((?:task|support):[^:]+):.*$/, "$1"))); } catch {}
    }
    update(Array.from(new Map(items.map(item => [item.id, item])).values()));
  };
}

function focusPortalRecord(panel, recordId, acknowledge) {
  if (!panel) return false;
  const row = [...panel.querySelectorAll("[data-portal-record]")].find(item => item.dataset.portalRecord === String(recordId));
  if (row && acknowledge) highlightPortalNotification(row, acknowledge);
  const target = row || panel;
  target.tabIndex = -1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"nearest"});
  return Boolean(row);
}

const portalNotificationTargets = new WeakMap();
function highlightPortalNotification(target, acknowledge) {
  if (!portalNotificationTargets.has(target)) {
    const callbacks = new Set();
    portalNotificationTargets.set(target, callbacks);
    target.classList.add("portal-notification-target");
    target.addEventListener("click", () => {
      target.classList.remove("portal-notification-target");
      portalNotificationTargets.delete(target);
      for (const callback of callbacks) callback();
    }, {once:true, capture:true});
  }
  portalNotificationTargets.get(target).add(acknowledge);
}
