// GameHUD — React overlay for colony management UI
// Glassmorphic panels over the Babylon canvas

import { useState } from "react";
import { ColonyState, type ColonyStateData } from "../game/ColonyState";
import { ASSIGNMENTS, BUILDINGS, type AssignmentKey } from "../game/constants";

interface GameHUDProps {
  colonyState: ColonyState;
  state: ColonyStateData;
}

export default function GameHUD({ colonyState, state }: GameHUDProps) {
  const [showPanel, setShowPanel] = useState(false);
  const [showLog, setShowLog] = useState(false);

  const effectiveColonists = colonyState.getEffectiveColonists();
  const totalAssigned = colonyState.getTotalAssigned();
  const remaining = effectiveColonists - totalAssigned;

  const handleEndTurn = () => {
    colonyState.endTurn();
  };

  const handleRestart = () => {
    colonyState.restart();
  };

  // Get buildable buildings
  const buildableBuildings = Object.entries(BUILDINGS).filter(([key, bld]) => {
    if (!bld.buildable) return false;
    if (state.buildings[key] >= bld.maxCount) return false;
    if (bld.requires.some((req) => !state.buildings[req])) return false;
    return true;
  });

  if (state.gameOver) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <div className="glass-panel p-8 text-center max-w-md mx-4">
          <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            {state.victory ? "🎉 MISSION COMPLETE" : "💀 COLONY LOST"}
          </h1>
          <p className="text-amber-200 mb-2">
            {state.victory
              ? `You survived ${state.maxSols} sols with a stability score of ${state.stabilityScore}!`
              : `Colony failed on Sol ${state.currentSol}.`}
          </p>
          <p className="text-sm text-amber-200/60 mb-6">
            {state.log[state.log.length - 1]?.text}
          </p>
          <button onClick={handleRestart} className="hud-button text-lg px-8 py-3">
            New Mission
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* Top Resource Bar */}
      <div className="pointer-events-auto absolute top-0 left-0 right-0 p-3">
        <div className="glass-panel px-4 py-2 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-4 text-sm font-mono">
            <span className="text-amber-300 font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              SOL {state.currentSol}/{state.maxSols}
            </span>
            <span title="Colonists">👤 {state.colonists}/{state.maxColonists}</span>
            <span title="Food">🌾 {state.resources.food}</span>
            <span title="Materials">⛏️ {state.resources.materials}</span>
            <span title="Energy">⚡ {state.resources.energy}</span>
          </div>
          <div className="flex items-center gap-4 text-sm font-mono">
            <span title="Morale">😊 {state.morale}%</span>
            <span title="Stability">📊 {state.stabilityScore}</span>
          </div>
        </div>
      </div>

      {/* Bottom Action Panel Toggle */}
      <div className="pointer-events-auto absolute bottom-0 left-0 right-0">
        {!showPanel && (
          <div className="flex justify-center gap-3 p-4">
            <button onClick={() => setShowPanel(true)} className="hud-button">
              Assign Crew
            </button>
            <button onClick={() => setShowLog(!showLog)} className="hud-button-secondary">
              Log
            </button>
            <button
              onClick={handleEndTurn}
              disabled={remaining < 0}
              className="hud-button-primary"
            >
              End Sol →
            </button>
          </div>
        )}

        {/* Assignment Panel */}
        {showPanel && (
          <div className="glass-panel mx-3 mb-3 p-4 max-h-[60vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-amber-300 font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                Crew Assignment
              </h2>
              <button onClick={() => setShowPanel(false)} className="text-amber-200/60 hover:text-amber-200">
                ✕
              </button>
            </div>

            <p className="text-xs text-amber-200/60 mb-3 font-mono">
              Available: {remaining >= 0 ? remaining : <span className="text-red-400">{remaining}</span>} / {effectiveColonists}
            </p>

            <div className="space-y-2">
              {ASSIGNMENTS.map((a) => (
                <div key={a.key} className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-amber-100">{a.label}</span>
                    <p className="text-xs text-amber-200/40 truncate">{a.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => colonyState.setAssignment(a.key, state.assignments[a.key] - 1)}
                      className="w-7 h-7 rounded bg-amber-900/50 text-amber-200 hover:bg-amber-800/50"
                    >−</button>
                    <span className="w-6 text-center font-mono text-amber-100">
                      {state.assignments[a.key]}
                    </span>
                    <button
                      onClick={() => colonyState.setAssignment(a.key, state.assignments[a.key] + 1)}
                      className="w-7 h-7 rounded bg-amber-900/50 text-amber-200 hover:bg-amber-800/50"
                    >+</button>
                  </div>
                </div>
              ))}
            </div>

            {/* Construction Selection */}
            {buildableBuildings.length > 0 && (
              <div className="mt-4 pt-3 border-t border-amber-200/10">
                <h3 className="text-sm text-amber-300 mb-2 font-bold">Build Project</h3>
                <div className="space-y-1">
                  {buildableBuildings.map(([key, bld]) => (
                    <button
                      key={key}
                      onClick={() => colonyState.setConstruction(state.selectedConstruction === key ? null : key)}
                      className={`w-full text-left px-3 py-2 rounded text-xs transition-colors ${
                        state.selectedConstruction === key
                          ? "bg-amber-600/30 text-amber-100"
                          : "bg-amber-900/20 text-amber-200/60 hover:bg-amber-900/40"
                      }`}
                    >
                      <span className="font-medium">{bld.name}</span>
                      <span className="ml-2 opacity-60">({bld.cost?.materials}m)</span>
                      <p className="opacity-50 mt-0.5">{bld.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setShowPanel(false)} className="hud-button-secondary text-sm">
                Close
              </button>
              <button
                onClick={() => { handleEndTurn(); setShowPanel(false); }}
                disabled={remaining < 0}
                className="hud-button-primary text-sm"
              >
                End Sol →
              </button>
            </div>
          </div>
        )}

        {/* Log Panel */}
        {showLog && !showPanel && (
          <div className="glass-panel mx-3 mb-16 p-3 max-h-[30vh] overflow-y-auto">
            <h3 className="text-xs text-amber-300 font-bold mb-2">Mission Log</h3>
            <div className="space-y-1">
              {state.log.slice(-8).reverse().map((entry, i) => (
                <p key={i} className="text-xs text-amber-200/60 font-mono">
                  <span className="text-amber-400">Sol {entry.sol}:</span> {entry.text}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Forecast */}
      {state.forecast && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2">
          <p className="text-xs text-amber-200/40 font-mono italic">{state.forecast}</p>
        </div>
      )}
    </div>
  );
}

