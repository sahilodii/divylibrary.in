// Shareable #pack-<id> deep links and the "copy link" button on pack details.
let current = "";

export function initDeepLinks() {
  document.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("[data-view-pack]");
      if (!button) return;
      current = button.dataset.viewPack;
      history.replaceState(null, "", "#pack-" + current);
    },
    true,
  );

  const share = document.getElementById("pack-share");
  share?.addEventListener("click", async () => {
    const url = location.origin + location.pathname + "#pack-" + current;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Divy Library", url });
      } else {
        await navigator.clipboard.writeText(url);
        share.textContent = "✓ Link copied";
      }
    } catch {
      share.textContent = "Copy failed";
    }
    setTimeout(() => (share.textContent = "🔗 Copy link to this pack"), 1800);
  });

  const match = location.hash.match(/^#pack-([a-z]+)$/);
  if (match)
    addEventListener("load", () =>
      setTimeout(() => document.querySelector(`[data-view-pack="${match[1]}"]`)?.click(), 400),
    );
}
