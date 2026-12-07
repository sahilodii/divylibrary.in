// Payments feature entry point.
import { initPaymentDialog, openPack } from "./dialog.js";
import { downloadReceipt } from "./receipt.js";

export function initPayments() {
  initPaymentDialog();
  // Compatibility surface: auth.js renders receipts from the profile page.
  window.DIVY_PAYMENTS = { openPack, downloadReceipt };
}
