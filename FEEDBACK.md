# Interaction Feedback System

DeadHex uses a single browser-native feedback manager for sound, haptic, and visual cues. Sound is synthesized through the Web Audio API rather than downloaded assets, while haptics use the optional Vibration API where a device supports it. The preferences persist locally and can be switched off independently.

| Cue | Audio character | Haptic pattern | Primary uses |
|---|---|---|---|
| `tap` | Soft high confirmation tick | 12 ms | Open/close panels and light selections |
| `loot` | Bright ascending chime | 10–30–18 ms | Evidence discoveries |
| `positive` | Upward success cue | 12–40–20 ms | Challenges, suspect discoveries, and visual cue previews |
| `danger` | Low warning pulse | 38–32–48 ms | Traps, false leads, wrong accusations, and warning previews |
| `victory` | Short celebratory arpeggio | 18–45–28–45–38 ms | Solved cases |
| `defeat` | Falling low tone | 70–50–85 ms | Loss states |

During manual play, the game calls feedback directly from user-initiated handlers. This lets browsers unlock audio without autoplay and keeps haptics responsive. Demo mode also triggers cues during automated exploration, although audio may wait for a user gesture. Unsupported haptics fail silently rather than changing gameplay.
