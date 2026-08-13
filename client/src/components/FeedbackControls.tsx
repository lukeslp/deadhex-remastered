// FeedbackControls — compact persistent audio, haptic, and visual accessibility controls.
import { useEffect, useState } from "react";
import { feedback, type AccessibilityPreferences } from "../lib/feedback";

interface FeedbackControlsProps {
  accent?: string;
}

export default function FeedbackControls({ accent = "#FFB74D" }: FeedbackControlsProps) {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(() => feedback.getPreferences());

  useEffect(() => {
    const unsubscribe = feedback.subscribePreferences(setPreferences);
    return () => { unsubscribe(); };
  }, []);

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

  return (
    <div className="flex items-center gap-1" aria-label="Sensory feedback controls">
      <button
        type="button"
        onClick={toggleSound}
        aria-label={preferences.soundEnabled ? "Mute sound effects" : "Enable sound effects"}
        aria-pressed={preferences.soundEnabled}
        className="w-11 h-11 rounded-md border text-xs transition-colors"
        style={{ borderColor: `${accent}55`, color: preferences.soundEnabled ? accent : "rgba(255,255,255,0.35)", background: preferences.soundEnabled ? `${accent}12` : "transparent" }}
      >
        {preferences.soundEnabled ? "🔊" : "🔇"}
      </button>
      <button
        type="button"
        onClick={toggleHaptics}
        aria-label={preferences.hapticsEnabled ? "Disable haptic feedback" : "Enable haptic feedback"}
        aria-pressed={preferences.hapticsEnabled}
        className="w-11 h-11 rounded-md border text-xs transition-colors"
        style={{ borderColor: `${accent}55`, color: preferences.hapticsEnabled ? accent : "rgba(255,255,255,0.35)", background: preferences.hapticsEnabled ? `${accent}12` : "transparent" }}
      >
        {preferences.hapticsEnabled ? "⌁" : "○"}
      </button>
      <button
        type="button"
        onClick={toggleVisuals}
        aria-label={preferences.visualEnabled ? "Disable visual cue labels" : "Enable visual cue labels"}
        aria-pressed={preferences.visualEnabled}
        className="w-11 h-11 rounded-md border text-xs transition-colors"
        style={{ borderColor: `${accent}55`, color: preferences.visualEnabled ? accent : "rgba(255,255,255,0.35)", background: preferences.visualEnabled ? `${accent}12` : "transparent" }}
      >
        {preferences.visualEnabled ? "👁" : "◌"}
      </button>
    </div>
  );
}
