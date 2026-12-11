import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MarkdownContent from "../../markdown-content";
import { getBlogBySlug } from "../../../lib/blogs";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogBySlug(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt || `${post.title} — notes by Gurveerpartap Singh.`,
    openGraph: { title: post.title, description: post.excerpt || undefined, type: "article", publishedTime: post.publishedAt?.toISOString() },
  };
}

export default async function BlogArticle({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogBySlug(slug);
  if (!post) notFound();
  const published = post.publishedAt ?? post.updatedAt;
  const words = post.content.trim().split(/\s+/).filter(Boolean).length;

  return <main className="blog-article-page wrap">
    <nav className="article-nav" aria-label="Article navigation">
      <Link href="/blogs">← All blogs</Link>
      <Link href="/">Gurveerpartap Singh</Link>
    </nav>
    <article className="blog-article">
      <header className="blog-article-header">
        <p className="eyebrow">Blog · {published.toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" })} · {Math.max(1, Math.ceil(words / 220))} min read</p>
        <h1>{post.title}</h1>
        {post.excerpt && <p className="blog-article-excerpt">{post.excerpt}</p>}
        {post.tags.length > 0 && <ul className="blog-tags" aria-label="Topics">{post.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>}
      </header>
      <MarkdownContent content={post.content} className="markdown-body" />
      <footer className="blog-article-footer"><Link href="/blogs">← More articles</Link></footer>
    </article>
  </main>;
}
