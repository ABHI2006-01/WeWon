"use client";

import { motion, type Transition, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

const SOFT_SPRING: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 28,
  mass: 0.9,
};

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  immediate?: boolean;
  className?: string;
}

export function FadeIn({
  children,
  delay = 0,
  y = 16,
  immediate = false,
  className,
}: FadeInProps) {
  const transition: Transition = { ...SOFT_SPRING, delay };

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const staggerContainerVariants: Variants = {
  hidden: {},
  visible: (staggerDelay: number) => ({
    transition: {
      staggerChildren: staggerDelay,
      delayChildren: 0.04,
    },
  }),
};

const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SOFT_SPRING,
  },
};

interface StaggerContainerProps {
  children: React.ReactNode;
  staggerDelay?: number;
  immediate?: boolean;
  className?: string;
}

export function StaggerContainer({
  children,
  staggerDelay = 0.07,
  immediate = false,
  className,
}: StaggerContainerProps) {
  if (immediate) {
    return (
      <motion.div
        variants={staggerContainerVariants}
        custom={staggerDelay}
        initial="hidden"
        animate="visible"
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={staggerContainerVariants}
      custom={staggerDelay}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  return (
    <motion.div variants={staggerItemVariants} className={cn("h-full", className)}>
      {children}
    </motion.div>
  );
}
