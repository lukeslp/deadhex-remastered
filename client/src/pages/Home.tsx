import { useState, useCallback, useSyncExternalStore } from "react";
import GameCanvas from "@/components/GameCanvas";
import GameHUD from "@/components/GameHUD";
import type { GameHandle } from "../game/scene";
import type { ColonyStateData } from "../game/ColonyState";

export default function Home() {
  const [gameHandle, setGameHandle] = useState<GameHandle | null>(null);
  const [gameState, setGameState] = useState<ColonyStateData | null>(null);

  const handleGameReady = useCallback((handle: GameHandle) => {
    setGameHandle(handle);
    setGameState(handle.colonyState.getState());
    handle.colonyState.subscribe((state) => {
      setGameState({ ...state });
    });
  }, []);

  return (
    <>
      <GameCanvas onGameHandle={handleGameReady} />
      {gameHandle && gameState && (
        <GameHUD colonyState={gameHandle.colonyState} state={gameState} />
      )}
    </>
  );
}
