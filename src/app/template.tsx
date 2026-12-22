"use client";

import { motion } from "motion/react";
import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Remounts on every navigation, so each page arrives with a gentle fade and a
 * short rise. Pages outside the app chrome skip it: sign-in has a fixed
 * backdrop and the landing page a pinned section, and a moving parent breaks both.
 */
export default function Template({ children }: { children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  if (segment === "sign-in" || segment === "welcome") return children;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
