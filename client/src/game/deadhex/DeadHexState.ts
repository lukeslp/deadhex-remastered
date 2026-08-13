// DeadHexState — Hex grid detective mystery game
// Expand tiles to find clues, manage credibility/alertness, solve the murder

export type TileInteraction = "root" | "reveal" | "challenge" | "prompt" | "deadend" | "trap" | "foil" | "evidence" | "suspect" | "solution";

export interface HexTile {
  id: string;
  q: number; r: number; // axial hex coords
  interaction: TileInteraction;
  content: string;
  expanded: boolean;
  credDelta: number;
  alertDelta: number;
}

export interface MysteryData {
  killer: string;
  victim: string;
  method: string;
  motive: string;
  location: string;
  keyEvidence: string[];
}

export interface DeadHexStateData {
  tiles: HexTile[];
  mystery: MysteryData;
  credibility: number;
  alertness: number;
  turns: number;
  maxTurns: number;
  discoveredEvidence: string[];
  discoveredSuspects: string[];
  gameOver: boolean;
  victory: boolean;
  phase: "playing" | "accusing" | "won" | "lost";
  messages: string[];
  score: number;
}

type Listener = (state: DeadHexStateData) => void;

const SUSPECTS = ["Dr. Voss", "Captain Mercer", "Iris Blackwood", "Professor Thane", "Nadia Cross"];
const METHODS = ["poisoned wine", "concealed blade", "rigged airlock", "nerve agent", "staged accident"];
const MOTIVES = ["inheritance", "revenge", "cover-up", "jealousy", "blackmail"];
const LOCATIONS = ["observatory deck", "engine room", "captain's quarters", "med bay", "cargo hold"];
const EVIDENCE_POOL = [
  "bloody glove", "forged manifest", "deleted logs", "hidden camera footage",
  "toxicology report", "witness testimony", "security badge", "encrypted message",
  "torn fabric", "financial records", "alibi discrepancy", "weapon residue",
];

const TILE_COLORS: Record<TileInteraction, string> = {
  root: "#eab308", reveal: "#06b6d4", challenge: "#f59e0b",
  prompt: "#a855f7", deadend: "#f43f5e", trap: "#ef4444",
  foil: "#ec4899", evidence: "#10b981", suspect: "#f97316", solution: "#fbbf24",
};

export { TILE_COLORS };

export class DeadHexState {
  private state: DeadHexStateData;
  private listeners: Set<Listener> = new Set();

  constructor() { this.state = this.newGame(); }

  subscribe(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private notify() { this.listeners.forEach((fn) => fn(this.state)); }
  getState() { return this.state; }
  restart() { this.state = this.newGame(); this.notify(); }

  expandTile(tileId: string) {
    const s = this.state;
    if (s.gameOver) return;
    const tile = s.tiles.find((t) => t.id === tileId);
    if (!tile || tile.expanded) return;

    tile.expanded = true;
    s.turns++;

    // Apply effects
    s.credibility += tile.credDelta;
    s.alertness += tile.alertDelta;

    switch (tile.interaction) {
      case "reveal":
        s.messages.push(`Clue revealed: ${tile.content}`);
        break;
      case "evidence":
        s.discoveredEvidence.push(tile.content);
        s.messages.push(`Key evidence found: ${tile.content}`);
        break;
      case "suspect":
        s.discoveredSuspects.push(tile.content);
        s.messages.push(`Suspect identified: ${tile.content}`);
        break;
      case "trap":
        s.messages.push(`Trap! ${tile.content}. Credibility damaged.`);
        break;
      case "foil":
        s.messages.push(`False lead: ${tile.content}. Wasted turn.`);
        break;
      case "deadend":
        s.messages.push(`Dead end. Nothing useful here.`);
        break;
      case "challenge":
        // Auto-resolve challenge (simplified - no LLM)
        if (Math.random() > 0.4) {
          s.credibility += 5;
          s.messages.push(`Challenge passed! +5 credibility.`);
        } else {
          s.credibility -= 5;
          s.messages.push(`Challenge failed. -5 credibility.`);
        }
        break;
      case "solution":
        s.victory = true;
        s.gameOver = true;
        s.phase = "won";
        s.score = this.calculateScore();
        s.messages.push(`Case solved! The killer was ${s.mystery.killer}.`);
        break;
      default:
        s.messages.push(tile.content || "You examine the area...");
    }

    // Spawn new adjacent tiles
    this.spawnAdjacentTiles(tile);

    // Maybe spawn solution tile
    if (s.discoveredEvidence.length >= 3 && s.turns >= 8 && !s.tiles.some((t) => t.interaction === "solution")) {
      this.spawnSolutionTile();
    }

    // Check lose conditions
    s.credibility = Math.max(0, Math.min(100, s.credibility));
    s.alertness = Math.max(0, Math.min(100, s.alertness));
    if (s.credibility <= 0) {
      s.gameOver = true; s.phase = "lost";
      s.messages.push("Credibility exhausted. Case dismissed.");
    } else if (s.alertness >= 100) {
      s.gameOver = true; s.phase = "lost";
      s.messages.push("Suspect fled! Too much alertness.");
    } else if (s.turns >= s.maxTurns) {
      s.gameOver = true; s.phase = "lost";
      s.messages.push("Time's up. Case went cold.");
    }

    if (s.messages.length > 20) s.messages = s.messages.slice(-20);
    this.notify();
  }

  accuse(suspect: string) {
    const s = this.state;
    if (suspect === s.mystery.killer) {
      s.victory = true; s.gameOver = true; s.phase = "won";
      s.score = this.calculateScore() + 200;
      s.messages.push(`Correct! ${suspect} is the killer!`);
    } else {
      s.credibility -= 25;
      s.messages.push(`Wrong accusation! ${suspect} is innocent. -25 credibility.`);
      if (s.credibility <= 0) {
        s.gameOver = true; s.phase = "lost";
        s.messages.push("Credibility exhausted.");
      }
    }
    s.phase = s.gameOver ? s.phase : "playing";
    this.notify();
  }

  startAccusation() {
    this.state.phase = "accusing";
    this.notify();
  }

  cancelAccusation() {
    this.state.phase = "playing";
    this.notify();
  }

  private calculateScore(): number {
    const s = this.state;
    return 1000 + (s.maxTurns - s.turns) * 10 + s.credibility * 5 - s.alertness * 3;
  }

  private spawnAdjacentTiles(center: HexTile) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
    const existing = new Set(this.state.tiles.map((t) => `${t.q},${t.r}`));

    const toSpawn = dirs
      .map(([dq, dr]) => ({ q: center.q + dq, r: center.r + dr }))
      .filter(({ q, r }) => !existing.has(`${q},${r}`));

    // Spawn 2-3 new tiles
    const count = Math.min(toSpawn.length, 2 + Math.floor(Math.random() * 2));
    for (let i = 0; i < count; i++) {
      const pos = toSpawn[i];
      this.state.tiles.push(this.generateTile(pos.q, pos.r));
    }
  }

  private spawnSolutionTile() {
    // Find an unexpanded tile's neighbor position
    const expanded = this.state.tiles.filter((t) => t.expanded);
    const last = expanded[expanded.length - 1];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
    const existing = new Set(this.state.tiles.map((t) => `${t.q},${t.r}`));

    for (const [dq, dr] of dirs) {
      const q = last.q + dq;
      const r = last.r + dr;
      if (!existing.has(`${q},${r}`)) {
        this.state.tiles.push({
          id: `sol_${Date.now()}`, q, r, interaction: "solution",
          content: `The killer is ${this.state.mystery.killer}!`,
          expanded: false, credDelta: 0, alertDelta: 0,
        });
        return;
      }
    }
  }

  private generateTile(q: number, r: number): HexTile {
    const s = this.state;
    const roll = Math.random();
    let interaction: TileInteraction;
    let content = "";
    let credDelta = 0;
    let alertDelta = 0;

    if (roll < 0.2) {
      interaction = "evidence";
      const unused = EVIDENCE_POOL.filter((e) => !s.discoveredEvidence.includes(e));
      content = unused.length > 0 ? unused[Math.floor(Math.random() * unused.length)] : "circumstantial evidence";
      credDelta = 3;
      alertDelta = 5;
    } else if (roll < 0.35) {
      interaction = "suspect";
      const unused = SUSPECTS.filter((su) => !s.discoveredSuspects.includes(su));
      content = unused.length > 0 ? unused[Math.floor(Math.random() * unused.length)] : SUSPECTS[0];
      credDelta = 2;
      alertDelta = 8;
    } else if (roll < 0.5) {
      interaction = "reveal";
      content = this.generateClue();
      credDelta = 2;
      alertDelta = 3;
    } else if (roll < 0.6) {
      interaction = "challenge";
      content = "Witness interrogation";
      alertDelta = 4;
    } else if (roll < 0.7) {
      interaction = "trap";
      content = "Ambush! Evidence destroyed.";
      credDelta = -10;
      alertDelta = 8;
    } else if (roll < 0.8) {
      interaction = "foil";
      content = "Planted evidence — a red herring.";
      credDelta = -3;
      alertDelta = 2;
    } else if (roll < 0.9) {
      interaction = "deadend";
      content = "";
      credDelta = -2;
    } else {
      interaction = "reveal";
      content = this.generateClue();
      credDelta = 1;
      alertDelta = 2;
    }

    return { id: `t_${q}_${r}_${Date.now()}`, q, r, interaction, content, expanded: false, credDelta, alertDelta };
  }

  private generateClue(): string {
    const m = this.state.mystery;
    const clues = [
      `${m.victim} was last seen near the ${m.location}.`,
      `The method suggests someone with access to ${m.method.split(" ")[0]}.`,
      `Motive points toward ${m.motive}.`,
      `${m.killer} had no alibi for the time of death.`,
      `Security logs show unusual activity in ${m.location}.`,
      `A witness heard arguing near the ${m.location}.`,
      `Financial records reveal a ${m.motive} connection.`,
    ];
    return clues[Math.floor(Math.random() * clues.length)];
  }

  private newGame(): DeadHexStateData {
    const mystery: MysteryData = {
      killer: SUSPECTS[Math.floor(Math.random() * SUSPECTS.length)],
      victim: "Commander Reyes",
      method: METHODS[Math.floor(Math.random() * METHODS.length)],
      motive: MOTIVES[Math.floor(Math.random() * MOTIVES.length)],
      location: LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)],
      keyEvidence: EVIDENCE_POOL.slice(0, 3).sort(() => Math.random() - 0.5),
    };

    // Initial tiles: root + 6 adjacent
    const tiles: HexTile[] = [
      { id: "root", q: 0, r: 0, interaction: "root", content: "Crime scene: Commander Reyes found dead.", expanded: true, credDelta: 0, alertDelta: 0 },
    ];

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
    dirs.forEach(([dq, dr], i) => {
      const interactions: TileInteraction[] = ["reveal", "evidence", "suspect", "challenge", "reveal", "foil"];
      const interaction = interactions[i];
      let content = "";
      if (interaction === "evidence") content = mystery.keyEvidence[0];
      else if (interaction === "suspect") content = SUSPECTS.filter((s) => s !== mystery.killer)[0];
      else if (interaction === "reveal") content = `${mystery.victim} was found in the ${mystery.location}.`;
      else if (interaction === "foil") content = "Misleading fingerprint.";
      else content = "Initial investigation";

      tiles.push({
        id: `init_${i}`, q: dq, r: dr, interaction, content,
        expanded: false, credDelta: interaction === "evidence" ? 3 : 1, alertDelta: 3,
      });
    });

    return {
      tiles, mystery,
      credibility: 75, alertness: 0,
      turns: 0, maxTurns: 40,
      discoveredEvidence: [], discoveredSuspects: [],
      gameOver: false, victory: false,
      phase: "playing", messages: ["A murder on the station. Commander Reyes is dead. Investigate."],
      score: 0,
    };
  }
}
