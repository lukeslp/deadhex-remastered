# Accessibility Preference Storage

Sound effects, haptic feedback, and visual cue labels are stored together in the versioned local record `micro-games-accessibility-preferences-v1`. This single record is read by the global feedback manager, the header controls, and first-time onboarding. A change immediately updates all mounted controls and remains active on the next visit to DeadHex. The original storage key is retained for compatibility with existing preferences.

The feedback store migrates the original individual local keys on first use, tolerates unavailable local storage, and listens for browser `storage` events so a preference changed in another open tab on the same origin also updates. Onboarding completion and the best score use separate local storage keys; those features currently require local storage access.

