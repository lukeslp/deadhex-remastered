// CrawlState — Pure game logic for Micro Crawl dungeon crawler
// Grid-based dungeon, rock-paper-scissors combat (Slash/Thrust/Block)

export enum RoomType {
  EMPTY = "empty",
  LOOT = "loot",
  TRAP = "trap",
  ENEMY = "enemy",
  START = "start",
  BOSS = "boss",
}

export enum AttackType {
  SLASH = "slash",
  THRUST = "thrust",
  BLOCK = "block",
}

export interface Room {
  id: number;
  type: RoomType;
  connections: number[];
  visited: boolean;
  cleared: boolean;
  row: number;
  col: number;
}

export interface Enemy {
  name: string;
  health: number;
  maxHealth: number;
  attackPattern: AttackType[];
  currentTurn: number;
}

export interface Player {
  health: number;
  maxHealth: number;
  score: number;
  loot: number;
}

export interface CrawlStateData {
  player: Player;
  currentRoomId: number;
  rooms: Room[];
  inCombat: boolean;
  currentEnemy: Enemy | null;
  gameOver: boolean;
  victory: boolean;
  combatLog: string[];
  lastEvent: string;
}

type Listener = (state: CrawlStateData) => void;

export class CrawlState {
  private state: CrawlStateData;
  private listeners: Set<Listener> = new Set();

  constructor() {
    this.state = this.createInitial();
  }

  private createInitial(): CrawlStateData {
    const rooms = this.generateDungeon();
    return {
      player: { health: 100, maxHealth: 100, score: 0, loot: 0 },
      currentRoomId: 0,
      rooms,
      inCombat: false,
      currentEnemy: null,
      gameOver: false,
      victory: false,
      combatLog: [],
      lastEvent: "You enter the dungeon...",
    };
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.state));
  }

  getState(): CrawlStateData { return this.state; }

  restart() {
    this.state = this.createInitial();
    this.notify();
  }

  moveToRoom(roomId: number) {
    const s = this.state;
    if (s.inCombat || s.gameOver) return;
    const currentRoom = s.rooms[s.currentRoomId];
    if (!currentRoom.connections.includes(roomId)) return;

    s.currentRoomId = roomId;
    const room = s.rooms[roomId];
    room.visited = true;

    if (!room.cleared) {
      this.resolveRoom(room);
    } else {
      s.lastEvent = "An empty room. Nothing here.";
    }
    this.notify();
  }

  attack(type: AttackType) {
    const s = this.state;
    if (!s.inCombat || !s.currentEnemy) return;

    const enemy = s.currentEnemy;
    const enemyAttack = enemy.attackPattern[enemy.currentTurn % enemy.attackPattern.length];
    enemy.currentTurn++;

    const playerWon =
      (type === AttackType.SLASH && enemyAttack === AttackType.THRUST) ||
      (type === AttackType.THRUST && enemyAttack === AttackType.BLOCK) ||
      (type === AttackType.BLOCK && enemyAttack === AttackType.SLASH);
    const tie = type === enemyAttack;

    let msg = "";
    if (tie) {
      msg = `Both used ${type}! No damage.`;
    } else if (playerWon) {
      const dmg = 20;
      enemy.health -= dmg;
      msg = `Your ${type} beats ${enemyAttack}! ${enemy.name} takes ${dmg} damage.`;
    } else {
      const dmg = 15;
      s.player.health -= dmg;
      msg = `${enemy.name}'s ${enemyAttack} beats your ${type}! You take ${dmg} damage.`;
    }

    s.combatLog.push(msg);
    if (s.combatLog.length > 8) s.combatLog.shift();

    if (enemy.health <= 0) {
      const xp = s.rooms[s.currentRoomId].type === RoomType.BOSS ? 100 : 30;
      s.player.score += xp;
      s.combatLog.push(`${enemy.name} defeated! +${xp} XP`);
      s.inCombat = false;
      s.currentEnemy = null;
      s.rooms[s.currentRoomId].cleared = true;
      s.lastEvent = `${enemy.name} vanquished!`;

      // Check victory (boss killed)
      if (s.rooms[s.currentRoomId].type === RoomType.BOSS) {
        s.victory = true;
        s.gameOver = true;
        s.lastEvent = "You defeated the Dungeon Boss! Victory!";
      }
    }

    if (s.player.health <= 0) {
      s.gameOver = true;
      s.lastEvent = "You have fallen...";
    }

    this.notify();
  }

  private resolveRoom(room: Room) {
    const s = this.state;
    switch (room.type) {
      case RoomType.LOOT: {
        const gold = 10 + Math.floor(Math.random() * 20);
        s.player.loot += gold;
        s.player.score += 10;
        room.cleared = true;
        s.lastEvent = `Found a treasure chest! +${gold} gold.`;
        break;
      }
      case RoomType.TRAP: {
        const dmg = 10 + Math.floor(Math.random() * 10);
        s.player.health -= dmg;
        room.cleared = true;
        s.lastEvent = `Trap! Took ${dmg} damage.`;
        if (s.player.health <= 0) {
          s.gameOver = true;
          s.lastEvent = "Killed by a trap...";
        }
        break;
      }
      case RoomType.ENEMY:
      case RoomType.BOSS: {
        s.inCombat = true;
        s.currentEnemy = this.generateEnemy(room.type);
        s.combatLog = [`A ${s.currentEnemy.name} appears!`];
        s.lastEvent = `${s.currentEnemy.name} blocks your path!`;
        break;
      }
      default:
        room.cleared = true;
        s.lastEvent = "An empty chamber.";
    }
  }

  private generateEnemy(type: RoomType): Enemy {
    if (type === RoomType.BOSS) {
      return {
        name: "Dungeon Lord",
        health: 80,
        maxHealth: 80,
        attackPattern: [AttackType.SLASH, AttackType.THRUST, AttackType.BLOCK, AttackType.SLASH],
        currentTurn: 0,
      };
    }
    const names = ["Goblin", "Skeleton", "Slime", "Rat", "Spider"];
    const name = names[Math.floor(Math.random() * names.length)];
    const patternLen = 3 + Math.floor(Math.random() * 3);
    const attacks = [AttackType.SLASH, AttackType.THRUST, AttackType.BLOCK];
    const pattern: AttackType[] = [];
    for (let i = 0; i < patternLen; i++) {
      pattern.push(attacks[Math.floor(Math.random() * attacks.length)]);
    }
    return { name, health: 40, maxHealth: 40, attackPattern: pattern, currentTurn: 0 };
  }

  private generateDungeon(): Room[] {
    const roomCount = 7 + Math.floor(Math.random() * 4); // 7-10 rooms
    const gridSize = Math.ceil(Math.sqrt(roomCount * 1.5));
    const rooms: Room[] = [];
    const positions: Array<{ row: number; col: number }> = [];

    while (positions.length < roomCount) {
      const row = Math.floor(Math.random() * gridSize);
      const col = Math.floor(Math.random() * gridSize);
      if (!positions.some((p) => p.row === row && p.col === col)) {
        positions.push({ row, col });
      }
    }
    positions.sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));

    positions.forEach((pos, i) => {
      rooms.push({
        id: i, type: i === 0 ? RoomType.START : RoomType.EMPTY,
        row: pos.row, col: pos.col, connections: [],
        visited: i === 0, cleared: i === 0,
      });
    });

    // Connect adjacent rooms
    rooms.forEach((room) => {
      rooms.forEach((other) => {
        if (room.id === other.id) return;
        const rd = Math.abs(room.row - other.row);
        const cd = Math.abs(room.col - other.col);
        if ((rd === 1 && cd === 0) || (rd === 0 && cd === 1)) {
          if (!room.connections.includes(other.id)) room.connections.push(other.id);
        }
      });
    });

    // Ensure connectivity
    const visited = new Set<number>([0]);
    const queue = [0];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      rooms[cur].connections.forEach((c) => { if (!visited.has(c)) { visited.add(c); queue.push(c); } });
    }
    while (visited.size < rooms.length) {
      let bestDist = Infinity, uId = -1, cId = -1;
      rooms.forEach((r) => {
        if (!visited.has(r.id)) {
          rooms.forEach((o) => {
            if (visited.has(o.id)) {
              const d = Math.abs(r.row - o.row) + Math.abs(r.col - o.col);
              if (d < bestDist) { bestDist = d; uId = r.id; cId = o.id; }
            }
          });
        }
      });
      if (uId >= 0 && cId >= 0) {
        rooms[uId].connections.push(cId);
        rooms[cId].connections.push(uId);
        visited.add(uId);
      } else break;
    }

    // Assign types
    const types = [RoomType.LOOT, RoomType.LOOT, RoomType.TRAP, RoomType.ENEMY, RoomType.ENEMY, RoomType.BOSS];
    for (let i = 1; i < rooms.length; i++) {
      if (i - 1 < types.length) rooms[i].type = types[i - 1];
      else {
        const extra = [RoomType.EMPTY, RoomType.LOOT, RoomType.TRAP, RoomType.ENEMY];
        rooms[i].type = extra[Math.floor(Math.random() * extra.length)];
      }
    }
    // Shuffle (except start)
    for (let i = rooms.length - 1; i > 1; i--) {
      const j = Math.floor(Math.random() * (i - 1)) + 1;
      const tmp = rooms[i].type; rooms[i].type = rooms[j].type; rooms[j].type = tmp;
    }

    return rooms;
  }
}
