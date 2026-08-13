// MoriaState — Roguelike game engine for Moria
// Grid-based dungeon, turn-based movement, FOV, combat, items

export enum TileType { WALL = 0, FLOOR = 1, DOOR = 2, STAIR_DOWN = 3, STAIR_UP = 4 }
export enum Direction { N = 0, S = 1, E = 2, W = 3, NE = 4, NW = 5, SE = 6, SW = 7 }

const DIR_OFFSETS: Record<Direction, [number, number]> = {
  [Direction.N]: [0, -1], [Direction.S]: [0, 1], [Direction.E]: [1, 0], [Direction.W]: [-1, 0],
  [Direction.NE]: [1, -1], [Direction.NW]: [-1, -1], [Direction.SE]: [1, 1], [Direction.SW]: [-1, 1],
};

export interface Pos { x: number; y: number; }

export interface Monster {
  id: string; name: string; symbol: string; color: string;
  hp: number; maxHp: number; atk: number; def: number;
  pos: Pos; xp: number; level: number;
}

export interface Item {
  id: string; name: string; symbol: string; color: string;
  type: "weapon" | "armor" | "potion" | "food" | "gold";
  value: number; pos: Pos;
}

export interface PlayerData {
  hp: number; maxHp: number; mp: number; maxMp: number;
  atk: number; def: number; level: number; xp: number; xpNext: number;
  gold: number; pos: Pos; inventory: Item[];
  equippedWeapon: Item | null; equippedArmor: Item | null;
  charClass: string; race: string;
}

export interface Tile { type: TileType; visible: boolean; explored: boolean; }

export interface MoriaStateData {
  player: PlayerData;
  dungeon: Tile[][];
  monsters: Monster[];
  items: Item[];
  dungeonLevel: number;
  width: number; height: number;
  messages: string[];
  turnCount: number;
  gameOver: boolean; victory: boolean;
}

type Listener = (state: MoriaStateData) => void;

const W = 60, H = 30;

export class MoriaState {
  private state: MoriaStateData;
  private listeners: Set<Listener> = new Set();

  constructor() { this.state = this.newGame(); }

  subscribe(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private notify() { this.listeners.forEach((fn) => fn(this.state)); }
  getState() { return this.state; }

  restart() { this.state = this.newGame(); this.notify(); }

  move(dir: Direction) {
    if (this.state.gameOver) return;
    const [dx, dy] = DIR_OFFSETS[dir];
    const nx = this.state.player.pos.x + dx;
    const ny = this.state.player.pos.y + dy;
    if (nx < 0 || nx >= W || ny < 0 || ny >= H) return;
    const tile = this.state.dungeon[ny][nx];
    if (tile.type === TileType.WALL) return;

    // Check monster collision
    const monster = this.state.monsters.find((m) => m.pos.x === nx && m.pos.y === ny);
    if (monster) {
      this.attackMonster(monster);
    } else {
      this.state.player.pos = { x: nx, y: ny };
      // Pick up items
      const itemIdx = this.state.items.findIndex((i) => i.pos.x === nx && i.pos.y === ny);
      if (itemIdx >= 0) {
        const item = this.state.items[itemIdx];
        if (item.type === "gold") {
          this.state.player.gold += item.value;
          this.addMsg(`Picked up ${item.value} gold.`);
        } else {
          this.state.player.inventory.push(item);
          this.addMsg(`Picked up ${item.name}.`);
        }
        this.state.items.splice(itemIdx, 1);
      }
      // Check stairs
      if (tile.type === TileType.STAIR_DOWN) {
        this.descend();
        this.notify();
        return;
      }
    }
    this.endTurn();
  }

  useItem(itemId: string) {
    const inv = this.state.player.inventory;
    const idx = inv.findIndex((i) => i.id === itemId);
    if (idx < 0) return;
    const item = inv[idx];
    if (item.type === "potion") {
      const heal = item.value;
      this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + heal);
      this.addMsg(`Drank ${item.name}. Healed ${heal} HP.`);
      inv.splice(idx, 1);
    } else if (item.type === "food") {
      this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + 5);
      this.addMsg(`Ate ${item.name}. +5 HP.`);
      inv.splice(idx, 1);
    } else if (item.type === "weapon") {
      this.state.player.equippedWeapon = item;
      this.state.player.atk = 5 + item.value;
      this.addMsg(`Equipped ${item.name}.`);
      inv.splice(idx, 1);
    } else if (item.type === "armor") {
      this.state.player.equippedArmor = item;
      this.state.player.def = 3 + item.value;
      this.addMsg(`Equipped ${item.name}.`);
      inv.splice(idx, 1);
    }
    this.notify();
  }

  waitTurn() {
    if (this.state.gameOver) return;
    this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + 1);
    this.endTurn();
  }

  private attackMonster(m: Monster) {
    const p = this.state.player;
    const dmg = Math.max(1, p.atk - m.def + Math.floor(Math.random() * 4));
    m.hp -= dmg;
    this.addMsg(`You hit ${m.name} for ${dmg} damage.`);
    if (m.hp <= 0) {
      this.addMsg(`${m.name} is slain! +${m.xp} XP`);
      p.xp += m.xp;
      this.state.monsters = this.state.monsters.filter((x) => x.id !== m.id);
      if (p.xp >= p.xpNext) this.levelUp();
      // Balrog victory
      if (m.name === "Balrog") {
        this.state.victory = true;
        this.state.gameOver = true;
        this.addMsg("You have slain the Balrog! VICTORY!");
      }
    }
  }

  private levelUp() {
    const p = this.state.player;
    p.level++;
    p.xpNext = Math.floor(p.xpNext * 1.6);
    p.maxHp += 8;
    p.hp = p.maxHp;
    p.atk += 2;
    p.def += 1;
    p.maxMp += 3;
    p.mp = p.maxMp;
    this.addMsg(`Level up! You are now level ${p.level}.`);
  }

  private endTurn() {
    this.state.turnCount++;
    // Monster turns
    this.state.monsters.forEach((m) => {
      const dist = Math.abs(m.pos.x - this.state.player.pos.x) + Math.abs(m.pos.y - this.state.player.pos.y);
      if (dist <= 1) {
        // Attack player
        const dmg = Math.max(1, m.atk - this.state.player.def + Math.floor(Math.random() * 3));
        this.state.player.hp -= dmg;
        this.addMsg(`${m.name} hits you for ${dmg}!`);
      } else if (dist <= 6) {
        // Move toward player
        const dx = Math.sign(this.state.player.pos.x - m.pos.x);
        const dy = Math.sign(this.state.player.pos.y - m.pos.y);
        const nx = m.pos.x + dx;
        const ny = m.pos.y + dy;
        if (nx >= 0 && nx < W && ny >= 0 && ny < H && this.state.dungeon[ny][nx].type !== TileType.WALL) {
          if (!this.state.monsters.some((o) => o.id !== m.id && o.pos.x === nx && o.pos.y === ny)) {
            m.pos = { x: nx, y: ny };
          }
        }
      }
    });

    if (this.state.player.hp <= 0) {
      this.state.gameOver = true;
      this.addMsg("You have been slain...");
    }

    this.computeFOV();
    this.notify();
  }

  private descend() {
    this.state.dungeonLevel++;
    this.addMsg(`Descending to level ${this.state.dungeonLevel}...`);
    this.generateLevel();
    this.computeFOV();
  }

  private newGame(): MoriaStateData {
    const state: MoriaStateData = {
      player: {
        hp: 50, maxHp: 50, mp: 10, maxMp: 10,
        atk: 6, def: 3, level: 1, xp: 0, xpNext: 30,
        gold: 0, pos: { x: 5, y: 5 },
        inventory: [], equippedWeapon: null, equippedArmor: null,
        charClass: "Warrior", race: "Human",
      },
      dungeon: [], monsters: [], items: [],
      dungeonLevel: 1, width: W, height: H,
      messages: ["Welcome to the Mines of Moria. Find and slay the Balrog."],
      turnCount: 0, gameOver: false, victory: false,
    };
    this.state = state;
    this.generateLevel();
    this.computeFOV();
    return this.state;
  }

  private generateLevel() {
    const dungeon: Tile[][] = [];
    for (let y = 0; y < H; y++) {
      const row: Tile[] = [];
      for (let x = 0; x < W; x++) {
        row.push({ type: TileType.WALL, visible: false, explored: false });
      }
      dungeon.push(row);
    }

    // Generate rooms
    interface Rm { x: number; y: number; w: number; h: number; }
    const rooms: Rm[] = [];
    const numRooms = 8 + Math.floor(Math.random() * 5);
    for (let i = 0; i < 200 && rooms.length < numRooms; i++) {
      const rw = 4 + Math.floor(Math.random() * 6);
      const rh = 3 + Math.floor(Math.random() * 4);
      const rx = 1 + Math.floor(Math.random() * (W - rw - 2));
      const ry = 1 + Math.floor(Math.random() * (H - rh - 2));
      const newR: Rm = { x: rx, y: ry, w: rw, h: rh };
      if (rooms.some((r) => rx < r.x + r.w + 1 && rx + rw > r.x - 1 && ry < r.y + r.h + 1 && ry + rh > r.y - 1)) continue;
      rooms.push(newR);
      for (let dy = 0; dy < rh; dy++) for (let dx = 0; dx < rw; dx++) dungeon[ry + dy][rx + dx].type = TileType.FLOOR;
    }

    // Connect rooms with corridors
    for (let i = 1; i < rooms.length; i++) {
      const cx1 = Math.floor(rooms[i - 1].x + rooms[i - 1].w / 2);
      const cy1 = Math.floor(rooms[i - 1].y + rooms[i - 1].h / 2);
      const cx2 = Math.floor(rooms[i].x + rooms[i].w / 2);
      const cy2 = Math.floor(rooms[i].y + rooms[i].h / 2);
      if (Math.random() < 0.5) {
        for (let x = Math.min(cx1, cx2); x <= Math.max(cx1, cx2); x++) dungeon[cy1][x].type = TileType.FLOOR;
        for (let y = Math.min(cy1, cy2); y <= Math.max(cy1, cy2); y++) dungeon[y][cx2].type = TileType.FLOOR;
      } else {
        for (let y = Math.min(cy1, cy2); y <= Math.max(cy1, cy2); y++) dungeon[y][cx1].type = TileType.FLOOR;
        for (let x = Math.min(cx1, cx2); x <= Math.max(cx1, cx2); x++) dungeon[cy2][x].type = TileType.FLOOR;
      }
    }

    // Place player in first room
    if (rooms.length > 0) {
      this.state.player.pos = { x: rooms[0].x + 1, y: rooms[0].y + 1 };
    }

    // Place stairs in last room
    if (rooms.length > 1) {
      const last = rooms[rooms.length - 1];
      dungeon[last.y + 1][last.x + 1].type = TileType.STAIR_DOWN;
    }

    // Place monsters
    const monsters: Monster[] = [];
    const monsterDefs = [
      { name: "Rat", symbol: "r", color: "#8B4513", atk: 2, def: 0, hp: 8, xp: 5, minLvl: 1 },
      { name: "Goblin", symbol: "g", color: "#90EE90", atk: 4, def: 1, hp: 15, xp: 10, minLvl: 1 },
      { name: "Skeleton", symbol: "s", color: "#FFFFFF", atk: 6, def: 2, hp: 20, xp: 15, minLvl: 2 },
      { name: "Orc", symbol: "o", color: "#FF6347", atk: 8, def: 3, hp: 30, xp: 25, minLvl: 3 },
      { name: "Troll", symbol: "T", color: "#228B22", atk: 12, def: 5, hp: 50, xp: 50, minLvl: 5 },
      { name: "Balrog", symbol: "B", color: "#FF0000", atk: 20, def: 8, hp: 150, xp: 500, minLvl: 8 },
    ];
    const eligible = monsterDefs.filter((m) => m.minLvl <= this.state.dungeonLevel);
    const numMonsters = 3 + this.state.dungeonLevel;

    for (let i = 0; i < numMonsters && rooms.length > 1; i++) {
      const room = rooms[1 + Math.floor(Math.random() * (rooms.length - 1))];
      const mx = room.x + Math.floor(Math.random() * room.w);
      const my = room.y + Math.floor(Math.random() * room.h);
      if (dungeon[my][mx].type !== TileType.FLOOR) continue;
      const def = eligible[Math.floor(Math.random() * eligible.length)];
      const scale = 1 + (this.state.dungeonLevel - def.minLvl) * 0.2;
      monsters.push({
        id: `m${i}_${Date.now()}`, name: def.name, symbol: def.symbol, color: def.color,
        hp: Math.floor(def.hp * scale), maxHp: Math.floor(def.hp * scale),
        atk: Math.floor(def.atk * scale), def: Math.floor(def.def * scale),
        pos: { x: mx, y: my }, xp: def.xp, level: def.minLvl,
      });
    }

    // Spawn Balrog on level 8+
    if (this.state.dungeonLevel >= 8 && rooms.length > 2) {
      const bRoom = rooms[rooms.length - 2];
      monsters.push({
        id: "balrog", name: "Balrog", symbol: "B", color: "#FF0000",
        hp: 150, maxHp: 150, atk: 20, def: 8,
        pos: { x: bRoom.x + 1, y: bRoom.y + 1 }, xp: 500, level: 10,
      });
    }

    // Place items
    const items: Item[] = [];
    const itemCount = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < itemCount && rooms.length > 1; i++) {
      const room = rooms[Math.floor(Math.random() * rooms.length)];
      const ix = room.x + Math.floor(Math.random() * room.w);
      const iy = room.y + Math.floor(Math.random() * room.h);
      if (dungeon[iy][ix].type !== TileType.FLOOR) continue;
      const roll = Math.random();
      if (roll < 0.3) {
        items.push({ id: `i${i}`, name: "Health Potion", symbol: "!", color: "#FF69B4", type: "potion", value: 20, pos: { x: ix, y: iy } });
      } else if (roll < 0.5) {
        items.push({ id: `i${i}`, name: "Bread", symbol: "%", color: "#DEB887", type: "food", value: 5, pos: { x: ix, y: iy } });
      } else if (roll < 0.7) {
        const val = 5 + this.state.dungeonLevel * 2;
        items.push({ id: `i${i}`, name: `Sword +${val}`, symbol: "/", color: "#C0C0C0", type: "weapon", value: val, pos: { x: ix, y: iy } });
      } else if (roll < 0.85) {
        const val = 3 + this.state.dungeonLevel;
        items.push({ id: `i${i}`, name: `Shield +${val}`, symbol: "[", color: "#4169E1", type: "armor", value: val, pos: { x: ix, y: iy } });
      } else {
        const val = 10 + Math.floor(Math.random() * 20) * this.state.dungeonLevel;
        items.push({ id: `i${i}`, name: `${val} Gold`, symbol: "$", color: "#FFD700", type: "gold", value: val, pos: { x: ix, y: iy } });
      }
    }

    this.state.dungeon = dungeon;
    this.state.monsters = monsters;
    this.state.items = items;
  }

  private computeFOV() {
    const { dungeon, player } = this.state;
    // Reset visibility
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dungeon[y][x].visible = false;

    const radius = 8;
    // Simple raycasting FOV
    for (let a = 0; a < 360; a += 2) {
      const rad = (a * Math.PI) / 180;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      let cx = player.pos.x + 0.5;
      let cy = player.pos.y + 0.5;
      for (let d = 0; d < radius; d++) {
        const tx = Math.floor(cx);
        const ty = Math.floor(cy);
        if (tx < 0 || tx >= W || ty < 0 || ty >= H) break;
        dungeon[ty][tx].visible = true;
        dungeon[ty][tx].explored = true;
        if (dungeon[ty][tx].type === TileType.WALL) break;
        cx += dx;
        cy += dy;
      }
    }
  }

  private addMsg(msg: string) {
    this.state.messages.push(msg);
    if (this.state.messages.length > 50) this.state.messages.shift();
  }
}
