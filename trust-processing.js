(() => {
  let count = 0;
  let dialog;
  window.beginTrustProcessing = () => {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "trust-processing-dialog";
      dialog.setAttribute("aria-label", "Processing");
      dialog.addEventListener("cancel", event => event.preventDefault());
      const spinner = document.createElement("span");
      spinner.className = "trust-processing-spinner";
      spinner.setAttribute("aria-hidden", "true");
      const text = document.createElement("span");
      text.setAttribute("role", "status");
      text.textContent = "Processing…";
      dialog.append(spinner, text);
      document.body.append(dialog);
    }
    if (++count === 1) dialog.showModal();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--count === 0) dialog.close();
    };
  };
})();
