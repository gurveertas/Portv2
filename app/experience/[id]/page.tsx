import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PortfolioEntryDetail from "../../portfolio-entry-detail";
import { getPortfolioEntry } from "../../../lib/portfolio-entries";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const entry = await getPortfolioEntry(id, "EXPERIENCE");
  return entry ? { title: entry.title, description: entry.description || `${entry.title} experience details.` } : { title: "Experience not found" };
}

export default async function ExperienceDetailPage({ params }: Props) {
  const { id } = await params;
  const entry = await getPortfolioEntry(id, "EXPERIENCE");
  if (!entry) notFound();
  return <PortfolioEntryDetail entry={entry} kind="EXPERIENCE" />;
}
