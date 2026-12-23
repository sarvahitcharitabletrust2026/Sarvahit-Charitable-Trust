(() => {
  const controls = new Map();
  const pad = value => String(value).padStart(2, "0");
  const icon = path => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS(svg.namespaceURI, "path");
    shape.setAttribute("d", path);
    svg.append(shape);
    return svg;
  };

  function attach(input) {
    const group = document.createElement("span");
    group.className = "trust-date-time";
    const label = input.closest("label")?.textContent.trim() || "Date and time";
    const datePart = document.createElement("span");
    datePart.className = "trust-date-part";
    const date = document.createElement("input");
    date.type = "text";
    date.placeholder = "DD/MM/YYYY";
    date.inputMode = "numeric";
    date.maxLength = 10;
    date.required = input.required;
    date.setAttribute("aria-label", label + " date (DD/MM/YYYY)");

    const calendarControl = document.createElement("span");
    calendarControl.className = "trust-calendar-control";
    const calendar = document.createElement("input");
    calendar.type = "date";
    calendar.setAttribute("aria-label", "Open calendar for " + label);
    calendarControl.append(icon("M4 5h16v15H4z M4 9h16 M8 3v4 M16 3v4"), calendar);
    datePart.append(date, calendarControl);

    const timePart = document.createElement("span");
    timePart.className = "trust-time-part";
    const select = (suffix, values) => {
      const field = document.createElement("select");
      field.setAttribute("aria-label", label + " " + suffix);
      for (const value of values) field.add(new Option(value, value));
      return field;
    };
    const hour = select("hour", Array.from({length:12}, (_, i) => pad(i + 1)));
    const minute = select("minute", ["00", "15", "30", "45"]);
    const period = select("AM or PM", ["AM", "PM"]);
    const minuteSeparator = document.createElement("span");
    minuteSeparator.textContent = ":";
    minuteSeparator.setAttribute("aria-hidden", "true");
    const timeFields = [hour, minute, period];
    const clockButton = document.createElement("button");
    clockButton.type = "button";
    clockButton.className = "trust-clock-button";
    clockButton.setAttribute("aria-label", "Open time picker for " + label);
    clockButton.setAttribute("aria-haspopup", "dialog");
    clockButton.append(icon("M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18z M12 7v5l3 2"));
    const picker = document.createElement("div");
    picker.className = "trust-clock-picker";
    picker.popover = "auto";
    picker.setAttribute("role", "dialog");
    picker.setAttribute("aria-label", label + " time");
    const pickerFields = timeFields.map((field, index) => {
      const choice = field.cloneNode();
      if (index < 2) choice.size = 4;
      choice.addEventListener("change", () => {
        field.value = choice.value;
        updateValue();
        syncPicker();
      });
      picker.append(choice);
      return choice;
    });
    function syncPicker() {
      timeFields.forEach((field, index) => {
        if (pickerFields[index] === document.activeElement && pickerFields[index].value === field.value) return;
        pickerFields[index].replaceChildren(...Array.from(field.options, option => option.cloneNode(true)));
        pickerFields[index].value = field.value;
      });
    }
    clockButton.addEventListener("click", () => {
      if (!picker.showPopover) {
        hour.focus();
        try { hour.showPicker(); } catch {}
        return;
      }
      if (picker.matches(":popover-open")) {
        picker.hidePopover();
        return;
      }
      syncPicker();
      picker.showPopover();
      const rect = timePart.getBoundingClientRect();
      const width = picker.offsetWidth;
      const height = picker.offsetHeight;
      picker.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + "px";
      picker.style.top = Math.max(8, rect.bottom + height <= window.innerHeight - 8 ? rect.bottom : rect.top - height) + "px";
      pickerFields[0].focus({preventScroll:true});
    });
    timePart.append(hour, minuteSeparator, minute, period, clockButton, picker);
    group.append(datePart, timePart);
    input.before(group);
    input.hidden = true;
    input.required = false;
    const defaultClock = "00:00";

    function displayDate(day) {
      return day ? day.split("-").reverse().join("/") : "";
    }

    const hour24 = (value, marker) => Number(value) % 12 + (marker === "PM" ? 12 : 0);
    function restrictTimes(day) {
      const [minDay, minTime] = input.min.split("T");
      const [minHour, minMinute] = minTime ? minTime.split(":").map(Number) : [0, 0];
      const minimum = day && day === minDay ? minHour * 60 + minMinute : 0;
      const allowed = (h, m, marker) => hour24(h, marker) * 60 + Number(m) >= minimum;
      const possiblePeriods = (period.value ? [period.value] : ["AM", "PM"]);
      const possibleHours = hour.value ? [hour.value] : Array.from({length:12}, (_, i) => pad(i + 1));
      for (const option of period.options) option.disabled = option.value === "AM" && minimum >= 720;
      for (const option of hour.options) option.disabled = Boolean(option.value && !possiblePeriods.some(marker => allowed(option.value,45,marker)));
      for (const option of minute.options) option.disabled = Boolean(option.value && !possiblePeriods.some(marker => possibleHours.some(h => allowed(h,option.value,marker))));
    }

    function updateValue() {
      if (input.disabled) return;
      const previous = input.value;
      date.setCustomValidity("");
      minute.setCustomValidity("");
      const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date.value);
      const day = parts ? parts[3] + "-" + parts[2] + "-" + parts[1] : "";
      calendar.value = day;
      restrictTimes(calendar.value);
      const clock = timeFields.every(field => field.value) ? pad(hour24(hour.value, period.value)) + ":" + minute.value : "";
      input.value = calendar.value && clock ? calendar.value + "T" + clock : "";
      if (date.value && !calendar.value) date.setCustomValidity("Enter a valid date in DD/MM/YYYY format.");
      else if (calendar.validity.rangeUnderflow) date.setCustomValidity("Choose a date on or after the earliest allowed date.");
      else if (calendar.value && !clock) minute.setCustomValidity("Choose a time.");
      else if (input.validity.rangeUnderflow) minute.setCustomValidity("Choose a time after the event start.");
      if (date.validity.valid && minute.validity.valid && input.value !== previous) {
        input.dispatchEvent(new Event("change", {bubbles:true}));
      }
    }

    function sync() {
      for (const field of [date, calendar, ...timeFields, clockButton]) field.disabled = input.disabled;
      const [day, clock] = input.value.split("T");
      calendar.min = input.min.split("T")[0];
      calendar.value = day || "";
      date.value = displayDate(day);
      date.setCustomValidity("");
      minute.setCustomValidity("");
      for (const option of [...minute.options]) if (option.dataset.existing) option.remove();
      const [h = "", m = ""] = (clock || defaultClock).split(":");
      if (m && ![...minute.options].some(option => option.value === m)) {
        const existing = new Option(m, m);
        existing.dataset.existing = "true";
        minute.add(existing);
      }
      hour.value = h ? pad(Number(h) % 12 || 12) : "";
      minute.value = m;
      period.value = h ? (Number(h) < 12 ? "AM" : "PM") : "";
      restrictTimes(day);
    }
    calendar.addEventListener("click", event => {
      if (!calendar.showPicker) return;
      try { calendar.showPicker(); event.preventDefault(); } catch {}
    });
    calendar.addEventListener("change", () => {
      date.value = displayDate(calendar.value);
      updateValue();
    });
    date.addEventListener("change", updateValue);
    for (const field of timeFields) field.addEventListener("change", updateValue);
    date.addEventListener("input", () => {
      date.setCustomValidity("");
      const digits = date.value.replace(/\D/g, "").slice(0, 8);
      date.value = [digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join("/");
    });
    input.closest("dialog")?.addEventListener("close", () => {
      if (picker.matches(":popover-open")) picker.hidePopover();
    });
    input.form?.addEventListener("reset", () => queueMicrotask(sync));
    input.form?.addEventListener("submit", event => {
      updateValue();
      if (!date.reportValidity() || !minute.reportValidity()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    controls.set(input, sync);
    sync();
  }
  window.syncTrustDateTime = input => controls.get(input)?.();
  document.querySelectorAll('input[type="datetime-local"]').forEach(attach);
})();
