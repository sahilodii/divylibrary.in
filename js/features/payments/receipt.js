// Generates the downloadable HTML receipt for a verified test payment.
import { packageCatalog } from "../../data/package-catalog.js";

export function downloadReceipt(data) {
  const safe = (value) =>
    String(value ?? "—").replace(
      /[&<>"']/g,
      (character) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character],
    );
  const item = packageCatalog[data.package_id] || { title: "Divy Library package" };
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Divy Library test receipt</title><style>body{font:16px Arial;color:#20372b;margin:40px}.box{max-width:620px;border:1px solid #ddd;padding:28px;border-radius:14px}.flag{color:#805d23;font-weight:bold}.row{display:flex;justify-content:space-between;gap:20px;padding:12px 0;border-bottom:1px solid #eee}</style></head><body><main class="box"><h1>Divy Library</h1><p class="flag">RAZORPAY SANDBOX · NO REAL MONEY</p><h2>Test payment captured</h2><div class="row"><span>Package</span><b>${safe(item.title)}</b></div><div class="row"><span>Test amount</span><b>₹${(Number(data.amount_paise || 0) / 100).toFixed(2)}</b></div><div class="row"><span>Payment method</span><b>${safe(data.method || "Razorpay Test Mode")}</b></div><div class="row"><span>Payment ID</span><b>${safe(data.payment_id)}</b></div><div class="row"><span>Order ID</span><b>${safe(data.order_id)}</b></div><div class="row"><span>Time</span><b>${safe(data.captured_at ? new Date(data.captured_at).toLocaleString() : new Date().toLocaleString())}</b></div><p>This test receipt is not a real-money receipt or tax invoice.</p></main></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `divy-test-receipt-${String(data.payment_id || "payment").replace(/[^a-z0-9_-]/gi, "_")}.html`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
