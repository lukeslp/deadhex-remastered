// scene.ts — Babylon.js scene setup for Micro Colony
// Creates the isometric diorama: terrain, modules, lighting, camera

import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3, Color3, Color4 } from "@babylonjs/core/Maths/math";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import "@babylonjs/core/Rendering/depthRendererSceneComponent";
import "@babylonjs/core/Particles/particleSystemComponent";

import { ColonyState } from "./ColonyState";

export interface GameHandle {
  scene: Scene;
  colonyState: ColonyState;
  dispose: () => void;
}

export async function createGameScene(engine: Engine, canvas: HTMLCanvasElement): Promise<GameHandle> {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.02, 0.01, 0.05, 1); // Deep space

  // Camera — isometric-ish arc rotate
  const camera = new ArcRotateCamera("cam", -Math.PI / 4, Math.PI / 3.5, 18, Vector3.Zero(), scene);
  camera.lowerRadiusLimit = 10;
  camera.upperRadiusLimit = 30;
  camera.lowerBetaLimit = 0.3;
  camera.upperBetaLimit = Math.PI / 2.5;
  camera.attachControl(canvas, true);
  camera.wheelPrecision = 30;
  camera.panningSensibility = 0; // Disable panning, orbit only

  // Lighting — warm Martian sun
  const hemiLight = new HemisphericLight("hemi", new Vector3(0, 1, 0), scene);
  hemiLight.intensity = 0.3;
  hemiLight.groundColor = new Color3(0.3, 0.1, 0.05);

  const sunLight = new DirectionalLight("sun", new Vector3(-1, -2, -1).normalize(), scene);
  sunLight.intensity = 1.2;
  sunLight.diffuse = new Color3(1.0, 0.85, 0.7); // Warm Mars sunlight

  // Glow layer for module accents
  const glow = new GlowLayer("glow", scene);
  glow.intensity = 0.4;

  // Terrain — circular Mars ground
  const terrain = MeshBuilder.CreateCylinder("terrain", {
    diameter: 16,
    height: 0.5,
    tessellation: 64,
  }, scene);
  terrain.position.y = -0.25;
  const terrainMat = new StandardMaterial("terrainMat", scene);
  terrainMat.diffuseTexture = new Texture("/manus-storage/mars-terrain-texture_ef47aef2.png", scene);
  terrainMat.diffuseColor = new Color3(0.9, 0.5, 0.25); // Warm tint over texture
  terrainMat.specularColor = new Color3(0.05, 0.03, 0.01);
  terrainMat.roughness = 0.95;
  terrain.material = terrainMat;

  // Terrain rim (darker edge ring)
  const rim = MeshBuilder.CreateTorus("rim", {
    diameter: 16,
    thickness: 0.3,
    tessellation: 64,
  }, scene);
  rim.position.y = 0;
  const rimMat = new StandardMaterial("rimMat", scene);
  rimMat.diffuseColor = new Color3(0.4, 0.15, 0.05);
  rimMat.specularColor = Color3.Black();
  rim.material = rimMat;

  // Colony state
  const colonyState = new ColonyState();

  // Module positions (pre-defined layout on the terrain)
  const modulePositions: Record<string, Vector3> = {
    basicHabitat: new Vector3(0, 0.4, 0),
    habitat: new Vector3(2.5, 0.4, 1),
    greenhouse: new Vector3(-2, 0.4, 2),
    waterExtractor: new Vector3(-3, 0.4, -1),
    solarArray: new Vector3(3, 0.4, -2),
    researchLab: new Vector3(1, 0.4, -3),
    commsArray: new Vector3(-1, 0.4, -3.5),
  };

  // Create modules
  const moduleMeshes: Record<string, any> = {};

  // Basic Habitat — main dome
  const habitat = MeshBuilder.CreateSphere("basicHabitat", { diameter: 2, segments: 16 }, scene);
  habitat.scaling.y = 0.6;
  habitat.position = modulePositions.basicHabitat;
  const habitatMat = new StandardMaterial("habitatMat", scene);
  habitatMat.diffuseColor = new Color3(0.96, 0.96, 0.94); // Clean white
  habitatMat.specularColor = new Color3(0.3, 0.3, 0.3);
  habitat.material = habitatMat;
  moduleMeshes.basicHabitat = habitat;

  // Habitat accent ring
  const accentRing = MeshBuilder.CreateTorus("accentRing", { diameter: 2, thickness: 0.08, tessellation: 32 }, scene);
  accentRing.position = modulePositions.basicHabitat.clone();
  accentRing.position.y += 0.1;
  const accentMat = new StandardMaterial("accentMat", scene);
  accentMat.diffuseColor = new Color3(1.0, 0.42, 0.21); // Mars Orange #FF6B35
  accentMat.emissiveColor = new Color3(0.8, 0.3, 0.1);
  accentRing.material = accentMat;

  // Create buildable module placeholders (transparent until built)
  const createModulePlaceholder = (key: string, shape: "box" | "cylinder" | "sphere", size: number) => {
    let mesh: any;
    if (shape === "box") {
      mesh = MeshBuilder.CreateBox(key, { size }, scene);
    } else if (shape === "cylinder") {
      mesh = MeshBuilder.CreateCylinder(key, { diameter: size, height: size * 0.6 }, scene);
    } else {
      mesh = MeshBuilder.CreateSphere(key, { diameter: size }, scene);
      mesh.scaling.y = 0.5;
    }
    mesh.position = modulePositions[key];
    const mat = new StandardMaterial(`${key}Mat`, scene);
    mat.diffuseColor = new Color3(0.5, 0.5, 0.5);
    mat.alpha = 0.15;
    mesh.material = mat;
    moduleMeshes[key] = mesh;
    return mesh;
  };

  createModulePlaceholder("habitat", "sphere", 1.5);
  createModulePlaceholder("greenhouse", "box", 1.8);
  createModulePlaceholder("waterExtractor", "cylinder", 1.2);
  createModulePlaceholder("solarArray", "box", 2);
  createModulePlaceholder("researchLab", "cylinder", 1.5);
  createModulePlaceholder("commsArray", "cylinder", 0.8);

  // Update module visibility based on game state
  const updateModuleVisuals = () => {
    const state = colonyState.getState();
    Object.keys(moduleMeshes).forEach((key) => {
      if (key === "basicHabitat") return;
      const mesh = moduleMeshes[key];
      const built = state.buildings[key] > 0;
      const mat = mesh.material as StandardMaterial;
      if (built) {
        mat.alpha = 1;
        // Color based on type
        if (key === "greenhouse") {
          mat.diffuseColor = new Color3(0.3, 0.75, 0.3);
          mat.emissiveColor = new Color3(0.1, 0.3, 0.1);
        } else if (key === "solarArray") {
          mat.diffuseColor = new Color3(0.2, 0.2, 0.6);
          mat.emissiveColor = new Color3(0.05, 0.05, 0.2);
        } else if (key === "waterExtractor") {
          mat.diffuseColor = new Color3(0.26, 0.65, 0.96);
          mat.emissiveColor = new Color3(0.05, 0.15, 0.3);
        } else if (key === "commsArray") {
          mat.diffuseColor = new Color3(0.9, 0.9, 0.9);
          mat.emissiveColor = new Color3(0.2, 0.1, 0.0);
        } else {
          mat.diffuseColor = new Color3(0.96, 0.96, 0.94);
          mat.emissiveColor = new Color3(0.1, 0.05, 0.0);
        }
      } else {
        mat.alpha = 0.15;
        mat.diffuseColor = new Color3(0.5, 0.5, 0.5);
        mat.emissiveColor = Color3.Black();
      }
    });
  };

  colonyState.subscribe(updateModuleVisuals);
  updateModuleVisuals();

  // Dust particle system
  const dustParticles = new ParticleSystem("dust", 200, scene);
  dustParticles.createPointEmitter(new Vector3(-8, 0, -8), new Vector3(8, 2, 8));
  dustParticles.minSize = 0.02;
  dustParticles.maxSize = 0.08;
  dustParticles.minLifeTime = 3;
  dustParticles.maxLifeTime = 6;
  dustParticles.emitRate = 30;
  dustParticles.color1 = new Color4(0.8, 0.4, 0.2, 0.3);
  dustParticles.color2 = new Color4(0.6, 0.3, 0.1, 0.1);
  dustParticles.colorDead = new Color4(0.5, 0.2, 0.1, 0);
  dustParticles.direction1 = new Vector3(0.5, 0.1, 0.3);
  dustParticles.direction2 = new Vector3(1, 0.3, 0.5);
  dustParticles.gravity = new Vector3(0, -0.05, 0);
  dustParticles.start();

  // Post-processing — depth of field for diorama effect
  const pipeline = new DefaultRenderingPipeline("pipeline", true, scene, [camera]);
  pipeline.depthOfFieldEnabled = true;
  pipeline.depthOfField.focalLength = 80;
  pipeline.depthOfField.fStop = 2.8;
  pipeline.depthOfField.focusDistance = 18000;
  pipeline.bloomEnabled = true;
  pipeline.bloomThreshold = 0.6;
  pipeline.bloomWeight = 0.3;

  const dispose = () => {
    dustParticles.dispose();
    scene.dispose();
  };

  return { scene, colonyState, dispose };
}
