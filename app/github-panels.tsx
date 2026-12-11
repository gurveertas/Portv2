"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function GitHubPanels({ months, left, right }: { months: ReactNode; left: ReactNode; right: ReactNode }) {
  const panels = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = panels.current;
    if (!element || CSS.supports("animation-timeline", "view()") ||
        typeof IntersectionObserver === "undefined") return;

    element.dataset.waiting = "";
    let revealFrame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      revealFrame = requestAnimationFrame(() => {
        delete element.dataset.waiting;
      });
    }, { rootMargin: "0px 0px -48px 0px" });

    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(revealFrame);
      delete element.dataset.waiting;
    };
  }, []);

  return (
    <div className="github-scroll" tabIndex={0} role="region" aria-label="Yearly activity grid">
      <div className="github-grid">
        <div className="github-months" aria-hidden="true">{months}</div>
        <div className="github-weekdays" aria-hidden="true">
          <span>Mon</span>
          <span>Wed</span>
          <span>Fri</span>
        </div>
        <div className="github-panels" ref={panels}>
          <div className="github-panel github-left">{left}</div>
          <div className="github-panel github-right">{right}</div>
        </div>
      </div>
    </div>
  );
}

