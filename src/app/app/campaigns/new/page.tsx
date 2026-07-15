import { CampaignWizard } from "@/components/client-widgets";
import { PageHeader } from "@/components/ui";

export default function NewCampaignPage() { return <div className="page-stack"><PageHeader eyebrow="Create bundle" title="Build an offer customers will value" description="Save a validated draft first. Publishing later verifies products, inventory, schedule, permissions, and your plan." /><CampaignWizard /></div>; }
