// Micro Crawl — Full dungeon crawler game
import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { CrawlState, type CrawlStateData, RoomType, AttackType } from "../game/crawl/CrawlState";

const ROOM_COLORS: Record<RoomType, string> = {
  [RoomType.START]: "#4ade80",
  [RoomType.EMPTY]: "#6b7280",
  [RoomType.LOOT]: "#fbbf24",
  [RoomType.TRAP]: "#f87171",
  [RoomType.ENEMY]: "#c084fc",
  [RoomType.BOSS]: "#ef4444",
};

const ROOM_ICONS: Record<RoomType, string> = {
  [RoomType.START]: "🏠",
  [RoomType.EMPTY]: "·",
  [RoomType.LOOT]: "💰",
  [RoomType.TRAP]: "⚠️",
  [RoomType.ENEMY]: "💀",
  [RoomType.BOSS]: "👹",
};

export default function CrawlGame() {
  const [crawlState] = useState(() => new CrawlState());
  const [state, setState] = useState<CrawlStateData>(crawlState.getState());

  useEffect(() => {
    const unsub = crawlState.subscribe((s) => setState({ ...s }));
    return () => { unsub(); };
  }, [crawlState]);

  const handleMove = useCallback((roomId: number) => {
    crawlState.moveToRoom(roomId);
  }, [crawlState]);

  const handleAttack = useCallback((type: AttackType) => {
    crawlState.attack(type);
  }, [crawlState]);

  const handleRestart = useCallback(() => {
    crawlState.restart();
  }, [crawlState]);

  // Calculate grid bounds
  const minRow = Math.min(...state.rooms.map((r) => r.row));
  const maxRow = Math.max(...state.rooms.map((r) => r.row));
  const minCol = Math.min(...state.rooms.map((r) => r.col));
  const maxCol = Math.max(...state.rooms.map((r) => r.col));

  return (
    <div className="min-h-screen bg-[#0d0b1a] text-white flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-purple-900/30">
        <Link href="/" className="text-purple-400 hover:text-purple-300 text-xs font-mono">
          ← Portal
        </Link>
        <h1 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
          ⚔️ Micro Crawl
        </h1>
        <button onClick={handleRestart} className="text-xs font-mono text-purple-400 hover:text-purple-300">
          Restart
        </button>
      </header>

      {/* Player Stats */}
      <div className="flex items-center justify-between px-4 py-2 bg-purple-950/30 text-xs font-mono">
        <span>❤️ {state.player.health}/{state.player.maxHealth}</span>
        <span>⭐ {state.player.score}</span>
        <span>💰 {state.player.loot}</span>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
        {/* Dungeon Map */}
        <div className="flex-1 flex items-center justify-center">
          <div
            className="grid gap-1"
            style={{
              gridTemplateRows: `repeat(${maxRow - minRow + 1}, 48px)`,
              gridTemplateColumns: `repeat(${maxCol - minCol + 1}, 48px)`,
            }}
          >
            {state.rooms.map((room) => {
              const isCurrent = room.id === state.currentRoomId;
              const isReachable = state.rooms[state.currentRoomId]?.connections.includes(room.id);
              const isVisible = room.visited || isReachable;

              return (
                <button
                  key={room.id}
                  onClick={() => isReachable && !state.inCombat && handleMove(room.id)}
                  disabled={!isReachable || state.inCombat || state.gameOver}
                  className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center text-lg transition-all duration-200 ${
                    isCurrent
                      ? "border-white scale-110 shadow-lg shadow-purple-500/30"
                      : isReachable && !state.inCombat
                      ? "border-purple-500/50 hover:border-purple-400 hover:scale-105 cursor-pointer"
                      : "border-transparent"
                  } ${!isVisible ? "opacity-0" : ""}`}
                  style={{
                    gridRow: room.row - minRow + 1,
                    gridColumn: room.col - minCol + 1,
                    background: isVisible
                      ? isCurrent
                        ? `${ROOM_COLORS[room.type]}30`
                        : room.visited
                        ? `${ROOM_COLORS[room.type]}15`
                        : "rgba(139,92,246,0.1)"
                      : "transparent",
                  }}
                >
                  {isVisible && (
                    <span className={room.visited ? "" : "opacity-50"}>
                      {room.visited ? (room.cleared ? "✓" : ROOM_ICONS[room.type]) : "?"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Event / Combat Area */}
        <div className="min-h-[180px] rounded-xl border border-purple-900/30 bg-purple-950/20 p-4">
          {state.gameOver ? (
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                {state.victory ? "🎉 Victory!" : "💀 Defeated"}
              </h2>
              <p className="text-purple-300 text-sm mb-1">Score: {state.player.score}</p>
              <p className="text-purple-300/60 text-xs mb-4">{state.lastEvent}</p>
              <button onClick={handleRestart} className="px-6 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-bold transition-colors">
                New Dungeon
              </button>
            </div>
          ) : state.inCombat && state.currentEnemy ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-lg font-bold">{state.currentEnemy.name}</span>
                  <div className="w-32 h-2 bg-gray-800 rounded-full mt-1 overflow-hidden">
                    <div
                      className="h-full bg-red-500 transition-all duration-300"
                      style={{ width: `${(state.currentEnemy.health / state.currentEnemy.maxHealth) * 100}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs font-mono text-red-400">
                  {state.currentEnemy.health}/{state.currentEnemy.maxHealth}
                </span>
              </div>

              {/* Combat log */}
              <div className="text-xs font-mono text-purple-300/60 mb-3 max-h-16 overflow-y-auto">
                {state.combatLog.slice(-3).map((msg, i) => (
                  <p key={i}>{msg}</p>
                ))}
              </div>

              {/* Attack buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleAttack(AttackType.SLASH)}
                  className="py-3 rounded-lg bg-red-900/40 border border-red-700/50 hover:bg-red-800/50 text-sm font-bold transition-all active:scale-95"
                >
                  ⚔️ Slash
                </button>
                <button
                  onClick={() => handleAttack(AttackType.THRUST)}
                  className="py-3 rounded-lg bg-blue-900/40 border border-blue-700/50 hover:bg-blue-800/50 text-sm font-bold transition-all active:scale-95"
                >
                  🗡️ Thrust
                </button>
                <button
                  onClick={() => handleAttack(AttackType.BLOCK)}
                  className="py-3 rounded-lg bg-green-900/40 border border-green-700/50 hover:bg-green-800/50 text-sm font-bold transition-all active:scale-95"
                >
                  🛡️ Block
                </button>
              </div>
              <p className="text-[10px] text-center text-purple-400/40 mt-2 font-mono">
                Slash beats Thrust · Thrust beats Block · Block beats Slash
              </p>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-purple-200 text-sm">{state.lastEvent}</p>
              <p className="text-purple-400/40 text-xs mt-2 font-mono">
                Tap a connected room to move
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
