import { AppShell } from "@/components/app-shell";
import { Overview } from "@/components/overview";

export default async function AlternateAppEntry({ params }: { params: Promise<{ handle: string }> }) { await params; return <AppShell><Overview /></AppShell>; }
