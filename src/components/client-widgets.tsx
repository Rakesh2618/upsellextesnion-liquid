"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { campaignCreateSchema, supportRequestSchema } from "@/lib/validation";
import { CampaignPreview, InlineError, SaveBar } from "./ui";

export function CampaignWizard() {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const form = useForm<z.input<typeof campaignCreateSchema>>({ resolver: zodResolver(campaignCreateSchema), defaultValues: { title: "", publicTitle: "", type: "FIXED_BUNDLE", status: "DRAFT", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, priority: 0, productVariantIds: [], discount: { type: "PERCENTAGE", percentageBasisPoints: 1000 } } });
  const [type, title, discountValue] = useWatch({ control: form.control, name: ["type", "publicTitle", "discount.percentageBasisPoints"] });
  const discount = discountValue ?? 0;

  async function submit(values: z.input<typeof campaignCreateSchema>) {
    const response = await fetch("/api/campaigns", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(campaignCreateSchema.parse(values)) });
    if (!response.ok) { form.setError("root", { message: "We couldn’t save this campaign. Check your Shopify session and try again." }); return; }
    setSubmitted(true);
  }

  return <form className="wizard" onSubmit={form.handleSubmit(submit)}>
    <ol className="wizard-steps" aria-label="Campaign steps">{["Type", "Products", "Offer", "Conditions", "Placement", "Appearance", "Schedule", "Review"].map((name, index) => <li key={name} className={step === index + 1 ? "current" : step > index + 1 ? "done" : ""}><button type="button" onClick={() => setStep(index + 1)}>{index + 1}<span>{name}</span></button></li>)}</ol>
    <div className="wizard-grid"><div className="app-card wizard-panel">
      {step === 1 ? <><p className="eyebrow">Step 1 of 8</p><h2>Choose the campaign you want to build</h2><div className="type-grid">{[["FIXED_BUNDLE", "Fixed bundle", "Package complementary products together."], ["QUANTITY_BREAKS", "Quantity breaks", "Reward customers for buying more."], ["FREQUENTLY_BOUGHT_TOGETHER", "Frequently bought together", "Suggest complementary products."], ["MIX_AND_MATCH", "Mix-and-match", "Let customers choose from a set."], ["BUILD_A_BOX", "Build-a-box", "Guide a multi-step product selection."], ["BUY_X_GET_Y", "Buy X Get Y", "Create a clear reward offer."], ["FREE_GIFT", "Free gift", "Unlock a gift with conditions."], ["PRODUCT_UPSELL", "Product upsell", "Offer a relevant add-on."], ["CART_UPSELL", "Cart upsell", "Make an offer in the cart."]].map(([value, label, description]) => <label className={type === value ? "type-card selected" : "type-card"} key={value}><input type="radio" value={value} {...form.register("type")} /><strong>{label}</strong><span>{description}</span></label>)}</div></> : null}
      {step === 2 ? <><p className="eyebrow">Step 2 of 8</p><h2>Select products and variants</h2><p className="muted">Product search is available after your initial catalog sync. Add Shopify variant IDs only for development testing.</p><label className="field"><span>Variant IDs</span><textarea placeholder="gid://shopify/ProductVariant/… one per line" onChange={(event) => form.setValue("productVariantIds", event.target.value.split("\n").map((value) => value.trim()).filter(Boolean), { shouldValidate: true })} /></label>{form.formState.errors.productVariantIds ? <InlineError>{form.formState.errors.productVariantIds.message}</InlineError> : null}</> : null}
      {step === 3 ? <><p className="eyebrow">Step 3 of 8</p><h2>Set a clear, safe offer</h2><div className="field-row"><label className="field"><span>Discount type</span><select {...form.register("discount.type")}><option value="PERCENTAGE">Percentage off</option><option value="FIXED_AMOUNT">Fixed amount off</option><option value="FIXED_PRICE">Fixed bundle price</option><option value="NONE">No discount</option></select></label><label className="field"><span>Percentage</span><div className="input-suffix"><input type="number" min="0" max="100" value={discount / 100} onChange={(event) => form.setValue("discount.percentageBasisPoints", Math.round(Number(event.target.value) * 100), { shouldValidate: true })} /><em>%</em></div></label></div><p className="muted">All production price calculations use integer minor units on the server and in the Discount Function.</p></> : null}
      {step === 4 ? <><p className="eyebrow">Step 4 of 8</p><h2>Set eligibility conditions</h2><p className="muted">Conditions are evaluated on the server. Start with a product or cart requirement; add markets only when you can reliably test them.</p><label className="check-row"><input type="checkbox" /> Require a minimum cart subtotal</label><label className="check-row"><input type="checkbox" /> Limit to selected markets</label></> : null}
      {step === 5 ? <><p className="eyebrow">Step 5 of 8</p><h2>Choose a placement</h2><div className="option-list"><label><input type="radio" name="placement" defaultChecked /> Product page</label><label><input type="radio" name="placement" /> Cart page or cart drawer</label><label><input type="radio" name="placement" disabled /> Checkout (eligible stores only)</label></div></> : null}
      {step === 6 ? <><p className="eyebrow">Step 6 of 8</p><h2>Match your storefront</h2><div className="field-row"><label className="field"><span>Heading</span><input {...form.register("publicTitle")} placeholder="Your offer title" /></label><label className="field"><span>Accent color</span><input type="color" defaultValue="#2f6fed" /></label></div><label className="check-row"><input type="checkbox" defaultChecked /> Inherit the theme’s typography</label></> : null}
      {step === 7 ? <><p className="eyebrow">Step 7 of 8</p><h2>Schedule and target</h2><div className="field-row"><label className="field"><span>Starts</span><input type="datetime-local" onChange={(event) => form.setValue("startsAt", event.target.value ? new Date(event.target.value).toISOString() : undefined)} /></label><label className="field"><span>Ends</span><input type="datetime-local" onChange={(event) => form.setValue("endsAt", event.target.value ? new Date(event.target.value).toISOString() : undefined)} /></label></div><label className="field"><span>Merchant timezone</span><input {...form.register("timezone")} /></label></> : null}
      {step === 8 ? <><p className="eyebrow">Step 8 of 8</p><h2>Review before publishing</h2><dl className="review-list"><div><dt>Type</dt><dd>{type.replaceAll("_", " ")}</dd></div><div><dt>Products</dt><dd>{form.getValues("productVariantIds").length || "No variants selected"}</dd></div><div><dt>Offer</dt><dd>{discount / 100}% off</dd></div><div><dt>Status</dt><dd>Save as draft first</dd></div></dl><p className="muted">Publishing validates inventory, schedule, plan limits, Discount Function configuration, and storefront activation in one transaction.</p></> : null}
      {form.formState.errors.root ? <InlineError>{form.formState.errors.root.message}</InlineError> : null}
      {submitted ? <p className="success-message" role="status">Campaign saved. It remains a draft until you review and publish it.</p> : null}
    </div><CampaignPreview title={title} type={type.replaceAll("_", " ")} savings={`${discount / 100}% off`} /></div>
    <SaveBar message={step === 8 ? "Ready to save a draft" : "Draft changes are kept in this form"}><button type="button" className="button button-secondary" disabled={step === 1} onClick={() => setStep((current) => Math.max(1, current - 1))}>Back</button>{step < 8 ? <button type="button" className="button button-primary" onClick={() => setStep((current) => Math.min(8, current + 1))}>Continue</button> : <button type="submit" className="button button-primary">Save draft</button>}</SaveBar>
  </form>;
}

export function FaqList() {
  const questions = [
    ["Does BundleBoost edit theme code?", "No. Storefront components are delivered through a Theme App Extension. Merchants activate app blocks or the app embed in the theme editor."],
    ["How does inventory work?", "Every configured variant is revalidated before it is added. Shopify remains the inventory authority, and unavailable offers are not shown."],
    ["Can I schedule a bundle?", "Yes. Schedules are stored in the merchant timezone and evaluated server-side before an offer is returned."],
    ["Will this work with a cart drawer?", "The storefront runtime uses Shopify cart endpoints and avoids replacing a theme’s cart drawer. Theme-specific adapters are bounded and event-driven."],
    ["What happens after uninstalling?", "The uninstall webhook disables active campaigns, cancels shop work, invalidates caches, and follows the documented retention policy."],
  ];
  return <div className="faq-list">{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>;
}

export function SupportForm() {
  const [submitted, setSubmitted] = useState(false);
  const form = useForm<z.input<typeof supportRequestSchema>>({ resolver: zodResolver(supportRequestSchema), defaultValues: { category: "Installation", priority: "Normal" } });
  async function submit(values: z.output<typeof supportRequestSchema>) {
    const response = await fetch("/api/support", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
    if (!response.ok) { form.setError("root", { message: "We couldn’t submit your request. Please try again shortly." }); return; }
    form.reset(); setSubmitted(true);
  }
  return <form className="support-form" onSubmit={form.handleSubmit(submit)}><div className="field-row"><label className="field"><span>Name</span><input {...form.register("name")} autoComplete="name" />{form.formState.errors.name ? <InlineError>{form.formState.errors.name.message}</InlineError> : null}</label><label className="field"><span>Email</span><input {...form.register("email")} type="email" autoComplete="email" />{form.formState.errors.email ? <InlineError>{form.formState.errors.email.message}</InlineError> : null}</label></div><label className="field"><span>Store domain</span><input {...form.register("storeDomain")} placeholder="your-store.myshopify.com" /></label><div className="field-row"><label className="field"><span>Category</span><select {...form.register("category")}><option>Installation</option><option>Bundle setup</option><option>Theme display</option><option>Cart behavior</option><option>Discount</option><option>Billing</option><option>Analytics</option><option>Feature request</option><option>Other</option></select></label><label className="field"><span>Priority</span><select {...form.register("priority")}><option>Low</option><option>Normal</option><option>High</option><option>Urgent</option></select></label></div><label className="field"><span>Subject</span><input {...form.register("subject")} />{form.formState.errors.subject ? <InlineError>{form.formState.errors.subject.message}</InlineError> : null}</label><label className="field"><span>How can we help?</span><textarea rows={7} {...form.register("message")} />{form.formState.errors.message ? <InlineError>{form.formState.errors.message.message}</InlineError> : null}</label>{form.formState.errors.root ? <InlineError>{form.formState.errors.root.message}</InlineError> : null}{submitted ? <p className="success-message" role="status">Your request has been received. We’ll reply using the email you provided.</p> : null}<button className="button button-primary" type="submit">Send support request</button></form>;
}
