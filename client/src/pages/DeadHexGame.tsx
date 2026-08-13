// DeadHex — Hex grid detective mystery game
import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "wouter";
import { DeadHexState, type DeadHexStateData, TILE_COLORS, type TileInteraction } from "../game/deadhex/DeadHexState";
import FeedbackControls from "../components/FeedbackControls";
import { feedback } from "../lib/feedback";
import { createSeededRandom, runWithDemoRandom } from "../lib/autopilot";
import { isDemoMode } from "../lib/demo";

const HEX_SIZE = 38;
const SQRT3 = Math.sqrt(3);

function hexToPixel(q: number, r: number): { x: number; y: number } {
  const x = HEX_SIZE * (SQRT3 * q + (SQRT3 / 2) * r);
  const y = HEX_SIZE * (1.5 * r);
  return { x, y };
}

const INTERACTION_ICONS: Record<TileInteraction, string> = {
  root: "⊕", reveal: "👁", challenge: "🛡", prompt: "💬",
  deadend: "✕", trap: "🔥", foil: "🎭", evidence: "📋",
  suspect: "👤", solution: "🏆",
};

export default function DeadHexGame() {
  const demoRandom = useRef(createSeededRandom(0x44455848));
  const [hexState] = useState(() => isDemoMode() ? runWithDemoRandom(demoRandom.current, () => new DeadHexState()) : new DeadHexState());
  const [state, setState] = useState<DeadHexStateData>(hexState.getState());
  const [bestScore, setBestScore] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = hexState.subscribe((s) => setState({ ...s }));
    return () => { unsub(); };
  }, [hexState]);

  useEffect(() => {
    if (!isDemoMode()) return;
    const priority: TileInteraction[] = ["evidence", "suspect", "reveal", "challenge", "prompt", "root", "foil", "deadend", "trap", "solution"];
    const timer = window.setInterval(() => {
      const current = hexState.getState();
      if (current.gameOver) return;
      const next = priority
        .map((interaction) => current.tiles.find((tile) => !tile.expanded && tile.interaction === interaction))
        .find(Boolean) ?? current.tiles.find((tile) => !tile.expanded);
      if (!next) return;
      runWithDemoRandom(demoRandom.current, () => hexState.expandTile(next.id));
      feedback.trigger(next.interaction === "evidence" ? "loot" : next.interaction === "trap" ? "danger" : "tap");
    }, 850);
    return () => window.clearInterval(timer);
  }, [hexState]);

  useEffect(() => {
    setBestScore(Number(window.localStorage.getItem("deadhex-best-score") ?? "0"));
  }, []);

  useEffect(() => {
    if (!state.gameOver || !state.victory || state.score <= 0) return;
    const currentBest = Number(window.localStorage.getItem("deadhex-best-score") ?? "0");
    if (state.score > currentBest) {
      window.localStorage.setItem("deadhex-best-score", String(state.score));
      setBestScore(state.score);
    }
  }, [state.gameOver, state.score, state.victory]);

  const handleTileClick = useCallback((tileId: string) => {
    const current = hexState.getState();
    const tile = current.tiles.find((candidate) => candidate.id === tileId);
    hexState.expandTile(tileId);
    const next = hexState.getState();
    if (next.gameOver) {
      feedback.trigger(next.victory ? "victory" : "defeat");
    } else if (tile?.interaction === "evidence") {
      feedback.trigger("loot");
    } else if (tile?.interaction === "trap" || tile?.interaction === "foil") {
      feedback.trigger("danger");
    } else if (tile?.interaction === "challenge" || tile?.interaction === "suspect") {
      feedback.trigger("positive");
    } else {
      feedback.trigger("tap");
    }
  }, [hexState]);

  const handleStartAccusation = useCallback(() => {
    feedback.trigger("tap");
    hexState.startAccusation();
  }, [hexState]);

  const handleCancelAccusation = useCallback(() => {
    feedback.trigger("tap");
    hexState.cancelAccusation();
  }, [hexState]);

  const handleAccusation = useCallback((suspect: string) => {
    hexState.accuse(suspect);
    const next = hexState.getState();
    feedback.trigger(next.gameOver ? (next.victory ? "victory" : "defeat") : "danger");
  }, [hexState]);

  const handleRestart = useCallback(() => {
    feedback.trigger("tap");
    hexState.restart();
  }, [hexState]);

  // Pan handling
  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest(".hex-tile")) return;
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  const handlePointerUp = () => setDragging(false);

  // Calculate bounds for centering
  const allPositions = state.tiles.map((t) => hexToPixel(t.q, t.r));
  const centerX = allPositions.reduce((s, p) => s + p.x, 0) / (allPositions.length || 1);
  const centerY = allPositions.reduce((s, p) => s + p.y, 0) / (allPositions.length || 1);

  return (
    <div className="min-h-screen bg-[#060612] text-white flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-cyan-900/30 bg-[#060612] z-20">
        <Link href="/" className="text-cyan-400 hover:text-cyan-300 text-xs font-mono">← Portal</Link>
        <h1 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>🔍 DeadHex</h1>
        <div className="flex items-center gap-2">
          <FeedbackControls accent="#22D3EE" />
          <button onClick={handleRestart} className="text-xs font-mono text-cyan-400">New Case</button>
        </div>
      </header>

      {/* Resource bars */}
      <div className="flex items-center gap-4 px-4 py-2 bg-cyan-950/20 text-xs font-mono z-20">
        <div className="flex-1">
          <span className="text-cyan-300">Credibility</span>
          <div className="w-full h-2 bg-gray-800 rounded-full mt-0.5 overflow-hidden">
            <div className="h-full bg-cyan-500 transition-all" style={{ width: `${state.credibility}%` }} />
          </div>
        </div>
        <div className="flex-1">
          <span className="text-red-300">Alertness</span>
          <div className="w-full h-2 bg-gray-800 rounded-full mt-0.5 overflow-hidden">
            <div className="h-full bg-red-500 transition-all" style={{ width: `${state.alertness}%` }} />
          </div>
        </div>
        <span className="text-white/50">Turn {state.turns}/{state.maxTurns}</span>
        <span className="text-cyan-300/45">Record {bestScore}</span>
        {state.discoveredSuspects.length > 0 && (
          <button
            onClick={handleStartAccusation}
            className="px-3 py-1 bg-yellow-600/30 border border-yellow-600/50 rounded text-yellow-300 hover:bg-yellow-600/50 transition-colors"
          >
            Accuse
          </button>
        )}
      </div>

      {/* Hex grid area */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className="absolute"
          style={{
            left: `calc(50% + ${offset.x}px - ${centerX}px)`,
            top: `calc(50% + ${offset.y}px - ${centerY}px)`,
            transition: dragging ? "none" : "left 0.3s, top 0.3s",
          }}
        >
          {state.tiles.map((tile) => {
            const { x, y } = hexToPixel(tile.q, tile.r);
            const color = TILE_COLORS[tile.interaction];
            return (
              <button
                key={tile.id}
                className="hex-tile absolute flex flex-col items-center justify-center transition-all duration-200"
                style={{
                  left: x - HEX_SIZE + "px",
                  top: y - HEX_SIZE + "px",
                  width: HEX_SIZE * 2 + "px",
                  height: HEX_SIZE * 2 + "px",
                  clipPath: "polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)",
                  background: tile.expanded
                    ? `${color}30`
                    : `${color}60`,
                  border: "none",
                  opacity: tile.expanded ? 0.7 : 1,
                  transform: tile.expanded ? "scale(0.95)" : "scale(1)",
                }}
                onClick={(e) => { e.stopPropagation(); if (!tile.expanded) handleTileClick(tile.id); }}
                disabled={tile.expanded || state.gameOver}
              >
                <span className="text-lg">{INTERACTION_ICONS[tile.interaction]}</span>
                {tile.expanded && (
                  <span className="text-[8px] text-white/60 max-w-[50px] text-center leading-tight truncate">
                    {tile.content.slice(0, 20)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Messages */}
      <div className="px-4 py-2 bg-black/50 text-xs font-mono text-cyan-200/60 max-h-20 overflow-y-auto border-t border-cyan-900/20 z-20">
        {state.messages.slice(-4).reverse().map((msg, i) => (
          <p key={i} className={i === 0 ? "text-cyan-200" : ""}>{msg}</p>
        ))}
      </div>

      {/* Accusation modal */}
      {state.phase === "accusing" && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0a0a1f] border border-cyan-900/50 rounded-xl p-6 max-w-sm w-full">
            <h2 className="text-lg font-bold mb-4 text-cyan-300" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              Make Your Accusation
            </h2>
            <p className="text-xs text-cyan-200/50 mb-4">Warning: Wrong accusation costs 25 credibility!</p>
            <div className="space-y-2">
              {state.discoveredSuspects.map((suspect) => (
                <button
                  key={suspect}
                  onClick={() => handleAccusation(suspect)}
                  className="w-full text-left px-4 py-3 rounded-lg bg-cyan-900/20 border border-cyan-800/30 hover:bg-cyan-900/40 text-sm transition-colors"
                >
                  👤 {suspect}
                </button>
              ))}
            </div>
            <button
              onClick={handleCancelAccusation}
              className="mt-4 w-full py-2 bg-gray-800 rounded-lg text-sm hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Game Over */}
      {state.gameOver && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="text-center max-w-sm">
            <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {state.victory ? "🎉 CASE SOLVED" : "💀 CASE FAILED"}
            </h1>
            <p className="text-cyan-300 mb-2">
              {state.victory ? `Score: ${state.score}` : `The killer was ${state.mystery.killer}.`}
            </p>
            <p className="text-cyan-300/60 text-xs mb-1">Method: {state.mystery.method}</p>
            <p className="text-cyan-300/60 text-xs mb-1">Motive: {state.mystery.motive}</p>
            <p className="text-cyan-300/60 text-xs mb-6">Location: {state.mystery.location}</p>
            <button
              onClick={handleRestart}
              className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 rounded-lg font-bold transition-colors"
            >
              New Case
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
