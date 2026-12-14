/* Shared volunteer ID card for the dashboard preview and Admin download. */
window.createVolunteerIdCard = async function (data, photoSource) {
  const loadImage = (src) => new Promise((resolve) => {
    if (!src) return resolve(null);
    const image = new Image();
    if (!src.startsWith("blob:") && !src.startsWith("data:")) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
  const [logo, photo] = await Promise.all([
    loadImage("assets/SarvahitCharitableTrust_Logo.png"), loadImage(photoSource)
  ]);
  const width = 420;
  const height = 820;
  const dividerY = 539;
  // CR80 portrait dimensions at 20 pixels per millimetre.
  const sideWidth = 1080;
  const sideHeight = 1712;
  const green = "#104b3b";
  const gold = "#c8932a";
  const canvas = document.createElement("canvas");
  const inset = 40;
  const gutter = 110;
  const backX = inset + sideWidth + gutter;
  canvas.width = backX + sideWidth + inset;
  canvas.height = sideHeight + inset * 2;
  canvas.dataset.sideWidth = String(sideWidth);
  canvas.dataset.sideInset = String(inset);
  const ctx = canvas.getContext("2d");
  const fill = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  let textScale = 1;
  function text(value, x, y, size = 17, color = green, bold = false, align = "left", max = 360) {
    size *= textScale;
    const label = String(value ?? "");
    const horizontalCorrection = (sideHeight / height) / (sideWidth / width);
    const weight = bold ? "700 " : "400 ";
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(horizontalCorrection, 1);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = weight + size + "px system-ui";
    const textWidth = ctx.measureText(label).width * horizontalCorrection;
    if (textWidth > max) ctx.font = weight + (size * max / textWidth) + "px system-ui";
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  function paragraph(value, x, y, max = 350) {
    let line = "";
    for (const word of value.split(" ")) {
      if (ctx.measureText(line + word).width > max && line) {
        text(line.trim(), x, y, 16);
        line = "";
        y += 25;
      }
      line += word + " ";
    }
    text(line.trim(), x, y, 16);
    return y + 39;
  }
  function fittedImage(image, x, y, w, h, fillBox = false) {
    if (!image) return;
    const horizontalScale = sideWidth / width;
    const verticalScale = sideHeight / height;
    const widthScale = w * horizontalScale / image.naturalWidth;
    const heightScale = h * verticalScale / image.naturalHeight;
    const scale = fillBox ? Math.max(widthScale, heightScale) : Math.min(widthScale, heightScale);
    const iw = image.naturalWidth * scale / horizontalScale;
    const ih = image.naturalHeight * scale / verticalScale;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, fillBox ? 7 : 0);
    ctx.clip();
    ctx.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    ctx.restore();
  }
  fill("#fff", 0, 0, canvas.width, canvas.height);
  const radius = 20;
  function clipSide(x) {
    ctx.save();
    ctx.translate(x, inset);
    ctx.scale(sideWidth / width, sideHeight / height);
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, radius);
    ctx.clip();
  }
  clipSide(inset);
  fill("#ebf5ed", 0, 0, width, height);
  textScale = 1.2;
  fill(green, 0, 0, width, 162);
  if (logo) fill("#fff", 28, 43, 68, 72);
  fittedImage(logo, 31, 46, 62, 66);
  text("SARVAHIT", 115, 62, 28, "#fff", true, "left", 277);
  text("CHARITABLE TRUST", 115, 97, 24, "#fff", true, "left", 277);
  text("Working for the Welfare of Everyone", 115, 124, 13, "#e7f4ec", false, "left", 277);
  fill(gold, 0, 162, width, 40);
  text("VOLUNTEER IDENTITY CARD", 210, 188, 17, "#fff", true, "center");
  // Use a 35:45 portrait aperture in physical card coordinates.
  const photoHeight = 228;
  const photoWidth = photoHeight * (sideHeight / height) * (35 / 45) / (sideWidth / width);
  const photoX = (width - photoWidth) / 2;
  const photoY = 212;
  fill("#e7f2eb", photoX - 3, photoY - 3, photoWidth + 6, photoHeight + 6);
  if (photo) fittedImage(photo, photoX, photoY, photoWidth, photoHeight, true);
  else text("Volunteer photo", width / 2, photoY + photoHeight / 2 + 5, 14, green, false, "center", photoWidth - 12);
  ctx.strokeStyle = "#54826c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoWidth, photoHeight, 7);
  ctx.stroke();
  text(data.name, 210, 477, 26, green, true, "center");
  text("Registered Volunteer", 210, 507, 18, green, false, "center");
  fill("#8db19f", 28, dividerY, 364, 2);
  for (const [index, [label, value]] of [["Volunteer ID", data.code], ["Joining date", data.joined], ["Location", data.location]].entries()) {
    const y = 566 + index * 58;
    text(label, 149, y, 15);
    text(value || "—", 149, y + 23, 18, green, true, "left", 243);
  }
  const qr = volunteerQrMatrix([
    data.name, "Volunteer ID: " + data.code, "Joined: " + data.joined,
    "Location: " + data.location, "Mobile: " + (data.phone || "Not provided"), 
     "Gender: " + (data.gender || "Not provided"), "Registered Volunteer | Sarvahit Charitable Trust"
  ].join("\n"));
  const qrModule = 4;
  const qrSize = (qr.length + 8) * qrModule;
  ctx.save();
  const qrCenterY = Math.round(632 * sideHeight / height);
  ctx.setTransform(1, 0, 0, 1, inset + 72, inset + qrCenterY - qrSize / 2);
  fill("#fff", 0, 0, qrSize, qrSize);
  qr.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) fill("#000", (x + 4) * qrModule, (y + 4) * qrModule, qrModule, qrModule);
  }));
  ctx.restore();

  ctx.restore();
  textScale = 1;
  clipSide(backX);
  fill("#ebf5ed", 0, 0, width, height);
  fill(green, 0, 0, width, 118);
  text("SARVAHIT CHARITABLE TRUST", 210, 49, 21, "#fff", true, "center");
  text("Volunteer Identity & Guidelines", 210, 82, 16, "#e7f4ec", false, "center");
  text("Terms & Conditions", 28, 168, 23, green, true);
  let y = 211;
  ctx.font = "16px system-ui";
  for (const item of [
    "1. This card is the property of Sarvahit Charitable Trust.",
    "2. This card is valid while the volunteer membership remains active.",
    "3. This card does not authorize the holder to collect donations or funds on behalf of the Trust.",
    "4. Misuse may result in cancellation of volunteer membership.",
    "5. If found, please contact the Trust."
  ]) y = paragraph(item, 28, y);
  fill("#8db19f", 28, dividerY, 364, 2);
  text("Contact Information", 28, 578, 22, green, true);
  text("sarvahitcharitabletrust2026@gmail.com", 28, 614, 16);
  text("sarvahitcharitabletrust.vercel.app", 28, 642, 16);
  text("Issued by Sarvahit Charitable Trust", 210, 723, 16, green, true, "center");
  ctx.restore();
  for (const [x, motto] of [[inset, "Service · Humanity · Responsibility"], [backX, "Help Today, Hope for Tomorrow"]]) {
    clipSide(x);
    fill(gold, 0, 767, width, 5);
    fill(green, 0, 772, width, 48);
    text(motto, width / 2, 803, 16, "#fff", true, "center");
    ctx.restore();
  }
  ctx.strokeStyle = "#4e806e";
  ctx.lineWidth = 3;
  const halfStroke = ctx.lineWidth / 2;
  for (const x of [inset, backX]) {
    ctx.beginPath();
    ctx.roundRect(x + halfStroke, inset + halfStroke, sideWidth - ctx.lineWidth, sideHeight - ctx.lineWidth, 32 - halfStroke);
    ctx.stroke();
  }
  return canvas;
};

window.downloadVolunteerIdPdf = async function (canvas, volunteerCode) {
  const image = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.98));
  if (!image || image.type !== "image/jpeg") throw new Error("Could not prepare the ID card PDF.");

  const pageWidth = 841.89;
  const pageHeight = 595.28;
  // One card side measures 54 x 85.6 mm when printed at actual size.
  const scale = (54 * 72 / 25.4) / Number(canvas.dataset.sideWidth);
  const width = canvas.width * scale;
  const height = canvas.height * scale;
  const x = (pageWidth - width) / 2;
  const y = (pageHeight - height) / 2;
  const content = "q\n" + [width, 0, 0, height, x, y].map((value) => value.toFixed(3)).join(" ") +
    " cm\n/IDCard Do\nQ\n";

  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [0];
  let length = 0;
  function append(part) {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.byteLength ?? bytes.size;
  }
  function object(...body) {
    offsets.push(length);
    append((offsets.length - 1) + " 0 obj\n");
    body.forEach(append);
    append("\nendobj\n");
  }

  append("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object("<< /Type /Pages /Count 1 /Kids [3 0 R] >>");
  object("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageWidth + " " + pageHeight +
    "] /Resources << /XObject << /IDCard 4 0 R >> >> /Contents 5 0 R >>");
  object("<< /Type /XObject /Subtype /Image /Width " + canvas.width + " /Height " + canvas.height +
    " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + image.size +
    " >>\nstream\n", image, "\nendstream");
  object("<< /Length " + encoder.encode(content).byteLength + " >>\nstream\n", content, "endstream");

  const xrefOffset = length;
  append("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, "0") + " 00000 n \n");
  append("trailer\n<< /Size " + offsets.length + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF\n");

  const url = URL.createObjectURL(new Blob(parts, { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = volunteerCode + "-Volunteer-ID.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
/* QR version 10-L, byte mode. Keeps volunteer data on the device. */
function volunteerQrMatrix(value) {
  const bytes = new TextEncoder().encode(value);
  if (bytes.length > 271) throw new Error("Volunteer details exceed the QR code capacity.");
  const bits = [];
  const push = (n, width) => { for (let i = width - 1; i >= 0; i--) bits.push((n >>> i) & 1); };
  push(4, 4); push(bytes.length, 16);
  for (const byte of bytes) push(byte, 8);
  push(0, 4);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  for (let pad = 0; data.length < 274; pad++) data.push(pad % 2 ? 17 : 236);

  const multiply = (a, b) => {
    let result = 0;
    while (b) {
      if (b & 1) result ^= a;
      a = (a << 1) ^ ((a & 128) ? 285 : 0);
      b >>>= 1;
    }
    return result;
  };
  const generator = Array(18).fill(0);
  generator[17] = 1;
  for (let root = 1, i = 0; i < 18; i++, root = multiply(root, 2)) {
    for (let j = 0; j < 18; j++) generator[j] = multiply(generator[j], root) ^ (generator[j + 1] || 0);
  }
  const blocks = [data.slice(0, 68), data.slice(68, 136), data.slice(136, 205), data.slice(205)];
  const ecc = blocks.map((block) => {
    const remainder = Array(18).fill(0);
    for (const byte of block) {
      const factor = byte ^ remainder.shift();
      remainder.push(0);
      generator.forEach((coefficient, i) => { remainder[i] ^= multiply(coefficient, factor); });
    }
    return remainder;
  });
  const words = [];
  for (const [group, count] of [[blocks, 69], [ecc, 18]]) {
    for (let i = 0; i < count; i++) for (const block of group) if (i < block.length) words.push(block[i]);
  }
  const size = 57;
  const modules = Array.from({ length: size }, () => Array(size).fill(null));
  const set = (x, y, dark) => { if (x >= 0 && y >= 0 && x < size && y < size) modules[y][x] = Number(dark); };
  for (let i = 0; i < size; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  for (const [x, y] of [[3,3], [53,3], [3,53]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      set(x + dx, y + dy, d !== 2 && d !== 4);
    }
  }
  for (const y of [6,28,50]) for (const x of [6,28,50]) {
    if ((x === 6 && y !== 28) || (x === 50 && y === 6)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  const bit = (n, i) => (n >>> i) & 1;
  const format = 0x77c4; // Level L, mask 0.
  for (let i = 0; i <= 5; i++) set(8, i, bit(format, i));
  set(8, 7, bit(format, 6)); set(8, 8, bit(format, 7)); set(7, 8, bit(format, 8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(format, i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(format, i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(format, i));
  set(8, size - 8, 1);
  const version = 0xa4d3; // BCH-encoded version 10.
  for (let i = 0; i < 18; i++) {
    const x = size - 11 + i % 3;
    const y = Math.floor(i / 3);
    set(x, y, bit(version, i)); set(y, x, bit(version, i));
  }
  let cursor = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    for (let row = 0; row < size; row++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - row : row;
      for (let column = 0; column < 2; column++) {
        const x = right - column;
        if (modules[y][x] !== null) continue;
        set(x, y, bit(words[cursor >>> 3] || 0, 7 - (cursor & 7)) ^ ((x + y) % 2 === 0));
        cursor++;
      }
    }
  }
  return modules;
}
