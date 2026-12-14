import Link from "next/link";
import type { Entry } from "../generated/prisma/client";
import { parseDemoVideo } from "../lib/demo-video";
import MarkdownContent from "./markdown-content";
import { ThemeButton } from "./theme";

export default function PortfolioEntryDetail({ entry, kind }: { entry: Entry; kind: "PROJECT" | "EXPERIENCE" }) {
  const project = kind === "PROJECT";
  const demo = project ? parseDemoVideo(entry.demoVideoUrl) : null;
  const backHref = project ? "/#projects" : "/#experience";
  const typeLabel = project ? "Project" : "Experience";

  return <main className="entry-detail-page wrap">
    <nav className="entry-detail-nav" aria-label="Entry navigation">
      <Link href={backHref}>← Back to {project ? "projects" : "experience"}</Link>
      <div><Link href="/">Portfolio home</Link><ThemeButton /></div>
    </nav>
    <article className="entry-detail">
      <header className="entry-detail-header">
        <p className="eyebrow">{typeLabel}{entry.subtitle ? ` · ${entry.subtitle}` : ""}</p>
        {project && entry.featured && <span className="project-featured entry-detail-featured">Featured</span>}
        <h1>{entry.title}</h1>
        {entry.description && <p className="entry-detail-intro">{entry.description}</p>}
      </header>
      {project && demo && <div className="entry-detail-media">
        {demo.type === "file"
          ? <video src={demo.src} controls playsInline preload="metadata" aria-label={`${entry.title} project demo`} />
          : <a href={demo.url} target="_blank" rel="noreferrer" aria-label={`Watch ${entry.title} demo on YouTube`}>
            <img src={demo.thumbnail} alt={`${entry.title} video preview`} />
            <span aria-hidden="true">Watch demo ↗</span>
          </a>}
      </div>}
      {project && entry.technologies.length > 0 && <ul className="tech-list entry-detail-tech" aria-label="Technologies">
        {entry.technologies.map((technology) => <li key={technology}><span className="tech-pill">{technology}</span></li>)}
      </ul>}
      {entry.longDescription.trim()
        ? <MarkdownContent content={entry.longDescription} className="entry-detail-content markdown-body" />
        : entry.description && <p className="entry-detail-content entry-detail-fallback">{entry.description}</p>}
      <div className="entry-detail-actions">
        {project && entry.codeUrl && <a className="project-code" href={entry.codeUrl} target="_blank" rel="noreferrer">View code ↗</a>}
        {entry.url && <a href={entry.url} target="_blank" rel="noreferrer">{project ? "Open live project" : `Visit ${entry.title}`} ↗</a>}
      </div>
      <footer className="entry-detail-footer"><Link href={backHref}>← Back to {project ? "projects" : "experience"}</Link></footer>
    </article>
  </main>;
}
