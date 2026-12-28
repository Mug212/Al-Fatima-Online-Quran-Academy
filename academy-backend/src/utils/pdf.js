import PDFDocument from "pdfkit";
import fs from "fs";
import { fileURLToPath } from "url";

const asset = (p) => fileURLToPath(new URL(`../../assets/${p}`, import.meta.url));
const logo = fs.readFileSync(asset("logo-report.png"));
const FONTS = { amiri: "fonts/Amiri-Regular.ttf", amiriBold: "fonts/Amiri-Bold.ttf", deva: "fonts/NotoSansDevanagari-Regular.ttf" };
const C = { deep: "#0f3d3a", gold: "#b98a24", goldLight: "#e0b556", ink: "#12201f", mute: "#5b6e6b", line: "#d9e3df", soft: "#f2f6f4",
  ok: "#1f7a4d", okBg: "#dcf1e5", bad: "#b3402f", badBg: "#f8e1dc", warn: "#7a5a10", warnBg: "#f6ecd2" };

const toBuf = (build, opts = {}) => new Promise((ok, no) => {
  const d = new PDFDocument({ size: "A4", margin: 0, bufferPages: true, ...opts });
  const c = [];
  d.on("data", (x) => c.push(x));
  d.on("end", () => ok(Buffer.concat(c)));
  d.on("error", no);
  for (const [k, f] of Object.entries(FONTS)) d.registerFont(k, asset(f));
  build(d);
  d.end();
});

/* ---- Text that may mix English, Urdu/Arabic and Hindi ----
   Standard PDF fonts only cover Latin and pdfkit does not reorder right-to-left words,
   so each word gets a font that has its letters and Arabic words are put in reading order. */
const AR = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
const HI = /[\u0900-\u097f]/;
const fontFor = (w, base) => (AR.test(w) ? (base.includes("Bold") ? "amiriBold" : "amiri") : HI.test(w) || w.includes("₹") ? "deva" : base);

function reorder(words, rtl) {
  const flip = (list, match) => {
    const out = [];
    for (let i = 0; i < list.length;) {
      if (!match(list[i])) { out.push(list[i++]); continue; }
      let j = i; while (j < list.length && match(list[j])) j++;
      out.push(...list.slice(i, j).reverse()); i = j;
    }
    return out;
  };
  return rtl ? flip([...words].reverse(), (w) => !AR.test(w.t)) : flip(words, (w) => AR.test(w.t));
}

function layout(d, str, width, { size = 10, font = "Helvetica", maxLines = Infinity } = {}) {
  const measure = (t) => { const f = fontFor(t, font); return { t, f, w: d.font(f).fontSize(size).widthOfString(t) }; };
  const text = String(str ?? "");
  const space = d.font(font).fontSize(size).widthOfString(" ");
  const words = [];
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    let w = measure(raw);
    while (w.w > width && w.t.length > 1) { // a single word wider than the column
      let n = w.t.length - 1;
      while (n > 1 && measure(w.t.slice(0, n)).w > width) n--;
      words.push(measure(w.t.slice(0, n))); w = measure(w.t.slice(n));
    }
    words.push(w);
  }
  let lines = [], cur = [], cw = 0;
  for (const w of words) {
    if (cur.length && cw + space + w.w > width) { lines.push(cur); cur = []; cw = 0; }
    cw += (cur.length ? space : 0) + w.w; cur.push(w);
  }
  if (cur.length) lines.push(cur);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    const last = lines[maxLines - 1], dots = measure("...");
    while (last.length > 1 && last.reduce((a, w) => a + w.w + space, 0) + dots.w > width) last.pop();
    last.push(dots);
  }
  const first = text.match(/[A-Za-z\u0900-\u097f\u0600-\u06ff]/)?.[0] || "";
  const rtl = AR.test(first);
  const lh = size * (words.some((w) => w.f.startsWith("amiri") && AR.test(w.t)) ? 1.75 : 1.35);
  return { lines, space, rtl, lh, size, height: Math.max(1, lines.length) * lh };
}

// Draws text in a box with its top at y and returns the height used.
function put(d, str, x, y, width, { color = C.ink, align, ...o } = {}) {
  const l = layout(d, str, width, o);
  l.lines.forEach((line, i) => {
    const total = line.reduce((a, w) => a + w.w, 0) + l.space * (line.length - 1);
    const a = align || (l.rtl ? "right" : "left");
    let cx = x + (a === "center" ? (width - total) / 2 : a === "right" ? width - total : 0);
    const base = y + i * l.lh + l.lh / 2 + l.size * 0.35;
    for (const w of reorder(line, l.rtl)) {
      d.font(w.f).fontSize(l.size).fillColor(color).text(w.t, cx, base, { lineBreak: false, baseline: "alphabetic" });
      cx += w.w + l.space;
    }
  });
  return l.height;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthName = (m) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const day = (s) => `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1].slice(0, 3)}`;
const longDay = (s) => `${Number(s.slice(8, 10))} ${monthName(s)}`;
const GRADES = { excellent: ["Excellent", C.ok, C.okBg], good: ["Good", C.warn, C.warnBg], "needs-work": ["Needs practice", C.bad, C.badBg] };

function pill(d, label, xRight, y, color, bg) {
  const w = d.font("Helvetica-Bold").fontSize(8).widthOfString(label) + 14;
  d.roundedRect(xRight - w, y, w, 15, 7.5).fill(bg);
  put(d, label, xRight - w, y + 2, w, { size: 8, font: "Helvetica-Bold", color, align: "center" });
}

export const reportPdf = (r) => toBuf((d) => {
  const W = d.page.width, M = 40, IW = W - M * 2, BOTTOM = d.page.height - 56;
  let y = 0;
  const room = (h) => { if (y + h > BOTTOM) { d.addPage(); d.rect(0, 0, W, 6).fill(C.deep); y = 34; return true; } return false; };
  const heading = (t, need = 60) => {
    room(need + 30);
    d.roundedRect(M, y + 3, 3, 15, 1.5).fill(C.gold);
    put(d, t, M + 11, y, IW, { size: 15, font: "amiriBold", color: C.deep });
    y += 27;
  };
  const empty = (t) => { put(d, t, M + 11, y, IW - 11, { size: 9.5, color: C.mute }); y += 24; };

  // Header band
  d.rect(0, 0, W, 116).fill(C.deep);
  d.rect(0, 116, W, 3).fill(C.gold);
  d.image(logo, M, 16, { width: 84, height: 84 });
  put(d, "Al Fatima Online Quran Academy", M + 102, 26, IW - 102, { size: 22, font: "amiriBold", color: "#ffffff" });
  put(d, "Monthly progress report", M + 102, 57, 200, { size: 11, color: "#cfe3de" });
  put(d, monthName(r.month), M + 102, 73, 200, { size: 13, font: "Helvetica-Bold", color: C.goldLight });

  // Student
  y = 138;
  y += put(d, r.name, M, y, IW, { align: "left", size: 22, font: "amiriBold", color: C.deep });
  y += put(d, [r.course, r.batch].filter(Boolean).join("  ·  ") || "Student", M, y, IW, { size: 10.5, color: C.mute }) + 14;

  // Summary tiles
  const pct = r.total ? Math.round((r.present / r.total) * 100) : null;
  const tiles = [
    ["Attendance", pct === null ? "-" : `${pct}%`, pct === null ? "No classes recorded" : `${r.present} of ${r.total} classes`, pct === null ? null : pct / 100, C.deep],
    ["Quran progress", `Para ${r.para}`, "of 30", r.para / 30, C.deep],
    ["Tajweed level", String(r.level), "of 10", r.level / 10, C.deep],
    ["Monthly fee", r.fee ? `Rs ${Number(r.fee.amount).toLocaleString("en-IN")}` : "-", r.fee ? (r.fee.status === "paid" ? "Paid, thank you" : "Payment due") : "No record this month", null,
      r.fee && r.fee.status !== "paid" ? C.bad : C.deep],
  ];
  const gap = 10, tw = (IW - gap * 3) / 4;
  tiles.forEach(([label, value, sub, bar, color], i) => {
    const x = M + i * (tw + gap);
    d.roundedRect(x, y, tw, 84, 8).fill(C.soft);
    d.rect(x + 12, y, 26, 2.5).fill(C.gold);
    put(d, label, x + 12, y + 11, tw - 20, { size: 8.5, color: C.mute });
    put(d, value, x + 12, y + 25, tw - 20, { size: 19, font: "Helvetica-Bold", color });
    put(d, sub, x + 12, y + 51, tw - 20, { size: 8.5, color: r.fee && i === 3 ? (r.fee.status === "paid" ? C.ok : C.bad) : C.mute });
    if (bar !== null) {
      d.roundedRect(x + 12, y + 69, tw - 24, 5, 2.5).fill(C.line);
      if (bar > 0) d.roundedRect(x + 12, y + 69, Math.max(5, (tw - 24) * Math.min(1, bar)), 5, 2.5).fill(C.gold);
    }
  });
  y += 104;

  // Teacher remarks come first: it is what parents look for
  heading("Teacher's remarks");
  if (!r.remarks.length) empty("No remarks were added this month.");
  for (const x of r.remarks) {
    const h = layout(d, x.text, IW - 86, { size: 10 }).height + 14;
    room(h + 6);
    d.roundedRect(M, y, IW, h, 6).fill("#fbf6e8");
    put(d, day(x.date), M + 12, y + 7, 50, { size: 9, font: "Helvetica-Bold", color: C.warn });
    put(d, x.text, M + 70, y + 7, IW - 86, { size: 10 });
    y += h + 6;
  }
  y += 10;

  // Daily log table
  heading("Daily recitation log");
  if (!r.hifz.length) empty("No entries this month.");
  else {
    const cols = [["Date", 58], ["Sabaq (new lesson)", 0], ["Sabqi (recent)", 0], ["Manzil (revision)", 0]];
    const cw = (IW - 58) / 3, wOf = (i) => (i ? cw : 58), xOf = (i) => (i ? M + 58 + cw * (i - 1) : M);
    const head = () => {
      d.roundedRect(M, y, IW, 22, 5).fill(C.deep);
      cols.forEach(([t], i) => put(d, t, xOf(i) + 10, y + 5, wOf(i) - 14, { size: 9, font: "Helvetica-Bold", color: "#ffffff" }));
      y += 24;
    };
    head();
    r.hifz.forEach((x, n) => {
      const cells = [day(x.date), x.sabaq || "-", x.sabqi || "-", x.manzil || "-"];
      const h = Math.max(...cells.map((t, i) => layout(d, t, wOf(i) - 14, { size: 9.5 }).height)) + 10;
      if (room(h)) head();
      if (n % 2 === 0) d.rect(M, y, IW, h).fill(C.soft);
      cells.forEach((t, i) => put(d, t, xOf(i) + 10, y + 5, wOf(i) - 14, { size: 9.5, color: i ? C.ink : C.mute, align: "left" }));
      y += h;
    });
    y += 6;
  }
  y += 10;

  const rows = (title, none, list) => {
    heading(title, 30);
    if (!list.length) empty(none);
    for (const [name, label, color, bg] of list) {
      const h = layout(d, name, IW - 130, { size: 10 }).height + 12;
      room(h);
      put(d, name, M + 11, y + 6, IW - 130, { size: 10, align: "left" });
      pill(d, label, M + IW - 4, y + h / 2 - 7.5, color, bg);
      y += h;
      d.moveTo(M, y).lineTo(M + IW, y).lineWidth(0.6).stroke(C.line);
    }
    y += 14;
  };
  rows("Homework", "No homework was reviewed this month.", r.homework.map((x) => [x.title, ...(GRADES[x.grade] || ["Reviewed", C.mute, C.soft])]));
  rows("Quizzes", "No quizzes were taken this month.", r.quizzes.map((x) => [x.title, `${x.percent}%  ${x.passed ? "Passed" : "Try again"}`, ...(x.passed ? [C.ok, C.okBg] : [C.bad, C.badBg])]));

  // Footer on every page
  const n = d.bufferedPageRange().count;
  for (let i = 0; i < n; i++) {
    d.switchToPage(i);
    const fy = d.page.height - 40;
    d.moveTo(M, fy).lineTo(M + IW, fy).lineWidth(0.6).stroke(C.line);
    put(d, "Al Fatima Online Quran Academy", M, fy + 9, 260, { size: 8.5, color: C.mute });
    put(d, `Page ${i + 1} of ${n}`, M + IW - 120, fy + 9, 120, { size: 8.5, color: C.mute, align: "right" });
  }
}, { info: { Title: `Progress report - ${r.name} - ${monthName(r.month)}`, Author: "Al Fatima Online Quran Academy" } });

export const certificatePdf = ({ name, title, percent, date }) => toBuf((d) => {
  const W = d.page.width, H = d.page.height, X = 70, IW = W - 140;
  d.rect(24, 24, W - 48, H - 48).lineWidth(3).stroke(C.gold);
  d.rect(34, 34, W - 68, H - 68).lineWidth(1).stroke(C.deep);
  d.image(logo, W / 2 - 50, 52, { width: 100, height: 100 });
  const line = (t, y, o) => put(d, t, X, y, IW, { align: "center", maxLines: 1, ...o });
  line("Certificate of Achievement", 164, { size: 36, font: "amiriBold", color: C.deep });
  line("This is to certify that", 224, { size: 13, color: C.mute });
  line(name, 246, { size: 32, font: "amiriBold", color: C.gold });
  line("has successfully passed the quiz", 302, { size: 13, color: C.mute });
  line(title, 324, { size: 22, font: "amiriBold", color: C.deep });
  line(`with a score of ${percent}%`, 362, { size: 13, color: C.mute });
  put(d, `Date: ${longDay(date)}`, 80, H - 96, 260, { size: 12, color: C.mute });
  put(d, "Al Fatima Online Quran Academy", W - 380, H - 98, 300, { size: 15, font: "amiriBold", color: C.deep, align: "right" });
}, { layout: "landscape", info: { Title: `Certificate - ${name}`, Author: "Al Fatima Online Quran Academy" } });
