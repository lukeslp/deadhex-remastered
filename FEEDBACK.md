# Interaction Feedback System

The portal uses a single browser-native feedback manager so its sound and haptic behavior remains small, consistent, and available in each standalone repository. Sound is synthesized through the Web Audio API rather than downloaded assets, while haptics use the optional Vibration API where a device supports it. Both controls persist locally and can be switched off independently.

| Cue | Audio character | Haptic pattern | Primary uses |
|---|---|---|---|
| `tap` | Soft high confirmation tick | 12 ms | Open/close panels and light selections |
| `assign` | Warm technical click | 10 ms | Colony crew changes and project selection |
| `move` | Low, restrained footstep | 8 ms | Moria movement and Crawl room movement |
| `attack` | Brief percussive impact | 18 ms | Crawl combat and Moria attacks |
| `loot` | Bright ascending chime | 10–30–18 ms | Treasure, evidence, and items |
| `build` | Two-note industrial rise | 15–40–25 ms | Colony construction completion |
| `positive` | Upward success cue | 12–40–20 ms | Successful discoveries and recovery |
| `danger` | Low warning pulse | 38–32–48 ms | Traps, storms, bad combat results, and alertness risk |
| `victory` | Short celebratory arpeggio | 18–45–28–45–38 ms | Successful mission, case, or boss completion |
| `defeat` | Falling low tone | 70–50–85 ms | Loss states |

The game calls feedback directly from user-initiated handlers. This lets browsers unlock audio without autoplay and keeps haptics responsive. Unsupported haptics fail silently rather than changing gameplay.
