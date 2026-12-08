// The profile page: real member rows from Supabase, rendered into the card.
// No sample or placeholder statistics — every number comes from the database.
import { anonKey, functionsUrl, supabase } from "../../config/supabase-client.js";
import {
  clearOwnedPacks,
  getSavedPackIds,
  setAccountSavedPacks,
  setOwnedPacks,
} from "../../core/library-state.js";
import { SAVED_KEY, readJSON, removeRaw } from "../../utils/storage.js";
import { state } from "./auth-store.js";
import {
  close,
  memberAccessEmpty,
  memberAccessList,
  memberAdmin,
  memberDashboard,
  memberError,
  memberLoading,
  memberPurchaseEmpty,
  memberPurchaseList,
  memberSavedEmpty,
  memberSavedList,
  memberTestEmpty,
  memberTestList,
  overlay,
} from "./auth-ui.js";

const COLLECTION_NAMES = {
  history: "History & heritage",
  mind: "Mind & psychology",
  money: "Money & business",
  marketing: "Marketing & growth",
  spirituality: "Spiritual wisdom",
  wellness: "Holistic health",
  hindi: "Hindi reading",
  english: "English reading",
  food: "Food & recipes",
  kids: "Kids & creativity",
  relationships: "Relationships",
  career: "Career & curiosity",
};

function packInfo(packId) {
  const card = [...document.querySelectorAll(".pack[data-cat]")].find(
    (item) => item.dataset.cat === packId,
  );
  if (!card)
    return {
      id: packId,
      title: packId,
      image: "",
      detail: "Divy Library pack",
    };
  return {
    id: packId,
    title: card.querySelector("h3")?.textContent || packId,
    image: card.querySelector(".art img")?.src || "",
    detail: card.querySelector(".topics")?.textContent || "Divy Library pack",
  };
}

function makeMemberPack(item, purchased = false) {
  const info = packInfo(item.pack_id);
  const article = document.createElement("article");
  article.className = "member-pack";
  const image = document.createElement("img");
  image.src = info.image;
  image.alt = `${info.title} cover`;
  image.loading = "lazy";
  const copy = document.createElement("div");
  copy.className = "member-pack-copy";
  const heading = document.createElement("strong");
  heading.textContent = item.pack_id === "all_access" ? "All Access" : info.title;
  const detail = document.createElement("span");
  detail.textContent =
    purchased && item.purchased_at
      ? `Purchased ${new Date(item.purchased_at).toLocaleDateString()}`
      : info.detail;
  const actions = document.createElement("div");
  actions.className = "member-pack-actions";
  const browse = document.createElement("button");
  browse.type = "button";
  browse.textContent = purchased ? "Browse pack" : "Open pack";
  browse.addEventListener("click", () => {
    close();
    window.dispatchEvent(
      new CustomEvent("divy:open-pack", { detail: { packId: item.pack_id } }),
    );
  });
  actions.append(browse);
  if (!purchased) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = "Remove";
    remove.addEventListener("click", () =>
      window.DIVY_LIBRARY?.toggleFavorite(item.pack_id),
    );
    actions.append(remove);
  }
  copy.append(heading, detail, actions);
  article.append(image, copy);
  return article;
}

export function renderMemberData() {
  const user = state.user;
  const memberData = state.member;
  memberDashboard.hidden = !user;
  if (!user) {
    clearOwnedPacks();
    return;
  }
  setOwnedPacks([
    ...memberData.purchases.map((item) => item.pack_id),
    ...memberData.sandboxAccess.map((item) => item.collection_id),
  ]);
  const metadataName = user.user_metadata?.display_name?.trim();
  // Greeting falls back to a real sentence, not the email: the email is shown
  // on its own line underneath, so repeating it here read as duplication.
  overlay.querySelector(".member-name").textContent = metadataName || "Welcome back";
  overlay.querySelector(".member-avatar").textContent = (metadataName || user.email || "D")
    .trim()
    .charAt(0)
    .toUpperCase();
  overlay.querySelector(".member-status").textContent = user.email_confirmed_at
    ? `Email verified · Member since ${new Date(user.created_at).toLocaleDateString()}`
    : "Email confirmation pending";
  overlay.querySelector(".member-saved-count").textContent = String(memberData.saved.length);
  overlay.querySelector(".member-purchase-count").textContent = String(
    memberData.purchases.length,
  );
  memberLoading.hidden = !memberData.loading;
  memberError.hidden = !memberData.error;
  memberError.textContent = memberData.error;
  memberSavedList.replaceChildren(
    ...memberData.saved.map((pack_id) => makeMemberPack({ pack_id })),
  );
  memberPurchaseList.replaceChildren(
    ...memberData.purchases.map((item) => makeMemberPack(item, true)),
  );
  memberSavedEmpty.hidden =
    memberData.loading || Boolean(memberData.error) || memberData.saved.length > 0;
  memberPurchaseEmpty.hidden =
    memberData.loading || Boolean(memberData.error) || memberData.purchases.length > 0;
  memberAccessList.replaceChildren(
    ...memberData.sandboxAccess.map((row) => {
      const item = document.createElement("div");
      item.className = "member-access-item";
      const copy = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = COLLECTION_NAMES[row.collection_id] || row.collection_id;
      const source = document.createElement("span");
      source.textContent = `Approved collection access · ${new Date(row.granted_at).toLocaleDateString()}`;
      copy.append(name, document.createElement("br"), source);
      item.append(copy);
      if (
        typeof row.drive_url === "string" &&
        /^https:\/\/drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]+$/.test(row.drive_url)
      ) {
        const link = document.createElement("a");
        link.href = row.drive_url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open collection";
        link.style.cssText =
          "flex:none;border-radius:6px;background:var(--green);color:#fff;padding:8px 10px;font-size:11px;font-weight:750;text-decoration:none";
        link.setAttribute(
          "aria-label",
          `Open ${COLLECTION_NAMES[row.collection_id] || row.collection_id} collection folder in Google Drive`,
        );
        item.append(link);
      }
      return item;
    }),
  );
  memberAccessEmpty.hidden = memberData.loading || memberData.sandboxAccess.length > 0;
  memberTestList.replaceChildren(
    ...memberData.sandboxTransactions.map((row) => {
      const item = document.createElement("div");
      item.className = "member-test-item";
      const copy = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = `${row.package_id.replaceAll("_", " ")} · ₹${(Number(row.amount_paise) / 100).toFixed(2)}`;
      const detail = document.createElement("span");
      detail.textContent = `${row.status} · ${new Date(row.captured_at || row.created_at).toLocaleString()}${row.amount_refunded_paise ? ` · Refunded ₹${(row.amount_refunded_paise / 100).toFixed(2)}` : ""}`;
      copy.append(name, document.createElement("br"), detail);
      item.append(copy);
      if (row.status === "captured") {
        const receipt = document.createElement("button");
        receipt.type = "button";
        receipt.textContent = "Receipt";
        receipt.addEventListener("click", () =>
          window.DIVY_PAYMENTS?.downloadReceipt({
            package_id: row.package_id,
            amount_paise: row.amount_paise,
            payment_id: row.razorpay_payment_id,
            order_id: row.order_id,
            method: row.method,
            captured_at: row.captured_at,
          }),
        );
        item.append(receipt);
      }
      return item;
    }),
  );
  memberTestEmpty.hidden = memberData.loading || memberData.sandboxTransactions.length > 0;
  memberAdmin.hidden = state.user.app_metadata?.role !== "admin";
}

function readGuestSavedPacks() {
  try {
    const saved = readJSON(SAVED_KEY, {});
    const allowed = new Set(
      [...document.querySelectorAll(".pack[data-cat]")].map((card) => card.dataset.cat),
    );
    return Array.isArray(saved.packs)
      ? [...new Set(saved.packs.filter((id) => allowed.has(id)))]
      : [];
  } catch {
    return [];
  }
}

export async function loadMemberData(user, token) {
  state.member.loading = true;
  renderMemberData();
  try {
    const { data: currentSaved, error: savedError } = await supabase
      .from("user_saved_packs")
      .select("pack_id")
      .eq("user_id", user.id);
    if (savedError) throw savedError;
    const savedIds = new Set((currentSaved || []).map((row) => row.pack_id));
    const guestIds = readGuestSavedPacks().filter((id) => !savedIds.has(id));
    if (guestIds.length) {
      // Merging a guest's local favourites is a convenience, not the profile
      // itself. A rejected row (stale pack id, or a duplicate created by a
      // save that raced this load) used to be thrown, which blanked the whole
      // profile. Log it and carry on — the reads below are what matter.
      const { error: mergeError } = await supabase
        .from("user_saved_packs")
        .insert(guestIds.map((pack_id) => ({ user_id: user.id, pack_id })));
      if (mergeError)
        console.warn(
          "Divy Library: guest saved packs were not merged into the account",
          mergeError,
        );
    }
    const [savedResult, purchaseResult] = await Promise.all([
      supabase
        .from("user_saved_packs")
        .select("pack_id")
        .eq("user_id", user.id)
        .order("saved_at", { ascending: false }),
      supabase
        .from("user_pack_purchases")
        .select("id, pack_id, amount_inr, purchased_at")
        .eq("user_id", user.id)
        .eq("status", "paid")
        .order("purchased_at", { ascending: false }),
    ]);
    if (savedResult.error) throw savedResult.error;
    if (purchaseResult.error) throw purchaseResult.error;
    if (token !== state.memberLoadToken || state.user?.id !== user.id) return;
    // The guest copy is now merged into the account, so drop the local one.
    removeRaw(SAVED_KEY);
    let sandbox = { access: [], transactions: [], orders: [] };
    try {
      const response = await fetch(functionsUrl("razorpay-payment-history"), {
        method: "POST",
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || ""}`,
          "Content-Type": "application/json",
        },
        body: "{}",
      });
      if (response.ok) sandbox = await response.json();
    } catch {
      /* Test history stays optional until sandbox functions are deployed. */
    }
    if (token !== state.memberLoadToken || state.user?.id !== user.id) return;
    state.member = {
      userId: user.id,
      saved: (savedResult.data || []).map((row) => row.pack_id),
      purchases: purchaseResult.data || [],
      sandboxAccess: sandbox.access || [],
      sandboxTransactions: (sandbox.transactions || []).map((tx) => ({
        ...tx,
        order_id:
          (sandbox.orders || []).find((order) => order.razorpay_order_id === tx.order_id)
            ?.razorpay_order_id || tx.order_id,
        package_id:
          (sandbox.orders || []).find((order) => order.razorpay_order_id === tx.order_id)
            ?.package_id || "sandbox",
      })),
      sandboxOrders: sandbox.orders || [],
      loading: false,
      error: "",
    };
    setAccountSavedPacks(user.id, state.member.saved);
  } catch (loadError) {
    if (token !== state.memberLoadToken || state.user?.id !== user.id) return;
    // The real cause used to be discarded here, so every failure — an expired
    // token, a rejected write, a network blip — was reported as a missing
    // database migration even when the schema was fine. Log it, and only
    // mention the migration when the error really does say the table is absent.
    console.error("Divy Library: member library data failed to load", loadError);
    const detail = String(loadError?.message || loadError?.code || loadError || "");
    const missingTable =
      /PGRST205|42P01|does not exist|schema cache|could not find relationship/i.test(detail);
    const expired = /JWT|refresh token|Not authenticated|PGRST301|401/i.test(detail);
    state.member = {
      ...state.member,
      loading: false,
      error: missingTable
        ? "Your account is signed in, but its library data could not load. Check that the member-library database migration has been applied."
        : expired
          ? "Your session has expired. Sign in again to see your library."
          : "Your account is signed in, but its library data could not load. Try again in a moment — if it keeps happening, open the browser console for the exact reason.",
    };
  }
  renderMemberData();
}

export function initMember() {
  window.addEventListener("divy:favorite-toggle", async (event) => {
    const { packId, saved } = event.detail || {};
    const user = state.user;
    if (!user || !packId) return;
    const query = saved
      ? supabase.from("user_saved_packs").insert({ user_id: user.id, pack_id: packId })
      : supabase
          .from("user_saved_packs")
          .delete()
          .eq("user_id", user.id)
          .eq("pack_id", packId);
    const { error } = await query;
    if (error && error.code !== "23505") {
      const { data } = await supabase
        .from("user_saved_packs")
        .select("pack_id")
        .eq("user_id", user.id)
        .order("saved_at", { ascending: false });
      if (data) {
        state.member.saved = data.map((row) => row.pack_id);
        setAccountSavedPacks(user.id, state.member.saved);
      }
      state.member.error =
        "A saved-pack change could not sync. Please try again when you’re back online.";
      renderMemberData();
      return;
    }
    state.member.saved = getSavedPackIds() || state.member.saved;
    renderMemberData();
  });
}
