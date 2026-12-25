import { useEffect } from "react";

const directions: Record<string, [number, number] | undefined> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// Some TV browsers send arrow keys without providing spatial focus navigation.
export function useRemoteNavigation() {
  useEffect(() => {
    if (!window.matchMedia) return;
    const remoteDisplay = window.matchMedia(
      "(min-width: 1200px) and (hover: none)",
    );
    function moveFocus(event: KeyboardEvent) {
      if (
        !remoteDisplay.matches ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const direction = directions[event.key];
      if (!direction) return;
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        (active.matches(
          "input, select, textarea, [contenteditable], [role=slider]",
        ) ||
          active.isContentEditable)
      )
        return;
      const rect =
        active instanceof HTMLElement && active !== document.body
          ? active.getBoundingClientRect()
          : null;
      const x = rect ? rect.left + rect.width / 2 : 0;
      const y = rect ? rect.top + rect.height / 2 : 0;
      const [dx, dy] = direction;
      let next: HTMLElement | null = null;
      let best = Infinity;
      for (const element of document.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
      )) {
        if (
          element === active ||
          element.classList.contains("skip-link") ||
          element.closest("[hidden], [inert], [aria-hidden='true']")
        )
          continue;
        const bounds = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        if (
          !bounds.width ||
          !bounds.height ||
          style.visibility === "hidden" ||
          style.opacity === "0" ||
          bounds.right <= 0 ||
          bounds.left >= innerWidth
        )
          continue;
        const vx = bounds.left + bounds.width / 2 - x;
        const vy = bounds.top + bounds.height / 2 - y;
        const forward = vx * dx + vy * dy;
        if (forward <= 1) continue;
        const sideways = Math.abs(vx * dy - vy * dx);
        const score = forward + sideways * 3;
        if (score < best) {
          best = score;
          next = element;
        }
      }
      if (next) {
        event.preventDefault();
        next.focus();
      }
    }
    window.addEventListener("keydown", moveFocus);
    return () => window.removeEventListener("keydown", moveFocus);
  }, []);
}
