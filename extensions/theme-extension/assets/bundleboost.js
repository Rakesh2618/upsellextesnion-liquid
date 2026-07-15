(() => {
  "use strict";
  const namespace = "BundleBoostStorefront";
  const state = window[namespace] = window[namespace] || {};
  if (state.initialized) return;
  state.initialized = true;
  state.initializedWidgets = new WeakSet();
  state.configPromise = null;
  state.abortController = null;

  const proxyBase = () => (state.appProxyBase || "/apps/bundleboost").replace(/\/$/, "");
  const minorFormatter = (amountMinor, currency) => new Intl.NumberFormat(state.locale || document.documentElement.lang || "en", { style: "currency", currency: currency || state.currency || "USD" }).format((Number(amountMinor) || 0) / 100);
  const sessionId = () => {
    const key = "bundleboost-anonymous-session";
    let value = sessionStorage.getItem(key);
    if (!value) { value = crypto.randomUUID(); sessionStorage.setItem(key, value); }
    return value;
  };
  const gidToVariantId = (value) => value && value.split("/").pop();
  const config = async () => {
    if (state.configPromise) return state.configPromise;
    state.abortController?.abort();
    state.abortController = new AbortController();
    state.configPromise = fetch(`${proxyBase()}/campaigns`, { headers: { Accept: "application/json" }, signal: state.abortController.signal, credentials: "same-origin" }).then(async (response) => {
      if (!response.ok) throw new Error("Offers are currently unavailable.");
      return response.json();
    }).finally(() => { window.setTimeout(() => { state.configPromise = null; }, 30_000); });
    return state.configPromise;
  };
  const tracking = async (campaign, name, placement) => {
    try {
      await fetch(`${proxyBase()}/events`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventType: name, campaignPublicId: campaign.id, campaignVersion: campaign.version, placement, anonymousSessionId: sessionId(), occurredAt: new Date().toISOString(), idempotencyKey: `${sessionId()}:${campaign.id}:${name}:${crypto.randomUUID()}`, currency: state.currency || "USD" }) });
    } catch (_) { /* Analytics must never prevent shopping. */ }
  };
  const selectCampaign = (campaigns, placement, productId) => campaigns.find((campaign) => campaign.placements.some((item) => item.location.toLowerCase().includes(placement)) && (!productId || campaign.components.some((item) => item.productId === productId))) || campaigns.find((campaign) => campaign.placements.some((item) => item.location.toLowerCase().includes(placement)));
  const render = (root, campaign) => {
    const original = campaign.offer?.fixedBundlePriceMinor ? campaign.offer.fixedBundlePriceMinor : null;
    const components = campaign.components.map((component, index) => `<li><span>Bundle item ${index + 1}</span><span>×${component.quantity}</span></li>`).join("");
    const heading = root.dataset.bundleboostHeading || campaign.title;
    root.innerHTML = `<section class="bundleboost-card" data-bundleboost-campaign="${campaign.id}"><div class="bundleboost-card__top"><div><h3>${escapeHtml(heading)}</h3>${campaign.description ? `<p>${escapeHtml(campaign.description)}</p>` : ""}</div><span class="bundleboost-badge">Bundle offer</span></div><ul class="bundleboost-components">${components}</ul><div class="bundleboost-pricing"><strong>${campaign.offer?.fixedBundlePriceMinor ? minorFormatter(campaign.offer.fixedBundlePriceMinor) : "Offer applied at checkout"}</strong>${original ? `<del>${minorFormatter(original)}</del>` : ""}</div><button class="bundleboost-button" type="button">Add bundle to cart</button><p class="bundleboost-error" hidden></p></section>`;
    const button = root.querySelector(".bundleboost-button");
    button.addEventListener("click", async () => {
      if (button.disabled) return;
      button.disabled = true; button.textContent = "Adding…";
      const error = root.querySelector(".bundleboost-error"); error.hidden = true;
      try {
        await tracking(campaign, "add_to_cart_attempt", root.dataset.bundleboostPlacement || "product");
        const lines = campaign.components.map((component) => ({ variantId: component.variantId, quantity: component.quantity }));
        const validation = await fetch(`${proxyBase()}/validate`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ campaignPublicId: campaign.id, campaignVersion: campaign.version, lines, idempotencyKey: crypto.randomUUID() }) });
        if (!validation.ok) throw new Error("This offer changed. Refresh the page and try again.");
        const validated = await validation.json();
        const items = campaign.components.map((component, position) => ({ id: Number(gidToVariantId(component.variantId)), quantity: component.quantity, properties: { _bundle_public_id: campaign.id, _campaign_public_id: campaign.id, _campaign_version: String(campaign.version), _bundle_instance_id: validated.bundleInstanceId, _component_position: String(position + 1) } }));
        const cart = await fetch(`${window.Shopify?.routes?.root || "/"}cart/add.js`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ items }) });
        if (!cart.ok) throw new Error("Shopify could not add this bundle to the cart.");
        await tracking(campaign, "add_to_cart_success", root.dataset.bundleboostPlacement || "product");
        button.textContent = "Added to cart"; root.dispatchEvent(new CustomEvent("bundleboost:cart-updated", { bubbles: true })); document.dispatchEvent(new CustomEvent("cart:refresh"));
      } catch (reason) {
        await tracking(campaign, "add_to_cart_failure", root.dataset.bundleboostPlacement || "product");
        error.textContent = reason instanceof Error ? reason.message : "We couldn’t add this offer. Please try again."; error.hidden = false; button.disabled = false; button.textContent = "Add bundle to cart";
      }
    });
    tracking(campaign, "offer_impression", root.dataset.bundleboostPlacement || "product");
  };
  const escapeHtml = (value) => String(value || "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
  const initialize = async (scope = document) => {
    const roots = Array.from(scope.querySelectorAll ? scope.querySelectorAll("[data-bundleboost-widget]") : []);
    if (!roots.length) return;
    try {
      const payload = await config();
      roots.forEach((root) => { if (state.initializedWidgets.has(root)) return; state.initializedWidgets.add(root); const campaign = selectCampaign(payload.campaigns || [], root.dataset.bundleboostPlacement || "product", root.dataset.bundleboostProductId); if (campaign) render(root, campaign); else root.remove(); });
    } catch (_) { roots.forEach((root) => { root.innerHTML = ""; }); }
  };
  document.addEventListener("DOMContentLoaded", () => initialize());
  document.addEventListener("shopify:section:load", (event) => initialize(event.target));
  if (document.readyState !== "loading") initialize();
})();
