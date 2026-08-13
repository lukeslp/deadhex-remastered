// Demo mode keeps automated capture unobstructed by first-time preference setup.
// Gameplay controls stay interactive; query it as any portal route plus ?demo.
export function isDemoMode() {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).has("demo");
}
