# Shared Accessibility Preference Storage

Sound effects, haptic feedback, and visual cue labels are stored together in the versioned local record `micro-games-accessibility-preferences-v1`. This single record is read by the global feedback manager, the header controls, first-time onboarding, and every game route. A change immediately updates all mounted controls and remains active when the player switches between Micro Colony, Micro Crawl, Moria, and DeadHex.

The store migrates the original individual local keys on first use, tolerates unavailable local storage, and listens for browser `storage` events so a preference changed in another open portal tab also updates safely.

