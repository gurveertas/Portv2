import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "../../lib/content";
import { getPublishedBlogs } from "../../lib/blogs";
import { ThemeButton } from "../theme";

export const metadata: Metadata = {
  title: "Blogs",
  description: "Articles and notes by Gurveerpartap Singh.",
};

function blogPreviewImage(content: string) {
  const match = /!\[([^\]]*)\]\((?:<([^>]+)>|([^\s)]+))/m.exec(content);
  const src = match?.[2] ?? match?.[3];
  const isSafeSrc = src && (/^https?:\/\//i.test(src) || (src.startsWith("/") && !src.startsWith("//")));
  return isSafeSrc ? { src, alt: match?.[1] ?? "" } : null;
}

export default async function BlogsPage() {
  const [blogs, siteContent] = await Promise.all([
    getPublishedBlogs({ cached: true }),
    getContent({ cached: true }).catch(() => null),
  ]);
  const profile = siteContent?.profile;
  const interests = profile?.interests ?? [];

  return <main className="blogs-index wrap">
    <nav className="blogs-page-nav" aria-label="Blog navigation">
      <Link className="blogs-home-link" href="/">← Portfolio</Link>
      <div className="blogs-page-controls">
        <Link className="blogs-current-link" href="/blogs" aria-current="page">Blogs</Link>
        <ThemeButton />
      </div>
    </nav>
    <div className="blogs-layout">
      <section className="blogs-main" aria-labelledby="blogs-heading">
        <header className="blogs-index-heading">
          <p className="eyebrow">Notes & ideas</p>
          <h1 id="blogs-heading">Blogs</h1>
          <p>Thoughts, experiments, and things I’ve learned along the way.</p>
        </header>
        {blogs.length ? <div className="blog-grid">
          {blogs.map((blog) => {
            // Cached server data can deserialize Prisma Date values as ISO strings.
            const published = new Date(String(blog.publishedAt ?? blog.updatedAt));
            const preview = blogPreviewImage(blog.content);
            return <article className="blog-card" key={blog.id}>
              <Link className="blog-card-link" href={`/blogs/${blog.slug}`} aria-label={`Read article: ${blog.title}`}>
                <div className="blog-card-copy">
                  <div className="blog-card-meta">
                    <time dateTime={published.toISOString()}>
                      {published.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}
                    </time>
                    {blog.tags[0] && <span>{blog.tags[0]}</span>}
                  </div>
                  <h2>{blog.title}</h2>
                  {blog.excerpt && <p>{blog.excerpt}</p>}
                  {blog.tags.length > 0 && <ul className="blog-tags" aria-label="Topics">
                    {blog.tags.slice(0, 4).map((tag) => <li key={tag}>{tag}</li>)}
                  </ul>}
                  <span className="blog-read-link">Read article <span aria-hidden="true">↗</span></span>
                </div>
                <div className="blog-cover">
                  {preview
                    ? <img src={preview.src} alt={preview.alt} loading="lazy" />
                    : <span className="blog-cover-placeholder"><small>{blog.tags[0] ?? "Notes"}</small><strong>{blog.title}</strong></span>}
                </div>
              </Link>
            </article>;
          })}
        </div> : <p className="blogs-empty">No articles published yet. New writing will appear here soon.</p>}
      </section>
      <aside className="blog-author" aria-label="About the author">
        {profile?.avatarVersion
          ? <img className="blog-author-avatar" src={`/profile-avatar/${profile.avatarVersion}`} alt={`${profile.name} profile photo`} width={96} height={96} />
          : <div className="blog-author-avatar blog-author-initial" aria-hidden="true">{(profile?.name || "G").trim().charAt(0).toUpperCase()}</div>}
        <h2>{profile?.name || "Gurveerpartap Singh"}</h2>
        {profile?.bio && <p className="blog-author-bio">{profile.bio}</p>}
        {interests.length > 0 && <div className="blog-author-interests">
          <h3>Interests &amp; hobbies</h3>
          <ul>{interests.map((interest) => <li key={interest}>{interest}</li>)}</ul>
        </div>}
      </aside>
    </div>
  </main>;
}
