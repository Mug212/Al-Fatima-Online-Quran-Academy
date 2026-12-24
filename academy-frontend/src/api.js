import { useCallback, useEffect, useState } from "react";
const base = import.meta.env.VITE_API_URL || "/api";

// Each tab keeps its own login (sessionStorage). "Keep me signed in" stores it on the device (localStorage) instead.
export const getToken = () => sessionStorage.getItem("token") || localStorage.getItem("token");
export const setToken = (t, remember) => { clearToken(); (remember ? localStorage : sessionStorage).setItem("token", t); };
export const clearToken = () => { sessionStorage.removeItem("token"); localStorage.removeItem("token"); };

export async function api(path, { method = "GET", body } = {}) {
  const t = getToken();
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.message || "Request failed"); e.status = res.status; e.data = data; throw e; }
  return data;
}

export function useLoad(path) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api(path).then((d) => { setData(d); setErr(""); }).catch((e) => setErr(e.message)), [path]);
  useEffect(() => { load(); }, [load]);
  return [data, load, err];
}

export const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null));
export const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

export async function upload(path, formData) {
  const t = getToken();
  const res = await fetch(base + path, { method: "POST", headers: t ? { Authorization: `Bearer ${t}` } : {}, body: formData });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Upload failed");
  return data;
}

export async function blobUrl(path) {
  const t = getToken();
  const res = await fetch(base + path, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
  if (!res.ok) throw new Error("Could not load audio");
  return URL.createObjectURL(await res.blob());
}

export async function downloadFile(path, name) {
  const t = getToken();
  const res = await fetch(base + path, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Download failed"); }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
