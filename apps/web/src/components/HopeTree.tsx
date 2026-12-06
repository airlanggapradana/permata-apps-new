"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  TREE_SPECIES,
  TREE_STAGES,
  type TreeSpecies,
} from "@/lib/treeProgress";

export function TreeSprite({
  species,
  level,
  eager = false,
}: {
  species: TreeSpecies;
  level: number;
  eager?: boolean;
}) {
  return (
    <Image
      src={`/images/hope-tree/${species}-${level}.webp`}
      alt=""
      width={320}
      height={284}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className="block h-auto w-full select-none"
    />
  );
}

function GrowthSequence({
  species,
  from,
  to,
  onDone,
}: {
  species: TreeSpecies;
  from: number;
  to: number;
  onDone: () => void;
}) {
  const [step, setStep] = useState(from + 1);
  const growsCanopy = step >= 4;

  return (
    <div key={step} className="relative" aria-hidden="true">
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.36 }}
      >
        <TreeSprite species={species} level={step - 1} eager />
      </motion.div>
      <motion.div
        className="origin-[50%_94%]"
        initial={{ opacity: 0, y: 3 }}
        animate={{
          opacity: 1,
          scaleX: growsCanopy ? [0.64, 1.06, 1] : [0.86, 1.04, 1],
          scaleY: growsCanopy ? [0.8, 1.04, 1] : [0.61, 1.06, 1],
          y: 0,
        }}
        transition={{ duration: 0.85, ease: "easeOut" }}
        onAnimationComplete={() => (step < to ? setStep(step + 1) : onDone())}
      >
        <TreeSprite species={species} level={step} eager />
      </motion.div>
      {[-65, -37, 10, 54, 76].map((x, index) => (
        <motion.span
          key={x}
          className="absolute left-1/2 top-[77%] size-1.5 rounded-[65%_25%] bg-[var(--tree-accent)] sm:size-2"
          initial={{ opacity: 0, x: x / 4, y: 0 }}
          animate={{
            opacity: [0, 0.65, 0],
            x,
            y: -(34 + (index % 3) * 19),
            rotate: x,
          }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.04 }}
        />
      ))}
    </div>
  );
}

export function HopeTree({
  level,
  species,
  growthFrom = null,
  ready = true,
  onGrowthComplete,
}: {
  level: number;
  species?: TreeSpecies | null;
  growthFrom?: number | null;
  ready?: boolean;
  onGrowthComplete?: (level: number) => void;
}) {
  const reducedMotion = useReducedMotion();
  const tree =
    TREE_SPECIES.find((option) => option.id === species) ?? TREE_SPECIES[0];
  const stage = TREE_STAGES[level - 1];
  const pendingGrowth = growthFrom !== null && growthFrom < level;
  const viewport = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = viewport.current;
    if (!element || !pendingGrowth || !ready || reducedMotion) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [pendingGrowth, ready, reducedMotion, level]);

  useEffect(() => {
    if (pendingGrowth && reducedMotion) onGrowthComplete?.(level);
  }, [pendingGrowth, reducedMotion, level, onGrowthComplete]);

  return (
    <figure className="mx-auto max-w-72 space-y-2">
      <div
        ref={viewport}
        className="relative isolate overflow-hidden rounded-[50%_50%_1.25rem_1.25rem] bg-[radial-gradient(ellipse_at_50%_70%,white_0%,var(--tree-tint)_70%)] px-2"
        style={
          {
            "--tree-tint": tree.color,
            "--tree-accent": tree.accent,
          } as CSSProperties
        }
        data-tree-level={level}
      >
        {pendingGrowth && reducedMotion === false && visible && ready ? (
          <GrowthSequence
            species={tree.id}
            from={growthFrom}
            to={level}
            key={`${tree.id}-${growthFrom}-${level}`}
            onDone={() => {
              setVisible(false);
              onGrowthComplete?.(level);
            }}
          />
        ) : (
          <TreeSprite
            species={tree.id}
            level={pendingGrowth && !reducedMotion ? growthFrom : level}
            eager
          />
        )}
      </div>
      <figcaption className="text-sm font-semibold text-fg" aria-live="polite">
        {tree.name} · Lv {level} · {stage}
      </figcaption>
    </figure>
  );
}

export default HopeTree;
