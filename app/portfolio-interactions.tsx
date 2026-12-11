"use client";

import { useEffect, useRef } from "react";

export default function PortfolioInteractions() {
  const cursor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = cursor.current;
    if (!dot) return;
    const root = document.documentElement;

    function hideCursor() {
      delete root.dataset.dotCursor;
    }

    function moveCursor(event: PointerEvent) {
      if (!dot || event.pointerType !== "mouse") {
        hideCursor();
        return;
      }
      dot.style.left = `${event.clientX}px`;
      dot.style.top = `${event.clientY}px`;
      root.dataset.dotCursor = "";
    }

    function leaveWindow(event: PointerEvent) {
      if (event.relatedTarget === null) hideCursor();
    }

    window.addEventListener("pointermove", moveCursor, { passive: true });
    window.addEventListener("pointerdown", moveCursor, { passive: true });
    window.addEventListener("pointerout", leaveWindow);
    window.addEventListener("blur", hideCursor);
    window.addEventListener("keydown", hideCursor);
    return () => {
      hideCursor();
      window.removeEventListener("pointermove", moveCursor);
      window.removeEventListener("pointerdown", moveCursor);
      window.removeEventListener("pointerout", leaveWindow);
      window.removeEventListener("blur", hideCursor);
      window.removeEventListener("keydown", hideCursor);
    };
  }, []);

  useEffect(() => {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let target = 0;
    let position = 0;
    let lastScroll = 0;
    let lastFrame = 0;
    let frame = 0;

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function animate(now: number) {
      frame = 0;
      if (Math.abs(window.scrollY - lastScroll) > 1) return;

      const remaining = target - position;
      const done = Math.abs(remaining) < 1;
      const elapsed = Math.max(1, now - lastFrame);
      position = done ? target : position + remaining * (1 - Math.exp(-elapsed / 65));
      lastFrame = now;
      window.scrollTo({ top: position, behavior: "instant" });
      lastScroll = window.scrollY;
      if (!done) frame = requestAnimationFrame(animate);
    }

    function onWheel(event: WheelEvent) {
      const pixelMode = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL;
      const fineDelta = pixelMode && (Math.abs(event.deltaY) < 50 || !Number.isInteger(event.deltaY));
      if (reducedMotion.matches || !event.cancelable || event.defaultPrevented || event.ctrlKey ||
          event.metaKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
          fineDelta || event.composedPath().some((item) =>
            item instanceof HTMLElement && item !== document.scrollingElement &&
            item.scrollHeight > item.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(item).overflowY)
          )) {
        stop();
        return;
      }

      if (frame && Math.abs(window.scrollY - lastScroll) > 1) stop();
      if (!frame) target = position = lastScroll = window.scrollY;
      const multiplier = pixelMode ? 1 : event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : window.innerHeight;
      const max = Math.max(0, (document.scrollingElement?.scrollHeight ?? 0) - window.innerHeight);
      target = Math.max(0, Math.min(max, target + event.deltaY * multiplier));
      if (target === position && !frame) return;

      event.preventDefault();
      if (!frame) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", stop);
    window.addEventListener("pointerdown", stop);
    reducedMotion.addEventListener("change", stop);
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
      reducedMotion.removeEventListener("change", stop);
    };
  }, []);

  return <div className="portfolio-cursor" ref={cursor} aria-hidden="true" />;
}
