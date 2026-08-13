// Moria — Full roguelike with canvas rendering
import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "wouter";
import { MoriaState, type MoriaStateData, TileType, Direction } from "../game/moria/MoriaState";

const TILE_SIZE = 16;
const COLORS = {
  wall: "#4a3728",
  floor: "#1a1a2e",
  door: "#8B4513",
  stairDown: "#FFD700",
  stairUp: "#87CEEB",
  player: "#00FF00",
  fog: "#0a0a0f",
  explored: "#111118",
};

export default function MoriaGame() {
  const [moriaState] = useState(() => new MoriaState());
  const [state, setState] = useState<MoriaStateData>(moriaState.getState());
  const [showInventory, setShowInventory] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const unsub = moriaState.subscribe((s) => setState({ ...s }));
    return () => { unsub(); };
  }, [moriaState]);

  // Keyboard controls
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (state.gameOver) return;
      const keyMap: Record<string, Direction> = {
        ArrowUp: Direction.N, ArrowDown: Direction.S, ArrowLeft: Direction.W, ArrowRight: Direction.E,
        w: Direction.N, s: Direction.S, a: Direction.W, d: Direction.E,
        q: Direction.NW, e: Direction.NE, z: Direction.SW, c: Direction.SE,
      };
      if (e.key in keyMap) { e.preventDefault(); moriaState.move(keyMap[e.key]); }
      if (e.key === "." || e.key === " ") { e.preventDefault(); moriaState.waitTurn(); }
      if (e.key === "i") { e.preventDefault(); setShowInventory((v) => !v); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [moriaState, state.gameOver]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { dungeon, player, monsters, items, width, height } = state;
    canvas.width = width * TILE_SIZE;
    canvas.height = height * TILE_SIZE;

    // Clear
    ctx.fillStyle = COLORS.fog;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw tiles
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = dungeon[y][x];
        if (!tile.explored && !tile.visible) continue;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        if (tile.visible) {
          switch (tile.type) {
            case TileType.WALL: ctx.fillStyle = COLORS.wall; break;
            case TileType.FLOOR: ctx.fillStyle = COLORS.floor; break;
            case TileType.DOOR: ctx.fillStyle = COLORS.door; break;
            case TileType.STAIR_DOWN: ctx.fillStyle = COLORS.stairDown; break;
            case TileType.STAIR_UP: ctx.fillStyle = COLORS.stairUp; break;
          }
        } else {
          ctx.fillStyle = COLORS.explored;
        }
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        // Stairs symbol
        if (tile.visible && tile.type === TileType.STAIR_DOWN) {
          ctx.fillStyle = "#000";
          ctx.font = `${TILE_SIZE - 2}px monospace`;
          ctx.fillText(">", px + 3, py + TILE_SIZE - 3);
        }
      }
    }

    // Draw items (visible only)
    items.forEach((item) => {
      if (!dungeon[item.pos.y][item.pos.x].visible) return;
      ctx.fillStyle = item.color;
      ctx.font = `bold ${TILE_SIZE - 2}px monospace`;
      ctx.fillText(item.symbol, item.pos.x * TILE_SIZE + 3, item.pos.y * TILE_SIZE + TILE_SIZE - 3);
    });

    // Draw monsters (visible only)
    monsters.forEach((m) => {
      if (!dungeon[m.pos.y][m.pos.x].visible) return;
      ctx.fillStyle = m.color;
      ctx.font = `bold ${TILE_SIZE}px monospace`;
      ctx.fillText(m.symbol, m.pos.x * TILE_SIZE + 2, m.pos.y * TILE_SIZE + TILE_SIZE - 2);
    });

    // Draw player
    ctx.fillStyle = COLORS.player;
    ctx.font = `bold ${TILE_SIZE}px monospace`;
    ctx.fillText("@", player.pos.x * TILE_SIZE + 2, player.pos.y * TILE_SIZE + TILE_SIZE - 2);
  }, [state]);

  // Touch/click movement
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (state.gameOver) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const tx = Math.floor((e.clientX - rect.left) * scale / TILE_SIZE);
    const ty = Math.floor((e.clientY - rect.top) * scale / TILE_SIZE);
    const dx = tx - state.player.pos.x;
    const dy = ty - state.player.pos.y;
    if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0)) {
      // Find matching direction
      for (const [dir, [ox, oy]] of Object.entries({
        [Direction.N]: [0, -1], [Direction.S]: [0, 1], [Direction.E]: [1, 0], [Direction.W]: [-1, 0],
        [Direction.NE]: [1, -1], [Direction.NW]: [-1, -1], [Direction.SE]: [1, 1], [Direction.SW]: [-1, 1],
      })) {
        if (ox === dx && oy === dy) {
          moriaState.move(Number(dir) as Direction);
          break;
        }
      }
    }
  }, [moriaState, state.player.pos, state.gameOver]);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-red-900/30 bg-[#0a0a0f]">
        <Link href="/" className="text-red-400 hover:text-red-300 text-xs font-mono">← Portal</Link>
        <h1 className="text-lg font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>🔥 Moria</h1>
        <button onClick={() => moriaState.restart()} className="text-xs font-mono text-red-400">Restart</button>
      </header>

      {/* Stats bar */}
      <div className="flex items-center gap-3 px-4 py-1.5 bg-red-950/20 text-xs font-mono flex-wrap">
        <span>HP: {state.player.hp}/{state.player.maxHp}</span>
        <span>MP: {state.player.mp}/{state.player.maxMp}</span>
        <span>Lv: {state.player.level}</span>
        <span>DL: {state.dungeonLevel}</span>
        <span>ATK: {state.player.atk}</span>
        <span>DEF: {state.player.def}</span>
        <span>Gold: {state.player.gold}</span>
        <button onClick={() => setShowInventory(!showInventory)} className="ml-auto text-yellow-400 hover:text-yellow-300">
          [i]nventory ({state.player.inventory.length})
        </button>
      </div>

      {/* Game canvas */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-2">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="border border-red-900/20 rounded cursor-crosshair"
          style={{ maxWidth: "100%", imageRendering: "pixelated" }}
        />
      </div>

      {/* Mobile D-pad */}
      <div className="md:hidden grid grid-cols-3 gap-1 p-2 max-w-[180px] mx-auto mb-2">
        <button onClick={() => moriaState.move(Direction.NW)} className="dpad-btn">↖</button>
        <button onClick={() => moriaState.move(Direction.N)} className="dpad-btn">↑</button>
        <button onClick={() => moriaState.move(Direction.NE)} className="dpad-btn">↗</button>
        <button onClick={() => moriaState.move(Direction.W)} className="dpad-btn">←</button>
        <button onClick={() => moriaState.waitTurn()} className="dpad-btn">·</button>
        <button onClick={() => moriaState.move(Direction.E)} className="dpad-btn">→</button>
        <button onClick={() => moriaState.move(Direction.SW)} className="dpad-btn">↙</button>
        <button onClick={() => moriaState.move(Direction.S)} className="dpad-btn">↓</button>
        <button onClick={() => moriaState.move(Direction.SE)} className="dpad-btn">↘</button>
      </div>

      {/* Messages */}
      <div className="px-4 py-2 bg-black/50 text-xs font-mono text-red-200/60 max-h-16 overflow-y-auto border-t border-red-900/20">
        {state.messages.slice(-4).reverse().map((msg, i) => (
          <p key={i} className={i === 0 ? "text-red-200" : ""}>{msg}</p>
        ))}
      </div>

      {/* Inventory modal */}
      {showInventory && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setShowInventory(false)}>
          <div className="bg-[#1a1a2e] border border-red-900/30 rounded-xl p-4 max-w-sm w-full max-h-[60vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Inventory</h2>
            {state.player.inventory.length === 0 ? (
              <p className="text-red-200/40 text-sm">Empty.</p>
            ) : (
              <div className="space-y-1">
                {state.player.inventory.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => { moriaState.useItem(item.id); }}
                    className="w-full text-left px-3 py-2 rounded bg-red-900/20 hover:bg-red-900/40 text-sm transition-colors"
                  >
                    <span style={{ color: item.color }}>{item.symbol}</span> {item.name}
                    <span className="text-red-200/40 ml-2 text-xs">(use)</span>
                  </button>
                ))}
              </div>
            )}
            <button onClick={() => setShowInventory(false)} className="mt-4 w-full py-2 bg-red-900/30 rounded text-sm hover:bg-red-900/50">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Game Over overlay */}
      {state.gameOver && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {state.victory ? "🎉 VICTORY!" : "💀 YOU DIED"}
            </h1>
            <p className="text-red-300 mb-2">Level {state.player.level} {state.player.charClass}</p>
            <p className="text-red-300/60 text-sm mb-6">Dungeon Level {state.dungeonLevel} · {state.turnCount} turns</p>
            <button onClick={() => moriaState.restart()} className="px-8 py-3 bg-red-600 hover:bg-red-500 rounded-lg font-bold transition-colors">
              New Game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
