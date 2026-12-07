// Sandbox admin panel (only rendered for app_metadata.role === "admin").
// Test-mode only: every action goes through the razorpay-admin Edge Function.
import { anonKey, functionsUrl, supabase } from "../../config/supabase-client.js";
import { overlay } from "./auth-ui.js";
import { refreshMemberData } from "./session.js";

async function adminCall(payload) {
  const session = (await supabase.auth.getSession()).data.session;
  const response = await fetch(functionsUrl("razorpay-admin"), {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${session?.access_token || ""}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Sandbox admin request failed.");
  return result;
}

export function initAdmin() {
  const adminOutput = overlay.querySelector(".member-admin-output");
  const adminStats = overlay.querySelector(".member-admin-stats");
  const adminControls = [...overlay.querySelectorAll(".member-admin-controls > *")];

  overlay.querySelector(".member-admin-refresh").addEventListener("click", async () => {
    const [from, to, customer, status, packageId, collectionId] = adminControls;
    adminStats.textContent = "Loading test transactions…";
    try {
      const data = await adminCall({
        action: "dashboard",
        from: from.value ? new Date(`${from.value}T00:00:00`).toISOString() : undefined,
        to: to.value ? new Date(`${to.value}T23:59:59`).toISOString() : undefined,
        customer: customer.value.trim() || undefined,
        status: status.value || undefined,
        package_id: packageId.value || undefined,
        collection_id: collectionId.value || undefined,
      });
      const counts = data.counts || {};
      adminStats.textContent = `${counts.total_orders || 0} orders · ${counts.successful || 0} captured · ${counts.failed || 0} failed · gross test ₹${((counts.gross_test_paise || 0) / 100).toFixed(2)} · refunds ₹${((counts.refunds_paise || 0) / 100).toFixed(2)} · net test ₹${((counts.net_test_paise || 0) / 100).toFixed(2)}`;
      adminOutput.replaceChildren();
      for (const order of (data.orders || []).slice(0, 100)) {
        const line = document.createElement("div");
        line.className = "member-test-item";
        const info = document.createElement("span");
        info.textContent = `${new Date(order.created_at).toLocaleString()} · ${order.customer_email || order.user_id} · ${order.package_id} · ₹${(order.amount_paise / 100).toFixed(2)} · ${order.status} · ${order.razorpay_order_id}`;
        line.append(info);
        const tx = (data.transactions || []).find(
          (item) => item.order_id === order.id && item.status === "captured",
        );
        if (tx) {
          const refund = document.createElement("button");
          refund.type = "button";
          refund.textContent = "Refund test payment";
          refund.addEventListener("click", async () => {
            const remaining = Number(tx.amount_paise) - Number(tx.amount_refunded_paise || 0);
            if (remaining < 100) return window.alert("No refundable amount remains.");
            const entry = window.prompt(
              `Enter refund amount in rupees (blank = full remaining amount, up to ₹${(remaining / 100).toFixed(2)}):`,
            );
            if (entry === null) return;
            const amount = entry.trim() ? Math.round(Number(entry) * 100) : undefined;
            if (
              amount !== undefined &&
              (!Number.isFinite(amount) || amount < 100 || amount > remaining)
            )
              return window.alert(
                "Enter a valid amount within the remaining refundable balance.",
              );
            if (!window.confirm("Submit this refund to Razorpay Test Mode?")) return;
            try {
              const result = await adminCall({
                action: "refund",
                payment_id: tx.razorpay_payment_id,
                amount_paise: amount,
              });
              window.alert(
                `Test refund ${result.status}: ₹${(result.amount_paise / 100).toFixed(2)}. No real money is involved.`,
              );
              overlay.querySelector(".member-admin-refresh").click();
              await refreshMemberData();
            } catch (error) {
              window.alert(error.message);
            }
          });
          line.append(refund);
        }
        adminOutput.append(line);
      }
      const webhook = document.createElement("p");
      webhook.textContent = `Recent webhook events: ${(data.webhook_events || []).length}`;
      adminOutput.append(webhook);
    } catch (error) {
      adminStats.textContent = error.message;
    }
  });

  overlay.querySelector(".member-admin-reset").addEventListener("click", async () => {
    if (
      !window.confirm(
        "Reset all local Razorpay sandbox records? This removes test history and sandbox access records, but does not delete Razorpay-side test records or accounts.",
      )
    )
      return;
    if (
      window.prompt("Type RESET_TEST_DATA to confirm the sandbox reset:") !== "RESET_TEST_DATA"
    )
      return;
    try {
      await adminCall({ action: "reset", confirmation: "RESET_TEST_DATA" });
      adminStats.textContent = "Sandbox records reset. Razorpay-side records are unchanged.";
      adminOutput.textContent = "";
      await refreshMemberData();
    } catch (error) {
      adminStats.textContent = error.message;
    }
  });
}
