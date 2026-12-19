if (window.parent !== window) {
  try {
    if (window.parent.document.body.classList.contains("admin-page")) {
      document.body.classList.add("admin-page", "admin-embedded-page");
    }
  } catch {}
}

function syncRefreshIcon(button) {
  const name = button.textContent.trim();
  const isRefresh = /^refresh(?:\s+[^.…]+)?$/i.test(name);
  button.classList.toggle("portal-refresh-icon", isRefresh);
  if (isRefresh) button.setAttribute("data-portal-refresh-control", "");
  if (isRefresh && !button.hasAttribute("aria-label")) {
    button.setAttribute("aria-label", name);
    button.title = name;
  }
}

document.querySelectorAll("button").forEach(syncRefreshIcon);
new MutationObserver(changes => {
  const buttons = new Set();
  for (const change of changes) {
    const touched = (change.target.nodeType === 1 ? change.target : change.target.parentElement)?.closest("button");
    if (touched) buttons.add(touched);
    for (const node of change.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.matches("button")) buttons.add(node);
      node.querySelectorAll("button").forEach(button => buttons.add(button));
    }
  }
  buttons.forEach(syncRefreshIcon);
}).observe(document.body, {childList:true, subtree:true, characterData:true});
