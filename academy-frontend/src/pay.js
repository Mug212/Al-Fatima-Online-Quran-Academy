import { useState } from "react";
import { api } from "./api.js";
import { useAuth } from "./auth.jsx";

const loadRzp = () => new Promise((ok, no) => {
  if (window.Razorpay) return ok();
  const s = document.createElement("script");
  s.src = "https://checkout.razorpay.com/v1/checkout.js";
  s.onload = ok; s.onerror = () => no(new Error("Could not load the payment window."));
  document.body.appendChild(s);
});

export function usePayment(onDone) {
  const { user } = useAuth();
  const [msg, setMsg] = useState("");
  const pay = async (fee) => {
    setMsg("");
    try {
      const [o] = await Promise.all([api(`/fees/${fee._id}/order`, { method: "POST" }), loadRzp()]);
      new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: "Al Fatima Academy",
        description: `Fee for ${o.month}`, prefill: { name: user.name, email: user.email },
        handler: async (resp) => {
          try { const r = await api("/fees/verify", { method: "POST", body: resp }); setMsg(r.message); onDone?.(); }
          catch (e) { setMsg(e.message); }
        },
      }).open();
    } catch (e) { setMsg(e.message); }
  };
  return { pay, msg };
}
