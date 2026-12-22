"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { supabaseConfigured } from "@/lib/supabase/env";
import { ICON, NAV, type Room } from "./content";
import { DayScroll } from "./day-scroll";
import { Hero } from "./hero";
import { Trackers } from "./picker";
import { Closing, Footer, Harmony, Marquees, Principles, Questions, Themes } from "./sections";

/** Where every "Start" button leads. Without accounts set up, straight to the demo room. */
const ENTER = supabaseConfigured ? "/sign-in" : "/";

/**
 * The page a visitor sees before they have a room. It dresses itself with its
 * own copy of six themes (data-room), so trying one on here never changes the
 * theme saved for the app.
 */
export function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<Room>("cream");
  useReveals(root);

  return (
    <div className="lp" data-room={room} ref={root}>
      <a className="lp-skip" href="#main">
        Skip to the page
      </a>
      <Header />
      <main id="main">
        <Hero room={room} enter={ENTER} />
        <Marquees />
        <DayScroll />
        <Trackers />
        <Harmony />
        <Themes room={room} onChange={setRoom} />
        <Principles />
        <Questions />
        <Closing enter={ENTER} />
      </main>
      <Footer />
    </div>
  );
}

function Header() {
  const { scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const read = () => setScrolled(window.scrollY > 8);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  return (
    <header className="lp-header" data-scrolled={scrolled || undefined}>
      <div className="lp-wrap">
        <a className="lp-brand" href="#top">
          <span aria-hidden>{ICON.guitar}</span>
          Roomtone
        </a>
        <nav aria-label="Page">
          {NAV.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
        </nav>
        <Link className="lp-btn lp-btn-main" href={ENTER}>
          Start your room
        </Link>
      </div>
      <motion.div className="lp-progress" style={{ scaleX: scrollYProgress }} aria-hidden />
    </header>
  );
}

/**
 * Sections ease in as they are reached. Only what is still below the fold is
 * held back, and only once this has run, so the page is whole without it.
 */
function useReveals(root: React.RefObject<HTMLElement | null>) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!root.current || reduced) return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.dataset.reveal = "in";
          watch.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const items = [...root.current.querySelectorAll<HTMLElement>("[data-reveal]")];
    for (const el of items) {
      if (el.getBoundingClientRect().top < window.innerHeight) continue;
      el.dataset.reveal = "wait";
      watch.observe(el);
    }
    return () => {
      watch.disconnect();
      for (const el of items) if (el.dataset.reveal === "wait") el.dataset.reveal = "";
    };
  }, [root, reduced]);
}
