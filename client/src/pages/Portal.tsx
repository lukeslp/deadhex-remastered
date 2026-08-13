// Portal — Multi-game landing page with warm Martian branding
import { Link } from "wouter";

const games = [
  {
    id: "colony",
    title: "Micro Colony",
    subtitle: "Sol 1 of 15",
    description: "Your crew just landed. Eight colonists, one greenhouse seed, and fifteen sols to prove Mars can be home.",
    color: "#FF6B35",
    icon: "🏗️",
    featured: true,
  },
  {
    id: "crawl",
    title: "Micro Crawl",
    subtitle: "Dungeon Crawler",
    description: "Ten rooms. One boss. Rock-paper-scissors combat with goblins, skeletons, and worse.",
    color: "#8B5CF6",
    icon: "⚔️",
    featured: false,
  },
  {
    id: "moria",
    title: "Moria",
    subtitle: "Roguelike",
    description: "Descend through procedural mines. Loot, level, and hunt the Balrog before it hunts you.",
    color: "#DC2626",
    icon: "🔥",
    featured: false,
  },
  {
    id: "deadhex",
    title: "DeadHex",
    subtitle: "Hex Detective",
    description: "A murder on the station. Expand hex tiles, gather evidence, and name the killer — or lose your credibility trying.",
    color: "#06B6D4",
    icon: "🔍",
    featured: false,
  },
];

export default function Portal() {
  return (
    <div className="min-h-screen bg-[#0c0806] text-white overflow-hidden">
      {/* Warm ambient glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/3 w-[600px] h-[600px] bg-[#FF6B35]/[0.04] rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#8B2500]/[0.03] rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-10 md:py-16">
        {/* Header — brand-forward */}
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-2">
            <img
              src="/manus-storage/colony-logo_61d0c65d.png"
              alt="Micro Colony"
              className="w-9 h-9 rounded-md"
            />
            <div>
              <h1
                className="text-2xl md:text-3xl font-bold tracking-wide text-[#FFB74D]"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                MICRO COLONY
              </h1>
              <p className="text-[10px] font-mono tracking-[0.3em] text-white/30 uppercase">
                dr.eamer.dev / games
              </p>
            </div>
          </div>
        </header>

        {/* Featured Game — Micro Colony hero card */}
        <Link href="/colony">
          <div className="group relative rounded-2xl border border-[#FF6B35]/20 bg-gradient-to-br from-[#1a0e08] to-[#0c0806] p-6 md:p-8 mb-6 transition-all duration-300 hover:border-[#FF6B35]/40 hover:scale-[1.005] cursor-pointer overflow-hidden">
            {/* Background terrain image */}
            <div
              className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity duration-500"
              style={{
                backgroundImage: "url(/manus-storage/mars-terrain-texture_ef47aef2.png)",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0c0806]/90 via-[#0c0806]/60 to-transparent" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex-1">
                <p className="text-[10px] font-mono tracking-[0.2em] text-[#FF6B35] uppercase mb-2">
                  Featured Mission
                </p>
                <h2
                  className="text-3xl md:text-4xl font-bold mb-2 text-[#FFE0B2]"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  Micro Colony
                </h2>
                <p className="text-sm text-[#FFB74D]/70 leading-relaxed max-w-md">
                  {games[0].description}
                </p>
                <div className="mt-5 flex items-center gap-2 text-sm font-bold text-[#FF6B35] group-hover:translate-x-1 transition-transform">
                  <span>Begin Mission</span>
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              {/* Visual target thumbnail */}
              <div className="hidden md:block w-48 h-32 rounded-xl overflow-hidden border border-[#FF6B35]/10">
                <img
                  src="/manus-storage/colony-visual-target_d9bee79e.png"
                  alt="Mars Colony Diorama"
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>
        </Link>

        {/* Other Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {games.slice(1).map((game) => (
            <Link key={game.id} href={`/${game.id}`}>
              <div
                className="group relative rounded-xl border border-white/5 bg-white/[0.02] p-5 transition-all duration-300 hover:border-white/10 hover:bg-white/[0.04] cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">{game.icon}</span>
                  <h3
                    className="text-lg font-bold"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {game.title}
                  </h3>
                </div>
                <p className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: game.color }}>
                  {game.subtitle}
                </p>
                <p className="text-xs text-white/40 leading-relaxed">
                  {game.description}
                </p>
                <div className="mt-4 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: game.color }}>
                  Play →
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Footer */}
        <footer className="mt-14 text-center">
          <p className="text-white/15 text-[10px] font-mono tracking-wider">
            Babylon.js + React · Mobile-friendly · All games client-side
          </p>
        </footer>
      </div>
    </div>
  );
}
