// Razorpay Checkout is loaded on demand (it is ~100KB) and the promise is
// cached so a burst of clicks creates exactly one <script> tag.
let pending = null;

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  pending ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () => {
      pending = null;
      reject(new Error("Razorpay Checkout failed to load"));
    };
    document.head.append(script);
  });
  return pending;
}

// Compatibility: payments.js and the recently-viewed module call this global.
window.loadRazorpay = loadRazorpay;
