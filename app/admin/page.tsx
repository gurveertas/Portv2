import type { Metadata } from "next";
import Link from "next/link";
import type { Entry, EntryKind } from "../../generated/prisma/client";
import { adminConfigurationIssue, isAdmin } from "../../lib/admin-auth";
import { db } from "../../lib/db";
import { getContent, sections, type PortfolioProfile } from "../../lib/content";
import { groupTechnologies, techCategories, techCategory, techColors, techColor } from "../../lib/tech-stack";
import { socialLinksForProfile } from "../../lib/social-links";
import { deleteEntry, login, logout, saveEntry, saveProfile, updateSessionRequestStatus } from "./actions";
import SubmitButton from "./submit-button";
import { ExistingBlog } from "./blog-editor";
import { ThemeButton } from "../theme";
import styles from "./editor.module.css";
import type { PortfolioVisitor } from "../../generated/prisma/client";

export const metadata: Metadata = { title: "Portfolio editor", robots: { index: false, follow: false } };

const messages: Record<string, string> = {
  login: "That access key didn’t match.",
  invalid: "Check the field lengths, email, link, and display order.",
  avatar: "Choose a JPEG, PNG, or WebP photo up to 5 MB.",
  video: "Enter a YouTube link or an HTTPS link to an MP4 or WebM video.",
  technologies: "Add up to 16 technologies, each with a name of 48 characters or fewer.",
  social: "Use an HTTPS link for the matching platform, or an international phone number for WhatsApp.",
  "resume-size": "Choose a PDF resume up to 4 MB.",
  "resume-file": "The selected file does not look like a PDF. Choose a valid PDF resume.",
  missing: "This entry was already removed.",
  saved: "Changes saved.",
  "blog-saved": "Blog changes saved.",
  "blog-slug": "That slug is empty or already in use. Choose a different URL slug.",
  "blog-tags": "Use up to 12 tags, each no longer than 32 characters.",
  "session-updated": "Session request updated.",
};

const groups = [
  { kind: "EXPERIENCE", id: "experience", add: "Add experience" },
  { kind: "PROJECT", id: "projects", add: "Add project" },
  { kind: "TECH", id: "tech-stack", add: "Add technology" },
  { kind: "FAQ", id: "questions", add: "Add question" },
] as const satisfies readonly { kind: EntryKind; id: string; add: string }[];

function EntryForm({ kind, entry, add }: { kind: EntryKind; entry?: Entry; add: string }) {
  return (
    <form action={saveEntry} className={styles.fields}>
      <input type="hidden" name="kind" value={kind} />
      {entry && <input type="hidden" name="id" value={entry.id} />}
      {kind === "TECH" && <label>Category
        <input name="category" list="tech-category-options" maxLength={60} required
          placeholder="Choose or type a category" defaultValue={entry && techCategory(entry.category)} />
      </label>}
      <label>{kind === "TECH" ? "Name" : kind === "FAQ" ? "Question" : "Title"} <input name="title" required maxLength={120} defaultValue={entry?.title} /></label>
      {kind === "TECH" && <fieldset className={`${styles.full} ${styles.techColors}`}>
        <legend>Color</legend>
        <div>
          {techColors.map(({ value, label }) => <label key={value}>
            <input type="radio" name="color" value={value} required defaultChecked={techColor(entry?.color) === value} />
            <span className={`${styles.colorSwatch} ${styles[`swatch_${value}`]}`} aria-hidden="true" />
            {label}
          </label>)}
        </div>
      </fieldset>}
      {kind === "FAQ" && <>
        <label className={styles.full}>Answer <textarea name="description" rows={4} maxLength={2000} required defaultValue={entry?.description} /></label>
        <label>Display order <input name="position" type="number" required min={0} max={9999} defaultValue={entry?.position ?? 0} /></label>
      </>}
      {kind !== "TECH" && kind !== "FAQ" && <>
        <label>{kind === "PROJECT" ? "Role" : kind === "EXPERIENCE" ? "Company or dates" : "Subtitle"}
          <input name="subtitle" maxLength={120} defaultValue={entry?.subtitle} />
        </label>
        <label className={styles.full}>Description <textarea name="description" rows={3} maxLength={1000} defaultValue={entry?.description} /></label>
        <label className={styles.full}>Detailed page content
          <textarea name="longDescription" rows={8} maxLength={12000} defaultValue={entry?.longDescription ?? ""}
            placeholder={"Add the full story, outcomes, responsibilities, or implementation notes…\n\nMarkdown formatting is supported."} />
          <small>Shown on this entry’s detail page. Markdown is supported.</small>
        </label>
        <label>{kind === "PROJECT" ? "Live project URL" : "Link"} <input name="url" type="url" maxLength={2048} defaultValue={entry?.url} /></label>
        <label>Display order <input name="position" type="number" required min={0} max={9999} defaultValue={entry?.position ?? 0} /></label>
      </>}
      {kind === "PROJECT" && <>
        <label className={styles.full}>Demo video URL
          <input name="demoVideoUrl" type="url" maxLength={2048} defaultValue={entry?.demoVideoUrl ?? ""} />
          <small>Use a short HTTPS MP4 or WebM for a looping preview, or YouTube for a linked thumbnail.</small>
        </label>
        <label>Code URL <input name="codeUrl" type="url" maxLength={2048} defaultValue={entry?.codeUrl ?? ""} /></label>
        <label>Technologies <input name="technologies" maxLength={500} defaultValue={entry?.technologies?.join(", ")} />
          <small>Separate technology names with commas.</small>
        </label>
        <label className={`${styles.full} ${styles.checkbox}`}>
          <input type="checkbox" name="featured" defaultChecked={entry?.featured} />
          Featured project
        </label>
      </>}
      <div className={styles.full}>
        <SubmitButton pendingLabel="Saving…">{entry ? "Save entry" : add}</SubmitButton>
      </div>
    </form>
  );
}

function ExistingEntry({ entry, add }: { entry: Entry; add: string }) {
  return (
    <details className={styles.entry}>
      <summary>
        <span className={styles.entryName}>
          <strong>{entry.title}</strong>
          {entry.subtitle && <small>{entry.subtitle}</small>}
        </span>
        <span className={styles.summaryAction}>Edit</span>
      </summary>
      <div className={styles.entryBody}>
        <EntryForm entry={entry} kind={entry.kind} add={add} />
        <details className={styles.deleteEntry}>
          <summary>Delete entry</summary>
          <form action={deleteEntry}>
            <input type="hidden" name="id" value={entry.id} />
            <SubmitButton variant="danger" pendingLabel="Deleting…">Confirm deletion</SubmitButton>
          </form>
        </details>
      </div>
    </details>
  );
}

function EntrySection({ id, kind, add, entries }: { id: string; kind: EntryKind; add: string; entries: Entry[] }) {
  const categories = kind === "TECH" ? groupTechnologies(entries) : [];
  const options = new Set([...techCategories, ...categories.map(({ category }) => category)]);

  return (
    <section id={id} className={styles.panel} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>{sections[kind]}</h2>
      <div className={styles.entryList}>
        {entries.length === 0 && <p className={styles.empty}>No entries yet.</p>}
        {kind === "TECH" ? (
          <>
            <datalist id="tech-category-options">
              {Array.from(options, (option) => <option key={option} value={option} />)}
            </datalist>
            {categories.map(({ category, entries }) => (
              <div className={styles.categoryGroup} key={category}>
                <h3>{category}</h3>
                {entries.map((entry) => <ExistingEntry key={entry.id} entry={entry} add={add} />)}
              </div>
            ))}
          </>
        ) : entries.map((entry) => <ExistingEntry key={entry.id} entry={entry} add={add} />)}
        <details className={styles.entry}>
          <summary className={styles.addSummary}><span><span aria-hidden="true">＋ </span>{add}</span></summary>
          <div className={styles.entryBody}><EntryForm kind={kind} add={add} /></div>
        </details>
      </div>
    </section>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const configurationIssue = adminConfigurationIssue();
  const active = await isAdmin();
  const message = typeof status === "string" && Object.hasOwn(messages, status) ? messages[status] : "";

  return (
    <main className={styles.admin}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <span className={styles.brand}>Portfolio admin</span>
          <div className={styles.actions}>
            <Link href="/" className={styles.secondary}>View portfolio <span aria-hidden="true">↗</span></Link>
            <ThemeButton />
            {active && <form action={logout}>
              <SubmitButton variant="secondary" pendingLabel="Signing out…">Sign out</SubmitButton>
            </form>}
          </div>
        </div>
      </header>

      <div className={active ? styles.shell : styles.signIn}>
        {message && <p className={status === "saved" || status === "blog-saved" ? styles.success : styles.notice}
          role={status === "saved" || status === "blog-saved" ? "status" : "alert"}>{message}</p>}
        {active ? <Editor /> : (
          <section className={styles.panel} aria-labelledby="sign-in-title">
            <h1 id="sign-in-title">{configurationIssue ? "Editor setup" : "Sign in"}</h1>
            {configurationIssue ? <p role="alert">{configurationIssue}</p> : (
              <form className={styles.signInForm} action={login}>
                <label>Admin access key
                  <input name="accessKey" type="password" autoComplete="current-password" required maxLength={1024} />
                </label>
                <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
              </form>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function ProfileForm({ profile }: { profile: PortfolioProfile }) {
  return (
    <section id="profile" className={styles.panel} aria-labelledby="profile-heading">
      <h2 id="profile-heading">Profile</h2>
      <form action={saveProfile} className={styles.fields}>
        <label className={styles.full}>Name <input name="name" required maxLength={100} defaultValue={profile.name} /></label>
        <label className={styles.full}>Bio <textarea name="bio" rows={4} maxLength={1200} defaultValue={profile.bio} /></label>
        <label className={styles.full}>Interests &amp; hobbies
          <textarea name="interests" rows={3} maxLength={1000} defaultValue={profile.interests.join("\n")} placeholder={"Backend engineering\nAI\nMusic"} />
          <small>Enter one interest per line. Up to 16 items.</small>
        </label>
        <label className={styles.full}>Closing quote
          <textarea name="quote" rows={2} maxLength={500} defaultValue={profile.quote} placeholder="Stay curious. Keep building." />
          <small>Shown at the bottom of your portfolio.</small>
        </label>
        <label className={`${styles.full} ${styles.quoteToggle}`}>
          <input type="checkbox" name="quoteEnabled" defaultChecked={profile.quoteEnabled} />
          <span>Show closing quote</span>
        </label>
        <label className={styles.full}>Buy Me a Coffee URL
          <input name="buyMeACoffeeUrl" type="url" maxLength={2048} defaultValue={profile.buyMeACoffeeUrl ?? ""} placeholder="https://buymeacoffee.com/yourname" />
          <small>Shows a support button below the session request form.</small>
        </label>
        <div className={`${styles.photo} ${styles.full}`}>
          {profile.avatarVersion
            ? <img className="profile-avatar" src={`/profile-avatar/${profile.avatarVersion}`} alt="Current profile photo" width={64} height={64} />
            : <span className={styles.photoPlaceholder} aria-hidden="true">{profile.name.trim().charAt(0).toUpperCase()}</span>}
          <label>Mobile profile photo
            <input name="avatar" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="avatar-hint" />
            <small id="avatar-hint">JPEG, PNG, or WebP up to 5 MB.</small>
          </label>
        </div>
        <div className={`${styles.resume} ${styles.full}`}>
          <label>Resume PDF
            <input name="resume" type="file" accept="application/pdf,.pdf" aria-describedby="resume-hint" />
            <small id="resume-hint">PDF up to 4 MB. Uploading replaces the current resume.</small>
          </label>
          {profile.resumeVersion && <div className={styles.resumeCurrent}>
            <a href={`/profile-resume/${profile.resumeVersion}`} target="_blank" rel="noreferrer">View current resume ↗</a>
            <label className={styles.checkbox}><input type="checkbox" name="removeResume" /> Remove current resume</label>
          </div>}
        </div>
        <fieldset className={`${styles.full} ${styles.socialFields}`}>
          <legend>Social links</legend>
          <div className={styles.fields}>
            {socialLinksForProfile(profile.socialLinks).map(({ key, label, href }) => (
              <label key={key}>{label}
                <input name={key} type={key === "whatsapp" ? "text" : "url"} maxLength={2048} defaultValue={href} />
                {key === "whatsapp" && <small>Use a WhatsApp link or a number with its country code, starting with +.</small>}
              </label>
            ))}
            <label>Public email <input name="email" type="email" maxLength={254} defaultValue={profile.email} /></label>
          </div>
        </fieldset>
        <div className={styles.full}><SubmitButton pendingLabel="Saving…">Save profile</SubmitButton></div>
      </form>
    </section>
  );
}

async function Editor() {
  const content = await getContent();
  if (!content) {
    return <p className={styles.notice} role="alert">The portfolio database is unavailable. Check the DATABASE_URL host, connection, and credentials, then try again.</p>;
  }

  const { profile, entries } = content;
  const [blogs, sessionRequests] = await Promise.all([
    db().blogPost.findMany({ orderBy: [{ updatedAt: "desc" }], select: { id: true, title: true, slug: true, status: true, updatedAt: true } }),
    db().sessionRequest.findMany({ orderBy: [{ createdAt: "desc" }], take: 50 }),
  ]);
  let analyticsAvailable = true;
  let visitorCount = 0;
  let visitorsBySource: { source: string; _count: { visitorId: number } }[] = [];
  let recentVisitors: PortfolioVisitor[] = [];
  try {
    [visitorCount, visitorsBySource, recentVisitors] = await Promise.all([
      db().portfolioVisitor.count(),
      db().portfolioVisitor.groupBy({ by: ["source"], _count: { visitorId: true }, orderBy: { _count: { visitorId: "desc" } } }),
      db().portfolioVisitor.findMany({ orderBy: { lastSeenAt: "desc" }, take: 50 }),
    ]);
  } catch {
    analyticsAvailable = false;
  }
  const newSessionRequests = sessionRequests.filter(({ status }) => status === "NEW").length;
  const lists = groups.map((group) => ({ ...group, entries: entries.filter((entry) => entry.kind === group.kind) }));

  return (
    <>
      <h1>Portfolio editor</h1>
      <div className={styles.workspace}>
        <nav className={styles.navigation} aria-label="Editor sections">
          <a href="#profile">Profile</a>
          <a href="#analytics">Analytics</a>
          {lists.map(({ id, kind, entries }) => (
            <a key={id} href={"#" + id}>{sections[kind]} <span className={styles.count}>{entries.length}</span></a>
          ))}
          <a href="#blogs">Blogs <span className={styles.count}>{blogs.length}</span></a>
          <a href="#session-requests">Session requests <span className={styles.count}>{newSessionRequests}</span></a>
        </nav>
        <div className={styles.panels}>
          <ProfileForm profile={profile} />
          <section id="analytics" className={styles.panel} aria-labelledby="analytics-heading">
            <h2 id="analytics-heading">Visitor analytics</h2>
            <p className={styles.empty}>Visitors are grouped by their current saved UTM source. A browser ID is stored locally so repeat visits and source changes can be recognized.</p>
            {analyticsAvailable ? <>
              <div className={styles.analyticsSummary}>
                <article><strong>{visitorCount.toLocaleString()}</strong><span>Unique browser IDs</span></article>
                <article><strong>{visitorsBySource.length.toLocaleString()}</strong><span>Traffic sources</span></article>
              </div>
              <h3 className={styles.analyticsSubheading}>Sources</h3>
              {visitorsBySource.length ? <div className={styles.analyticsSources}>
                {visitorsBySource.map(({ source, _count }) => <div key={source}>
                  <span>{source}</span><strong>{_count.visitorId.toLocaleString()}</strong>
                </div>)}
              </div> : <p className={styles.empty}>No visitors recorded yet.</p>}
              <h3 className={styles.analyticsSubheading}>Recent visitors</h3>
              {recentVisitors.length ? <div className={styles.visitorTableWrap}>
                <table className={styles.visitorTable}>
                  <thead><tr><th>Source</th><th>Last page</th><th>Referrer</th><th>IP address</th><th>Last seen</th><th>Visits</th></tr></thead>
                  <tbody>{recentVisitors.map((visitor) => <tr key={visitor.visitorId}>
                    <td>{visitor.source}</td>
                    <td><code>{visitor.lastPath}</code></td>
                    <td>{visitor.referrer ?? "Direct"}</td>
                    <td><code>{visitor.ipAddress ?? "Unavailable"}</code></td>
                    <td><time dateTime={visitor.lastSeenAt.toISOString()}>{visitor.lastSeenAt.toLocaleString()}</time></td>
                    <td>{visitor.visitCount.toLocaleString()}</td>
                  </tr>)}</tbody>
                </table>
              </div> : <p className={styles.empty}>No visitor records yet.</p>}
              <p className={styles.analyticsNote}>IP addresses come from hosting request headers when available. VPNs and proxies may show a shared or masked address.</p>
            </> : <p className={styles.notice} role="status">Visitor analytics is waiting for its database migration. Run <code>pnpm run db:deploy</code> to create the visitor table.</p>}
          </section>
          {lists.map((list) => <EntrySection key={list.id} {...list} />)}
          <section id="blogs" className={styles.panel} aria-labelledby="blogs-heading">
            <div className={styles.blogListHeader}>
              <div><h2 id="blogs-heading">Blogs</h2><p className={styles.empty}>Manage drafts and published articles in the dedicated writing workspace.</p></div>
              <Link href="/admin/blogs/new" className={styles.primary}>＋ Write a blog</Link>
            </div>
            <div className={styles.entryList}>
              {blogs.length > 0 && <h3 className={styles.blogListHeading}>Saved articles</h3>}
              {blogs.map((post) => <ExistingBlog key={post.id} post={post} />)}
            </div>
          </section>
          <section id="session-requests" className={styles.panel} aria-labelledby="session-requests-heading">
            <h2 id="session-requests-heading">One-on-one session requests</h2>
            <p className={styles.empty}>New requests appear here. Reply by email to confirm a time with the person.</p>
            {sessionRequests.length ? <div className={styles.sessionRequestList}>
              {sessionRequests.map((request) => (
                <article className={styles.sessionRequest} key={request.id}>
                  <div className={styles.sessionRequestHeader}>
                    <div><strong>{request.name}</strong><span data-status={request.status}>{request.status === "NEW" ? "New" : "Reviewed"}</span></div>
                    <time dateTime={request.createdAt.toISOString()}>{request.createdAt.toLocaleString()}</time>
                  </div>
                  <p><strong>Topic:</strong> {request.topic}</p>
                  <p><strong>Availability:</strong> {request.availability}</p>
                  {request.note && <p className={styles.sessionRequestNote}>{request.note}</p>}
                  <div className={styles.sessionRequestActions}>
                    <a href={`mailto:${encodeURIComponent(request.email)}?subject=${encodeURIComponent("One-on-one session")}`}>{request.email}</a>
                    <form action={updateSessionRequestStatus}>
                      <input type="hidden" name="id" value={request.id} />
                      <input type="hidden" name="status" value={request.status === "NEW" ? "REVIEWED" : "NEW"} />
                      <SubmitButton variant="secondary" pendingLabel="Updating…">{request.status === "NEW" ? "Mark reviewed" : "Mark new"}</SubmitButton>
                    </form>
                  </div>
                </article>
              ))}
            </div> : <p className={styles.empty}>No session requests yet.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
