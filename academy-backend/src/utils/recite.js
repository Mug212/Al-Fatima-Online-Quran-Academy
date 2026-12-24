import fs from "fs";
import path from "path";

const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
export const norm = (s) => s.replace(DIAC, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim();

// Word-level alignment of what was heard against the correct text.
function diff(ref, hyp) {
  const n = ref.length, m = hyp.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1));
  let i = n, j = m, ok = 0;
  const missing = [], extra = [], wrong = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && ref[i - 1] === hyp[j - 1] && dp[i][j] === dp[i - 1][j - 1]) { ok++; i--; j--; }
    else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) { wrong.push({ expected: ref[i - 1], heard: hyp[j - 1] }); i--; j--; }
    else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) { missing.push(ref[i - 1]); i--; }
    else { extra.push(hyp[j - 1]); j--; }
  }
  return { ok, missing: missing.reverse(), extra: extra.reverse(), wrong: wrong.reverse() };
}

export async function checkRecitation(filePath, mime, referenceText) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const fd = new FormData();
  fd.append("model", "whisper-1");
  fd.append("language", "ar");
  fd.append("file", new Blob([fs.readFileSync(filePath)], { type: mime }), path.basename(filePath));
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: fd });
  if (!res.ok) throw new Error(`Transcription failed (${res.status})`);
  const { text } = await res.json();
  const ref = norm(referenceText).split(" ").filter(Boolean), hyp = norm(text).split(" ").filter(Boolean);
  const d = diff(ref, hyp);
  return { transcript: text, accuracy: ref.length ? Math.round((d.ok / ref.length) * 100) : 0,
    missing: d.missing.slice(0, 30), extra: d.extra.slice(0, 30), wrong: d.wrong.slice(0, 30) };
}
