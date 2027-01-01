"use client";

/**
 * ScrollSection — 100vh slot that occupies the 60% content column opposite
 * the 3D framing. Odd `index` (1,3,5…) → content LEFT, 3D RIGHT. Even
 * (0,2,4…) → content RIGHT, 3D LEFT.  The 40% open side has NO background
 * so the persistent Canvas behind the DOM shows through unobstructed.
 *
 * On its own intersection-observer trigger, the section writes its index
 * into [[driftStore]] — which spins up the 900ms side-swap + drift pulse.
 */

import { useRef } from "react";
import { useDriftStore } from "./driftStore";

export interface ScrollSectionProps {
  index: number;
  children: React.ReactNode;
  /** 100vh by default — pass minHeight="auto" if the content is very tall. */
  minHeight?: string;
  /** Opt out of the 60/40 split on sections that need the full width. */
  fullWidth?: boolean;
  /** HTML anchor id for in-page navigation (e.g. "about"). */
  id?: string;
  /** Tint of the feathered content backdrop (default warm off-white). */
  contentBg?: "warm" | "ink";
}

export default function ScrollSection({
  index,
  children,
  minHeight = "100vh",
  fullWidth = false,
  id,
  contentBg = "warm",
}: ScrollSectionProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const activeIdx = useDriftStore((s) => s.activeSection);

  if (fullWidth) {
    return (
      <div ref={ref} id={id} data-section-idx={index} style={{ minHeight, position: "relative", zIndex: 1 }}>
        {children}
      </div>
    );
  }

  const isLeft = index % 2 === 1;
  const isActive = index === activeIdx;

  const warmSolid = "rgba(246,244,239,0.97)";
  const inkSolid = "rgba(18,16,14,0.96)";
  const solid = contentBg === "ink" ? inkSolid : warmSolid;

  const seamGradient = isLeft
    ? `linear-gradient(90deg, ${solid} 0%, ${solid} 62%, transparent 100%)`
    : `linear-gradient(90deg, transparent 0%, ${solid} 38%, ${solid} 100%)`;

  return (
    <div
      ref={ref}
      id={id}
      data-section-idx={index}
      className="relative flex items-center"
      style={{ minHeight, zIndex: 1 }}
    >
      <div
        className="relative px-10 py-16"
        style={{
          width: "50%",
          minHeight,
          marginLeft: isLeft ? 0 : "50%",
          display: "flex",
          alignItems: "center",
          /* Feathered seam — solid on the outer edge, fades to transparent
             along the interior edge where the 3D lives.  No box-shadow,
             no border, no visible rectangle. */
          background: seamGradient,
          transition: "opacity 0.5s ease, transform 0.6s cubic-bezier(.3,0,.2,1)",
          /* Inactive panels fade right down so overlapping two sections
             mid-scroll stops looking like doubled content. */
          opacity: isActive ? 1 : 0.08,
          transform: isActive ? "translateY(0)" : "translateY(14px)",
          color: contentBg === "ink" ? "#fff" : undefined,
        }}
      >
        <div style={{ width: "100%" }}>{children}</div>
      </div>
    </div>
  );
}
