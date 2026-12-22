import confetti from "canvas-confetti";

const WEWON_CONFETTI_COLORS = [
  "#4F7A65",
  "#E69F45",
  "#8BB59F",
  "#F4C983",
  "#FAF8F5",
];

/**
 * Fires two tasteful low-gravity side bursts strictly in WeWon's warm palette.
 * Respects prefers-reduced-motion automatically.
 */
export function fireWeWonConfetti(): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (reducedMotion) {
    return () => undefined;
  }

  confetti({
    particleCount: 48,
    angle: 60,
    spread: 58,
    startVelocity: 34,
    gravity: 0.72,
    scalar: 0.92,
    ticks: 190,
    origin: { x: 0.05, y: 0.65 },
    colors: WEWON_CONFETTI_COLORS,
    disableForReducedMotion: true,
  });

  const timeoutId = window.setTimeout(() => {
    confetti({
      particleCount: 48,
      angle: 120,
      spread: 58,
      startVelocity: 34,
      gravity: 0.72,
      scalar: 0.92,
      ticks: 190,
      origin: { x: 0.95, y: 0.65 },
      colors: WEWON_CONFETTI_COLORS,
      disableForReducedMotion: true,
    });
  }, 120);

  return () => {
    window.clearTimeout(timeoutId);
  };
}
