# Visual Accessibility Mode

Visual Accessibility Mode makes every sound and haptic cue understandable without relying on hearing or vibration. It is available from the three compact controls in the DeadHex header: speaker for sound, wave for haptics, and eye for visual cue labels. The preference is stored locally and restored on the next visit.

| Feedback event | Visible label | Visual treatment |
|---|---|---|
| Light action | Action confirmed | Neutral outlined status card |
| Reward | Reward found | Green label and plus icon |
| Positive result | Positive outcome | Green check label |
| Hazard | Warning | Yellow warning label |
| Win | Victory | Gold star label |
| Loss | Run ended | Rose close label |

The overlay uses one bounded opacity transition rather than a flashing sequence. It is non-interactive, appears for 2.4 seconds, and publishes its text through a polite live region for screen-reader users.
