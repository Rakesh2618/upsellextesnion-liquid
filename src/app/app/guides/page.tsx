import Link from "next/link";
import { FaqList } from "@/components/client-widgets";
import { AppCard, PageHeader } from "@/components/ui";

const guides = ["Create your first fixed bundle", "Create quantity breaks", "Create a frequently bought together offer", "Create mix-and-match bundles", "Build a box", "Add a storefront block", "Enable the app embed", "Test a bundle", "Read analytics", "Resolve common theme issues"];
export default function GuidesPage() { return <div className="page-stack"><PageHeader eyebrow="Guides & FAQs" title="Launch with confidence" description="Practical setup guides and clear answers for merchants and their teams." /><div className="guides-grid">{guides.map((guide, index) => <AppCard key={guide}><p className="eyebrow">Guide {index + 1}</p><h2>{guide}</h2><p className="muted">A focused walkthrough with expected outcomes and the relevant BundleBoost destination.</p><Link href={index < 5 ? "/app/campaigns/new" : "/app/settings"} className="text-link">Open guide →</Link></AppCard>)}</div><AppCard title="Frequently asked questions" description="Answers about themes, inventory, campaigns, data, and support."><FaqList /></AppCard></div>; }
