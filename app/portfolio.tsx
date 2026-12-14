import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Entry } from "../generated/prisma/client";
import type { PortfolioProfile } from "../lib/content";
import { parseDemoVideo } from "../lib/demo-video";
import { socialLinksForProfile } from "../lib/social-links";
import { techColor } from "../lib/tech-stack";
import { submitSessionRequest } from "./admin/actions";
import DemoLoop from "./demo-loop";
import SessionSubmitButton from "./session-submit-button";
import HeroBio from "./hero-bio";
import PortfolioInteractions from "./portfolio-interactions";
import PortfolioSnowfall from "./portfolio-snowfall";
import { CardCarousel, Name } from "./portfolio-motion";
import SocialIcon from "./social-icon";
import { ThemeButton } from "./theme";

function ExperienceCard({ entry }: { entry: Entry }) {
  return (
    <article className="card">
      <Link className="card-detail-link" href={`/experience/${entry.id}`} aria-label={`View details for ${entry.title}`}><span className="sr-only">View details for {entry.title}</span></Link>
      {entry.subtitle && <p className="eyebrow">{entry.subtitle}</p>}
      <h3>{entry.title}</h3>
      {entry.description && <p className="description">{entry.description}</p>}
      {entry.url && <a className="portfolio-link" href={entry.url}>Visit {entry.title} <span aria-hidden="true">↗</span></a>}
      <span className="card-detail-cue" aria-hidden="true">More details ↗</span>
    </article>
  );
}

function ProjectCard({ entry }: { entry: Entry }) {
  const demo = parseDemoVideo(entry.demoVideoUrl);
  const technologies = entry.technologies ?? [];
  return (
    <article className="card project-card">
      <Link className="card-detail-link" href={`/projects/${entry.id}`} aria-label={`View details for ${entry.title}`}><span className="sr-only">View details for {entry.title}</span></Link>
      <div className="project-card-layout" data-with-demo={demo ? "" : undefined}>
        {demo && (
          demo.type === "youtube"
            ? <a className="project-demo" href={demo.url} aria-label={`Watch ${entry.title} demo on YouTube`} target="_blank" rel="noreferrer">
              <img src={demo.thumbnail} alt="" width={320} height={180} loading="lazy" />
              <span className="project-demo-control" aria-hidden="true">↗</span>
            </a>
            : <DemoLoop key={demo.src} src={demo.src} title={entry.title} />
        )}
        <div className="project-card-copy">
          {(entry.featured || entry.subtitle) && <div className="project-badges">
            {entry.featured && <span className="project-featured">Featured</span>}
            {entry.subtitle && <span>{entry.subtitle}</span>}
          </div>}
          <h3>{entry.title}</h3>
          {entry.description && <p className="description">{entry.description}</p>}
          {technologies.length > 0 && <ul className="tech-list project-technologies" aria-label="Project technologies">
            {technologies.map((technology) => <li key={technology}><span className="tech-pill">{technology}</span></li>)}
          </ul>}
          <div className="project-actions">
            {entry.codeUrl && <a className="project-code" href={entry.codeUrl}>Code <span aria-hidden="true">↗</span></a>}
            {entry.url
              ? <a href={entry.url}>Live demo <span aria-hidden="true">↗</span></a>
              : <span className="project-offline">No live link</span>}
            <span className="project-detail-cue" aria-hidden="true">Details ↗</span>
          </div>
        </div>
      </div>
    </article>
  );
}

function SocialLinks({ profile, className }: { profile: PortfolioProfile; className: string }) {
  const links = socialLinksForProfile(profile.socialLinks).filter(({ href }) => href);
  if (!links.length && !profile.email && !profile.resumeVersion) return null;

  return <ul className={className} aria-label="Social links">
    {links.map(({ key, label, href }) => (
      <li key={key}><a href={href} aria-label={label} title={label}><SocialIcon name={key} /></a></li>
    ))}
    {profile.email && <li><a href={`mailto:${profile.email}`} aria-label="Email" title="Email"><SocialIcon name="email" /></a></li>}
    {profile.resumeVersion && <li><a href={`/profile-resume/${profile.resumeVersion}`} aria-label="Resume" title="Resume" target="_blank" rel="noreferrer"><SocialIcon name="resume" /></a></li>}
  </ul>;
}

function SocialNav({ profile }: { profile: PortfolioProfile }) {
  return (
    <nav className="social-nav wrap" aria-label="Portfolio navigation">
      <SocialLinks profile={profile} className="social-desktop-links" />
    </nav>
  );
}

export default function Portfolio({ profile, entries, github, sessionStatus }: { profile: PortfolioProfile; entries: Entry[]; github: ReactNode; sessionStatus?: "sent" | "invalid" | "error" }) {
  const experience = entries.filter(({ kind }) => kind === "EXPERIENCE");
  const projects = entries.filter(({ kind }) => kind === "PROJECT");
  const stack = entries.filter(({ kind }) => kind === "TECH");
  const questions = entries.filter(({ kind }) => kind === "FAQ");

  return (
    <>
      <PortfolioInteractions />
      <PortfolioSnowfall />
      <main id="home">
        <div className="intro-screen">
          <SocialNav profile={profile} />
          <div className="mobile-dock">
            <nav className="mobile-section-nav" aria-label="Page sections">
              {experience.length > 0 && <a href="#experience" aria-label="Experience" title="Experience">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3m-13 5h18m-11 0v2h4v-2"/></svg>
              </a>}
              {projects.length > 0 && <a href="#projects" aria-label="Projects" title="Projects">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m8 10-2 2 2 2m4 0 2-2-2-2m4 4h2"/></svg>
              </a>}
              <a href="#github" aria-label="GitHub activity" title="GitHub activity"><SocialIcon name="github" /></a>
              {questions.length > 0 && <a href="#questions" aria-label="Questions" title="Questions">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1 .9-1.8 1.2-1.8 2.7m0 3h.01"/></svg>
              </a>}
            </nav>
            <Link className="blogs-nav-link" href="/blogs" aria-label="Blogs" title="Blogs">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M8 12h8m-8 4h8"/></svg>
              <span>Blogs</span>
            </Link>
            <ThemeButton />
          </div>
          <section className="hero wrap" aria-label="Introduction">
            <div className="hero-copy">
              <div className="hero-name"><Name key={profile.name} name={profile.name} /></div>
              <SocialLinks profile={profile} className="hero-social-links" />
              {profile.bio && <HeroBio bio={profile.bio} />}
            </div>
            {profile.avatarVersion && <picture className="hero-avatar">
              <img className="profile-avatar" alt={`${profile.name} profile photo`} width={320} height={320}
                src={`/profile-avatar/${profile.avatarVersion}`} />
            </picture>}
          </section>
        </div>
        {experience.length > 0 && <CardCarousel id="experience" title="Experience">
          {experience.map((entry) => <ExperienceCard key={entry.id} entry={entry} />)}
        </CardCarousel>}
        {projects.length > 0 && <CardCarousel id="projects" title="Projects">
          {projects.map((entry) => <ProjectCard key={entry.id} entry={entry} />)}
        </CardCarousel>}
        {stack.length > 0 && <section id="stack" className="block wrap">
          <h2>Tech stack</h2>
          <ul className="tech-list">
            {stack.map((entry) => (
              <li key={entry.id} title={[entry.subtitle, entry.description].filter(Boolean).join(" · ") || undefined}>
                {entry.url
                  ? <a className="tech-pill" href={entry.url}>{entry.title} <span aria-hidden="true">↗</span></a>
                : <span className={`tech-pill tech-pill--${techColor(entry.color)}`}>{entry.title}</span>}
              </li>
            ))}
          </ul>
        </section>}
        {github}
        {questions.length > 0 && <section id="questions" className="questions-section wrap" aria-labelledby="questions-title">
          <p className="eyebrow">Questions</p>
          <h2 id="questions-title">A few things you might be wondering</h2>
          <div className="question-list">
            {questions.map((question) => <details className="question-item" key={question.id}>
              <summary>{question.title}<span aria-hidden="true">+</span></summary>
              <p>{question.description}</p>
            </details>)}
          </div>
        </section>}
        <section id="contact" className="contact-section wrap" aria-labelledby="contact-title">
          <div className="contact-intro">
            <p className="eyebrow">One-on-one</p>
            <h2 id="contact-title">Let’s have a good conversation.</h2>
            <p>Send a session request with a topic and a time that works for you. I’ll reply by email to confirm.</p>
          </div>
          <div className="contact-panel">
            <form className="session-form" action={submitSessionRequest}>
              <div className="session-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
              <label>Your name<input name="name" autoComplete="name" required maxLength={100} /></label>
              <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
              <label className="session-form-wide">What would you like to talk about?<input name="topic" required maxLength={160} placeholder="A project, an idea, career advice…" /></label>
              <label className="session-form-wide">When are you usually available?<input name="availability" required maxLength={180} placeholder="Include your timezone, e.g. weekday evenings IST" /></label>
              <SessionSubmitButton />
            </form>
            {sessionStatus === "sent" && <p className="session-feedback" role="status">Thanks — your request is in. I’ll get back to you by email to confirm a time.</p>}
            {sessionStatus === "invalid" && <p className="session-feedback session-feedback-error" role="alert">Please check the form and try again.</p>}
            {sessionStatus === "error" && <p className="session-feedback session-feedback-error" role="alert">Your request couldn’t be submitted. Please try again in a moment.</p>}
            {profile.buyMeACoffeeUrl && <div className="coffee-support">
              <span>If you’d like to support my work</span>
              <a href={profile.buyMeACoffeeUrl} target="_blank" rel="noreferrer">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Z"/><path d="M17 10h1a3 3 0 1 1 0 6h-2M7 3l1 2m4-2 1 2"/></svg>
                Buy me a coffee
              </a>
            </div>}
          </div>
        </section>
      </main>
      <footer>
        {profile.quoteEnabled && profile.quote.trim() && <section className="portfolio-quote wrap" aria-label="Closing quote">
          <p className="eyebrow">A closing thought</p>
          <span className="portfolio-quote-mark" aria-hidden="true">“</span>
          <blockquote>{profile.quote}</blockquote>
        </section>}
        <div className="footer-scenery">
          <Image className="footer-night" src="/mount-fuji-footer-night.webp" fill sizes="100vw"
            alt="Moonlit Mount Fuji and cherry blossoms" />
        </div>
      </footer>
      <a className="back-to-top" href="#home" aria-label="Back to top" title="Back to top">↑</a>
    </>
  );
}
