"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

const storageKey = "portfolioVisitor";

type VisitorState = {
  visitorId: string;
  hasVisited: true;
  utmSource: string;
  firstVisitedAt: string;
  lastVisitedAt: string;
  sourceChangedAt: string;
};

function visitorId() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (parsed && typeof parsed === "object" && "visitorId" in parsed &&
          typeof parsed.visitorId === "string" && /^[0-9a-f-]{36}$/i.test(parsed.visitorId)) {
        return parsed.visitorId;
      }
    }
  } catch {
    // Storage can be unavailable in private browsing or under strict browser policies.
  }

  return crypto.randomUUID();
}

export default function PortfolioVisitTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  useEffect(() => {
    if (!pathname || pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/")) return;

    const now = new Date().toISOString();
    let existing: Partial<VisitorState> = {};
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === "object") existing = parsed as Partial<VisitorState>;
      }
    } catch {
      // Continue with a new visitor state if storage is malformed or unavailable.
    }

    const params = new URLSearchParams(query);
    const suppliedSource = params.get("utm_source")?.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 120);
    const previousSource = typeof existing.utmSource === "string" ? existing.utmSource : undefined;
    const sourceChanged = Boolean(suppliedSource && suppliedSource !== previousSource);
    const source = suppliedSource || previousSource || "Direct / untagged";
    const id = visitorId();
    const state: VisitorState = {
      visitorId: id,
      hasVisited: true,
      utmSource: source,
      firstVisitedAt: existing.firstVisitedAt || now,
      lastVisitedAt: now,
      sourceChangedAt: sourceChanged ? now : existing.sourceChangedAt || now,
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Still submit this visit; the server can record it for this page view.
    }

    try {
      const lastSent = sessionStorage.getItem("portfolioVisitLastSent");
      const signature = `${pathname}\n${source}`;
      if (lastSent) {
        const previous = JSON.parse(lastSent) as { signature?: unknown; at?: unknown };
        if (previous.signature === signature && typeof previous.at === "number" && Date.now() - previous.at < 3000) return;
      }
      sessionStorage.setItem("portfolioVisitLastSent", JSON.stringify({ signature, at: Date.now() }));
    } catch {
      // Session storage is only used to avoid duplicate requests in development.
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    void fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitorId: id, source, path: pathname, referrer: document.referrer }),
      keepalive: true,
      signal: controller.signal,
    }).catch(() => undefined).finally(() => window.clearTimeout(timeout));
  }, [pathname, query]);

  return null;
}
