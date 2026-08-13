// AccessibilityOnboarding — first-run preference setup for sound, haptics, and visual cue labels.
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { feedback, type AccessibilityPreferences } from "../lib/feedback";
import { isDemoMode } from "../lib/demo";

const ONBOARDING_KEY = "micro-games-accessibility-onboarding-seen";

interface PreferenceCardProps {
  icon: string;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}

function PreferenceCard({ icon, title, description, enabled, onToggle }: PreferenceCardProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      className={`w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${enabled ? "border-amber-300/70 bg-amber-300/10" : "border-white/20 bg-white/5"}`}
    >
      <span className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-black/30 text-lg" aria-hidden="true">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-3 text-sm font-semibold text-white">
            {title}
            <span className="rounded-full border border-current px-2 py-0.5 text-[11px] font-medium">{enabled ? "On" : "Off"}</span>
          </span>
          <span className="mt-1 block text-xs leading-5 text-white/70">{description}</span>
        </span>
      </span>
    </button>
  );
}

export default function AccessibilityOnboarding() {
  const [open, setOpen] = useState(() => typeof window !== "undefined" && !isDemoMode() && window.localStorage.getItem(ONBOARDING_KEY) !== "1");
  const [step, setStep] = useState(1);
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(() => feedback.getPreferences());

  useEffect(() => {
    const unsubscribe = feedback.subscribePreferences(setPreferences);
    return () => { unsubscribe(); };
  }, []);

  const finish = () => {
    window.localStorage.setItem(ONBOARDING_KEY, "1");
    setOpen(false);
  };

  const toggleSound = () => {
    const next = !feedback.getPreferences().soundEnabled;
    feedback.setSoundEnabled(next);
    if (next) feedback.trigger("tap");
  };

  const toggleHaptics = () => {
    const next = !feedback.getPreferences().hapticsEnabled;
    feedback.setHapticsEnabled(next);
    if (next) feedback.trigger("tap");
  };

  const toggleVisuals = () => {
    const next = !feedback.getPreferences().visualEnabled;
    feedback.setVisualEnabled(next);
    if (next) feedback.trigger("positive");
  };

  const preview = () => {
    if (!feedback.getPreferences().visualEnabled) {
      feedback.setVisualEnabled(true);
    }
    feedback.trigger("danger");
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) finish(); }}>
      <DialogContent
        showCloseButton={false}
        onPointerDownOutside={(event) => event.preventDefault()}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto border-amber-300/30 bg-[#15100e] p-5 text-white sm:max-w-md"
      >
        {step === 1 ? (
          <>
            <DialogHeader className="text-left">
              <p className="font-mono text-[11px] tracking-[0.18em] text-amber-300">PLAYER PREFERENCES · 1 OF 2</p>
              <DialogTitle className="text-2xl text-white">Make the games feel right.</DialogTitle>
              <DialogDescription className="text-sm leading-6 text-white/70">
                Pick the feedback that helps you play. You can change these controls in any game header later.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2" aria-label="Feedback preferences">
              <PreferenceCard icon="🔊" title="Sound effects" description="Short tones confirm actions, rewards, and hazards." enabled={preferences.soundEnabled} onToggle={toggleSound} />
              <PreferenceCard icon="⌁" title="Haptic feedback" description="Supported phones and controllers can use gentle vibration." enabled={preferences.hapticsEnabled} onToggle={toggleHaptics} />
              <PreferenceCard icon="👁" title="Visual cue labels" description="Every sound or vibration is also shown as a clear text label and icon." enabled={preferences.visualEnabled} onToggle={toggleVisuals} />
            </div>
            <DialogFooter className="mt-2">
              <button type="button" onClick={finish} className="min-h-11 rounded-lg px-3 text-sm text-white/70 underline-offset-4 hover:text-white hover:underline">Skip for now</button>
              <button type="button" onClick={() => setStep(2)} className="min-h-11 rounded-lg bg-amber-300 px-5 text-sm font-semibold text-black hover:bg-amber-200">Continue</button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader className="text-left">
              <p className="font-mono text-[11px] tracking-[0.18em] text-amber-300">VISUAL CUES · 2 OF 2</p>
              <DialogTitle className="text-2xl text-white">Nothing important is sound-only.</DialogTitle>
              <DialogDescription className="text-sm leading-6 text-white/70">
                With visual cues on, each reward, warning, win, or setback receives a brief high-contrast label. The label is also announced to screen readers.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl border border-white/15 bg-black/25 p-3 text-sm text-white/80">
              <strong className="text-white">Try it:</strong> activate the example to preview a warning label.
            </div>
            <DialogFooter className="mt-2">
              <button type="button" onClick={preview} className="min-h-11 rounded-lg border border-amber-300/60 px-4 text-sm font-semibold text-amber-200 hover:bg-amber-300/10">Show example</button>
              <button type="button" onClick={finish} className="min-h-11 rounded-lg bg-amber-300 px-5 text-sm font-semibold text-black hover:bg-amber-200">Start playing</button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
