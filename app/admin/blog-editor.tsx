"use client";

import { useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from "react";
import type { BlogPost } from "../../generated/prisma/client";
import MarkdownContent from "../markdown-content";
import { deleteBlog, saveBlog } from "./actions";
import SubmitButton from "./submit-button";
import styles from "./editor.module.css";

type EditablePost = Pick<BlogPost, "id" | "title" | "slug" | "excerpt" | "content" | "tags" | "status">;

function ToolButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return <button className={styles.editorTool} type="button" aria-label={label} title={label} onClick={onClick}>{children}</button>;
}

export function BlogEditor({ post }: { post?: EditablePost }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [tags, setTags] = useState(post?.tags.join(", ") ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">(post?.status ?? "DRAFT");
  const [preview, setPreview] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);

  function insert(before: string, after = "") {
    const element = textarea.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const selected = content.slice(start, end) || "text";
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
    const shortcut: Record<string, [string, string]> = { b: ["**", "**"], i: ["*", "*"], k: ["[", "](https://)"] };
    const selected = shortcut[event.key.toLowerCase()];
    if (selected) { event.preventDefault(); insert(...selected); }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) { event.target.value = ""; return; }
    setContent(await file.text());
    if (!title && file.name) setTitle(file.name.replace(/\.(md|markdown|txt)$/i, "").replace(/[-_]+/g, " "));
    setPreview(false);
    event.target.value = "";
  }

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(words / 220));

  return (
    <form action={saveBlog} className={styles.blogEditor}>
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className={styles.blogFields}>
        <label className={styles.full}>Title
          <input name="title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A clear, specific title" />
        </label>
        <label>URL slug
          <input name="slug" maxLength={180} value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Generated from the title when blank" />
        </label>
        <label>Status
          <select name="status" value={status} onChange={(event) => setStatus(event.target.value as "DRAFT" | "PUBLISHED")}>
            <option value="DRAFT">Draft · private</option>
            <option value="PUBLISHED">Published · public</option>
          </select>
        </label>
        <label className={styles.full}>Short introduction
          <textarea name="excerpt" rows={2} maxLength={320} value={excerpt} onChange={(event) => setExcerpt(event.target.value)} placeholder="A short summary shown in the portfolio." />
        </label>
        <label className={styles.full}>Tags
          <input name="tags" maxLength={400} value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Backend, AI, Learning" />
          <small>Separate tags with commas. Up to 12 tags.</small>
        </label>
      </div>
      <div className={styles.editorHeading}>
        <div><h3>Article</h3><p>Write plain text or Markdown. Imported .md and .txt files stay editable.</p></div>
        <label className={styles.importButton}>Import file
          <input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" onChange={importFile} />
        </label>
      </div>
      <div className={styles.markdownToolbar} role="toolbar" aria-label="Markdown formatting">
        <ToolButton label="Heading" onClick={() => insert("## ", "")}>H2</ToolButton>
        <ToolButton label="Bold (Ctrl+B)" onClick={() => insert("**", "**")}><strong>B</strong></ToolButton>
        <ToolButton label="Italic (Ctrl+I)" onClick={() => insert("*", "*")}><em>I</em></ToolButton>
        <ToolButton label="Inline code" onClick={() => insert(String.fromCharCode(96), String.fromCharCode(96))}>{"</>"}</ToolButton>
        <ToolButton label="Link (Ctrl+K)" onClick={() => insert("[", "](https://)")}>↗</ToolButton>
        <ToolButton label="Bulleted list" onClick={() => prefixLines("- ")}>• List</ToolButton>
        <ToolButton label="Numbered list" onClick={() => prefixLines("1. ")}>1. List</ToolButton>
        <ToolButton label="Quote" onClick={() => prefixLines("> ")}>“</ToolButton>
        <ToolButton label="Code block" onClick={() => insert(String.fromCharCode(96).repeat(3) + "\n", "\n" + String.fromCharCode(96).repeat(3))}>Code</ToolButton>
        <div className={styles.editorModes}>
          <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
        </div>
      </div>
      <textarea ref={textarea} className={styles.markdownInput} name="content" rows={20} required maxLength={100000}
        value={content} onChange={(event) => setContent(event.target.value)} onKeyDown={onEditorKeyDown}
        placeholder={"Start writing in Markdown…\n\n## A heading\n\nA paragraph with bold, italic, and monospace."}
        aria-label="Blog article content" style={preview ? { display: "none" } : undefined} />
      {preview && <div className={styles.blogPreview + " markdown-body"} aria-live="polite">
        {content.trim() ? <MarkdownContent content={content} /> : <p>Your formatted article preview will appear here.</p>}
      </div>}
      <div className={styles.editorFooter}>
        <span>{words.toLocaleString()} words · about {readMinutes} min read</span>
        <SubmitButton pendingLabel="Saving…">{post ? "Save article" : "Create article"}</SubmitButton>
      </div>
    </form>
  );
}

export function ExistingBlog({ post }: { post: EditablePost }) {
  return (
    <details className={styles.entry}>
      <summary>
        <span className={styles.entryName}><strong>{post.title || "Untitled"}</strong><small>{post.status === "PUBLISHED" ? "Published" : "Draft"} · /blogs/{post.slug}</small></span>
        <span className={styles.summaryAction}>Edit</span>
      </summary>
      <div className={styles.entryBody}>
        <BlogEditor post={post} />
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
