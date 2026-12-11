import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedBlogs } from "../../lib/blogs";
import { ThemeButton } from "../theme";

export const metadata: Metadata = {
  title: "Blogs",
  description: "Articles and notes by Gurveerpartap Singh.",
};

export default async function BlogsPage() {
  const blogs = await getPublishedBlogs({ cached: true });

  return <main className="blogs-index wrap">
    <nav className="blogs-page-nav" aria-label="Blog navigation">
      <Link className="blogs-home-link" href="/">← Portfolio</Link>
      <div className="blogs-page-controls">
        <Link className="blogs-current-link" href="/blogs" aria-current="page">Blogs</Link>
        <ThemeButton />
      </div>
    </nav>
    <header className="blogs-index-heading">
      <p className="eyebrow">Notes & ideas</p>
      <h1>Blogs</h1>
      <p>Thoughts, experiments, and things I’ve learned along the way.</p>
    </header>
    {blogs.length ? <div className="blog-grid">
      {blogs.map((blog) => {
        // Cached server data can deserialize Prisma Date values as ISO strings.
        const published = new Date(String(blog.publishedAt ?? blog.updatedAt));
        return <article className="blog-card" key={blog.id}>
          <div className="blog-card-meta">
            <time dateTime={published.toISOString()}>
              {published.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}
            </time>
            {blog.tags[0] && <span>{blog.tags[0]}</span>}
          </div>
          <h2><Link href={`/blogs/${blog.slug}`}>{blog.title}</Link></h2>
          {blog.excerpt && <p>{blog.excerpt}</p>}
          {blog.tags.length > 0 && <ul className="blog-tags" aria-label="Topics">
            {blog.tags.slice(0, 4).map((tag) => <li key={tag}>{tag}</li>)}
          </ul>}
          <Link className="blog-read-link" href={`/blogs/${blog.slug}`}>Read article <span aria-hidden="true">↗</span></Link>
        </article>;
      })}
    </div> : <p className="blogs-empty">No articles published yet. New writing will appear here soon.</p>}
  </main>;
}
