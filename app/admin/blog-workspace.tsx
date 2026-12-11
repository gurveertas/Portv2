import Link from "next/link";
import type { BlogPost } from "../../generated/prisma/client";
import { logout } from "./actions";
import BlogEditor from "./blog-editor";
import SubmitButton from "./submit-button";
import { ThemeButton } from "../theme";
import styles from "./editor.module.css";

type EditablePost = Pick<BlogPost, "id" | "title" | "slug" | "excerpt" | "content" | "tags" | "status">;

const messages: Record<string, string> = {
  "blog-saved": "Saved. Your changes are up to date.",
  "blog-slug": "That URL slug is already in use or could not be generated.",
  "blog-tags": "Use up to 12 tags, each no longer than 32 characters.",
  missing: "That blog was removed or could not be found.",
};

export default function BlogWorkspace({ post, status }: { post?: EditablePost; status?: string }) {
  const message = status ? messages[status] : undefined;
  return <main className={styles.admin}>
    <header className={styles.topbar}>
      <div className={styles.topbarInner}>
        <span className={styles.brand}>Portfolio admin <span aria-hidden="true">/</span> Blog workspace</span>
        <div className={styles.actions}>
          <Link href="/admin" className={styles.secondary}>All admin sections</Link>
          <Link href="/blogs" className={styles.secondary} target="_blank">View blogs ↗</Link>
          <ThemeButton />
          <form action={logout}><SubmitButton variant="secondary" pendingLabel="Signing out…">Sign out</SubmitButton></form>
        </div>
      </div>
    </header>
    <div className={`${styles.shell} ${styles.blogWorkspaceShell}`}>
      <div className={styles.workspaceHeading}>
        <div>
          <Link href="/admin" className={styles.workspaceBack}>← Back to admin</Link>
          <h1>{post ? "Edit article" : "Write a blog"}</h1>
          <p>Markdown writing space with linked notes, outline, and live preview.</p>
        </div>
        {post?.status === "PUBLISHED" && <Link href={`/blogs/${post.slug}`} className={styles.secondary} target="_blank">Open published page ↗</Link>}
      </div>
      {message && <p className={status === "blog-saved" ? styles.success : styles.notice} role={status === "blog-saved" ? "status" : "alert"}>{message}</p>}
      <BlogEditor post={post} />
    </div>
  </main>;
}
