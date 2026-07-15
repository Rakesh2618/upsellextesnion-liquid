"use client";

import { createElement, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";
import { useAppBridge } from "@shopify/app-bridge-react";
import { appConfig } from "@/lib/config";

const primaryNavigation = [
  ["Overview", "/app"], ["Campaigns", "/app/campaigns"], ["Create Bundle", "/app/campaigns/new"], ["Analytics", "/app/analytics"], ["Plans", "/app/plans"], ["Settings", "/app/settings"],
] as const;
const secondaryNavigation = [["Guides & FAQs", "/app/guides"], ["Contact Support", "/app/support"], ["About", "/app/about"]] as const;

function withEmbedContext(path: string, parameters: ReadonlyURLSearchParams): string {
  const context = new URLSearchParams();
  for (const key of ["shop", "host", "embedded"]) {
    const value = parameters.get(key);
    if (value) context.set(key, value);
  }
  const search = context.toString();
  return search ? `${path}?${search}` : path;
}

function NavigationLinks({ entries, pathname, parameters }: { entries: readonly (readonly [string, string])[]; pathname: string; parameters: ReadonlyURLSearchParams }) {
  return <>{entries.map(([label, path]) => <Link key={path} className={pathname === path ? "nav-link active" : "nav-link"} aria-current={pathname === path ? "page" : undefined} href={withEmbedContext(path, parameters)}>{label}</Link>)}</>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const parameters = useSearchParams();
  const shopify = useAppBridge();
  const [authenticationError, setAuthenticationError] = useState<string>();
  useEffect(() => {
    document.documentElement.dataset.embedded = parameters.get("embedded") === "1" ? "true" : "false";
  }, [parameters]);
  useEffect(() => {
    if (parameters.get("embedded") !== "1") return;
    let active = true;
    fetch("/api/auth/token-exchange", { method: "POST" })
      .then((response) => { if (!response.ok) throw new Error("Authentication could not be completed."); return response.json(); })
      .then(() => { if (active) setAuthenticationError(undefined); })
      .catch(() => { if (active) setAuthenticationError("Your Shopify session needs attention. Reload BundleBoost from Shopify Admin, then try again."); });
    return () => { active = false; };
  }, [parameters]);

  const appBridgeNavigation = createElement(
    "s-app-nav",
    null,
    primaryNavigation.map(([label, path]) => createElement("a", { href: withEmbedContext(path, parameters), key: path }, label)),
  );

  return <div className="app-frame">
    <div className="bridge-nav" aria-hidden="true">{appBridgeNavigation}</div>
    <aside className="side-nav">
      <Link href={withEmbedContext("/app", parameters)} className="brand" aria-label={`${appConfig.name} overview`}><span aria-hidden="true">B</span><strong>{appConfig.shortName}</strong></Link>
      <nav aria-label="Primary navigation"><NavigationLinks entries={primaryNavigation} pathname={pathname} parameters={parameters} /></nav>
      <div className="nav-divider" />
      <nav aria-label="Support navigation"><NavigationLinks entries={secondaryNavigation} pathname={pathname} parameters={parameters} /></nav>
      <div className="nav-foot"><span className="status status-active">App active</span><p>Built for thoughtful offers.</p></div>
    </aside>
    <main className="app-main">{authenticationError ? <div className="auth-notice" role="alert"><span>{authenticationError}</span><button type="button" className="button button-secondary" onClick={() => shopify.toast.show("Reload BundleBoost from Shopify Admin to restore your session.")}>Show guidance</button></div> : null}{children}</main>
  </div>;
}
