// ColonyState — Pure game logic, zero React coupling
// Ported from game-micro-colony/game.js

import {
  MAX_SOLS, STARTING_COLONISTS, STARTING_MAX_COLONISTS,
  STARTING_FOOD, STARTING_MATERIALS, STARTING_ENERGY,
  STARTING_MORALE, STARTING_STABILITY,
  BUILDINGS, type AssignmentKey,
} from "./constants";

export interface Resources {
  food: number;
  materials: number;
  energy: number;
}

export interface ColonyStateData {
  currentSol: number;
  maxSols: number;
  colonists: number;
  maxColonists: number;
  resources: Resources;
  morale: number;
  stabilityScore: number;
  buildings: Record<string, number>;
  assignments: Record<AssignmentKey, number>;
  selectedConstruction: string | null;
  log: Array<{ sol: number; text: string }>;
  techBonus: number;
  injuredColonists: number;
  statusEffects: { breakdown: number; injury: number };
  gameOver: boolean;
  victory: boolean;
  forecast: string;
}

type Listener = (state: ColonyStateData) => void;

export class ColonyState {
  private state: ColonyStateData;
  private listeners: Set<Listener> = new Set();

  constructor() {
    this.state = this.createInitial();
  }

  private createInitial(): ColonyStateData {
    return {
      currentSol: 1,
      maxSols: MAX_SOLS,
      colonists: STARTING_COLONISTS,
      maxColonists: STARTING_MAX_COLONISTS,
      resources: { food: STARTING_FOOD, materials: STARTING_MATERIALS, energy: STARTING_ENERGY },
      morale: STARTING_MORALE,
      stabilityScore: STARTING_STABILITY,
      buildings: {
        basicHabitat: 1, habitat: 0, greenhouse: 0,
        waterExtractor: 0, solarArray: 0, researchLab: 0, commsArray: 0,
      },
      assignments: { farm: 0, mine: 0, maintain: 0, research: 0, construct: 0 },
      selectedConstruction: null,
      log: [{ sol: 0, text: "Mission Control: Colony initialization nominal." }],
      techBonus: 0,
      injuredColonists: 0,
      statusEffects: { breakdown: 0, injury: 0 },
      gameOver: false,
      victory: false,
      forecast: "",
    };
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.state));
  }

  getState(): ColonyStateData {
    return this.state;
  }

  restart() {
    this.state = this.createInitial();
    this.notify();
  }

  setAssignment(key: AssignmentKey, count: number) {
    this.state.assignments[key] = Math.max(0, count);
    this.notify();
  }

  setConstruction(key: string | null) {
    this.state.selectedConstruction = key;
    this.notify();
  }

  getEffectiveColonists(): number {
    return Math.max(0, this.state.colonists - this.state.injuredColonists);
  }

  getTotalAssigned(): number {
    return Object.values(this.state.assignments).reduce((s, v) => s + v, 0);
  }

  canEndTurn(): boolean {
    return this.getTotalAssigned() <= this.getEffectiveColonists() && !this.state.gameOver;
  }

  endTurn(): string[] {
    if (!this.canEndTurn()) return ["Cannot end turn — too many colonists assigned."];
    const summary: string[] = [];
    const s = this.state;

    // Process status effects
    if (s.statusEffects.breakdown > 0) {
      s.statusEffects.breakdown--;
      s.resources.energy = Math.max(0, s.resources.energy - 3);
      summary.push("Equipment still under repair (−3 energy).");
    }
    if (s.statusEffects.injury > 0) {
      s.statusEffects.injury--;
      s.injuredColonists = Math.max(0, s.injuredColonists - 1);
      summary.push("Injured colonist recovering.");
    }

    // Farming
    const farmYield = s.assignments.farm * (2 + (s.buildings.greenhouse ? 2 : 0)) + (s.buildings.greenhouse ? 4 : 0);
    s.resources.food += farmYield;
    if (farmYield > 0) summary.push(`Farming produced +${farmYield} food.`);

    // Mining
    const mineYield = s.assignments.mine * 3 + (s.buildings.waterExtractor ? 2 : 0);
    s.resources.materials += mineYield;
    if (mineYield > 0) summary.push(`Mining yielded +${mineYield} materials.`);

    // Maintenance
    const maintainYield = s.assignments.maintain * 2 + (s.buildings.waterExtractor ? 1 : 0);
    s.resources.energy += maintainYield;
    if (maintainYield > 0) summary.push(`Maintenance restored +${maintainYield} energy.`);

    // Research
    if (s.assignments.research > 0 && s.buildings.researchLab) {
      s.techBonus += s.assignments.research;
      summary.push(`Research advanced (+${s.assignments.research} tech).`);
    }

    // Construction
    if (s.assignments.construct > 0 && s.selectedConstruction) {
      const bld = BUILDINGS[s.selectedConstruction];
      if (bld && bld.cost) {
        if (s.resources.materials >= bld.cost.materials) {
          s.resources.materials -= bld.cost.materials;
          if (bld.cost.energy) s.resources.energy -= bld.cost.energy;
          s.buildings[s.selectedConstruction]++;
          summary.push(`${bld.name} completed!`);
          // Apply building effects
          if (s.selectedConstruction === "habitat") {
            s.maxColonists += 4;
            s.morale = Math.min(100, s.morale + 3);
          } else if (s.selectedConstruction === "commsArray") {
            s.morale = Math.min(100, s.morale + 6);
          }
          s.selectedConstruction = null;
        } else {
          summary.push(`Not enough materials for ${bld.name}.`);
        }
      }
    }

    // Food consumption
    const foodCost = Math.ceil(s.colonists * 1.5);
    s.resources.food -= foodCost;
    summary.push(`Colonists consumed ${foodCost} food.`);

    // Energy decay
    s.resources.energy = Math.max(0, s.resources.energy - 2);

    // Morale shift
    let moraleShift = 0;
    if (s.resources.food < 10) moraleShift -= 5;
    if (s.resources.energy < 5) moraleShift -= 3;
    if (s.resources.food > 30) moraleShift += 2;
    s.morale = this.clamp(s.morale + moraleShift, 0, 100);

    // Random event
    const eventText = this.resolveRandomEvent();
    if (eventText) summary.push(eventText);

    // Stability
    s.stabilityScore = this.computeStability();

    // Log
    s.log.push({ sol: s.currentSol, text: summary.join(" ") });
    if (s.log.length > 40) s.log.shift();

    // Check end conditions
    if (s.resources.food <= 0) {
      s.gameOver = true;
      s.victory = false;
      summary.push("GAME OVER: Colony starved.");
    } else if (s.morale <= 0) {
      s.gameOver = true;
      s.victory = false;
      summary.push("GAME OVER: Morale collapsed — mutiny.");
    } else if (s.colonists <= 0) {
      s.gameOver = true;
      s.victory = false;
      summary.push("GAME OVER: No colonists remain.");
    } else {
      s.currentSol++;
      if (s.currentSol > s.maxSols) {
        s.gameOver = true;
        s.victory = true;
        summary.push("VICTORY: Mission timeline complete!");
      } else {
        // New sol forecast
        s.forecast = this.generateForecast();
      }
    }

    this.notify();
    return summary;
  }

  private resolveRandomEvent(): string {
    const s = this.state;
    const maintainRatio = s.assignments.maintain / Math.max(1, this.getEffectiveColonists());
    const commsBonus = s.buildings.commsArray ? 0.1 : 0;
    const roll = Math.random();
    let threshold = 0.15 + commsBonus;

    if (roll < threshold) {
      s.resources.food += 12;
      s.resources.materials += 8;
      s.morale = this.clamp(s.morale + 5, 0, 100);
      return "Supply drone delivered food and materials!";
    }
    threshold += 0.15 + commsBonus / 2;
    if (roll < threshold) {
      s.resources.energy += 8;
      s.morale = this.clamp(s.morale + 3, 0, 100);
      return "Clear skies amplified the solar arrays.";
    }
    threshold += Math.max(0.05, 0.22 - maintainRatio * 0.12);
    if (roll < threshold) {
      s.resources.energy = Math.max(0, s.resources.energy - 8);
      s.morale = this.clamp(s.morale - 3, 0, 100);
      return "Dust storm battered the base!";
    }
    threshold += Math.max(0.05, 0.18 - maintainRatio * 0.1);
    if (roll < threshold) {
      s.resources.materials = Math.max(0, s.resources.materials - 6);
      s.statusEffects.breakdown = Math.min(2, s.statusEffects.breakdown + 1);
      return "Equipment malfunction!";
    }
    threshold += Math.max(0.05, 0.12 - maintainRatio * 0.08);
    if (roll < threshold) {
      s.morale = this.clamp(s.morale - 4, 0, 100);
      s.statusEffects.injury = Math.min(2, s.statusEffects.injury + 1);
      s.injuredColonists++;
      return "EVA injury — colonist sidelined.";
    }
    return "";
  }

  private computeStability(): number {
    const s = this.state;
    const buildingScore = Object.values(s.buildings).reduce((sum, v) => sum + v * 4, 0);
    const resourceScore = (s.resources.food + s.resources.materials + s.resources.energy) / 3;
    return Math.round(this.clamp(resourceScore * 0.3 + s.morale * 0.4 + buildingScore * 0.3, 0, 200));
  }

  private generateForecast(): string {
    const forecasts = [
      "Sensors predict calm conditions.",
      "Mild dust activity expected.",
      "Solar output nominal.",
      "Atmospheric pressure dropping slightly.",
      "Thermal variance within tolerance.",
    ];
    return forecasts[Math.floor(Math.random() * forecasts.length)];
  }

  private clamp(v: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, v));
  }
}
