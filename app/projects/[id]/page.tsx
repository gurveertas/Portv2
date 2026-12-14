import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PortfolioEntryDetail from "../../portfolio-entry-detail";
import { getPortfolioEntry } from "../../../lib/portfolio-entries";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const entry = await getPortfolioEntry(id, "PROJECT");
  return entry ? { title: entry.title, description: entry.description || `${entry.title} project details.` } : { title: "Project not found" };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params;
  const entry = await getPortfolioEntry(id, "PROJECT");
  if (!entry) notFound();
  return <PortfolioEntryDetail entry={entry} kind="PROJECT" />;
}
