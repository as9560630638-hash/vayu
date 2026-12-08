"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

type ScreenshotModalProps = {
  src: string | null;
  title?: string;
  subtitle?: string;
  status?: string;
  onClose: () => void;
  onVerify?: () => void;
  onReject?: () => void;
};

/**
 * Full-screen lightbox modal for viewing uploaded payment screenshots.
 */
export default function ScreenshotModal({
  src,
  title,
  subtitle,
  status,
  onClose,
  onVerify,
  onReject,
}: ScreenshotModalProps) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0, 0, 0, 0.86)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="vd-card max-w-2xl w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-3.5 flex items-center justify-between gap-4"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
        >
          <div className="min-w-0">
            <div className="font-display font-black text-base uppercase text-white truncate">
              {title || "Payment Screenshot"}
            </div>
            {subtitle && (
              <div className="font-mono-tech text-[0.65rem] mt-0.5 truncate" style={{ color: "#FF4F00" }}>
                {subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close screenshot preview"
            className="p-1.5 text-white/60 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex items-center justify-center bg-black/90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={title || "Payment screenshot"}
            className="max-h-[70vh] w-auto max-w-full object-contain rounded border border-white/10"
          />
        </div>

        {status === "PENDING" && (onVerify || onReject) && (
          <div
            className="px-5 py-3.5 flex items-center justify-end gap-2.5"
            style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
          >
            {onVerify && (
              <button
                type="button"
                onClick={onVerify}
                className="vd-btn vd-btn-sm"
                style={{
                  background: "rgba(16,185,129,0.14)",
                  border: "1px solid rgba(16,185,129,0.35)",
                  color: "#34d399",
                }}
              >
                Verify Payment ✓
              </button>
            )}
            {onReject && (
              <button
                type="button"
                onClick={onReject}
                className="vd-btn vd-btn-sm"
                style={{
                  background: "rgba(239,68,68,0.14)",
                  border: "1px solid rgba(239,68,68,0.35)",
                  color: "#f87171",
                }}
              >
                Reject ✗
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
