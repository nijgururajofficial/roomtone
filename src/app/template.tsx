"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Remounts on every navigation, so each page arrives with a gentle fade and a
 * short rise. Pages outside the app chrome (sign-in) skip it: they carry a
 * fixed backdrop that a moving parent would drag along.
 */
export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/sign-in")) return children;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
