import type { Transition } from "framer-motion";

export const calmSpring: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};

export const snappySpring: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 28,
};

export const gentleEase = [0.22, 1, 0.36, 1] as const;
