import { connection } from "next/server";
import { Suspense } from "react";
import { getContent, sampleContent } from "../lib/content";
import GitHubTracker from "./github-tracker";
import Portfolio from "./portfolio";

export default async function Home() {
  await connection();
  const content = await getContent({ cached: true });
  const github = <Suspense fallback={null}><GitHubTracker /></Suspense>;
  if (content) return <Portfolio {...content} github={github} />;
  if (process.env.NODE_ENV === "development") {
    return (
      <>
        <p className="wrap" role="status">Showing sample content because PostgreSQL rejected the configured credentials.</p>
        <Portfolio {...sampleContent} github={github} />
      </>
    );
  }
  return (
    <main className="block wrap">
      <h1>Portfolio temporarily unavailable</h1>
      <p>Please try again later.</p>
    </main>
  );
}
