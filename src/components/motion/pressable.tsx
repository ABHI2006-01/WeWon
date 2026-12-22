"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface PressableProps {
  children: React.ReactNode;
  className?: string;
}

export function Pressable({ children, className }: PressableProps) {
  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 450, damping: 28 }}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.div>
  );
}
