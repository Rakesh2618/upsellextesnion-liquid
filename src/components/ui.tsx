import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return <header className="page-header"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description ? <p className="page-description">{description}</p> : null}</div>{actions ? <div className="page-actions">{actions}</div> : null}</header>;
}

export function AppCard({ title, description, children, className = "" }: { title?: string; description?: string; children: ReactNode; className?: string }) {
  return <section className={`app-card ${className}`}>{title ? <div className="card-heading"><h2>{title}</h2>{description ? <p>{description}</p> : null}</div> : null}{children}</section>;
}

export function MetricCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <article className="metric-card"><p>{label}</p><strong>{value}</strong><span>{detail}</span></article>;
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`status status-${status.toLowerCase().replaceAll(" ", "-")}`}>{status}</span>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-mark" aria-hidden="true">✦</div><h2>{title}</h2><p>{description}</p>{action}</div>;
}

export function DataTable({ headings, children, caption }: { headings: string[]; children: ReactNode; caption: string }) {
  return <div className="table-wrap"><table><caption className="sr-only">{caption}</caption><thead><tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}

export function FilterBar({ children }: { children: ReactNode }) { return <div className="filter-bar">{children}</div>; }
export function SearchField({ label = "Search", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) { return <label className="search-field"><span className="sr-only">{label}</span><span aria-hidden="true">⌕</span><input type="search" placeholder={label} {...props} /></label>; }
export function InlineError({ children }: { children: ReactNode }) { return <p className="inline-error" role="alert">{children}</p>; }
export function Skeleton({ lines = 3 }: { lines?: number }) { return <div className="skeleton" aria-label="Loading content">{Array.from({ length: lines }, (_, index) => <span key={index} />)}</div>; }

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="form-section"><div><h2>{title}</h2>{description ? <p>{description}</p> : null}</div><div className="form-fields">{children}</div></section>;
}

export function CampaignPreview({ title, type, savings }: { title: string; type: string; savings: string }) {
  return <aside className="campaign-preview"><p className="eyebrow">Storefront preview</p><h3>{title || "Your bundle title"}</h3><p>{type}</p><div className="preview-product-row"><span /><span /><span /></div><strong>{savings}</strong><button type="button" className="button button-dark">Add to cart</button></aside>;
}

export function SaveBar({ message, children }: { message: string; children: ReactNode }) { return <div className="save-bar" role="status"><span>{message}</span><div>{children}</div></div>; }

export function ProductSelector({ label = "Products" }: { label?: string }) { return <label className="field"><span>{label}</span><input placeholder="Search your synced products" aria-label={label} /></label>; }
export function VariantSelector({ label = "Variants" }: { label?: string }) { return <label className="field"><span>{label}</span><select aria-label={label}><option>Choose a product first</option></select></label>; }
export function CollectionSelector({ label = "Collections" }: { label?: string }) { return <label className="field"><span>{label}</span><input placeholder="Search collections" aria-label={label} /></label>; }
export function DateRangeSelector() { return <div className="field-row"><label className="field"><span>Starts</span><input type="datetime-local" /></label><label className="field"><span>Ends</span><input type="datetime-local" /></label></div>; }
export function MoneyInput({ label, currency = "USD" }: { label: string; currency?: string }) { return <label className="field"><span>{label}</span><div className="input-prefix"><em>{currency}</em><input inputMode="decimal" placeholder="0.00" /></div></label>; }
export function PercentageInput({ label }: { label: string }) { return <label className="field"><span>{label}</span><div className="input-suffix"><input type="number" min="0" max="100" placeholder="0" /><em>%</em></div></label>; }
