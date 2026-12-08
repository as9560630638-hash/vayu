"use client";

import { useEffect, useRef } from "react";

export default function AnimateOnScroll({
  children,
  className = "",
  variant = "up",
  delay = 0,
  threshold = 0.12,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "up" | "left" | "right" | "scale";
  delay?: number;
  threshold?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const apply = () => {
            el.classList.add("in-view");
            el.style.animationDelay = delay ? `${delay}ms` : "";
          };
          delay ? setTimeout(apply, delay) : apply();
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [delay, threshold]);

  return (
    <div
      ref={ref}
      className={`vd-reveal vd-reveal-${variant} ${className}`}
    >
      {children}
    </div>
  );
}
