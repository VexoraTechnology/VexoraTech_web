import { useEffect } from "react";

/**
 * Feeds pointer position to the cursor effects in index.css: `.spotlight` gets --mx/--my (a soft gold light that follows the
 * cursor) and `[data-tilt]` gets --rx/--ry (a gentle 3D tilt). One delegated listener serves every card on the page.
 * Nothing is attached on touch screens, and the tilt is skipped for people who prefer reduced motion.
 */
export function useCursorEffects(): void {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const onMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const spot = target?.closest<HTMLElement>(".spotlight") ?? null;
      const tilt = target?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (!spot && !tilt) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (spot) {
          const box = spot.getBoundingClientRect();
          spot.style.setProperty("--mx", `${event.clientX - box.left}px`);
          spot.style.setProperty("--my", `${event.clientY - box.top}px`);
        }
        if (tilt && !reduceMotion.matches) {
          const box = tilt.getBoundingClientRect();
          const x = (event.clientX - box.left) / box.width - 0.5;
          const y = (event.clientY - box.top) / box.height - 0.5;
          tilt.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
          tilt.style.setProperty("--rx", `${(-y * 9).toFixed(2)}deg`);
        }
      });
    };

    const onLeave = (event: PointerEvent) => {
      const tilt = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-tilt]") : null;
      if (!tilt || (event.relatedTarget instanceof Node && tilt.contains(event.relatedTarget))) return;
      tilt.style.setProperty("--rx", "0deg");
      tilt.style.setProperty("--ry", "0deg");
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onLeave, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
    };
  }, []);
}
