"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="error-page"><div className="app-card"><p className="eyebrow">BundleBoost</p><h1>We couldn’t load this page</h1><p>Try again. If the issue continues, reload BundleBoost from Shopify Admin or contact support.</p><button className="button button-primary" type="button" onClick={reset}>Try again</button></div></main>;
}
