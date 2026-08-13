// Game balance constants — ported from game-micro-colony

export const MAX_SOLS = 15;
export const STARTING_COLONISTS = 8;
export const STARTING_MAX_COLONISTS = 10;
export const STARTING_FOOD = 45;
export const STARTING_MATERIALS = 30;
export const STARTING_ENERGY = 20;
export const STARTING_MORALE = 65;
export const STARTING_STABILITY = 55;

export const ASSIGNMENTS = [
  { key: "farm", label: "Farming", description: "Grow crops and keep the greenhouse thriving." },
  { key: "mine", label: "Mining", description: "Harvest regolith for usable materials." },
  { key: "maintain", label: "Maintenance", description: "Keep life support, water, and power stable." },
  { key: "research", label: "Research", description: "Study Martian science to improve future yields." },
  { key: "construct", label: "Construction", description: "Assemble queued buildings and upgrades." },
] as const;

export type AssignmentKey = typeof ASSIGNMENTS[number]["key"];

export interface BuildingDef {
  name: string;
  description: string;
  cost: { materials: number; energy?: number } | null;
  requires: string[];
  maxCount: number;
  buildable: boolean;
}

export const BUILDINGS: Record<string, BuildingDef> = {
  basicHabitat: {
    name: "Basic Habitat",
    description: "Starting modules that support 10 colonists.",
    cost: null,
    requires: [],
    maxCount: 1,
    buildable: false,
  },
  habitat: {
    name: "Habitat Expansion",
    description: "+4 colonist capacity and morale boost.",
    cost: { materials: 25 },
    requires: [],
    maxCount: 2,
    buildable: true,
  },
  greenhouse: {
    name: "Greenhouse",
    description: "+2 food per farming colonist and +4 passive food each sol.",
    cost: { materials: 18 },
    requires: [],
    maxCount: 1,
    buildable: true,
  },
  waterExtractor: {
    name: "Water Extractor",
    description: "Improves life support; boosts mining and maintenance.",
    cost: { materials: 20 },
    requires: ["greenhouse"],
    maxCount: 1,
    buildable: true,
  },
  solarArray: {
    name: "Solar Array",
    description: "Adds significant energy income and storm resistance.",
    cost: { materials: 22 },
    requires: [],
    maxCount: 1,
    buildable: true,
  },
  researchLab: {
    name: "Research Lab",
    description: "Unlocks effective research that improves all production.",
    cost: { materials: 20 },
    requires: ["solarArray"],
    maxCount: 1,
    buildable: true,
  },
  commsArray: {
    name: "Comms Relay",
    description: "Higher morale cap and better odds for positive events.",
    cost: { materials: 16 },
    requires: ["researchLab"],
    maxCount: 1,
    buildable: true,
  },
};
