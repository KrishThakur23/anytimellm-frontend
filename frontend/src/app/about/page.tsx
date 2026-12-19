"use client";

import React, { useRef } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { motion, useInView } from "framer-motion";

/* ═══════════════════════════════════════════════════════════════════
   DATA
   ═══════════════════════════════════════════════════════════════════ */

const creators = [
  {
    name: "Gaurav Pawar",
    description: "Empowering local businesses with AI tools to handle customer demands 24/7 with zero hassle.",
  },
  {
    name: "Krish Thakur",
    description: "Building scalable systems that power every conversation.",
  },
];

/* ═══════════════════════════════════════════════════════════════════
   ANIMATION
   ═══════════════════════════════════════════════════════════════════ */

const EASE = [0.22, 1, 0.36, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE, delay: i * 0.08 },
  }),
};

/* ═══════════════════════════════════════════════════════════════════
   COMPONENTS
   ═══════════════════════════════════════════════════════════════════ */

function CreatorsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2, once: true });

  return (
    <section className="py-12 md:py-20 px-6 md:px-16" ref={ref}>
      <div className="max-w-[1080px] mx-auto">
        <motion.span
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.6, ease: EASE }}
          className="text-[12px] tracking-[0.25em] text-[#999] uppercase block mb-12"
          style={{ fontFamily: "'SF Mono', 'Fira Code', monospace" }}
        >
          Team
        </motion.span>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-14"
          initial="hidden"
          animate={inView ? "visible" : "hidden"}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
        >
          {creators.map((creator, i) => (
            <motion.div key={creator.name} variants={fadeUp} custom={i} className="flex flex-col border-t border-[#eaeaea] pt-6 group">
              <span className="font-display text-[1.4rem] tracking-[-0.02em] font-semibold text-[#111] mb-1 group-hover:text-[#555] transition-colors">
                {creator.name}
              </span>
              <span className="text-[13px] text-[#888] mb-4 uppercase tracking-wider font-medium" style={{ fontFamily: "'SF Mono', 'Fira Code', monospace" }}>
                Creator
              </span>
              <p className="text-[15px] leading-[1.6] text-[#777]">
                {creator.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   PAGE
   ═══════════════════════════════════════════════════════════════════ */

export default function AboutPage() {
  const philRef = useRef<HTMLDivElement>(null);
  const philInView = useInView(philRef, { amount: 0.3, once: true });

  const closingRef = useRef<HTMLDivElement>(null);
  const closingInView = useInView(closingRef, { amount: 0.4, once: true });

  return (
    <div
      className="min-h-screen relative flex flex-col overflow-x-hidden"
      style={{
        backgroundColor: "#FAFAF7",
        color: "#111",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      <Header />

      {/* ── HERO ── */}
      <section className="pt-32 pb-20 md:pt-40 md:pb-28 px-6 text-center">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="text-[12px] tracking-[0.3em] text-[#999] uppercase mb-6"
          style={{ fontFamily: "'SF Mono', 'Fira Code', monospace" }}
        >
          About
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
          className="font-display text-[clamp(2.2rem,6vw,4.5rem)] leading-[1.08] tracking-[-0.04em] text-[#111] font-semibold max-w-[700px] mx-auto"
        >
          Software that
          <br />
          feels human.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}
          className="mt-6 text-[17px] leading-[1.7] text-[#999] max-w-[420px] mx-auto"
        >
          A small team obsessed with craft, building tools
          that empower businesses to serve customers better.
        </motion.p>
      </section>

      {/* ── PHILOSOPHY ── */}
      <section className="py-20 md:py-28 px-6 md:px-16" style={{ backgroundColor: "#F4F4F0" }}>
        <div ref={philRef} className="max-w-[960px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <motion.span
            initial={{ opacity: 0 }}
            animate={philInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.6, ease: EASE }}
            className="md:col-span-3 text-[12px] tracking-[0.25em] text-[#999] uppercase"
            style={{ fontFamily: "'SF Mono', 'Fira Code', monospace" }}
          >
            Philosophy
          </motion.span>
          <motion.div
            className="md:col-span-9 flex flex-col gap-6"
            initial="hidden"
            animate={philInView ? "visible" : "hidden"}
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.15 } },
            }}
          >
            <motion.h2
              variants={fadeUp}
              custom={0}
              className="font-display text-[clamp(1.5rem,3.5vw,2.25rem)] leading-[1.2] tracking-[-0.02em] text-[#111] font-semibold max-w-[560px]"
            >
              Technology should disappear into the experience it creates.
            </motion.h2>
            <motion.p
              variants={fadeUp}
              custom={1}
              className="text-[17px] leading-[1.75] text-[#777] max-w-[520px]"
            >
              AI should amplify human capability, not replace it.
              Simplicity is the result of immense effort, not its absence.
              We care about details most people won't notice, but everyone feels.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* ── CREATORS ── */}
      <CreatorsSection />

      {/* ── CLOSING ── */}
      <section className="py-24 md:py-32 px-6 text-center" style={{ backgroundColor: "#F4F4F0" }}>
        <motion.div
          ref={closingRef}
          className="max-w-[600px] mx-auto"
          initial="hidden"
          animate={closingInView ? "visible" : "hidden"}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.15 } },
          }}
        >
          <motion.p
            variants={fadeUp}
            custom={0}
            className="font-display text-[clamp(1.3rem,3vw,1.85rem)] leading-[1.4] tracking-[-0.02em] text-[#111] font-medium"
          >
            Great products aren't built by individuals.
          </motion.p>
          <motion.p
            variants={fadeUp}
            custom={1}
            className="font-display text-[clamp(1.3rem,3vw,1.85rem)] leading-[1.4] tracking-[-0.02em] text-[#999] font-medium mt-2"
          >
            They're built by teams who care
            <br className="hidden md:block" />
            about every detail.
          </motion.p>
          <motion.div variants={fadeUp} custom={2} className="mt-12">
            <Link
              href="/pricing"
              className="inline-flex items-center text-[13px] font-medium text-[#111] border-b border-[#111] pb-0.5 hover:text-[#666] hover:border-[#666] transition-colors duration-300"
            >
              See what we're building
              <svg className="ml-1.5 w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12h15m0 0l-6.75-6.75M19.5 12l-6.75 6.75" />
              </svg>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}
