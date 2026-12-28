import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

const logoPath = path.join(process.cwd(), "logo.png");
const hasLogo = fs.existsSync(logoPath);

const toBuf = (build, opts = {}) => new Promise((ok) => {
  const d = new PDFDocument({ size: "A4", margin: 50, ...opts });
  const c = [];
  d.on("data", (x) => c.push(x));
  d.on("end", () => ok(Buffer.concat(c)));
  build(d);
  d.end();
});

export const reportPdf = (r) => toBuf((d) => {
  const h = (t) => d.moveDown(0.7).fontSize(13).fillColor("#0f3d3a").text(t).fillColor("#000").fontSize(11);
  if (hasLogo) { try { d.image(logoPath, { width: 90, align: "center" }); d.moveDown(); } catch {} }
  d.fontSize(20).fillColor("#0f3d3a").text("Al Fatima Online Quran Academy", { align: "center" });
  d.fontSize(13).fillColor("#555").text(`Monthly progress report: ${r.month}`, { align: "center" }).moveDown();
  d.fillColor("#000").fontSize(15).text(r.name);
  d.fontSize(11).fillColor("#555").text([r.course, r.batch].filter(Boolean).join("  ·  ")).fillColor("#000");
  h("Attendance");
  d.text(`${r.present} of ${r.total} classes (${r.total ? Math.round((r.present / r.total) * 100) : 0}%)`);
  h("Progress");
  d.text(`Para ${r.para} of 30  ·  Tajweed level ${r.level}`);
  h("Daily recitation log");
  if (r.hifz.length) r.hifz.slice(-20).forEach((x) => d.text(`${x.date}   Sabaq: ${x.sabaq || "-"}  |  Sabqi: ${x.sabqi || "-"}  |  Manzil: ${x.manzil || "-"}`));
  else d.text("No entries this month.");
  h("Homework reviewed");
  if (r.homework.length) r.homework.forEach((x) => d.text(`${x.title}: ${x.grade}`)); else d.text("None this month.");
  h("Quizzes");
  if (r.quizzes.length) r.quizzes.forEach((x) => d.text(`${x.title}: ${x.percent}% (${x.passed ? "passed" : "not passed"})`)); else d.text("None this month.");
  h("Teacher remarks");
  if (r.remarks.length) r.remarks.forEach((x) => d.text(`- ${x}`)); else d.text("-");
  h("Fee");
  d.text(r.fee ? `${r.month}: Rs ${r.fee.amount} (${r.fee.status})` : "No fee record for this month.");
});

export const certificatePdf = ({ name, title, percent, date }) => toBuf((d) => {
  const W = d.page.width, H = d.page.height;
  d.rect(24, 24, W - 48, H - 48).lineWidth(3).stroke("#b98a24");
  d.rect(34, 34, W - 68, H - 68).lineWidth(1).stroke("#0f3d3a");
  if (hasLogo) { try { d.image(logoPath, { width: 80, align: "center" }); d.moveDown(); } catch {} }
  d.fillColor("#0f3d3a").fontSize(30).text("Certificate of Achievement", 0, 130, { align: "center" });
  d.fillColor("#555").fontSize(14).text("This is to certify that", 0, 200, { align: "center" });
  d.fillColor("#000").fontSize(28).text(name, 0, 235, { align: "center" });
  d.fillColor("#555").fontSize(14).text("has successfully passed the quiz", 0, 290, { align: "center" });
  d.fillColor("#0f3d3a").fontSize(20).text(title, 0, 320, { align: "center" });
  d.fillColor("#555").fontSize(14).text(`with a score of ${percent}%`, 0, 360, { align: "center" });
  d.fontSize(12).text(`Date: ${date}`, 80, H - 120);
  d.fillColor("#0f3d3a").fontSize(14).text("Al Fatima Online Quran Academy", 0, H - 120, { align: "right", width: W - 80 });
}, { layout: "landscape" });
