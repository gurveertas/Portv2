"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

// Estimate the width in ems so the same responsive size applies before and after hydration.
function letterWidth(letter: string) {
  const base = letter.normalize("NFD").replace(/\p{M}/gu, "");
  if (/^[ilIjtf'’]$/.test(base)) return 0.45;
  if (/^[MWmw@%&]$/.test(base)) return 1;
  if (/^[A-Z]$/.test(base)) return 0.82;
  if (/^[a-z0-9-]$/.test(base)) return 0.65;
  return 1.2;
}

export function Name({ name }: { name: string }) {
  const [outlined, setOutlined] = useState<Record<string, boolean>>({});
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const words = name.trim().split(/\s+/).map((word) =>
    Array.from(segmenter.segment(word), ({ segment }) => segment),
  );
  const stacked = words.length === 2;
  const widestWord = stacked
    ? Math.max(...words.map((letters) => letters.reduce((width, letter) => width + letterWidth(letter), 0)))
    : undefined;

  return (
    <h1 className={stacked ? "name name-stacked" : "name"}
      style={widestWord === undefined ? undefined : { "--name-width": widestWord } as CSSProperties}>
      <span className="sr-only">{name}</span>
      {words.map((letters, wordIndex) => (
        <span className="name-word" key={wordIndex}>
          {letters.map((segment, letterIndex) => {
            const key = wordIndex + "-" + letterIndex;
            return (
              <button key={key} className="letter" type="button" aria-label={segment}
                aria-pressed={Boolean(outlined[key])}
                onClick={() => setOutlined((previous) => ({ ...previous, [key]: !previous[key] }))}>
                <span aria-hidden="true">{segment}</span>
                <svg aria-hidden="true">
                  <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central">{segment}</text>
                </svg>
              </button>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

export function CardCarousel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const region = section.current;
    const panel = inner.current;
    const windowElement = viewport.current;
    const row = track.current;
    if (!region || !panel || !windowElement || !row) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let distance = 0;
    let frame = 0;
    let position = 0;
    let lastFrame = 0;

    function targetPosition() {
      return Math.max(0, Math.min(distance, -(region?.getBoundingClientRect().top ?? 0)));
    }

    function paint() {
      const progress = distance > 0 ? position / distance : 0;
      const lift = 12 * 4 * progress * (1 - progress);
      row?.style.setProperty("--offset", `${-position}px`);
      row?.style.setProperty("--lift", `${-lift}px`);
    }

    function render(now: number) {
      frame = 0;
      const target = targetPosition();
      if (target === 0 || target === distance || Math.abs(target - position) < 0.5) {
        position = target;
      } else {
        position += (target - position) * (1 - Math.exp(-(now - lastFrame) / 48));
        lastFrame = now;
        frame = requestAnimationFrame(render);
      }
      paint();
    }

    function onScroll() {
      if (frame) return;
      lastFrame = performance.now();
      frame = requestAnimationFrame(render);
    }

    function syncPosition() {
      cancelAnimationFrame(frame);
      frame = 0;
      position = targetPosition();
      paint();
    }

    function measure() {
      if (!row || !windowElement || !region || !panel) return;
      const canPin = !motion.matches && panel.offsetHeight < document.documentElement.clientHeight;
      distance = canPin ? Math.max(0, row.scrollWidth - windowElement.clientWidth) : 0;
      region.style.setProperty("--travel", `${distance}px`);
      region.toggleAttribute("data-pinned", distance > 0);
      syncPosition();
    }

    function revealFocus(event: FocusEvent) {
      if (!distance || !(event.target instanceof HTMLElement) || !region || !windowElement) return;
      const item = event.target.getBoundingClientRect();
      const bounds = windowElement.getBoundingClientRect();
      if (item.left >= bounds.left && item.right <= bounds.right) return;
      windowElement.scrollLeft = 0;
      const card = event.target.closest(".card");
      if (card instanceof HTMLElement) {
        window.scrollTo({
          top: window.scrollY + region.getBoundingClientRect().top + Math.min(distance, card.offsetLeft),
          behavior: "instant",
        });
        syncPosition();
      }
    }

    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    observer.observe(windowElement);
    observer.observe(row);
    motion.addEventListener("change", measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    row.addEventListener("focusin", revealFocus);
    measure();

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      row.removeEventListener("focusin", revealFocus);
    };
  }, []);

  return (
    <section id={id} className="card-carousel" ref={section} aria-labelledby={`${id}-title`}>
      <div className="card-carousel-inner wrap" ref={inner}>
        <h2 id={`${id}-title`}>{title}</h2>
        <div className="card-carousel-window" ref={viewport}>
          <div className="card-carousel-track" ref={track}>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
