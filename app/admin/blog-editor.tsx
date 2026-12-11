"use client";

import { useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import type { BlogPost } from "../../generated/prisma/client";
import MarkdownContent from "../markdown-content";
import { deleteBlog, saveBlog, uploadBlogImage } from "./actions";
import SubmitButton from "./submit-button";
import styles from "./editor.module.css";

type EditablePost = Pick<BlogPost, "id" | "title" | "slug" | "excerpt" | "content" | "tags" | "status">;
type BlogListPost = Pick<BlogPost, "id" | "title" | "slug" | "status" | "updatedAt">;
type Heading = { level: number; title: string; offset: number };

function headingsIn(markdown: string): Heading[] {
  const headings: Heading[] = [];
  let offset = 0;
  for (const line of markdown.split("\n")) {
    const match = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (match) headings.push({ level: match[1].length, title: match[2].replace(/[\*_~`]/g, ""), offset });
    offset += line.length + 1;
  }
  return headings;
}

const editorIcons: Record<string, ReactNode> = {
  h1: <><path d="M4 5v14M4 12h9M13 5v14"/><text x="15" y="9" stroke="none" fill="currentColor" fontSize="7">1</text></>,
  h2: <><path d="M4 5v14M4 12h9M13 5v14"/><text x="15" y="9" stroke="none" fill="currentColor" fontSize="7">2</text></>,
  h3: <><path d="M4 5v14M4 12h9M13 5v14"/><text x="15" y="9" stroke="none" fill="currentColor" fontSize="7">3</text></>,
  bold: <text x="5" y="17" stroke="none" fill="currentColor" fontSize="16" fontWeight="800">B</text>,
  italic: <text x="7" y="17" stroke="none" fill="currentColor" fontSize="16" fontStyle="italic" fontWeight="700">I</text>,
  strike: <><text x="4" y="17" stroke="none" fill="currentColor" fontSize="15">S</text><path d="M4 12h16"/></>,
  code: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14"/></>,
  highlight: <><path d="m4 16 9-9 5 5-9 9H4zM12 8l5 5M3 21h18"/><path d="M5 18h6"/></>,
  link: <><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></>,
  wikilink: <><path d="M9 7H6a3 3 0 0 0 0 6h3m6-6h3a3 3 0 0 1 0 6h-3m-8-3h10"/><path d="M8 17h8"/></>,
  outline: <><path d="M9 5h12M9 12h12M9 19h12"/><circle cx="4" cy="5" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="19" r="1"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  bullets: <><circle cx="5" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="18" r="1"/><path d="M10 6h10M10 12h10M10 18h10"/></>,
  numbered: <><text x="2" y="8" stroke="none" fill="currentColor" fontSize="7">1.</text><text x="2" y="14" stroke="none" fill="currentColor" fontSize="7">2.</text><text x="2" y="20" stroke="none" fill="currentColor" fontSize="7">3.</text><path d="M10 6h10M10 12h10M10 18h10"/></>,
  task: <><rect x="3" y="3" width="7" height="7" rx="1"/><path d="m5 6 1.5 1.5L9 4.8M13 6h8M3 15h7v7H3zM13 18h8"/></>,
  quote: <><path d="M10 11H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6v7a5 5 0 0 1-5 5m15-5h-5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6v7a5 5 0 0 1-5 5"/></>,
  callout: <><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"/><path d="M12 11v5m0-9h.01"/></>,
  fold: <><path d="m9 6 6 6-6 6M20 5H4m16 14H4"/></>,
  rule: <path d="M3 12h18"/>,
  table: <><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M9 4v16M15 4v16"/></>,
  blockcode: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5"/><path d="M13 5v14"/></>,
};

function ToolButton({ label, icon, onClick, disabled, pressed }: { label: string; icon: keyof typeof editorIcons; onClick: () => void; disabled?: boolean; pressed?: boolean }) {
  return <button className={styles.editorTool} type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} aria-pressed={pressed}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{editorIcons[icon]}</svg>
  </button>;
}

export function BlogEditor({ post }: { post?: EditablePost }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [tags, setTags] = useState(post?.tags.join(", ") ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">(post?.status ?? "DRAFT");
  const [mode, setMode] = useState<"write" | "split" | "preview">("split");
  const [showOutline, setShowOutline] = useState(false);
  const [importIssue, setImportIssue] = useState("");
  const [imageIssue, setImageIssue] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  function insert(before: string, after = "", placeholder = "text") {
    const element = textarea.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    setContent(content.slice(0, start) + before + selected + after + content.slice(end));
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function prefixLines(prefix: string) {
    const element = textarea.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const selected = content.slice(start, end) || "List item";
    const value = selected.split("\n").map((line) => prefix + line).join("\n");
    setContent(content.slice(0, start) + value + content.slice(end));
    requestAnimationFrame(() => element.focus());
  }

  function onEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === "b" || key === "i" || key === "k") {
      event.preventDefault();
      const shortcut: Record<string, [string, string]> = { b: ["**", "**"], i: ["*", "*"], k: ["[", "](https://)"] };
      insert(...shortcut[key]);
    } else if (event.altKey && ["1", "2", "3"].includes(key)) {
      event.preventDefault();
      insert("#".repeat(Number(key)) + " ", "");
    }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 100_000) { setImportIssue("Markdown and text imports must be 100 KB or smaller."); event.target.value = ""; return; }
    setContent(await file.text());
    if (!title && file.name) setTitle(file.name.replace(/\.(md|markdown|txt)$/i, "").replace(/[-_]+/g, " "));
    setMode("split");
    setImportIssue("");
    event.target.value = "";
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setImageIssue("");
    try {
      const data = new FormData();
      data.set("image", file);
      const result = await uploadBlogImage(data);
      if (result.error || !result.url) {
        setImageIssue(result.error ?? "The image could not be uploaded.");
      } else {
        const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/[\[\]\n\r]/g, "").trim() || "Blog image";
        insert(`![${alt}](`, ")", result.url);
      }
    } catch {
      setImageIssue("The image could not be uploaded. Please try again.");
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  }

  function downloadMarkdown() {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = (slug || title || "untitled-blog").replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "") + ".md";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function jumpToHeading(offset: number) {
    if (mode === "preview") setMode("split");
    requestAnimationFrame(() => {
      const element = textarea.current;
      if (!element) return;
      element.focus();
      element.setSelectionRange(offset, offset);
      const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight) || 24;
      const lineNumber = content.slice(0, offset).split("\n").length - 1;
      element.scrollTo({ top: lineNumber * lineHeight, behavior: "smooth" });
    });
  }

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(words / 220));
  const headings = headingsIn(content);

  return (
    <form action={saveBlog} className={styles.blogEditor}>
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className={styles.blogEssentials}>
        <label>Title
          <input name="title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Untitled" />
        </label>
        <label>Status
          <span className={styles.statusSelectWrap}>
            <select className={styles.statusSelect} name="status" value={status} onChange={(event) => setStatus(event.target.value as "DRAFT" | "PUBLISHED")}>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </span>
          <small className={styles.statusHint} aria-live="polite">
            {status === "DRAFT" ? "Private · only visible to you" : "Public · visible on your blog"}
          </small>
        </label>
      </div>
      <details className={styles.blogProperties}>
        <summary className={styles.blogPropertiesToggle}><span>More details</span><small>URL, summary, and tags</small></summary>
        <div className={styles.blogFields}>
          <label>URL slug
            <input name="slug" maxLength={180} value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Generated from the title when blank" />
          </label>
          <label>Tags
            <input name="tags" maxLength={400} value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Backend, AI, Learning" />
            <small>Separate with commas. Up to 12.</small>
          </label>
          <label className={styles.full}>Short introduction
            <textarea name="excerpt" rows={2} maxLength={320} value={excerpt} onChange={(event) => setExcerpt(event.target.value)} placeholder="A short summary shown with the article." />
          </label>
        </div>
      </details>
      <div className={styles.editorHeading}>
        <div><h2>Article</h2><p>Write in Markdown or plain text.</p></div>
        <div className={styles.editorFileActions}>
          <label className={styles.importButton} title="Import Markdown or text file" aria-label="Import Markdown or text file">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>
            <input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" onChange={importFile} />
          </label>
          <button className={`${styles.secondary} ${styles.iconAction}`} type="button" onClick={downloadMarkdown} aria-label="Export Markdown file" title="Export Markdown file">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
          </button>
          <SubmitButton pendingLabel="Saving…">{post ? "Save article" : "Save draft"}</SubmitButton>
        </div>
      </div>
      {importIssue && <p className={styles.notice} role="alert">{importIssue}</p>}
      <div className={styles.markdownToolbar} role="toolbar" aria-label="Markdown formatting">
        <ToolButton icon="h2" label="Heading 2 (Alt+2)" onClick={() => insert("## ", "")} />
        <ToolButton icon="bold" label="Bold (Ctrl+B)" onClick={() => insert("**", "**")} />
        <ToolButton icon="italic" label="Italic (Ctrl+I)" onClick={() => insert("*", "*")} />
        <ToolButton icon="link" label="Link (Ctrl+K)" onClick={() => insert("[", "](https://)")} />
        <ToolButton icon="image" label="Upload image from this device" disabled={uploadingImage}
          onClick={() => { setMode("split"); imageInput.current?.click(); }} />
        <ToolButton icon="bullets" label="Bulleted list" onClick={() => prefixLines("- ")} />
        <ToolButton icon="task" label="Task list" onClick={() => prefixLines("- [ ] ")} />
        <ToolButton icon="blockcode" label="Code block" onClick={() => insert(String.fromCharCode(96).repeat(3) + "\n", "\n" + String.fromCharCode(96).repeat(3))} />
        <ToolButton icon="outline" label="Toggle document outline" pressed={showOutline} onClick={() => setShowOutline((shown) => !shown)} />
        <details className={styles.editorMore}>
          <summary className={styles.editorTool} aria-label="More formatting tools" title="More formatting tools">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{editorIcons.more}</svg>
          </summary>
          <div className={styles.editorMoreTools}>
            <ToolButton icon="h1" label="Heading 1" onClick={() => insert("# ", "")} />
            <ToolButton icon="h3" label="Heading 3" onClick={() => insert("### ", "")} />
            <ToolButton icon="strike" label="Strikethrough" onClick={() => insert("~~", "~~")} />
            <ToolButton icon="code" label="Inline code" onClick={() => insert(String.fromCharCode(96), String.fromCharCode(96))} />
            <ToolButton icon="highlight" label="Highlight" onClick={() => insert("==", "==")} />
            <ToolButton icon="wikilink" label="Wikilink" onClick={() => insert("[[", "]]", "Linked note")} />
            <ToolButton icon="numbered" label="Numbered list" onClick={() => prefixLines("1. ")} />
            <ToolButton icon="quote" label="Quote" onClick={() => prefixLines("> ")} />
            <ToolButton icon="callout" label="Note callout" onClick={() => insert("> [!NOTE]\n> ", "")} />
            <ToolButton icon="fold" label="Collapsible callout" onClick={() => insert("> [!TIP]-\n> ", "")} />
            <ToolButton icon="rule" label="Horizontal rule" onClick={() => insert("\n---\n", "")} />
            <ToolButton icon="table" label="Table" onClick={() => insert("| Column | Column |\n| --- | --- |\n| Value | Value |\n", "", "")} />
          </div>
        </details>
        <div className={styles.editorModes}>
          <button type="button" aria-label="Write view" title="Write view" aria-pressed={mode === "write"} onClick={() => setMode("write")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 16 9-9 4 4-9 9H4zM12 8l4 4M4 20h16"/></svg>
          </button>
          <button type="button" aria-label="Split view" title="Split view" aria-pressed={mode === "split"} onClick={() => setMode("split")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></svg>
          </button>
          <button type="button" aria-label="Preview view" title="Preview view" aria-pressed={mode === "preview"} onClick={() => setMode("preview")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
      </div>
      <input ref={imageInput} className={styles.imagePicker} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={uploadImage} />
      {uploadingImage && <p className={styles.uploadStatus} role="status">Uploading image…</p>}
      {imageIssue && <p className={styles.notice} role="alert">{imageIssue}</p>}
      <div className={styles.markdownWorkspace} data-mode={mode} data-outline={showOutline ? "open" : "closed"}>
        {showOutline && <aside className={styles.markdownOutline} aria-label="Document outline">
          <h3>Outline</h3>
          {headings.length ? <ol>{headings.map((heading, index) => <li key={`${heading.offset}-${index}`} data-level={heading.level}>
            <button type="button" onClick={() => jumpToHeading(heading.offset)}>{heading.title}</button>
          </li>)}</ol> : <p>Add headings with # to build an outline.</p>}
        </aside>}
        <textarea ref={textarea} className={styles.markdownInput} name="content" rows={24} required maxLength={100000}
          value={content} onChange={(event) => setContent(event.target.value)} onKeyDown={onEditorKeyDown}
          placeholder={"Start writing in Markdown…\n\n# A heading\n\nA paragraph with **bold**, *italic*, and [[another note]].\n\n> [!TIP]\n> Add a note or helpful callout.\n\n- [ ] A task to complete"}
          aria-label="Blog article content" />
        <div className={styles.blogPreview + " markdown-body"} aria-label="Live Markdown preview" aria-live="polite">
          {content.trim() ? <MarkdownContent content={content} /> : <p>Your formatted article preview will appear here.</p>}
        </div>
      </div>
      <div className={styles.editorFooter}>
        <span>{words.toLocaleString()} words · {content.length.toLocaleString()} characters · about {readMinutes} min read</span>
      </div>
    </form>
  );
}

export default BlogEditor;

export function ExistingBlog({ post }: { post: BlogListPost }) {
  return (
    <details className={styles.entry}>
      <summary>
        <span className={styles.entryName}><strong>{post.title || "Untitled"}</strong><small>{post.status === "PUBLISHED" ? "Published" : "Draft"} · updated {post.updatedAt.toLocaleDateString()}</small></span>
        <span className={styles.summaryAction}>Manage</span>
      </summary>
      <div className={styles.blogManage}>
        <p>Article URL: <code>/blogs/{post.slug}</code></p>
        <div className={styles.blogManageActions}>
          <Link className={styles.secondary} href={`/admin/blogs/${post.id}`}>Open writing workspace</Link>
          {post.status === "PUBLISHED" && <Link className={styles.secondary} href={`/blogs/${post.slug}`} target="_blank">View published article ↗</Link>}
        </div>
        <details className={styles.deleteEntry}>
          <summary>Delete article</summary>
          <form action={deleteBlog}>
            <input type="hidden" name="id" value={post.id} />
            <SubmitButton variant="danger" pendingLabel="Deleting…">Confirm deletion</SubmitButton>
          </form>
        </details>
      </div>
    </details>
  );
}
