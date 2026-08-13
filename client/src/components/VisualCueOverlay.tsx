// VisualCueOverlay — text labels and a single low-motion visual emphasis for sensory events.
import { useEffect, useRef, useState } from "react";
import { feedback, type VisualCue } from "../lib/feedback";

export default function VisualCueOverlay() {
  const [cue, setCue] = useState<VisualCue | null>(null);
  const hideTimer = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = feedback.subscribeVisualCues((nextCue) => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      setCue(nextCue);
      hideTimer.current = window.setTimeout(() => setCue(null), 2400);
    });
    return () => { unsubscribe(); };
  }, []);

  useEffect(() => () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
  }, []);

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {cue ? `${cue.label}. ${cue.detail}` : ""}
      </div>
      {cue && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex justify-center px-4" role="status" aria-live="polite">
          <div
            className="flex max-w-sm items-center gap-3 rounded-xl border bg-black/90 px-4 py-3 shadow-2xl backdrop-blur-sm feedback-visual-cue"
            style={{ borderColor: `${cue.color}B3`, boxShadow: `0 0 0 3px ${cue.color}22` }}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg font-bold" style={{ backgroundColor: `${cue.color}26`, color: cue.color }} aria-hidden="true">
              {cue.icon}
            </span>
            <span className="min-w-0">
              <strong className="block text-sm text-white">{cue.label}</strong>
              <span className="block text-xs leading-5 text-white/70">{cue.detail}</span>
            </span>
          </div>
        </div>
      )}
    </>
  );
}
