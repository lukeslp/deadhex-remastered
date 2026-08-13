// FeedbackControls — compact persistent audio, haptic, and visual accessibility controls.
import { useState } from "react";
import { feedback } from "../lib/feedback";

interface FeedbackControlsProps {
  accent?: string;
}

export default function FeedbackControls({ accent = "#FFB74D" }: FeedbackControlsProps) {
  const [soundEnabled, setSoundEnabled] = useState(() => feedback.isSoundEnabled());
  const [hapticsEnabled, setHapticsEnabled] = useState(() => feedback.isHapticsEnabled());
  const [visualEnabled, setVisualEnabled] = useState(() => feedback.isVisualEnabled());

  const toggleSound = () => {
    const next = !soundEnabled;
    feedback.setSoundEnabled(next);
    setSoundEnabled(next);
    if (next) feedback.trigger("tap");
  };

  const toggleHaptics = () => {
    const next = !hapticsEnabled;
    feedback.setHapticsEnabled(next);
    setHapticsEnabled(next);
    if (next) feedback.trigger("tap");
  };

  const toggleVisuals = () => {
    const next = !visualEnabled;
    feedback.setVisualEnabled(next);
    setVisualEnabled(next);
    if (next) feedback.trigger("positive");
  };

  return (
    <div className="flex items-center gap-1" aria-label="Sensory feedback controls">
      <button
        type="button"
        onClick={toggleSound}
        aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
        aria-pressed={soundEnabled}
        className="w-11 h-11 rounded-md border text-xs transition-colors"
        style={{ borderColor: `${accent}55`, color: soundEnabled ? accent : "rgba(255,255,255,0.35)", background: soundEnabled ? `${accent}12` : "transparent" }}
      >
        {soundEnabled ? "🔊" : "🔇"}
      </button>
      <button
        type="button"
        onClick={toggleHaptics}
        aria-label={hapticsEnabled ? "Disable haptic feedback" : "Enable haptic feedback"}
        aria-pressed={hapticsEnabled}
        className="w-11 h-11 rounded-md border text-xs transition-colors"
        style={{ borderColor: `${accent}55`, color: hapticsEnabled ? accent : "rgba(255,255,255,0.35)", background: hapticsEnabled ? `${accent}12` : "transparent" }}
      >
        {hapticsEnabled ? "⌁" : "○"}
      </button>
      <button
        type="button"
        onClick={toggleVisuals}
        aria-label={visualEnabled ? "Disable visual cue labels" : "Enable visual cue labels"}
        aria-pressed={visualEnabled}
        className="w-11 h-11 rounded-md border text-xs transition-colors"
        style={{ borderColor: `${accent}55`, color: visualEnabled ? accent : "rgba(255,255,255,0.35)", background: visualEnabled ? `${accent}12` : "transparent" }}
      >
        {visualEnabled ? "👁" : "◌"}
      </button>
    </div>
  );
}

