import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  AiCompanionState,
  CameraMode,
  CharacterCustomization,
  EditableObjectTransform,
  EquippedUpgrades,
  GameSettings,
  InteractableHint,
  KeyBindings,
  PlacedRoomItem,
  SavedPlayerTransform,
  TransformAxisMode,
  UpgradeSlot,
  WeatherType,
  WorldZone,
} from '../types/game';
import { CATALOG_ITEMS } from '../data/catalog';
import { BuiltEquipment3d, buildEquipment3d } from './equipment3d';
import { BuiltBathroom, BuiltKitchen, BuiltWaterCooler, buildBathroom3d, buildKitchen3d, buildWaterCooler3d } from './rooms3d';
import { HumanActionState, RealisticHumanRig, createRealisticHuman } from './human3d';
import {
  FurnitureBodyState,
  computeCarrySpeedMultiplier,
  createFurnitureBody,
  getFurnitureMeta,
  stepFurnitureBody,
  validateFurniturePlacement,
} from './furniturePhysics';
import {
  clampEditableTransform,
  DEFAULT_KEY_BINDINGS,
  FurnitureHistoryStack,
  isImmutableStructureId,
  pushFurnitureUndo,
  stepFurnitureRedo,
  stepFurnitureUndo,
} from './rules';
import {
  StylizedCharRefs,
  animateStylizedCharacter,
  applyCompanionAppearance,
  createStylizedCharacter,
} from './characters3d';
import {
  createAcousticWallTexture,
  createBuildingFacadeTexture,
  createCardboardTexture,
  createCeilingTexture,
  createContactShadowTexture,
  createDamagedWallTexture,
  createFloorTexture,
  createMonitorScreenTexture,
  createPaintingTexture,
  createRoadTexture,
  createSignTexture,
  createSurfaceNormalMap,
  createSurfaceRoughnessMap,
} from './textures';

export interface FurnitureModeStatus {
  active: boolean;
  carryingId: string | null;
  carryingItemId: string | null;
  carryingName: string | null;
  carryingNameAr: string | null;
  carryingMassKg: number;
  placementValid: boolean;
  transformMode: TransformAxisMode;
  selectedIds: string[];
  selectedLabel: string | null;
  selectedLabelAr: string | null;
  canUndo: boolean;
  canRedo: boolean;
  hasSavedChanges: boolean;
  zoomLevel: number;
  selectedTransform: EditableObjectTransform | null;
}

export interface WorldControllerOptions {
  container: HTMLElement;
  mode: 'menu' | 'play';
  zone: WorldZone;
  equipped: EquippedUpgrades;
  character: CharacterCustomization;
  settings: GameSettings;
  minuteOfDay: number;
  weather: WeatherType;
  seatedAtPc: boolean;
  savedTransforms?: Record<string, EditableObjectTransform>;
  onHintChange?: (hint: InteractableHint | null) => void;
  onNearbyActionsChange?: (actions: InteractableHint[]) => void;
  onInteract?: (hint: InteractableHint) => void;
  onPlacedItemsChange?: (items: PlacedRoomItem[]) => void;
  onFurnitureStateChange?: (status: FurnitureModeStatus) => void;
  onApartmentTransformsChange?: (transforms: Record<string, EditableObjectTransform>) => void;
}

interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface InteractableDef extends InteractableHint {
  pos: THREE.Vector3;
  radius: number;
  zone: WorldZone;
}

const _vec3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _frustum = new THREE.Frustum();
const _projMat = new THREE.Matrix4();
const _sphere = new THREE.Sphere();

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class GameWorldController {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private resizeObserver: ResizeObserver;

  private mode: 'menu' | 'play';
  private zone: WorldZone;
  private equipped: EquippedUpgrades;
  private character: CharacterCustomization;
  private settings: GameSettings;
  private minuteOfDay: number;
  private weather: WeatherType;
  private seatedAtPc: boolean;
  private seatedYawOff = 0;
  private seatedPitchOff = 0;

  private onHintChange?: (hint: InteractableHint | null) => void;
  private onNearbyActionsChange?: (actions: InteractableHint[]) => void;
  private onInteract?: (hint: InteractableHint) => void;
  private onPlacedItemsChange?: (items: PlacedRoomItem[]) => void;
  private onFurnitureStateChange?: (status: FurnitureModeStatus) => void;
  private onApartmentTransformsChange?: (transforms: Record<string, EditableObjectTransform>) => void;

  // Scene groups
  private menuGroup = new THREE.Group();
  private menuFanRotors: THREE.Group[] = [];
  private apartmentGroup = new THREE.Group();
  private cityGroup = new THREE.Group();
  private handsGroup = new THREE.Group();
  private leftHandGroup = new THREE.Group();
  private rightHandGroup = new THREE.Group();

  // Dynamic materials / meshes for apartment upgrades
  private wallMeshes: THREE.Mesh[] = [];
  private floorMesh!: THREE.Mesh;
  private ceilingMesh!: THREE.Mesh;
  private roomMainLight!: THREE.PointLight;
  private roomRgbLight!: THREE.PointLight;
  private ceilingBulbMat!: THREE.MeshStandardMaterial;
  private curtainsGroup = new THREE.Group();
  private carpetGroup = new THREE.Group();
  private plantGroup = new THREE.Group();
  private paintingGroup = new THREE.Group();
  private shelfGroup = new THREE.Group();
  private decorNeonGroup = new THREE.Group();
  private dualMonitorGroup = new THREE.Group();
  private ultrawideGroup = new THREE.Group();
  private starterMonitorGroup = new THREE.Group();
  private midPcGroup = new THREE.Group();
  private proPcGroup = new THREE.Group();
  private starterPcGroup = new THREE.Group();
  private micGroup = new THREE.Group();
  private boomMicGroup = new THREE.Group();
  private webcamGroup = new THREE.Group();
  private camera4kGroup = new THREE.Group();
  private headsetGroup = new THREE.Group();
  private chairBackMat!: THREE.MeshStandardMaterial;
  private deskTopMat!: THREE.MeshStandardMaterial;
  private speakersGroup = new THREE.Group();
  private chairHeadrest!: THREE.Mesh;
  private chairLumbar!: THREE.Mesh;
  private chairArmL!: THREE.Mesh;
  private chairArmR!: THREE.Mesh;
  private bedHeadboardMat!: THREE.MeshStandardMaterial;
  private bedBlanketMat!: THREE.MeshStandardMaterial;
  private deliveryBoxGroup = new THREE.Group();
  private deliveryFlapL!: THREE.Mesh;
  private deliveryFlapR!: THREE.Mesh;
  private deliveryOpen = false;
  private hasArrivedDelivery = false;
  private rgbKeyMats: THREE.MeshStandardMaterial[] = [];
  private rgbStripMats: THREE.MeshStandardMaterial[] = [];

  // Hand refs for customization
  private handSkinMat!: THREE.MeshStandardMaterial;
  private sleeveMat!: THREE.MeshStandardMaterial;
  private watchMesh!: THREE.Mesh;

  // Lighting & Sky
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private streetLampMats: THREE.MeshStandardMaterial[] = [];

  // City dynamic entities
  private cars: { group: THREE.Group; speed: number; dir: 1 | -1; z: number }[] = [];
  private pedestrians: { group: THREE.Group; speed: number; dir: 1 | -1; minX: number; maxX: number; phase: number }[] = [];
  private rainMesh!: THREE.InstancedMesh;
  private rainPositions!: Float32Array;
  private readonly rainCount = 260;

  // Textures cache
  private maxAniso = 4;
  private texDamagedWall!: THREE.CanvasTexture;
  private texWhiteWall!: THREE.CanvasTexture;
  private texSlateWall!: THREE.CanvasTexture;
  private texAcousticWall!: THREE.CanvasTexture;
  private texFloorOld!: THREE.CanvasTexture;
  private texFloorOak!: THREE.CanvasTexture;
  private texFloorWalnut!: THREE.CanvasTexture;
  private texFloorMarble!: THREE.CanvasTexture;
  private texCeilOld!: THREE.CanvasTexture;
  private texCeilClean!: THREE.CanvasTexture;
  private texCeilCove!: THREE.CanvasTexture;
  private texWoodSlatWall!: THREE.CanvasTexture;
  private texGamingHexWall!: THREE.CanvasTexture;
  private texConcreteWall!: THREE.CanvasTexture;

  // Turn 3 Expansion groups (strictly additive)
  private pcExtraGroups: Record<string, THREE.Group> = {};
  private curvedMonitorGroup = new THREE.Group();
  private monitor4kGroup = new THREE.Group();
  private mousepadGroup = new THREE.Group();
  private mousepadMat!: THREE.MeshStandardMaterial;
  private mouseMat!: THREE.MeshStandardMaterial;
  private controllerGroup = new THREE.Group();
  private controllerMat!: THREE.MeshStandardMaterial;
  private sofaGroup = new THREE.Group();
  private sofaMat!: THREE.MeshStandardMaterial;
  private cabinetGroup = new THREE.Group();
  private cabinetMat!: THREE.MeshStandardMaterial;
  private posterGroup = new THREE.Group();
  private pcAnchorGroup = new THREE.Group();
  private extraNpcs: { refs: StylizedCharRefs; speed: number; dir: 1 | -1; baseZ: number; phase: number; laneX: number; name: string; role: 'neighbor' | 'creator' | 'friend' | 'pedestrian'; color: string }[] = [];
  private aptDoorPivot = new THREE.Group();
  private aptDoorOpen = false;
  private aptDoorAngle = 0;
  private deskDrawerGroup = new THREE.Group();
  private deskDrawerOpen = false;
  private deskDrawerZ = 0;
  private companionRefs: StylizedCharRefs | null = null;
  private companionState: AiCompanionState | null = null;
  private companionSpeakingUntil = 0;
  private culledCount = 0;
  private lastFps = 60;
  private fpsSamples = 0;
  private fpsTimer = 0;
  private deskRotations: Partial<Record<UpgradeSlot, number>> = {};

  // Ultimate 3D Simulator + LIFE GAMER physics, furniture carry & swimming state
  private kitchenBuilt: BuiltKitchen | null = null;
  private bathroomBuilt: BuiltBathroom | null = null;
  private waterCoolerBuilt: BuiltWaterCooler | null = null;
  private dynamicSlots: Partial<Record<UpgradeSlot, { anchor: THREE.Group; built: BuiltEquipment3d | null; itemId: string }>> = {};
  private pcPanelOpen = false;
  private placedGroup = new THREE.Group();
  private placedEntries = new Map<string, { body: FurnitureBodyState; built: BuiltEquipment3d; isNew?: boolean; prevPos?: { x: number; y: number; z: number; rotY: number } }>();
  private placementRing!: THREE.Mesh;
  private furnitureMode = false;
  private carryingPlacedId: string | null = null;
  private carryingTiltX = 0;
  private placementValid = true;
  private placementPreview = { x: 0, z: 0 };
  private cameraMode: CameraMode = 'fpp';
  private playerAvatar: RealisticHumanRig | null = null;

  // Advanced 3D Furniture Editor state (R key: orbit/pan/zoom + TransformControls + double-click + multi-select + undo/redo)
  private editableObjects = new Map<
    string,
    {
      id: string;
      label: string;
      labelAr: string;
      root: THREE.Object3D;
      orig: EditableObjectTransform;
      interactableIds?: string[];
    }
  >();
  private currentTransforms: Record<string, EditableObjectTransform> = {};
  private savedTransforms: Record<string, EditableObjectTransform> = {};
  private historyStack: FurnitureHistoryStack = { undoStack: [], redoStack: [] };
  private selectedEditIds: string[] = [];
  private transformMode: TransformAxisMode = 'translate';
  private transformControls!: TransformControls;
  private transformHelper!: THREE.Object3D;
  private selectionHighlightGroup = new THREE.Group();
  private multiSelectProxy = new THREE.Group();
  private multiDragStartSnapshot: Record<string, EditableObjectTransform> = {};
  private multiProxyStartPos = new THREE.Vector3();
  private multiProxyStartEuler = new THREE.Euler();
  private multiProxyStartScale = new THREE.Vector3(1, 1, 1);
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private floorDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private floorDragHit = new THREE.Vector3();
  private isFloorDraggingEdit = false;
  private floorDragOffset = new THREE.Vector3();
  private isOrbitDraggingEdit = false;
  private isPanDraggingEdit = false;
  private editCameraBlend = 0;
  private editTarget = new THREE.Vector3(-0.6, 0.85, 0.4);
  private editYaw = 0.55;
  private editPitch = 0.52;
  private editDist = 6.2;
  private editTargetDist = 6.2;
  private hasUnsavedFurnitureChanges = false;
  private deskUnitGroup = new THREE.Group();
  private chairUnitGroup = new THREE.Group();
  private bedUnitGroup = new THREE.Group();
  private nightstandGroup = new THREE.Group();
  private webcamGroupAnchor = new THREE.Group();
  private camera4kAnchor = new THREE.Group();
  private speakersAnchor = new THREE.Group();
  private carpetAnchor = new THREE.Group();
  private plantAnchor = new THREE.Group();
  private paintingAnchor = new THREE.Group();
  private shelfAnchor = new THREE.Group();
  private decorNeonAnchor = new THREE.Group();
  private posterAnchor = new THREE.Group();

  // Living city skyline diorama outside apartment north window & walkable city animations
  private windowCars: { group: THREE.Group; speed: number; dir: 1 | -1; x: number }[] = [];
  private windowClouds: { group: THREE.Group; speed: number; x: number }[] = [];
  private windowBeacons: THREE.MeshStandardMaterial[] = [];
  private windowLampMats: THREE.MeshStandardMaterial[] = [];
  private windowRainGroup = new THREE.Group();
  private windowRainDrops: THREE.Mesh[] = [];
  private windowShaftMat: THREE.MeshBasicMaterial | null = null;
  private cityClouds: { group: THREE.Group; speed: number; x: number }[] = [];
  private trafficLightMats: {
    red: THREE.MeshStandardMaterial;
    yellow: THREE.MeshStandardMaterial;
    green: THREE.MeshStandardMaterial;
  }[] = [];

  // FPP/TPP player locomotion, jump & pool swim state
  private playerPos = new THREE.Vector3(-2.4, 1.65, -0.4);
  private targetPos = new THREE.Vector3(-2.4, 1.65, -0.4);
  private yaw = 0; // looking -Z
  private pitch = -0.05;
  private verticalVel = 0;
  private isGrounded = true;
  private isSwimming = false;
  private playerMoveNorm = 0;
  private activityAnim: HumanActionState | null = null;
  private activityAnimUntil = 0;
  private sitBlend = 0;
  private walkDistance = 0;
  private elapsed = 0;
  private lastTime = performance.now();
  private lastHintId = '';
  private lastActionsSig = '';
  private nearbyActions: InteractableHint[] = [];

  // Input state
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private currentHint: InteractableHint | null = null;

  // Collision boxes
  private aptColliders: AABB[] = [];
  private cityColliders: AABB[] = [];
  private interactables: InteractableDef[] = [];

  // Loop management
  private frameId = 0;
  private disposed = false;

  constructor(opts: WorldControllerOptions) {
    this.container = opts.container;
    this.mode = opts.mode;
    this.zone = opts.zone;
    this.equipped = opts.equipped;
    this.character = opts.character;
    this.settings = opts.settings;
    this.minuteOfDay = opts.minuteOfDay;
    this.weather = opts.weather;
    this.seatedAtPc = opts.seatedAtPc;
    this.onHintChange = opts.onHintChange;
    this.onNearbyActionsChange = opts.onNearbyActionsChange;
    this.onInteract = opts.onInteract;
    this.onPlacedItemsChange = opts.onPlacedItemsChange;
    this.onFurnitureStateChange = opts.onFurnitureStateChange;
    this.onApartmentTransformsChange = opts.onApartmentTransformsChange;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.graphics !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.applyPixelRatio();
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09070b');
    this.scene.fog = new THREE.FogExp2('#09070b', 0.018);

    this.camera = new THREE.PerspectiveCamera(this.settings.fov, w / h, 0.08, 180);
    this.scene.add(this.camera);

    // Zero-dependency studio PMREM reflections on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Build shared textures
    this.texDamagedWall = createDamagedWallTexture(this.maxAniso);
    this.texWhiteWall = createAcousticWallTexture('#e2e8f0', false, this.maxAniso);
    this.texSlateWall = createAcousticWallTexture('#475569', false, this.maxAniso);
    this.texAcousticWall = createAcousticWallTexture('#1f2937', true, this.maxAniso);
    this.texFloorOld = createFloorTexture('old', this.maxAniso);
    this.texFloorOak = createFloorTexture('oak', this.maxAniso);
    this.texFloorWalnut = createFloorTexture('walnut', this.maxAniso);
    this.texFloorMarble = createFloorTexture('marble', this.maxAniso);
    this.texCeilOld = createCeilingTexture('old', this.maxAniso);
    this.texCeilClean = createCeilingTexture('clean', this.maxAniso);
    this.texCeilCove = createCeilingTexture('cove', this.maxAniso);
    this.texWoodSlatWall = this.makePatternWallTex('#78350f', '#1c1917', 'slats');
    this.texGamingHexWall = this.makePatternWallTex('#1e1b4b', '#38bdf8', 'hex');
    this.texConcreteWall = this.makePatternWallTex('#64748b', '#475569', 'concrete');

    this.setupLighting();
    this.buildMenuHeroScene();
    this.buildApartment();
    this.setupFurnitureEditorControls();
    if (opts.savedTransforms) {
      this.applySavedTransforms(opts.savedTransforms);
    }
    this.buildCity();
    this.buildFirstPersonHands();
    this.applyUpgrades(this.equipped);
    this.applyCharacterHands(this.character);
    this.syncZoneVisibility();
    this.updateSkyAndLights();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Start loop
    this.lastTime = performance.now();
    this.tick();
  }

  private makePatternWallTex(base: string, accent: string, kind: 'slats' | 'hex' | 'concrete'): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    if (kind === 'slats') {
      ctx.fillStyle = accent;
      for (let x = 0; x < 256; x += 24) ctx.fillRect(x, 0, 8, 256);
    } else if (kind === 'hex') {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 36) {
        for (let x = 0; x < 256; x += 42) {
          ctx.beginPath();
          const ox = (Math.floor(y / 36) % 2) * 21;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const px = x + ox + Math.cos(a) * 16;
            const py = y + Math.sin(a) * 16;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.14;
      for (let i = 0; i < 90; i++) {
        ctx.fillRect((i * 73) % 256, (i * 41) % 256, 26, 14);
      }
      ctx.globalAlpha = 1;
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAniso;
    return tex;
  }

  private applyPixelRatio() {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const scale = this.settings.lowMemoryMode ? 0.7 : (this.settings.resolutionScale ?? 1);
    const presetCap =
      this.settings.graphics === 'low' ? 1
        : this.settings.graphics === 'medium' ? 1.25
          : this.settings.graphics === 'high' ? 1.75 : 2;
    this.renderer.setPixelRatio(Math.max(0.5, Math.min(window.devicePixelRatio || 1, presetCap) * scale));
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xbcd7ff, 0x332b24, 0.72);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffe7c2, 1.35);
    this.dirLight.position.set(16, 26, 12);
    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.set(1024, 1024);
      this.dirLight.shadow.camera.left = -22;
      this.dirLight.shadow.camera.right = 22;
      this.dirLight.shadow.camera.top = 22;
      this.dirLight.shadow.camera.bottom = -22;
      this.dirLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.dirLight);
  }

  private buildMenuHeroScene() {
    this.scene.add(this.menuGroup);

    const floorNormal = createSurfaceNormalMap('wood', 3, 3, this.maxAniso);
    const floorRough = createSurfaceRoughnessMap('wood', 3, 3, this.maxAniso);
    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.MeshStandardMaterial({
        color: '#0b0c12',
        normalMap: floorNormal,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: floorRough,
        roughness: 0.38,
        metalness: 0.18,
      }),
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.receiveShadow = true;
    this.menuGroup.add(studioFloor);

    // Matte obsidian studio wall + warm acoustic slat array
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 8),
      new THREE.MeshStandardMaterial({ color: '#0b0c11', roughness: 0.88, metalness: 0.12 }),
    );
    wall.position.set(0, 2.4, -2.55);
    this.menuGroup.add(wall);

    const slatMat = new THREE.MeshStandardMaterial({
      color: '#2d1c15',
      normalMap: floorNormal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.62,
      metalness: 0.08,
    });
    for (let i = -11; i <= 11; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.6, 0.07), slatMat);
      slat.position.set(i * 0.28, 2.3, -2.47);
      this.menuGroup.add(slat);
    }

    // Crimson & dynamic RGB studio wall wash bars + hex wall accent panels
    const wallStripMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    this.rgbStripMats.push(wallStripMat);
    const wallStrip = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.05, 0.05), wallStripMat);
    wallStrip.position.set(0, 1.02, -2.38);
    this.menuGroup.add(wallStrip);

    const hexMat = new THREE.MeshStandardMaterial({
      color: '#11131b',
      metalness: 0.45,
      roughness: 0.4,
    });
    const hexTrimMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#dc2626',
      emissiveIntensity: 1.35,
      roughness: 0.25,
    });
    this.rgbStripMats.push(hexTrimMat);
    [
      [-1.55, 2.08],
      [-1.24, 2.34],
      [-1.55, 2.58],
      [1.48, 2.15],
      [1.76, 2.4],
    ].forEach(([hx, hy]) => {
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 6), hexMat);
      hex.rotation.x = Math.PI / 2;
      hex.position.set(hx, hy, -2.42);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.175, 6), hexTrimMat);
      ring.position.set(hx, hy, -2.395);
      this.menuGroup.add(hex, ring);
    });

    // Designer Walnut & Anodized Steel Gaming Desk (with chamfered edge, cable tray & Z-frame legs)
    const steelMat = new THREE.MeshStandardMaterial({ color: '#141720', metalness: 0.82, roughness: 0.26 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.92, roughness: 0.16 });
    const deskTopMat = new THREE.MeshStandardMaterial({
      color: '#2e1d14',
      normalMap: floorNormal,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.48,
      metalness: 0.12,
    });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.085, 1.86), deskTopMat);
    desk.position.set(0, 0.78, -1.2);
    desk.castShadow = true;
    desk.receiveShadow = true;
    const deskTrim = new THREE.Mesh(
      new THREE.BoxGeometry(4.46, 0.024, 1.87),
      new THREE.MeshStandardMaterial({ color: '#090b10', metalness: 0.7, roughness: 0.3 }),
    );
    deskTrim.position.set(0, 0.745, -1.2);
    // Z-frame steel legs + under-desk cable tray
    [-1.96, 1.96].forEach((lx) => {
      const legV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.11), steelMat);
      legV.position.set(lx, 0.37, -1.55);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 1.48), steelMat);
      foot.position.set(lx, 0.023, -1.16);
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.075), steelMat);
      diag.position.set(lx, 0.39, -1.15);
      diag.rotation.x = 0.78;
      this.menuGroup.add(legV, foot, diag);
    });
    const cableTray = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.22), steelMat);
    cableTray.position.set(0, 0.67, -1.86);
    this.menuGroup.add(desk, deskTrim, cableTray);

    // XL Micro-weave Desk Mat with crisp glowing perimeter trim
    const matBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 0.012, 0.94),
      new THREE.MeshStandardMaterial({ color: '#090b10', roughness: 0.94, metalness: 0.04 }),
    );
    matBase.position.set(-0.18, 0.829, -1.0);
    const matRim = new THREE.Mesh(
      new THREE.BoxGeometry(2.465, 0.006, 0.955),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 1.35 }),
    );
    matRim.position.set(-0.18, 0.824, -1.0);
    this.rgbStripMats.push(matRim.material as THREE.MeshStandardMaterial);
    this.menuGroup.add(matBase, matRim);

    // Curved Ultrawide Gaming Monitor on Articulated CNC Aluminum Arm
    const monGroup = new THREE.Group();
    monGroup.position.set(-0.18, 0.82, -1.62);
    const clampBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.2), steelMat);
    clampBase.position.set(0, 0.03, -0.18);
    const armCol = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.56, 14), steelMat);
    armCol.position.set(0, 0.3, -0.2);
    const armElbow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.26), chromeMat);
    armElbow.position.set(0, 0.56, -0.1);
    const radius = 2.65;
    const arcSpan = 0.72;
    const screenTex = createMonitorScreenTexture('menu');
    screenTex.wrapS = THREE.RepeatWrapping;
    screenTex.repeat.set(-1, 1);
    screenTex.offset.set(1, 0);
    const curvedBack = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.03, radius + 0.03, 0.86, 28, 1, true, Math.PI - arcSpan / 2, arcSpan),
      new THREE.MeshStandardMaterial({ color: '#0b0e16', metalness: 0.55, roughness: 0.34, side: THREE.DoubleSide }),
    );
    curvedBack.position.set(0, 0.66, 2.65 + 0.02);
    const curvedScreen = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 0.8, 28, 1, true, Math.PI - (arcSpan - 0.03) / 2, arcSpan - 0.03),
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: new THREE.Color('#f8fafc'),
        emissiveIntensity: 0.82,
        roughness: 0.42,
        metalness: 0.05,
        side: THREE.BackSide,
      }),
    );
    curvedScreen.position.set(0, 0.66, 2.65 + 0.015);
    const chinTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.01, radius + 0.01, 0.045, 24, 1, true, Math.PI - arcSpan / 2, arcSpan),
      steelMat,
    );
    chinTrim.position.set(0, 0.23, 2.65 + 0.018);
    monGroup.add(clampBase, armCol, armElbow, curvedBack, curvedScreen, chinTrim);
    this.menuGroup.add(monGroup);

    // Dual Studio Reference Monitors (Speakers) flanking curved screen
    [-1.42, 0.96].forEach((sx, sIdx) => {
      const spk = new THREE.Group();
      spk.position.set(sx, 1.0, -1.62);
      spk.rotation.y = sIdx === 0 ? 0.22 : -0.22;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.25), new THREE.MeshStandardMaterial({ color: '#0f121a', roughness: 0.48, metalness: 0.25 }));
      const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.025, 18), new THREE.MeshStandardMaterial({ color: '#b45309', metalness: 0.55, roughness: 0.28 }));
      woofer.rotation.x = Math.PI / 2;
      woofer.position.set(0, -0.05, 0.125);
      const tweeter = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 14), chromeMat);
      tweeter.rotation.x = Math.PI / 2;
      tweeter.position.set(0, 0.09, 0.125);
      spk.add(cab, woofer, tweeter);
      this.menuGroup.add(spk);
    });

    // Articulated Boom Arm + Shock-Mounted Condenser Mic + Pop Filter
    const boomGroup = new THREE.Group();
    boomGroup.position.set(-1.35, 0.83, -1.35);
    const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 12), steelMat);
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.52, 0.036), steelMat);
    arm1.position.set(0.14, 0.26, 0.05);
    arm1.rotation.z = -0.46;
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.46, 0.032), steelMat);
    arm2.position.set(0.42, 0.54, 0.2);
    arm2.rotation.z = 1.05;
    arm2.rotation.y = -0.3;
    const micBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.038, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.28 }),
    );
    micBody.position.set(0.64, 0.45, 0.34);
    const micMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.041, 0.041, 0.075, 16),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.35 }),
    );
    micMesh.position.set(0.64, 0.55, 0.34);
    const popFilter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.01, 18),
      new THREE.MeshStandardMaterial({ color: '#090b10', roughness: 0.9, transparent: true, opacity: 0.85 }),
    );
    popFilter.rotation.x = Math.PI / 2;
    popFilter.position.set(0.64, 0.52, 0.43);
    boomGroup.add(bBase, arm1, arm2, micBody, micMesh, popFilter);
    this.menuGroup.add(boomGroup);

    // CNC Aluminum Mechanical RGB Keyboard + Coiled Aviator Cable
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-0.32, 0.855, -0.92);
    kbGroup.rotation.x = 0.07;
    const kbBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.045, 0.36),
      new THREE.MeshStandardMaterial({ color: '#0b0d14', metalness: 0.65, roughness: 0.3 }),
    );
    const wristRest = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 0.025, 0.14),
      new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.78 }),
    );
    wristRest.position.set(0, -0.008, 0.25);
    kbGroup.add(kbBody, wristRest);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 12; c++) {
        const keyMat = new THREE.MeshStandardMaterial({
          color: '#11131a',
          emissive: new THREE.Color().setHSL((c * 0.07 + r * 0.06) % 1, 0.9, 0.48),
          emissiveIntensity: 0.95,
          roughness: 0.38,
        });
        this.rgbKeyMats.push(keyMat);
        const key = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.024, 0.048), keyMat);
        key.position.set(-0.4 + c * 0.073, 0.028, -0.105 + r * 0.07);
        kbGroup.add(key);
      }
    }
    // Coiled aviator cable from keyboard toward rear grommet
    const avCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 12), steelMat);
    avCoil.rotation.z = Math.PI / 2;
    avCoil.position.set(-0.18, 0.015, -0.24);
    const avPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 10), chromeMat);
    avPlug.rotation.z = Math.PI / 2;
    avPlug.position.set(-0.01, 0.015, -0.24);
    kbGroup.add(avCoil, avPlug);
    this.menuGroup.add(kbGroup);

    // Ergonomic Wireless Gaming Mouse + RGB Charging Dock
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.42, 0.85, -0.92);
    const mBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.054, 0.095, 8, 14),
      new THREE.MeshStandardMaterial({ color: '#0f1219', roughness: 0.25, metalness: 0.35 }),
    );
    mBody.rotation.x = Math.PI / 2;
    mBody.scale.set(1, 1, 0.56);
    const mGlowMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 2.0,
    });
    this.rgbStripMats.push(mGlowMat);
    const mWheel = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.042), mGlowMat);
    mWheel.position.set(0, 0.032, -0.028);
    mouseGroup.add(mBody, mWheel);
    this.menuGroup.add(mouseGroup);

    // Headphone Stand + Over-Ear Studio Headset on far left
    const hsStand = new THREE.Group();
    hsStand.position.set(-1.72, 0.83, -0.96);
    const hsBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.025, 16), steelMat);
    const hsPost = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10), chromeMat);
    hsPost.position.y = 0.18;
    const hsBand = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.4 }));
    hsBand.position.y = 0.32;
    const earMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.4 });
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 14), earMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.1, 0.25, 0);
    const earR = earL.clone();
    earR.position.x = 0.1;
    hsStand.add(hsBase, hsPost, hsBand, earL, earR);
    this.menuGroup.add(hsStand);

    // Dual-Chamber Tempered-Glass RGB Gaming PC (visible GPU, AIO cooler, spinning fans, PSU shroud)
    const pcGroup = new THREE.Group();
    pcGroup.position.set(1.52, 1.21, -1.18);
    pcGroup.rotation.y = -0.28;
    const chFrameMat = new THREE.MeshStandardMaterial({ color: '#0d0f15', metalness: 0.72, roughness: 0.28 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.18,
      roughness: 0.06,
      metalness: 0.1,
      depthWrite: false,
    });
    // Back plate, bottom PSU shroud, top & rear panels
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.74, 0.84), chFrameMat);
    backWall.position.set(0.24, 0, 0);
    const psuShroud = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.84), chFrameMat);
    psuShroud.position.set(0, -0.29, 0);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.045, 0.86), chFrameMat);
    topCap.position.set(0, 0.36, 0);
    const glassSide = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.68), glassMat);
    glassSide.position.set(-0.24, 0.02, 0);
    glassSide.rotation.y = -Math.PI / 2;
    const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.68), glassMat);
    glassFront.position.set(0, 0.02, 0.43);

    // Internal Motherboard + GPU with Triple Fan Shroud + AIO Pump + RGB Tubes
    const mobo = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.48, 0.46), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4, metalness: 0.35 }));
    mobo.position.set(0.18, 0.06, -0.08);
    const gpuShroud = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.46), new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.65, roughness: 0.25 }));
    gpuShroud.position.set(0.06, -0.05, 0.02);
    const gpuGlowBarMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.8 });
    this.rgbStripMats.push(gpuGlowBarMat);
    const gpuGlowBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.38), gpuGlowBarMat);
    gpuGlowBar.position.set(-0.05, -0.04, 0.02);
    const aioBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), steelMat);
    aioBlock.rotation.z = Math.PI / 2;
    aioBlock.position.set(0.13, 0.14, -0.06);
    const aioRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 20), gpuGlowBarMat);
    aioRing.rotation.y = Math.PI / 2;
    aioRing.position.set(0.098, 0.14, -0.06);

    // 3 Spinning RGB Intake/Radiator Fans visible inside the glass chamber
    const fanRingGeo = new THREE.TorusGeometry(0.09, 0.012, 8, 20);
    const bladeGeo = new THREE.BoxGeometry(0.024, 0.15, 0.008);
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.2 });
    const fanRingMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 1.5, roughness: 0.25 });
    this.rgbStripMats.push(fanRingMat);
    [-0.14, 0.06, 0.25].forEach((fy) => {
      const fRing = new THREE.Mesh(fanRingGeo, fanRingMat);
      fRing.position.set(0.14, fy, 0.26);
      fRing.rotation.y = Math.PI / 4;
      const rotor = new THREE.Group();
      rotor.position.copy(fRing.position);
      rotor.rotation.copy(fRing.rotation);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.rotation.z = (b * Math.PI) / 3;
        rotor.add(blade);
      }
      this.menuFanRotors.push(rotor);
      pcGroup.add(fRing, rotor);
    });

    pcGroup.add(backWall, psuShroud, topCap, glassSide, glassFront, mobo, gpuShroud, gpuGlowBar, aioBlock, aioRing);
    this.menuGroup.add(pcGroup);

    // Balanced crimson key & cool cyan studio rim lights
    const p1 = new THREE.PointLight('#dc2626', 6.5, 10);
    p1.position.set(-1.6, 2.2, 0.35);
    const p2 = new THREE.PointLight('#38bdf8', 4.5, 9);
    p2.position.set(1.9, 1.85, 0.15);
    this.menuGroup.add(p1, p2);
  }

  private addAptBox(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    isWall = false,
    collide = false,
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = !isWall;
    this.apartmentGroup.add(m);
    if (isWall) this.wallMeshes.push(m);
    if (collide) {
      this.aptColliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    }
    return m;
  }

  private buildApartment() {
    this.scene.add(this.apartmentGroup);
    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.42 });

    const wallNormal = createSurfaceNormalMap('plaster', 2, 1, this.maxAniso);
    const wallRough = createSurfaceRoughnessMap('plaster', 2, 1, this.maxAniso);
    const floorNormal = createSurfaceNormalMap('wood', 3, 3, this.maxAniso);
    const floorRough = createSurfaceRoughnessMap('wood', 3, 3, this.maxAniso);
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.texDamagedWall,
      normalMap: wallNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: wallRough,
      roughness: 0.92,
      metalness: 0.04,
    });

    // Floor (y = 0) & Ceiling (y = 3.2)
    this.floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 11.4),
      new THREE.MeshStandardMaterial({
        map: this.texFloorOld,
        normalMap: floorNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: floorRough,
        roughness: 0.78,
        metalness: 0.06,
      }),
    );
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.set(0, 0, 1.5);
    this.floorMesh.receiveShadow = true;
    this.apartmentGroup.add(this.floorMesh);

    // Subtle bathroom tile floor overlay
    const bathTile = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 4.8),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.08 }),
    );
    bathTile.rotation.x = -Math.PI / 2;
    bathTile.position.set(3.0, 0.02, 4.5);
    this.apartmentGroup.add(bathTile);

    this.ceilingMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 11.4),
      new THREE.MeshStandardMaterial({ map: this.texCeilOld, roughness: 0.92 }),
    );
    this.ceilingMesh.rotation.x = Math.PI / 2;
    this.ceilingMesh.position.set(0, 3.2, 1.5);
    this.apartmentGroup.add(this.ceilingMesh);

    // Outer walls with street-facing window cutout on north wall (z = -4)
    this.addAptBox(3.4, 3.2, 0.25, -3.9, 1.6, -4.0, wallMat, true, true);
    this.addAptBox(3.4, 3.2, 0.25, 3.9, 1.6, -4.0, wallMat, true, true);
    this.addAptBox(4.4, 0.95, 0.25, 0, 0.475, -4.0, wallMat, true, true);
    this.addAptBox(4.4, 0.65, 0.25, 0, 2.875, -4.0, wallMat, true, true);
    // Window glass & frame looking out at the city skyline
    const winFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.08, 0.3),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.5 }),
    );
    winFrame.position.set(0, 0.95, -4.0);
    const winGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.6),
      new THREE.MeshPhysicalMaterial({ color: '#93c5fd', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false }),
    );
    winGlass.position.set(0, 1.75, -4.0);
    this.apartmentGroup.add(winFrame, winGlass);
    // Living animated city diorama visible outside the north window
    const outRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 5.4),
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.9 }),
    );
    outRoad.rotation.x = -Math.PI / 2;
    outRoad.position.set(0, -1.65, -8.8);
    this.apartmentGroup.add(outRoad);

    const outDashMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    for (let dx = -16; dx <= 16; dx += 2.6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.14), outDashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, -1.63, -8.8);
      this.apartmentGroup.add(dash);
    }

    // 5 multi-height skyline towers with blinking red rooftop beacons
    const winTowers: [number, number, number, number, number, string, string][] = [
      [-9.2, -17.5, 3.8, 12.0, 3.4, '#1e293b', '#93c5fd'],
      [-4.2, -14.8, 3.4, 9.8, 3.2, '#334155', '#fde68a'],
      [0.4, -19.0, 4.4, 14.5, 3.8, '#0f172a', '#7dd3fc'],
      [4.9, -15.6, 3.8, 11.2, 3.2, '#1e293b', '#fcd34d'],
      [9.6, -18.2, 4.2, 13.0, 3.6, '#334155', '#bae6fd'],
    ];
    winTowers.forEach(([tx, tz, tw, th, td, base, lit]) => {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(tw, th, td),
        new THREE.MeshStandardMaterial({ map: createBuildingFacadeTexture(base, lit), roughness: 0.78 }),
      );
      tower.position.set(tx, th / 2 - 4.0, tz);
      this.apartmentGroup.add(tower);

      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.05, 1.3, 6),
        new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.7, roughness: 0.35 }),
      );
      mast.position.set(tx, th - 4.0 + 0.65, tz);
      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#ef4444',
        emissiveIntensity: 2.0,
      });
      this.windowBeacons.push(beaconMat);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), beaconMat);
      beacon.position.set(tx, th - 4.0 + 1.32, tz);
      this.apartmentGroup.add(mast, beacon);
    });

    // Glowing street lamps outside the window
    const outPoleMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.4 });
    [-6.5, -2.0, 2.5, 7.0].forEach((lx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 6), outPoleMat);
      pole.position.set(lx, -0.05, -6.2);
      const lMat = new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: '#fde68a',
        emissiveIntensity: 1.8,
      });
      this.windowLampMats.push(lMat);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.22), lMat);
      bulb.position.set(lx, 1.55, -6.4);
      this.apartmentGroup.add(pole, bulb);
    });

    // 6 moving miniature cars outside the window with headlights & taillights
    const wCarColors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#e2e8f0', '#a855f7'];
    const wHeadMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const wTailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    for (let i = 0; i < 6; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.42, 0.78),
        new THREE.MeshStandardMaterial({ color: wCarColors[i], metalness: 0.5, roughness: 0.28 }),
      );
      body.position.y = 0.28;
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.34, 0.68),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.6 }),
      );
      cab.position.set(-0.08, 0.64, 0);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.56), wHeadMat);
      hl.position.set(0.86, 0.28, 0);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.56), wTailMat);
      tl.position.set(-0.86, 0.28, 0);
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const startX = -13 + (i * 5.2);
      car.position.set(startX, -1.65, dir === 1 ? -7.5 : -10.1);
      car.rotation.y = dir === 1 ? 0 : Math.PI;
      car.add(body, cab, hl, tl);
      this.apartmentGroup.add(car);
      this.windowCars.push({ group: car, speed: 3.4 + (i % 3) * 1.15, dir, x: startX });
    }

    // 4 drifting 3D clouds visible through the apartment window
    const wCloudMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.82 });
    for (let i = 0; i < 4; i++) {
      const cloud = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.75 + (p === 1 ? 0.32 : 0), 8, 8), wCloudMat);
        puff.position.set((p - 1) * 0.9, p === 1 ? 0.18 : 0, 0);
        puff.scale.set(1.25, 0.58, 0.72);
        cloud.add(puff);
      }
      const cx = -11 + i * 7.2;
      cloud.position.set(cx, 4.4 + (i % 2) * 1.1, -13.5 - (i % 2) * 2.5);
      this.apartmentGroup.add(cloud);
      this.windowClouds.push({ group: cloud, speed: 0.48 + (i % 3) * 0.18, x: cx });
    }

    // Window rain streaks (shown when weather === 'rain')
    const wDropGeo = new THREE.BoxGeometry(0.014, 0.24, 0.014);
    const wDropMat = new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.55 });
    for (let i = 0; i < 44; i++) {
      const drop = new THREE.Mesh(wDropGeo, wDropMat);
      drop.position.set(-2.1 + (i * 0.097) % 4.2, 0.98 + ((i * 0.47) % 1.5), -4.18);
      this.windowRainGroup.add(drop);
      this.windowRainDrops.push(drop);
    }
    this.windowRainGroup.visible = false;
    this.apartmentGroup.add(this.windowRainGroup);

    // Subtle volumetric daylight shaft entering from the north window
    this.windowShaftMat = new THREE.MeshBasicMaterial({
      color: '#fef3c7',
      transparent: true,
      opacity: 0.065,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.2), this.windowShaftMat);
    shaft.position.set(0, 1.38, -2.18);
    shaft.rotation.x = -Math.PI * 0.34;
    this.apartmentGroup.add(shaft);

    // West, East, South outer walls
    this.addAptBox(0.25, 3.2, 11.4, -5.6, 1.6, 1.5, wallMat, true, true);
    this.addAptBox(0.25, 3.2, 11.4, 5.6, 1.6, 1.5, wallMat, true, true);
    this.addAptBox(11.4, 3.2, 0.25, 0, 1.6, 7.0, wallMat, true, true);

    // Interior partition walls with wide >= 2.2m doorway jambs
    // Center divider X=0.5 between Gaming/Bedroom & Kitchen/Bathroom
    this.addAptBox(0.2, 3.2, 2.2, 0.5, 1.6, -2.9, wallMat, true, true);
    this.addAptBox(0.2, 3.2, 2.4, 0.5, 1.6, 5.8, wallMat, true, true);
    // Horizontal divider Z=2.0 with wide central opening
    this.addAptBox(2.2, 3.2, 0.2, -4.5, 1.6, 2.0, wallMat, true, true);
    this.addAptBox(2.2, 3.2, 0.2, 4.5, 1.6, 2.0, wallMat, true, true);

    // Ceiling fixture & lights
    this.ceilingBulbMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 1.6 });
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 16), this.ceilingBulbMat);
    bulb.position.set(-2.2, 3.08, -1.0);
    this.apartmentGroup.add(bulb);

    this.roomMainLight = new THREE.PointLight('#ffe4b5', 14, 18, 1.5);
    this.roomMainLight.position.set(-2.0, 2.7, -0.5);
    this.apartmentGroup.add(this.roomMainLight);

    this.roomRgbLight = new THREE.PointLight('#38bdf8', 0, 14, 1.6);
    this.roomRgbLight.position.set(-4.2, 2.0, -2.8);
    this.apartmentGroup.add(this.roomRgbLight);

    // Ambient kitchen/bedroom fill light
    const kitLight = new THREE.PointLight('#fff1d6', 8, 14, 1.6);
    kitLight.position.set(2.4, 2.6, 2.5);
    this.apartmentGroup.add(kitLight);

    // --- GAMING ROOM SETUP (West-North quadrant — Desk wrapped in movable deskUnitGroup) ---
    this.deskTopMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.65, metalness: 0.08 });
    const deskLegMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.68, roughness: 0.32 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.88, roughness: 0.22 });
    const deskX = -3.0;
    const deskZ = -3.15;

    this.deskUnitGroup.position.set(deskX, 0, deskZ);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.085, 1.08), this.deskTopMat);
    deskTop.position.set(0, 0.76, 0);
    deskTop.castShadow = true;
    this.deskUnitGroup.add(deskTop);
    this.aptColliders.push({ minX: deskX - 1.38, maxX: deskX + 1.38, minZ: deskZ - 0.6, maxZ: deskZ + 0.6 });

    const drawerCab = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.7, 0.92), new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.55, metalness: 0.25 }));
    drawerCab.position.set(0.98, 0.37, 0);
    this.deskUnitGroup.add(drawerCab);
    [0.18, 0.39].forEach((dy) => {
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.17, 0.03), new THREE.MeshStandardMaterial({ color: '#3f3f46', roughness: 0.45, metalness: 0.2 }));
      face.position.set(0.98, dy, 0.46);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.03), chromeMat);
      handle.position.set(0.98, dy, 0.49);
      this.deskUnitGroup.add(face, handle);
    });
    // Animated top sliding drawer (interactive physics prop with interior tray & studio notebook)
    this.deskDrawerGroup.position.set(0.98, 0.59, 0);
    const topFace = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.17, 0.03), new THREE.MeshStandardMaterial({ color: '#52525b', roughness: 0.4, metalness: 0.25 }));
    topFace.position.set(0, 0, 0.46);
    const topHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.03), chromeMat);
    topHandle.position.set(0, 0, 0.49);
    const drawerTray = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.11, 0.48), new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.75 }));
    drawerTray.position.set(0, -0.02, 0.21);
    const usbStick = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.015, 0.08), new THREE.MeshStandardMaterial({ color: '#dc2626', metalness: 0.65, roughness: 0.25 }));
    usbStick.position.set(-0.09, 0.04, 0.34);
    const notepad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.22), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.88 }));
    notepad.position.set(0.08, 0.042, 0.28);
    this.deskDrawerGroup.add(topFace, topHandle, drawerTray, usbStick, notepad);
    this.deskUnitGroup.add(this.deskDrawerGroup);
    [[-1.16, -0.4], [-1.16, 0.4]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.74, 0.075), deskLegMat);
      leg.position.set(lx, 0.37, lz);
      this.deskUnitGroup.add(leg);
    });
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.05, 0.05), deskLegMat);
    crossbar.position.set(-0.08, 0.22, -0.38);
    const grommet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6 }));
    grommet.position.set(0.28, 0.805, -0.36);
    const powerStrip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.09), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 }));
    powerStrip.position.set(0.12, 0.64, -0.42);
    const dShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.65), shadowMat);
    dShadow.rotation.x = -Math.PI / 2;
    dShadow.position.set(0, 0.025, 0);
    this.deskUnitGroup.add(crossbar, grommet, powerStrip, dShadow);

    this.mousepadMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.92 });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.012, 0.48), this.mousepadMat);
    pad.position.set(0.12, 0.806, 0.22);
    this.mousepadGroup.add(pad);
    this.deskUnitGroup.add(this.mousepadGroup);
    this.apartmentGroup.add(this.deskUnitGroup);
    this.registerEditableObject('desk_unit', 'Gaming Desk', 'طاولة الألعاب', this.deskUnitGroup, ['int_pc']);

    // Wall outlet stays attached to fixed north wall
    const wallOutlet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.03), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }));
    wallOutlet.position.set(deskX + 0.55, 0.34, -3.86);
    this.apartmentGroup.add(wallOutlet);

    // Unused legacy placeholders kept hidden for full backward compatibility
    const bezelMat = new THREE.MeshStandardMaterial({ color: '#0b0f19', metalness: 0.4, roughness: 0.35 });
    const screenTex = createMonitorScreenTexture('creator');
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    this.mouseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.2 });
    this.controllerMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.4 });
    this.pcAnchorGroup.position.set(deskX + 0.96, 1.1, deskZ - 0.08);
    this.apartmentGroup.add(this.pcAnchorGroup);

    // Movable Webcam & 4K Camera centered cleanly on their anchors
    this.webcamGroupAnchor.position.set(deskX - 0.08, 1.33, deskZ - 0.24);
    const wCam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.07), bezelMat);
    wCam.position.set(0, 0.05, 0);
    const wClip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.04), bezelMat);
    wClip.position.set(0, 0, -0.03);
    this.webcamGroup.add(wCam, wClip);
    this.webcamGroupAnchor.add(this.webcamGroup);
    this.apartmentGroup.add(this.webcamGroupAnchor);
    this.registerEditableObject('camera_hd', 'HD Webcam', 'كاميرا ويب HD', this.webcamGroupAnchor);

    this.camera4kAnchor.position.set(deskX - 0.65, 0.81, deskZ - 0.24);
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.15), bezelMat);
    camBody.position.set(0, 0.67, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 16), new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.9, roughness: 0.1 }));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.67, 0.11);
    const camPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.68, 10), bezelMat);
    camPole.position.set(0, 0.33, 0);
    const camBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.024, 14), bezelMat);
    camBase.position.set(0, 0.005, 0);
    this.camera4kGroup.add(camBody, lens, camPole, camBase);
    this.camera4kAnchor.add(this.camera4kGroup);
    this.apartmentGroup.add(this.camera4kAnchor);
    this.registerEditableObject('camera_4k', '4K Studio Camera', 'كاميرا استوديو 4K', this.camera4kAnchor);

    // Movable Dual Studio Desk Speakers
    this.speakersAnchor.position.set(deskX - 0.17, 0.81, deskZ - 0.24);
    [-0.81, 0.81].forEach((sx) => {
      const spk = new THREE.Group();
      spk.position.set(sx, 0.14, 0);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.18), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.25 }));
      const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, metalness: 0.3 }));
      woofer.rotation.x = Math.PI / 2;
      woofer.position.set(0, -0.04, 0.09);
      const tweeter = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 14), chromeMat);
      tweeter.rotation.x = Math.PI / 2;
      tweeter.position.set(0, 0.07, 0.09);
      spk.add(cab, woofer, tweeter);
      this.speakersGroup.add(spk);
    });
    this.speakersAnchor.add(this.speakersGroup);
    this.apartmentGroup.add(this.speakersAnchor);
    this.registerEditableObject('speakers', 'Studio Speakers', 'سماعات الاستوديو', this.speakersAnchor);

    // Unused helper reference material bind so screenMat isn't flagged unused
    void screenMat;

    // Realistic Composite Gaming Chair (wrapped in chairUnitGroup for 3D furniture editing)
    this.chairBackMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.62 });
    const chairAccentMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.3 });
    this.chairUnitGroup.position.set(deskX, 0, deskZ + 0.92);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.36), deskLegMat);
      spoke.position.set(Math.sin(angle) * 0.18, 0.08, Math.cos(angle) * 0.18);
      spoke.rotation.y = angle;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12), chairAccentMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(Math.sin(angle) * 0.34, 0.036, Math.cos(angle) * 0.34);
      this.chairUnitGroup.add(spoke, wheel);
    }
    const chairPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.38, 12), chromeMat);
    chairPost.position.set(0, 0.27, 0);
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.095, 0.58), this.chairBackMat);
    chairSeat.position.set(0, 0.48, 0);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.84, 0.09), this.chairBackMat);
    chairBack.position.set(0, 0.93, 0.26);
    chairBack.rotation.x = 0.08;
    this.chairArmL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.3), chairAccentMat);
    this.chairArmL.position.set(-0.34, 0.69, 0.02);
    this.chairArmR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.3), chairAccentMat);
    this.chairArmR.position.set(0.34, 0.69, 0.02);
    const armPostL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.04), deskLegMat);
    armPostL.position.set(-0.34, 0.58, 0.02);
    const armPostR = armPostL.clone();
    armPostR.position.x = 0.34;
    this.chairLumbar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), chairAccentMat);
    this.chairLumbar.position.set(0, 0.66, 0.2);
    this.chairHeadrest = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.09), chairAccentMat);
    this.chairHeadrest.position.set(0, 1.24, 0.24);
    this.chairUnitGroup.add(chairPost, chairSeat, chairBack, this.chairArmL, this.chairArmR, armPostL, armPostR, this.chairLumbar, this.chairHeadrest);
    this.apartmentGroup.add(this.chairUnitGroup);
    this.registerEditableObject('chair', 'Gaming Chair', 'كرسي الألعاب', this.chairUnitGroup);

    // --- UPGRADEABLE DECOR GROUPS (all wrapped in local-origin movable pivots) ---
    this.curtainsGroup.position.set(0, 1.85, -3.78);
    [-2.0, 2.0].forEach((cx) => {
      const curt = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.1), new THREE.MeshStandardMaterial({ color: '#d6ccc2', roughness: 0.92 }));
      curt.position.set(cx, 0, 0);
      this.curtainsGroup.add(curt);
    });
    this.apartmentGroup.add(this.curtainsGroup);
    this.registerEditableObject('curtains', 'Window Curtains', 'ستائر النافذة', this.curtainsGroup);

    this.carpetAnchor.position.set(-2.9, 0.025, -1.7);
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.03, 2.5),
      new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.95 }),
    );
    this.carpetGroup.add(rug);
    this.carpetAnchor.add(this.carpetGroup);
    this.apartmentGroup.add(this.carpetAnchor);
    this.registerEditableObject('carpet', 'Studio Rug', 'سجادة الاستوديو', this.carpetAnchor);

    this.plantAnchor.position.set(-4.85, 0, -2.9);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 12), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.8 }));
    pot.position.set(0, 0.21, 0);
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.65 });
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 6), foliageMat);
      leaf.position.set(Math.cos(i * 1.25) * 0.16, 0.68, Math.sin(i * 1.25) * 0.16);
      leaf.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.35;
      this.plantGroup.add(leaf);
    }
    this.plantGroup.add(pot);
    this.plantAnchor.add(this.plantGroup);
    this.apartmentGroup.add(this.plantAnchor);
    this.registerEditableObject('plant', 'Monstera Plant', 'نبتة ديكور', this.plantAnchor);

    this.paintingAnchor.position.set(-5.4, 1.85, -1.2);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 0.06), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }));
    frame.rotation.y = Math.PI / 2;
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.92), new THREE.MeshStandardMaterial({ map: createPaintingTexture(), roughness: 0.6 }));
    art.position.set(0.035, 0, 0);
    art.rotation.y = Math.PI / 2;
    this.paintingGroup.add(frame, art);
    this.paintingAnchor.add(this.paintingGroup);
    this.apartmentGroup.add(this.paintingAnchor);
    this.registerEditableObject('painting', 'Wall Painting', 'لوحة جدارية', this.paintingAnchor);

    this.shelfAnchor.position.set(-5.25, 0, 0.55);
    const shelfMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.68 });
    [0.9, 1.5, 2.1].forEach((sy) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 1.5), shelfMat);
      plank.position.set(0, sy, 0);
      this.shelfGroup.add(plank);
    });
    const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.9, roughness: 0.2 }));
    trophy.position.set(0.03, 1.66, -0.1);
    this.shelfGroup.add(trophy);
    this.shelfAnchor.add(this.shelfGroup);
    this.apartmentGroup.add(this.shelfAnchor);
    this.registerEditableObject('shelf', 'Display Shelf', 'رف العرض', this.shelfAnchor);

    this.decorNeonAnchor.position.set(-3.0, 2.1, -3.82);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.05), new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 1.8 }));
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.2 }));
    tri.rotation.z = -Math.PI / 2;
    tri.position.set(0, 0, 0.05);
    this.decorNeonGroup.add(plaque, tri);
    this.decorNeonAnchor.add(this.decorNeonGroup);
    this.apartmentGroup.add(this.decorNeonAnchor);
    this.registerEditableObject('decor_neon', 'Play Button Neon', 'درع النيون', this.decorNeonAnchor);

    // Modern Corner/Velvet Sofa
    this.sofaMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 });
    this.sofaGroup.position.set(-3.2, 0, 1.3);
    const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.88), this.sofaMat);
    sofaSeat.position.y = 0.25;
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 0.2), this.sofaMat);
    sofaBack.position.set(0, 0.62, 0.34);
    const sofaArmL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.88), this.sofaMat);
    sofaArmL.position.set(-0.98, 0.38, 0);
    const sofaArmR = sofaArmL.clone();
    sofaArmR.position.x = 0.98;
    const cush1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.14), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.85 }));
    cush1.position.set(-0.62, 0.58, 0.18);
    const cush2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.14), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.85 }));
    cush2.position.set(0.62, 0.58, 0.18);
    this.sofaGroup.add(sofaSeat, sofaBack, sofaArmL, sofaArmR, cush1, cush2);
    this.sofaGroup.visible = false;
    this.apartmentGroup.add(this.sofaGroup);
    this.registerEditableObject('sofa', 'Studio Sofa', 'أريكة الاستوديو', this.sofaGroup);

    // Storage Cabinet
    this.cabinetMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.52, metalness: 0.1 });
    this.cabinetGroup.position.set(5.05, 0, -0.4);
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 1.2), this.cabinetMat);
    cabBody.position.y = 0.68;
    const cabHandleL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.03), chromeMat);
    cabHandleL.position.set(-0.29, 0.72, -0.14);
    const cabHandleR = cabHandleL.clone();
    cabHandleR.position.z = 0.14;
    this.cabinetGroup.add(cabBody, cabHandleL, cabHandleR);
    this.cabinetGroup.visible = false;
    this.apartmentGroup.add(this.cabinetGroup);
    this.registerEditableObject('cabinet', 'Storage Cabinet', 'خزانة التخزين', this.cabinetGroup);

    // Wall Gaming Posters Trio
    this.posterAnchor.position.set(-5.42, 1.95, -1.87);
    const posterCols = ['#be123c', '#312e81', '#0f766e'];
    posterCols.forEach((col, idx) => {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.82, 0.56), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 }));
      fr.position.set(0, 0, -0.68 + idx * 0.68);
      const print = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.74), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.18, roughness: 0.55 }));
      print.position.set(0.03, 0, -0.68 + idx * 0.68);
      print.rotation.y = Math.PI / 2;
      this.posterGroup.add(fr, print);
    });
    this.posterGroup.visible = false;
    this.posterAnchor.add(this.posterGroup);
    this.apartmentGroup.add(this.posterAnchor);
    this.registerEditableObject('posters', 'Gaming Posters', 'ملصقات الألعاب', this.posterAnchor);

    // --- BEDROOM (wrapped in local-origin movable bedUnitGroup + nightstandGroup) ---
    const bedX = 3.2;
    const bedZ = -2.6;
    this.bedHeadboardMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.68 });
    this.bedBlanketMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.9 });
    this.bedUnitGroup.position.set(bedX, 0, bedZ);
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.34, 2.34), this.bedHeadboardMat);
    bedFrame.position.set(0, 0.17, 0);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.18, 0.14), this.bedHeadboardMat);
    headboard.position.set(0, 0.59, -1.16);
    const footboard = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.48, 0.1), this.bedHeadboardMat);
    footboard.position.set(0, 0.24, 1.16);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.28, 2.16), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.92 }));
    mattress.position.set(0, 0.48, 0);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.15, 1.38), this.bedBlanketMat);
    blanket.position.set(0, 0.57, 0.38);
    const foldedEdge = new THREE.Mesh(new THREE.BoxGeometry(2.03, 0.17, 0.24), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.92 }));
    foldedEdge.position.set(0, 0.59, -0.24);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, 0.44), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
    pillow.position.set(-0.46, 0.66, -0.78);
    const pillow2 = pillow.clone();
    pillow2.position.x = 0.46;
    this.bedUnitGroup.add(bedFrame, headboard, footboard, mattress, blanket, foldedEdge, pillow, pillow2);
    this.apartmentGroup.add(this.bedUnitGroup);
    this.aptColliders.push({ minX: bedX - 1.15, maxX: bedX + 1.15, minZ: bedZ - 1.25, maxZ: bedZ + 1.25 });
    this.registerEditableObject('bed', 'Bedroom Bed', 'السرير', this.bedUnitGroup, ['int_bed']);

    this.nightstandGroup.position.set(bedX - 1.48, 0, bedZ - 0.85);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.48), new THREE.MeshStandardMaterial({ color: '#4a3728', roughness: 0.68 }));
    stand.position.set(0, 0.27, 0);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 12), chromeMat);
    lampBase.position.set(0, 0.64, 0);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.22, 14), new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.85, roughness: 0.7 }));
    lampShade.position.set(0, 0.84, 0);
    this.nightstandGroup.add(stand, lampBase, lampShade);
    this.apartmentGroup.add(this.nightstandGroup);
    this.registerEditableObject('nightstand', 'Bedside Nightstand & Lamp', 'طاولة ومصباح السرير', this.nightstandGroup);

    // --- COMPLETE DETAILED 3D KITCHEN (West-South quadrant) ---
    this.kitchenBuilt = buildKitchen3d('basic');
    this.kitchenBuilt.group.position.set(-3.35, 0, 6.22);
    this.apartmentGroup.add(this.kitchenBuilt.group);
    this.aptColliders.push({ minX: -5.45, maxX: -4.25, minZ: 5.55, maxZ: 6.75 });
    this.aptColliders.push({ minX: -4.25, maxX: -1.35, minZ: 5.9, maxZ: 6.75 });
    this.registerEditableObject('kitchen', 'Kitchen Suite', 'وحدة المطبخ', this.kitchenBuilt.group, ['int_fridge', 'int_kitchen_cab', 'int_faucet']);

    // --- STANDALONE INTERACTIVE 3D WATER COOLER / DISPENSER ---
    this.waterCoolerBuilt = buildWaterCooler3d('classic_white');
    this.waterCoolerBuilt.group.position.set(-1.12, 0, 6.18);
    this.apartmentGroup.add(this.waterCoolerBuilt.group);
    this.aptColliders.push({ minX: -1.36, maxX: -0.88, minZ: 5.92, maxZ: 6.45 });
    this.registerEditableObject('water_cooler', 'Water Cooler', 'براد الماء', this.waterCoolerBuilt.group, ['int_water_fill']);

    // --- COMPLETE DETAILED 3D BATHROOM (East-South quadrant) ---
    this.bathroomBuilt = buildBathroom3d('basic');
    this.bathroomBuilt.group.position.set(3.45, 0, 6.08);
    this.apartmentGroup.add(this.bathroomBuilt.group);
    this.aptColliders.push({ minX: 4.05, maxX: 5.4, minZ: 5.4, maxZ: 6.75 });
    this.registerEditableObject('bathroom', 'Bathroom Suite', 'وحدة الحمام', this.bathroomBuilt.group, ['int_shower', 'int_toilet']);

    // --- DYNAMIC HIGH-DETAIL 3D DESK & ROOM EQUIPMENT SLOTS ---
    const slotLabels: Partial<Record<UpgradeSlot, [string, string]>> = {
      pc: ['Gaming PC Tower', 'صندوق الحاسوب'],
      monitor: ['Monitor Display', 'الشاشة'],
      keyboard: ['Keyboard', 'لوحة المفاتيح'],
      mouse: ['Gaming Mouse', 'الفأرة'],
      mic: ['Studio Microphone', 'المايكروفون'],
      headset: ['Headset', 'سماعة الرأس'],
      controller: ['Controller', 'يد التحكم'],
      green_screen: ['Green Screen', 'الشاشة الخضراء'],
      floor_lamp: ['Floor Lamp', 'مصباح الأرضية'],
      ceiling_light: ['Ceiling Light', 'إضاءة السقف'],
      wardrobe: ['Wardrobe', 'خزانة الملابس'],
      storage_unit: ['Storage Unit', 'وحدة التخزين'],
      mirror: ['Wall Mirror', 'المرآة'],
      bathtub: ['Bathtub', 'حوض الاستحمام'],
      oven: ['Kitchen Oven', 'الفرن'],
      sink: ['Kitchen Sink', 'المغسلة'],
    };
    const registerSlot = (slot: UpgradeSlot, x: number, y: number, z: number, ry = 0) => {
      const anchor = new THREE.Group();
      anchor.position.set(x, y, z);
      anchor.rotation.y = ry;
      this.apartmentGroup.add(anchor);
      this.dynamicSlots[slot] = { anchor, built: null, itemId: '' };
      if (!isImmutableStructureId(slot) && slot !== 'window') {
        const [enLbl, arLbl] = slotLabels[slot] ?? [slot, slot];
        this.registerEditableObject(`slot_${slot}`, enLbl, arLbl, anchor, slot === 'pc' ? ['int_pc_panel'] : undefined);
      }
    };
    registerSlot('pc', deskX + 0.96, 0.805, deskZ - 0.08, -0.06);
    registerSlot('monitor', deskX - 0.08, 0.805, deskZ - 0.24, 0);
    registerSlot('keyboard', deskX - 0.08, 0.805, deskZ + 0.2, 0);
    registerSlot('mouse', deskX + 0.44, 0.805, deskZ + 0.2, 0);
    registerSlot('mic', deskX - 0.68, 0.805, deskZ + 0.14, 0.18);
    registerSlot('headset', deskX - 0.96, 0.805, deskZ - 0.04, 0.32);
    registerSlot('controller', deskX - 0.62, 0.805, deskZ + 0.32, -0.22);

    registerSlot('green_screen', -4.65, 0, -0.25, Math.PI / 2);
    registerSlot('floor_lamp', -4.85, 0, 1.45, 0.4);
    registerSlot('ceiling_light', -2.2, 2.86, -1.0, 0);
    registerSlot('wardrobe', 4.88, 0, -2.5, -Math.PI / 2);
    registerSlot('storage_unit', 4.88, 0, 0.85, -Math.PI / 2);
    registerSlot('mirror', 2.45, 1.38, 6.72, Math.PI);
    registerSlot('bathtub', 2.35, 0, 5.1, 0);
    registerSlot('oven', -2.55, 0, 5.7, Math.PI);
    registerSlot('sink', -3.55, 0, 5.7, Math.PI);
    registerSlot('window', 0, 0.95, -3.9, 0);

    // Hide legacy placeholder groups
    this.starterMonitorGroup.visible = false;
    this.dualMonitorGroup.visible = false;
    this.ultrawideGroup.visible = false;
    this.curvedMonitorGroup.visible = false;
    this.monitor4kGroup.visible = false;
    this.starterPcGroup.visible = false;
    this.midPcGroup.visible = false;
    this.proPcGroup.visible = false;
    this.pcAnchorGroup.visible = false;
    this.micGroup.visible = false;
    this.boomMicGroup.visible = false;
    this.controllerGroup.visible = false;

    // Placed custom room items container + placement validity ring
    this.apartmentGroup.add(this.placedGroup);
    this.placementRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 28),
      new THREE.MeshBasicMaterial({ color: '#22c55e', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    this.placementRing.rotation.x = -Math.PI / 2;
    this.placementRing.position.y = 0.04;
    this.placementRing.visible = false;
    this.apartmentGroup.add(this.placementRing);

    // Realistic 3D Human Avatar (shown ONLY when player switches to Third-Person or Free camera mode)
    this.playerAvatar = createRealisticHuman(this.character);
    this.playerAvatar.group.visible = false;
    this.scene.add(this.playerAvatar.group);

    // --- EXIT DOOR TO CITY (center south wall — articulated hinged pivot) ---
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.42, 0.28), new THREE.MeshStandardMaterial({ color: '#3f2a1d', roughness: 0.72 }));
    doorFrame.position.set(-0.2, 1.21, 6.86);
    this.aptDoorPivot.position.set(-0.81, 0, 6.84); // hinge on left jamb
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.28, 0.12), new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.58 }));
    doorPanel.position.set(0.61, 1.14, 0);
    const doorInset = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.56, 0.14), new THREE.MeshStandardMaterial({ color: '#5c381f', roughness: 0.65 }));
    doorInset.position.set(0.61, 1.2, 0);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.9, roughness: 0.18 }));
    doorKnob.position.set(1.06, 1.05, -0.1);
    const doorKnobBack = doorKnob.clone();
    doorKnobBack.position.set(1.06, 1.05, 0.1);
    this.aptDoorPivot.add(doorPanel, doorInset, doorKnob, doorKnobBack);
    this.apartmentGroup.add(doorFrame, this.aptDoorPivot);

    // --- 3D AMAZON DELIVERY BOX (by front door) ---
    const boxTex = createCardboardTexture(this.maxAniso);
    const boxMat = new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.82, metalness: 0.04 });
    this.deliveryBoxGroup.position.set(-0.2, 0.24, 5.75);
    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.54), boxMat);
    const flapMat = new THREE.MeshStandardMaterial({ color: '#c49662', roughness: 0.84 });
    this.deliveryFlapL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.54), flapMat);
    this.deliveryFlapL.position.set(-0.17, 0.24, 0);
    this.deliveryFlapR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.54), flapMat);
    this.deliveryFlapR.position.set(0.17, 0.24, 0);
    const innerGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.34),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 0.85, roughness: 0.35 }),
    );
    innerGlow.position.set(0, 0.04, 0);
    this.deliveryBoxGroup.add(boxBody, this.deliveryFlapL, this.deliveryFlapR, innerGlow);
    this.deliveryBoxGroup.visible = false;
    this.apartmentGroup.add(this.deliveryBoxGroup);

    // Interactables (Apartment)
    this.interactables.push(
      { id: 'int_pc', label: 'Use Computer (CreatorOS)', labelAr: 'استخدم الحاسوب (CreatorOS)', action: 'pc', pos: new THREE.Vector3(deskX, 1.0, deskZ + 0.75), radius: 2.3, zone: 'apartment' },
      { id: 'int_pc_panel', label: 'Open / Close PC Glass Panel', labelAr: 'فتح / إغلاق زجاج الحاسوب', action: 'pc_panel', pos: new THREE.Vector3(deskX + 0.95, 1.0, deskZ + 0.45), radius: 1.5, zone: 'apartment' },
      { id: 'int_desk_drawer', label: 'Open / Close Desk Drawer', labelAr: 'فتح / إغلاق درج المكتب', action: 'desk_drawer', pos: new THREE.Vector3(deskX + 0.98, 0.8, deskZ + 0.65), radius: 1.65, zone: 'apartment' },
      { id: 'int_bed', label: 'Sleep & Auto-Save', labelAr: 'نوم وحفظ تلقائي', action: 'bed', pos: new THREE.Vector3(bedX, 0.8, bedZ + 0.6), radius: 2.4, zone: 'apartment' },
      { id: 'int_fridge', label: 'Open Fridge (Food & Drinks)', labelAr: 'افتح الثلاجة (طعام ومشروبات)', action: 'fridge', pos: new THREE.Vector3(-4.85, 1.0, 5.25), radius: 2.1, zone: 'apartment' },
      { id: 'int_kitchen_cab', label: 'Open / Close Cabinet', labelAr: 'فتح / إغلاق خزانة المطبخ', action: 'kitchen_cabinet', pos: new THREE.Vector3(-3.85, 1.0, 5.25), radius: 1.6, zone: 'apartment' },
      { id: 'int_faucet', label: 'Turn Sink Faucet On/Off', labelAr: 'تشغيل / إيقاف صنبور المطبخ', action: 'faucet', pos: new THREE.Vector3(-2.25, 1.0, 5.35), radius: 1.7, zone: 'apartment' },
      { id: 'int_water_fill', label: 'Fill Glass at Water Cooler', labelAr: 'ملء كوب من براد الماء', action: 'water_fill', pos: new THREE.Vector3(-1.12, 1.0, 5.45), radius: 1.8, zone: 'apartment' },
      { id: 'int_shower', label: 'Take Shower', labelAr: 'استحم', action: 'shower', pos: new THREE.Vector3(4.5, 1.1, 5.2), radius: 2.1, zone: 'apartment' },
      { id: 'int_toilet', label: 'Use Bathroom Sink / Flush', labelAr: 'استخدام الحمام', action: 'toilet', pos: new THREE.Vector3(2.45, 1.0, 5.2), radius: 1.7, zone: 'apartment' },
      { id: 'int_door_city', label: 'Exit to City Street', labelAr: 'اخرج إلى شارع المدينة', action: 'door_city', pos: new THREE.Vector3(-0.2, 1.2, 6.4), radius: 2.2, zone: 'apartment' },
    );
  }

  private buildCity() {
    this.scene.add(this.cityGroup);

    // Wide ground plane extending beyond fog so the outdoor world never floats in a void
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.94 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.cityGroup.add(ground);

    // Main asphalt road with procedural PBR normal & roughness maps
    const roadTex = createRoadTexture(this.maxAniso);
    const roadNormal = createSurfaceNormalMap('asphalt', 1, 10, this.maxAniso);
    const roadRough = createSurfaceRoughnessMap('asphalt', 1, 10, this.maxAniso);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 140),
      new THREE.MeshStandardMaterial({
        map: roadTex,
        normalMap: roadNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: roadRough,
        roughness: 0.86,
      }),
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.03, 0);
    road.receiveShadow = true;
    this.cityGroup.add(road);

    // Sidewalks
    const swMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9 });
    [-10, 10].forEach((sx) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(6, 0.16, 140), swMat);
      sw.position.set(sx, 0.08, 0);
      sw.receiveShadow = true;
      this.cityGroup.add(sw);
    });

    // Helper for buildings with signs
    const addBuilding = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
      lit: string,
      accent?: string,
      signText?: string,
    ) => {
      const tex = createBuildingFacadeTexture(color, lit, this.maxAniso);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
      b.position.set(x, h / 2, z);
      b.castShadow = !this.isSoftwareGl;
      b.receiveShadow = true;
      this.cityGroup.add(b);
      this.cityColliders.push({ minX: x - w / 2 - 0.5, maxX: x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 });

      if (accent && signText) {
        const signTex = createSignTexture(signText, accent);
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 1.05, 0.25),
          new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5 }),
        );
        sign.position.set(x > 0 ? x - w / 2 - 0.16 : x + w / 2 + 0.16, 3.8, z);
        sign.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
        this.cityGroup.add(sign);
      }
    };

    // Core landmarks with readable signs + storefronts (awnings, display windows, bollards)
    addBuilding(-18, -4, 10, 14, 10, '#64748b', '#fde68a', '#1d4ed8', 'APARTMENT');
    addBuilding(18, -10, 10, 9, 10, '#1e293b', '#38bdf8', '#0284c7', 'TECH STORE');
    addBuilding(18, 12, 10, 8, 10, '#7c2d12', '#fef08a', '#b45309', 'BISTRO');
    addBuilding(-18, 18, 10, 7, 10, '#0f766e', '#99f6e4', '#0f766e', 'GYM & POOL');
    addBuilding(18, 28, 10, 8, 10, '#14532d', '#86efac', '#16a34a', 'SUPERMARKET');
    addBuilding(-18, -20, 10, 10, 10, '#312e81', '#c7d2fe', '#7c3aed', 'FURNITURE');

    // Architectural storefront awnings & illuminated entry canopies
    const awningConfigs: [number, number, string, number][] = [
      [12.4, -10, '#0284c7', -1],
      [12.4, 12, '#b45309', -1],
      [12.4, 28, '#16a34a', -1],
      [-12.4, -20, '#7c3aed', 1],
      [-12.4, -4, '#1d4ed8', 1],
    ];
    awningConfigs.forEach(([ax, az, col]) => {
      const awning = new THREE.Group();
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.14, 4.6),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.2 }),
      );
      roof.position.set(0, 2.85, 0);
      roof.rotation.z = ax > 0 ? 0.16 : -0.16;
      const glassWindow = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 2.1, 3.8),
        new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 0.18, roughness: 0.12, metalness: 0.65 }),
      );
      glassWindow.position.set(ax > 0 ? 0.52 : -0.52, 1.3, 0);
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.2, 4.4),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 }),
      );
      curb.position.set(0, 0.16, 0);
      awning.add(roof, glassWindow, curb);
      awning.position.set(ax, 0, az);
      this.cityGroup.add(awning);
    });

    // White crosswalk stripes across main street
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.85 });
    for (let s = -4; s <= 4; s += 1.6) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 2.8), stripeMat);
      stripe.position.set(s, 0.035, -4);
      this.cityGroup.add(stripe);
    }

    // Composite street trees (stone planter curb, bark trunk, branching limb, layered foliage canopy)
    const planterMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.88 });
    const soilMat = new THREE.MeshStandardMaterial({ color: '#3f2e21', roughness: 0.96 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
    const leafMatDark = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.82 });
    const leafMatBright = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.74 });
    [[-11.5, -13], [-11.5, 6], [11.5, -22], [11.5, 2], [11.5, 20]].forEach(([tx, tz]) => {
      const tree = new THREE.Group();
      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 1.45), planterMat);
      planter.position.y = 0.22;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 1.2), soilMat);
      soil.position.y = 0.31;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.2, 9), trunkMat);
      trunk.position.y = 1.4;
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.95, 7), trunkMat);
      branch.position.set(0.28, 2.1, 0.08);
      branch.rotation.z = -0.65;
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), leafMatDark);
      c1.position.set(-0.18, 2.85, 0);
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), leafMatBright);
      c2.position.set(0.35, 2.65, 0.12);
      const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), leafMatBright);
      c3.position.set(0, 3.55, -0.06);
      tree.add(planter, soil, trunk, branch, c1, c2, c3);
      tree.position.set(tx, 0, tz);
      this.cityGroup.add(tree);
    });

    // Sidewalk Benches & Trash Bins (multi-part grounded urban props)
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.72 });
    const benchMetalMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.78, roughness: 0.32 });
    [[-8.3, -10], [8.3, 4], [-8.3, 12], [8.3, 21]].forEach(([bx, bz]) => {
      const bench = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 1.55), benchWoodMat);
      seat.position.y = 0.46;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 1.55), benchWoodMat);
      back.position.set(bx < 0 ? -0.24 : 0.24, 0.74, 0);
      [-0.64, 0.64].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.06), benchMetalMat);
        leg.position.set(0, 0.22, lz);
        bench.add(leg);
      });
      bench.add(seat, back);
      bench.position.set(bx, 0.16, bz);
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.72, 10), benchMetalMat);
      bin.position.set(bx, 0.52, bz + 1.25);
      const binRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.25 }));
      binRim.rotation.x = Math.PI / 2;
      binRim.position.set(bx, 0.88, bz + 1.25);
      this.cityGroup.add(bench, bin, binRim);
    });

    // Background skyline towers
    const skyline = [
      [-18, -36, 11, 22, 11], [18, -32, 12, 26, 12], [-22, 38, 12, 18, 12],
      [20, 44, 11, 20, 11], [-36, -12, 14, 24, 14], [36, 0, 14, 28, 14],
    ];
    skyline.forEach(([x, z, w, h, d], i) => {
      addBuilding(x, z, w, h, d, i % 2 === 0 ? '#334155' : '#1e293b', i % 3 === 0 ? '#fde68a' : '#7dd3fc');
    });

    // City Pool water surface right beside Gym
    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.25, 8),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.3, roughness: 0.12 }),
    );
    pool.position.set(-14, 0.12, 25);
    this.cityGroup.add(pool);

    // Streetlights
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.35 });
    for (let z = -30; z <= 30; z += 15) {
      [-7.4, 7.4].forEach((lx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8), poleMat);
        pole.position.set(lx, 2.6, z);
        const lampMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 1.5 });
        this.streetLampMats.push(lampMat);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.32), lampMat);
        lamp.position.set(lx + (lx < 0 ? 0.35 : -0.35), 5.2, z);
        this.cityGroup.add(pole, lamp);
      });
    }

    // Animated Traffic Cars (composite multi-part groups)
    const carColors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#e2e8f0'];
    for (let i = 0; i < 5; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.72, 4.2),
        new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], metalness: 0.45, roughness: 0.28 }),
      );
      body.position.y = 0.56;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.62, 2.2),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.6 }),
      );
      cabin.position.set(0, 1.18, -0.2);
      const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 });
      [[-0.95, -1.2], [0.95, -1.2], [-0.95, 1.2], [0.95, 1.2]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.34, wz);
        car.add(w);
      });
      const headMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
      const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.1), headMat);
      hl.position.set(0, 0.54, 2.12);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.1), tailMat);
      tl.position.set(0, 0.54, -2.12);
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneX = dir === 1 ? -3.2 : 3.2;
      const startZ = -38 + i * 19;
      car.position.set(laneX, 0, startZ);
      car.rotation.y = dir === 1 ? 0 : Math.PI;
      car.add(body, cabin, hl, tl);
      this.cityGroup.add(car);
      this.cars.push({ group: car, speed: 6 + (i % 3) * 2.2, dir, z: startZ });
    }

    // Animated traffic lights at crosswalk (z = -4)
    [-7.6, 7.6].forEach((tx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), poleMat);
      pole.position.set(tx, 2.2, -5.6);
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.15, 0.34),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.5, roughness: 0.4 }),
      );
      housing.position.set(tx, 4.2, -5.6);
      const red = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.2 });
      const yellow = new THREE.MeshStandardMaterial({ color: '#eab308', emissive: '#eab308', emissiveIntensity: 0.2 });
      const green = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 2.0 });
      const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), red);
      rBulb.position.set(tx, 4.54, -5.42);
      const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), yellow);
      yBulb.position.set(tx, 4.2, -5.42);
      const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), green);
      gBulb.position.set(tx, 3.86, -5.42);
      this.trafficLightMats.push({ red, yellow, green });
      this.cityGroup.add(pole, housing, rBulb, yBulb, gBulb);
    });

    // 8 drifting 3D sky clouds above the walkable city
    const cCloudMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.78 });
    for (let i = 0; i < 8; i++) {
      const cloud = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(2.6 + (p === 1 ? 0.9 : 0), 8, 8), cCloudMat);
        puff.position.set((p - 1) * 2.8, p === 1 ? 0.65 : 0, 0);
        puff.scale.set(1.4, 0.55, 0.8);
        cloud.add(puff);
      }
      const cx = -42 + i * 12;
      cloud.position.set(cx, 26 + (i % 3) * 4, -28 + (i % 4) * 18);
      this.cityGroup.add(cloud);
      this.cityClouds.push({ group: cloud, speed: 1.4 + (i % 3) * 0.55, x: cx });
    }

    // Strolling Pedestrians on sidewalks (composite multi-part figures that face walking direction)
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Group();
      const legMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88 });
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.72, 8), legMat);
      legL.position.set(-0.1, 0.36, 0);
      const legR = legL.clone();
      legR.position.x = 0.1;
      const shoeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
      const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.24), shoeMat);
      shoeL.position.set(-0.1, 0.045, 0.05);
      const shoeR = shoeL.clone();
      shoeR.position.x = 0.1;
      const torsoMat = new THREE.MeshStandardMaterial({ color: carColors[(i + 2) % carColors.length], roughness: 0.75 });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.68, 10), torsoMat);
      torso.position.y = 1.08;
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.56, 8), torsoMat);
      armL.position.set(-0.26, 1.04, 0);
      const armR = armL.clone();
      armR.position.x = 0.26;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 12, 12),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#e0b08a' : '#c68642', roughness: 0.68 }),
      );
      head.position.y = 1.62;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.178, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? '#18181b' : '#451a03', roughness: 0.85 }),
      );
      hair.position.y = 1.64;
      p.add(legL, legR, shoeL, shoeR, torso, armL, armR, head, hair);
      const side = i % 2 === 0 ? -9.5 : 9.5;
      p.position.set(side, 0.16, -24 + i * 9);
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      p.rotation.y = dir === 1 ? 0 : Math.PI;
      this.cityGroup.add(p);
      this.pedestrians.push({ group: p, speed: 1.5 + (i % 3) * 0.4, dir, minX: -28, maxX: 28, phase: i * 1.1 });
    }

    // NEW Detailed Cartoon-Style Outdoor Characters (neighbors, friends, content creators — interactive via E)
    const npcConfigs: { laneX: number; z: number; skin: string; hair: string; outfit: string; style: 'long' | 'bob' | 'ponytail' | 'wavy' | 'short' | 'curly'; role: 'neighbor' | 'creator' | 'friend' | 'pedestrian'; speed: number; name: string }[] = [
      { laneX: -8.6, z: -18, skin: '#e8b994', hair: '#1e1b18', outfit: '#0284c7', style: 'short', role: 'creator', speed: 1.35, name: 'KaiCreates' },
      { laneX: 8.6, z: -12, skin: '#c68642', hair: '#0f172a', outfit: '#e11d48', style: 'curly', role: 'friend', speed: 1.55, name: 'Tariq' },
      { laneX: -10.8, z: 6, skin: '#f1c29b', hair: '#5c3a21', outfit: '#16a34a', style: 'ponytail', role: 'neighbor', speed: 1.15, name: 'Nadia' },
      { laneX: 10.6, z: 16, skin: '#d4a373', hair: '#27272a', outfit: '#9333ea', style: 'bob', role: 'creator', speed: 1.25, name: 'MiraStreams' },
      { laneX: -8.8, z: 22, skin: '#8d5524', hair: '#09090b', outfit: '#f59e0b', style: 'short', role: 'pedestrian', speed: 1.45, name: 'Devon' },
      { laneX: 8.8, z: -26, skin: '#f5cba7', hair: '#92400e', outfit: '#0d9488', style: 'wavy', role: 'friend', speed: 1.3, name: 'Lina' },
      { laneX: -10.2, z: -6, skin: '#e0b08a', hair: '#3b2314', outfit: '#4f46e5', style: 'long', role: 'neighbor', speed: 1.2, name: 'Hannah' },
      { laneX: 10.2, z: 2, skin: '#c68642', hair: '#1c1917', outfit: '#dc2626', style: 'short', role: 'creator', speed: 1.4, name: 'RamiFPS' },
    ];
    npcConfigs.forEach((cfg, idx) => {
      const refs = createStylizedCharacter({
        skinColor: cfg.skin,
        hairColor: cfg.hair,
        outfitColor: cfg.outfit,
        hairStyle: cfg.style,
        role: cfg.role,
      });
      refs.group.position.set(cfg.laneX, 0.16, cfg.z);
      this.cityGroup.add(refs.group);
      this.extraNpcs.push({ refs, speed: cfg.speed, dir: idx % 2 === 0 ? 1 : -1, baseZ: cfg.z, phase: idx * 0.9, laneX: cfg.laneX, name: cfg.name, role: cfg.role, color: cfg.outfit });
    });

    // Optional AI Girlfriend 3D Companion (follows player in Apartment & City when enabled)
    this.companionRefs = createStylizedCharacter({
      skinColor: '#f1c29b',
      hairColor: '#3b2314',
      outfitColor: '#ec4899',
      hairStyle: 'long',
      role: 'companion',
    });
    this.companionRefs.group.position.set(-1.3, 0, -0.4);
    this.companionRefs.group.visible = false;
    this.scene.add(this.companionRefs.group);

    // Instanced rain particles (ring buffer, zero GC)
    const rainGeo = new THREE.BoxGeometry(0.025, 0.55, 0.025);
    const rainMat = new THREE.MeshBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.55 });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, this.rainCount);
    this.rainMesh.frustumCulled = false;
    this.rainPositions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.rainPositions[i * 3 + 1] = Math.random() * 18;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    this.rainMesh.visible = false;
    this.cityGroup.add(this.rainMesh);

    // City interactables
    this.interactables.push(
      { id: 'int_home', label: 'Enter Your Apartment', labelAr: 'ادخل إلى شقتك', action: 'door_home', pos: new THREE.Vector3(-12.2, 1.4, -4), radius: 3.2, zone: 'city' },
      { id: 'int_store', label: 'Electronics Store (Buy PC Gear)', labelAr: 'متجر الإلكترونيات (شراء معدات)', action: 'store', pos: new THREE.Vector3(12.2, 1.4, -10), radius: 3.2, zone: 'city' },
      { id: 'int_supermarket', label: 'Supermarket (Groceries & Care)', labelAr: 'السوبرماركت (طعام وعناية)', action: 'supermarket', pos: new THREE.Vector3(12.2, 1.4, 28), radius: 3.4, zone: 'city' },
      { id: 'int_furniture_store', label: 'Furniture Showroom (Room Upgrades)', labelAr: 'متجر الأثاث (تطوير الغرفة)', action: 'furniture_store', pos: new THREE.Vector3(-12.2, 1.4, -20), radius: 3.4, zone: 'city' },
      { id: 'int_rest', label: 'Bistro Restaurant (Full Meal -$25)', labelAr: 'المطعم (وجبة كاملة -$25)', action: 'restaurant', pos: new THREE.Vector3(12.2, 1.4, 12), radius: 3.2, zone: 'city' },
      { id: 'int_pool', label: 'City Pool (Swim)', labelAr: 'المسبح (سباحة)', action: 'pool', pos: new THREE.Vector3(-12.2, 1.4, 21), radius: 3.5, zone: 'city' },
    );
  }

  private buildFirstPersonHands() {
    this.handSkinMat = new THREE.MeshStandardMaterial({ color: this.character.skinColor, roughness: 0.65 });
    this.sleeveMat = new THREE.MeshStandardMaterial({ color: this.character.clothingColor, roughness: 0.85 });

    const makeHand = (isLeft: boolean): THREE.Group => {
      const g = new THREE.Group();
      const sign = isLeft ? -1 : 1;

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.34, 12), this.sleeveMat);
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.set(0, 0, 0.16);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.036, 0.105), this.handSkinMat);
      palm.position.set(0, 0, -0.02);
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.024, 0.065), this.handSkinMat);
      thumb.position.set(-sign * 0.05, 0, -0.035);
      thumb.rotation.y = sign * 0.45;
      g.add(sleeve, palm, thumb);

      for (let f = 0; f < 4; f++) {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.068), this.handSkinMat);
        finger.position.set(-0.032 + f * 0.021, -0.004, -0.095);
        g.add(finger);
      }

      if (isLeft) {
        this.watchMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.095, 0.025, 0.038),
          new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.85, roughness: 0.2 }),
        );
        this.watchMesh.position.set(0, 0.036, 0.035);
        g.add(this.watchMesh);
      }
      return g;
    };

    this.leftHandGroup = makeHand(true);
    this.rightHandGroup = makeHand(false);
    this.handsGroup.add(this.leftHandGroup, this.rightHandGroup);
    this.camera.add(this.handsGroup);
  }

  applyCharacterHands(char: CharacterCustomization) {
    this.character = char;
    if (this.handSkinMat) this.handSkinMat.color.set(char.skinColor);
    if (this.sleeveMat) this.sleeveMat.color.set(char.clothingColor);
    if (this.watchMesh) this.watchMesh.visible = char.accessory === 'watch';
  }

  applyUpgrades(equipped: EquippedUpgrades) {
    this.equipped = equipped;

    // Wall texture
    const wTex = equipped.wall === 'wall_acoustic'
      ? this.texAcousticWall
      : equipped.wall === 'wall_wood_slats'
        ? this.texWoodSlatWall
        : equipped.wall === 'wall_gaming_hex'
          ? this.texGamingHexWall
          : equipped.wall === 'wall_concrete'
            ? this.texConcreteWall
            : equipped.wall === 'wall_slate'
              ? this.texSlateWall
              : equipped.wall === 'wall_white'
                ? this.texWhiteWall
                : this.texDamagedWall;
    this.wallMeshes.forEach((m) => {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.map = wTex;
      mat.needsUpdate = true;
    });

    // Floor texture
    const fTex = equipped.floor === 'floor_marble'
      ? this.texFloorMarble
      : equipped.floor === 'floor_walnut'
        ? this.texFloorWalnut
        : equipped.floor === 'floor_oak'
          ? this.texFloorOak
          : this.texFloorOld;
    const fMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    fMat.map = fTex;
    fMat.roughness = equipped.floor === 'floor_marble' ? 0.24 : 0.78;
    fMat.needsUpdate = true;

    // Ceiling
    const cTex = equipped.ceiling === 'ceiling_cove'
      ? this.texCeilCove
      : equipped.ceiling === 'ceiling_clean'
        ? this.texCeilClean
        : this.texCeilOld;
    const cMat = this.ceilingMesh.material as THREE.MeshStandardMaterial;
    cMat.map = cTex;
    cMat.needsUpdate = true;

    // Lighting
    if (equipped.lighting === 'light_rgb') {
      this.roomMainLight.intensity = 19;
      this.roomRgbLight.intensity = 10;
      this.ceilingBulbMat.emissive.set('#7dd3fc');
    } else if (equipped.lighting === 'light_softbox') {
      this.roomMainLight.intensity = 22;
      this.roomRgbLight.intensity = 0;
      this.ceilingBulbMat.emissive.set('#fffbeb');
    } else {
      this.roomMainLight.intensity = 13;
      this.roomRgbLight.intensity = 0;
      this.ceilingBulbMat.emissive.set('#fde68a');
    }

    // Physical furniture & decor toggles
    this.curtainsGroup.visible = equipped.curtains !== 'curtain_none';
    this.curtainsGroup.children.forEach((c) => {
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(
        equipped.curtains === 'curtain_dark' ? '#1e293b' : '#d6ccc2',
      );
    });
    this.carpetGroup.visible = equipped.carpet !== 'carpet_none';
    this.carpetGroup.children.forEach((c) => {
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(
        equipped.carpet === 'carpet_studio' ? '#1e293b' : '#7c2d12',
      );
    });
    this.plantGroup.visible = equipped.plant !== 'plant_none';
    this.paintingGroup.visible = equipped.painting !== 'painting_none';
    this.shelfGroup.visible = equipped.shelf !== 'shelf_none';
    this.decorNeonGroup.visible = equipped.decor !== 'decor_none';

    // Monitors / PCs / Peripherals — dynamically build genuine multi-part 3D models via buildEquipment3d!
    const fallbackItems: Partial<Record<UpgradeSlot, { id: string; colorHex: string; accentHex: string; tier: number; variant: string }>> = {
      pc: { id: 'pc_old', colorHex: '#334155', accentHex: '#22d3ee', tier: 1, variant: 'air_budget' },
      monitor: { id: 'monitor_old', colorHex: '#1e293b', accentHex: '#38bdf8', tier: 1, variant: 'flat_24' },
      keyboard: { id: 'kb_old', colorHex: '#334155', accentHex: '#38bdf8', tier: 1, variant: 'membrane_full' },
      mouse: { id: 'mouse_old', colorHex: '#1e293b', accentHex: '#38bdf8', tier: 1, variant: 'wired_basic' },
      mic: { id: 'mic_cheap_desktop', colorHex: '#334155', accentHex: '#94a3b8', tier: 1, variant: 'desk_basic' },
      headset: { id: 'headset_cheap_wired', colorHex: '#334155', accentHex: '#64748b', tier: 1, variant: 'wired_basic' },
      controller: { id: 'controller_wired_basic', colorHex: '#334155', accentHex: '#64748b', tier: 1, variant: 'wired_xbox' },
    };

    const syncDynamicSlot = (slot: UpgradeSlot, equippedId: string | undefined, optional = false) => {
      const entry = this.dynamicSlots[slot];
      if (!entry) return;
      const isNone = !equippedId || equippedId.endsWith('_none');
      if (optional && isNone) {
        entry.anchor.visible = false;
        return;
      }
      entry.anchor.visible = true;
      const targetId = isNone ? (fallbackItems[slot]?.id ?? equippedId ?? '') : equippedId!;
      if (entry.itemId === targetId && entry.built) return;
      if (entry.built) {
        entry.anchor.remove(entry.built.group);
        entry.built.dispose();
        entry.built = null;
      }
      const catalogItem = CATALOG_ITEMS.find((i) => i.id === targetId);
      const fb = fallbackItems[slot];
      const resolved = catalogItem ?? {
        id: targetId,
        name: targetId,
        nameAr: targetId,
        category: 'peripherals' as const,
        slot,
        tier: fb?.tier ?? 1,
        price: 50,
        qualityBonus: 1,
        fameBonus: 1,
        colorHex: fb?.colorHex ?? '#334155',
        accentHex: fb?.accentHex ?? '#38bdf8',
        variant: fb?.variant ?? targetId,
        description: '',
        descriptionAr: '',
      };
      const built = buildEquipment3d(resolved, { openCase: slot === 'pc' && this.pcPanelOpen });
      entry.built = built;
      entry.itemId = targetId;
      entry.anchor.add(built.group);
    };

    syncDynamicSlot('pc', equipped.pc, false);
    syncDynamicSlot('monitor', equipped.monitor, false);
    syncDynamicSlot('keyboard', equipped.keyboard, false);
    syncDynamicSlot('mouse', equipped.mouse, false);
    syncDynamicSlot('mic', equipped.mic, true);
    syncDynamicSlot('headset', equipped.headset, true);
    syncDynamicSlot('controller', equipped.controller, true);
    syncDynamicSlot('green_screen', equipped.green_screen, true);
    syncDynamicSlot('floor_lamp', equipped.floor_lamp, true);
    syncDynamicSlot('ceiling_light', equipped.ceiling_light, true);
    syncDynamicSlot('wardrobe', equipped.wardrobe, true);
    syncDynamicSlot('storage_unit', equipped.storage_unit, true);
    syncDynamicSlot('mirror', equipped.mirror, true);
    syncDynamicSlot('bathtub', equipped.bathtub, true);
    syncDynamicSlot('oven', equipped.oven, true);
    syncDynamicSlot('sink', equipped.sink, true);
    syncDynamicSlot('window', equipped.window, true);

    // Kitchen / Bathroom / Water Cooler visual theme variants
    const kItem = CATALOG_ITEMS.find((i) => i.id === equipped.kitchen);
    this.kitchenBuilt?.setVariant(kItem?.variant ?? 'basic');
    const bItem = CATALOG_ITEMS.find((i) => i.id === equipped.bathroom);
    this.bathroomBuilt?.setVariant(bItem?.variant ?? 'basic');
    const wcItem = CATALOG_ITEMS.find((i) => i.id === equipped.water_cooler);
    this.waterCoolerBuilt?.setVariant(wcItem?.variant ?? 'classic_white');

    this.webcamGroupAnchor.visible = equipped.camera === 'camera_hd';
    this.camera4kAnchor.visible = equipped.camera === 'camera_4k';
    this.speakersAnchor.visible = equipped.speakers === 'speakers_studio';
    this.mousepadGroup.visible = Boolean(equipped.mousepad && equipped.mousepad !== 'mousepad_none');
    this.mousepadMat.emissive.set(equipped.mousepad === 'mousepad_rgb' ? '#ec4899' : '#000000');
    this.mousepadMat.emissiveIntensity = equipped.mousepad === 'mousepad_rgb' ? 0.65 : 0;

    this.sofaGroup.visible = Boolean(equipped.sofa && equipped.sofa !== 'sofa_none');
    this.sofaMat.color.set(equipped.sofa === 'sofa_velvet' ? '#0f766e' : '#334155');
    this.cabinetGroup.visible = Boolean(equipped.cabinet && equipped.cabinet !== 'cabinet_none');
    this.cabinetMat.color.set(equipped.cabinet === 'cabinet_dark' ? '#451a03' : '#e2e8f0');
    this.posterAnchor.visible = Boolean(equipped.poster && equipped.poster !== 'poster_none');

    const isProChair = equipped.chair === 'chair_gaming';
    this.chairBackMat.color.set(isProChair ? '#dc2626' : '#475569');
    this.chairHeadrest.visible = isProChair;
    this.chairLumbar.visible = isProChair;
    const deskItem = CATALOG_ITEMS.find((i) => i.id === equipped.desk);
    this.deskTopMat.color.set(deskItem?.colorHex ?? (equipped.desk === 'desk_pro' ? '#3f2a1d' : '#5c4033'));

    const isLuxBed = equipped.bed === 'bed_luxury';
    this.bedHeadboardMat.color.set(isLuxBed ? '#1e293b' : '#5c4033');
    this.bedBlanketMat.color.set(isLuxBed ? '#0f766e' : '#1e3a5f');
  }

  togglePcPanel(open?: boolean): boolean {
    this.pcPanelOpen = open ?? !this.pcPanelOpen;
    this.dynamicSlots.pc?.built?.toggleCase?.(this.pcPanelOpen);
    return this.pcPanelOpen;
  }

  toggleFridgeDoor(open?: boolean): boolean {
    return this.kitchenBuilt?.toggleFridge(open) ?? false;
  }

  toggleKitchenCabinet(open?: boolean): boolean {
    return this.kitchenBuilt?.toggleCabinet(open) ?? false;
  }

  toggleKitchenFaucet(on?: boolean): boolean {
    return this.kitchenBuilt?.toggleFaucet(on) ?? false;
  }

  toggleShowerSpray(on?: boolean): boolean {
    return this.bathroomBuilt?.toggleShower(on) ?? false;
  }

  triggerWaterFill(newLevel = 0.85) {
    this.waterCoolerBuilt?.setWaterLevel(newLevel);
    this.waterCoolerBuilt?.triggerFillGlass();
  }

  setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    const showBody = mode !== 'fpp' && this.mode === 'play';
    if (this.playerAvatar) this.playerAvatar.group.visible = showBody;
    this.handsGroup.visible = mode === 'fpp' && this.mode === 'play';
  }

  private captureTransform(id: string, root: THREE.Object3D): EditableObjectTransform {
    return {
      id,
      x: Number(root.position.x.toFixed(3)),
      y: Number(root.position.y.toFixed(3)),
      z: Number(root.position.z.toFixed(3)),
      rotX: Number(root.rotation.x.toFixed(4)),
      rotY: Number(root.rotation.y.toFixed(4)),
      rotZ: Number(root.rotation.z.toFixed(4)),
      scaleX: Number(root.scale.x.toFixed(3)),
      scaleY: Number(root.scale.y.toFixed(3)),
      scaleZ: Number(root.scale.z.toFixed(3)),
    };
  }

  private registerEditableObject(
    id: string,
    label: string,
    labelAr: string,
    root: THREE.Object3D,
    interactableIds?: string[],
  ) {
    if (isImmutableStructureId(id)) return;
    root.userData.editableId = id;
    const orig = this.captureTransform(id, root);
    this.editableObjects.set(id, { id, label, labelAr, root, orig, interactableIds });
    this.currentTransforms[id] = { ...orig };
  }

  private setupFurnitureEditorControls() {
    this.scene.add(this.multiSelectProxy);
    this.scene.add(this.selectionHighlightGroup);
    this.transformControls = new TransformControls(this.camera, this.renderer.domElement);
    this.transformControls.setSize(0.85);
    this.transformControls.setMode(this.transformMode);
    this.transformHelper = this.transformControls.getHelper();
    this.transformHelper.visible = false;
    this.scene.add(this.transformHelper);

    this.transformControls.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean((ev as { value?: unknown }).value);
      if (dragging) {
        this.isOrbitDraggingEdit = false;
        this.isPanDraggingEdit = false;
        this.historyStack = pushFurnitureUndo(this.historyStack, this.currentTransforms);
        if (this.selectedEditIds.length > 1) {
          this.multiDragStartSnapshot = {};
          for (const sid of this.selectedEditIds) {
            const entry = this.editableObjects.get(sid);
            if (entry) this.multiDragStartSnapshot[sid] = this.captureTransform(sid, entry.root);
          }
          this.multiProxyStartPos.copy(this.multiSelectProxy.position);
          this.multiProxyStartEuler.copy(this.multiSelectProxy.rotation);
          this.multiProxyStartScale.copy(this.multiSelectProxy.scale);
        }
      } else {
        this.hasUnsavedFurnitureChanges = true;
        this.refreshSelectionBoxes();
        this.emitFurnitureStatus();
      }
    });

    this.transformControls.addEventListener('objectChange', () => {
      if (!this.furnitureMode || this.selectedEditIds.length === 0) return;
      if (this.selectedEditIds.length === 1) {
        const sid = this.selectedEditIds[0];
        const entry = this.editableObjects.get(sid);
        if (!entry) return;
        const clamped = clampEditableTransform(this.captureTransform(sid, entry.root));
        this.applySingleTransform(sid, clamped);
      } else {
        const dx = this.multiSelectProxy.position.x - this.multiProxyStartPos.x;
        const dy = this.multiSelectProxy.position.y - this.multiProxyStartPos.y;
        const dz = this.multiSelectProxy.position.z - this.multiProxyStartPos.z;
        const drX = this.multiSelectProxy.rotation.x - this.multiProxyStartEuler.x;
        const drY = this.multiSelectProxy.rotation.y - this.multiProxyStartEuler.y;
        const drZ = this.multiSelectProxy.rotation.z - this.multiProxyStartEuler.z;
        const sxRatio = this.multiSelectProxy.scale.x / Math.max(0.01, this.multiProxyStartScale.x);
        const syRatio = this.multiSelectProxy.scale.y / Math.max(0.01, this.multiProxyStartScale.y);
        const szRatio = this.multiSelectProxy.scale.z / Math.max(0.01, this.multiProxyStartScale.z);

        for (const sid of this.selectedEditIds) {
          const base = this.multiDragStartSnapshot[sid];
          if (!base) continue;
          const clamped = clampEditableTransform({
            id: sid,
            x: base.x + dx,
            y: base.y + dy,
            z: base.z + dz,
            rotX: base.rotX + drX,
            rotY: base.rotY + drY,
            rotZ: base.rotZ + drZ,
            scaleX: base.scaleX * sxRatio,
            scaleY: base.scaleY * syRatio,
            scaleZ: base.scaleZ * szRatio,
          });
          this.applySingleTransform(sid, clamped);
        }
      }
      this.refreshSelectionBoxes();
      this.emitFurnitureStatus();
    });
  }

  private applySingleTransform(id: string, tr: EditableObjectTransform) {
    if (isImmutableStructureId(id)) return;
    const entry = this.editableObjects.get(id);
    if (!entry) return;
    const clamped = clampEditableTransform(tr);
    entry.root.position.set(clamped.x, clamped.y, clamped.z);
    entry.root.rotation.set(clamped.rotX, clamped.rotY, clamped.rotZ);
    entry.root.scale.set(clamped.scaleX, clamped.scaleY, clamped.scaleZ);
    this.currentTransforms[id] = clamped;

    // Keep placed item physics records in sync if this is a placed catalog item
    if (id.startsWith('placed_')) {
      const pEntry = this.placedEntries.get(id);
      if (pEntry) {
        pEntry.body = {
          ...pEntry.body,
          x: clamped.x,
          y: clamped.y,
          z: clamped.z,
          rotX: clamped.rotX,
          rotY: clamped.rotY,
          rotZ: clamped.rotZ,
          scale: clamped.scaleX,
          settled: true,
        };
      }
    }

    // Keep interactable anchor positions aligned if major room stations move
    if (entry.interactableIds?.length) {
      for (const intId of entry.interactableIds) {
        const def = this.interactables.find((i) => i.id === intId);
        if (!def) continue;
        if (intId === 'int_pc') def.pos.set(clamped.x, 1.0, clamped.z + 0.75);
        else if (intId === 'int_bed') def.pos.set(clamped.x, 0.8, clamped.z + 0.6);
        else if (intId === 'int_water_fill') def.pos.set(clamped.x, 1.0, clamped.z - 0.73);
        else if (intId === 'int_fridge') def.pos.set(clamped.x - 1.5, 1.0, clamped.z - 0.95);
        else if (intId === 'int_shower') def.pos.set(clamped.x + 1.05, 1.1, clamped.z - 0.88);
      }
    }
  }

  private applyTransformSnapshot(snapshot: Record<string, EditableObjectTransform>) {
    for (const [id, tr] of Object.entries(snapshot)) {
      this.applySingleTransform(id, tr);
    }
    this.syncGizmoAttachment();
    this.refreshSelectionBoxes();
    this.emitFurnitureStatus();
  }

  applySavedTransforms(transforms?: Record<string, EditableObjectTransform>) {
    if (!transforms) return;
    this.savedTransforms = {};
    for (const [id, tr] of Object.entries(transforms)) {
      if (this.editableObjects.has(id) && !isImmutableStructureId(id)) {
        const clamped = clampEditableTransform(tr);
        this.savedTransforms[id] = clamped;
        this.applySingleTransform(id, clamped);
      }
    }
    this.hasUnsavedFurnitureChanges = false;
    this.syncGizmoAttachment();
    this.refreshSelectionBoxes();
  }

  private refreshSelectionBoxes() {
    while (this.selectionHighlightGroup.children.length > 0) {
      const child = this.selectionHighlightGroup.children.pop()!;
      (child as THREE.BoxHelper).dispose?.();
    }
    if (!this.furnitureMode || this.selectedEditIds.length === 0) return;
    for (const sid of this.selectedEditIds) {
      const entry = this.editableObjects.get(sid);
      if (!entry || !entry.root.visible) continue;
      const box = new THREE.BoxHelper(entry.root, 0xef4444);
      this.selectionHighlightGroup.add(box);
    }
  }

  private syncGizmoAttachment() {
    if (!this.furnitureMode || this.selectedEditIds.length === 0) {
      this.transformControls.detach();
      this.transformHelper.visible = false;
      this.refreshSelectionBoxes();
      return;
    }
    this.transformControls.setMode(this.transformMode);
    if (this.selectedEditIds.length === 1) {
      const entry = this.editableObjects.get(this.selectedEditIds[0]);
      if (entry && entry.root.visible) {
        this.transformControls.attach(entry.root);
        this.transformHelper.visible = true;
      } else {
        this.transformControls.detach();
        this.transformHelper.visible = false;
      }
    } else {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      let count = 0;
      for (const sid of this.selectedEditIds) {
        const entry = this.editableObjects.get(sid);
        if (entry && entry.root.visible) {
          cx += entry.root.position.x;
          cy += entry.root.position.y;
          cz += entry.root.position.z;
          count += 1;
        }
      }
      if (count > 0) {
        this.multiSelectProxy.position.set(cx / count, cy / count, cz / count);
        this.multiSelectProxy.rotation.set(0, 0, 0);
        this.multiSelectProxy.scale.set(1, 1, 1);
        this.transformControls.attach(this.multiSelectProxy);
        this.transformHelper.visible = true;
      }
    }
    this.refreshSelectionBoxes();
  }

  private resolveEditableIdFromObject(obj: THREE.Object3D | null): string | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (this.wallMeshes.includes(cur as THREE.Mesh) || cur === this.floorMesh || cur === this.ceilingMesh) {
        return null;
      }
      const eid = cur.userData?.editableId as string | undefined;
      if (eid && !isImmutableStructureId(eid) && this.editableObjects.has(eid)) {
        return eid;
      }
      cur = cur.parent;
    }
    return null;
  }

  private raycastEditableUnderPointer(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const roots: THREE.Object3D[] = [];
    for (const entry of this.editableObjects.values()) {
      if (entry.root.visible) roots.push(entry.root);
    }
    const hits = this.raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      const eid = this.resolveEditableIdFromObject(hit.object);
      if (eid) return eid;
    }
    return null;
  }

  setFurnitureTransformMode(mode: TransformAxisMode) {
    this.transformMode = mode;
    if (this.transformControls) {
      this.transformControls.setMode(mode);
    }
    this.emitFurnitureStatus();
  }

  nudgeEditZoom(delta: number) {
    this.editTargetDist = THREE.MathUtils.clamp(this.editTargetDist + delta, 2.2, 9.6);
    this.emitFurnitureStatus();
  }

  undoFurnitureEdit(): boolean {
    const res = stepFurnitureUndo(this.historyStack, this.currentTransforms);
    if (!res.transforms) return false;
    this.historyStack = res.stack;
    this.hasUnsavedFurnitureChanges = true;
    this.applyTransformSnapshot(res.transforms);
    return true;
  }

  redoFurnitureEdit(): boolean {
    const res = stepFurnitureRedo(this.historyStack, this.currentTransforms);
    if (!res.transforms) return false;
    this.historyStack = res.stack;
    this.hasUnsavedFurnitureChanges = true;
    this.applyTransformSnapshot(res.transforms);
    return true;
  }

  restoreSelectedFurniture(): boolean {
    if (this.selectedEditIds.length === 0) return false;
    this.historyStack = pushFurnitureUndo(this.historyStack, this.currentTransforms);
    for (const sid of this.selectedEditIds) {
      const entry = this.editableObjects.get(sid);
      if (entry) this.applySingleTransform(sid, entry.orig);
    }
    this.hasUnsavedFurnitureChanges = true;
    this.syncGizmoAttachment();
    this.emitFurnitureStatus();
    return true;
  }

  restoreAllFurniture(): boolean {
    this.historyStack = pushFurnitureUndo(this.historyStack, this.currentTransforms);
    for (const [id, entry] of this.editableObjects.entries()) {
      this.applySingleTransform(id, entry.orig);
    }
    this.hasUnsavedFurnitureChanges = true;
    this.syncGizmoAttachment();
    this.emitFurnitureStatus();
    return true;
  }

  saveFurnitureLayout(): Record<string, EditableObjectTransform> {
    const out: Record<string, EditableObjectTransform> = {};
    for (const [id, tr] of Object.entries(this.currentTransforms)) {
      if (!isImmutableStructureId(id)) {
        out[id] = { ...tr };
      }
    }
    this.savedTransforms = out;
    this.hasUnsavedFurnitureChanges = false;
    this.onApartmentTransformsChange?.(out);
    this.emitPlacedSnapshot();
    this.emitFurnitureStatus();
    return out;
  }

  applyPlacedItems(items: PlacedRoomItem[]) {
    const incomingIds = new Set(items.map((i) => i.id));
    for (const [id, entry] of this.placedEntries.entries()) {
      if (!incomingIds.has(id) && id !== this.carryingPlacedId) {
        this.placedGroup.remove(entry.built.group);
        entry.built.dispose();
        this.placedEntries.delete(id);
        this.editableObjects.delete(id);
      }
    }
    items.forEach((p) => {
      const existing = this.placedEntries.get(p.id);
      if (existing) {
        if (this.carryingPlacedId !== p.id && existing.body.settled && !this.selectedEditIds.includes(p.id)) {
          existing.body = createFurnitureBody(p);
          existing.built.group.position.set(p.x, p.y, p.z);
          existing.built.group.rotation.set(existing.body.rotX, p.rotY, existing.body.rotZ);
          if (p.scale) existing.built.group.scale.setScalar(p.scale);
        }
        return;
      }
      const catalogItem = CATALOG_ITEMS.find((c) => c.id === p.itemId);
      if (!catalogItem) return;
      const built = buildEquipment3d(catalogItem);
      const body = createFurnitureBody(p);
      built.group.position.set(body.x, body.y, body.z);
      built.group.rotation.set(body.rotX, body.rotY, body.rotZ);
      if (p.scale) built.group.scale.setScalar(p.scale);
      this.placedGroup.add(built.group);
      this.placedEntries.set(p.id, { body, built });
      this.registerEditableObject(p.id, catalogItem.name, catalogItem.nameAr, built.group);
    });
  }

  private emitFurnitureStatus() {
    if (!this.onFurnitureStateChange) return;
    const entry = this.carryingPlacedId ? this.placedEntries.get(this.carryingPlacedId) : null;
    const item = entry ? CATALOG_ITEMS.find((c) => c.id === entry.body.itemId) : null;
    const firstSel = this.selectedEditIds.length === 1 ? this.editableObjects.get(this.selectedEditIds[0]) : null;
    const selectedLabel =
      this.selectedEditIds.length > 1
        ? `${this.selectedEditIds.length} Objects Selected`
        : (firstSel?.label ?? null);
    const selectedLabelAr =
      this.selectedEditIds.length > 1
        ? `تم تحديد ${this.selectedEditIds.length} قطع`
        : (firstSel?.labelAr ?? null);
    const selectedTransform =
      this.selectedEditIds.length === 1 && firstSel
        ? (this.currentTransforms[firstSel.id] ?? this.captureTransform(firstSel.id, firstSel.root))
        : null;
    this.onFurnitureStateChange({
      active: this.furnitureMode,
      carryingId: this.carryingPlacedId,
      carryingItemId: entry?.body.itemId ?? null,
      carryingName: item?.name ?? null,
      carryingNameAr: item?.nameAr ?? null,
      carryingMassKg: entry?.body.mass ?? 0,
      placementValid: this.placementValid,
      transformMode: this.transformMode,
      selectedIds: [...this.selectedEditIds],
      selectedLabel,
      selectedLabelAr,
      canUndo: this.historyStack.undoStack.length > 0,
      canRedo: this.historyStack.redoStack.length > 0,
      hasSavedChanges: this.hasUnsavedFurnitureChanges,
      zoomLevel: Number((6.2 / Math.max(1, this.editTargetDist)).toFixed(2)),
      selectedTransform,
    });
  }

  private emitPlacedSnapshot() {
    if (!this.onPlacedItemsChange) return;
    const list: PlacedRoomItem[] = [];
    for (const entry of this.placedEntries.values()) {
      list.push({
        id: entry.body.id,
        itemId: entry.body.itemId,
        x: Number(entry.body.x.toFixed(3)),
        y: Number(entry.body.y.toFixed(3)),
        z: Number(entry.body.z.toFixed(3)),
        rotY: Number(entry.body.rotY.toFixed(3)),
        rotX: Number(entry.body.rotX.toFixed(3)),
        rotZ: Number(entry.body.rotZ.toFixed(3)),
        scale: entry.body.scale,
        mass: entry.body.mass,
        settled: entry.body.settled,
      });
    }
    this.onPlacedItemsChange(list);
  }

  toggleFurnitureMode(force?: boolean): boolean {
    if (this.zone !== 'apartment' || this.seatedAtPc) {
      this.furnitureMode = false;
      this.placementRing.visible = false;
      this.transformControls?.detach();
      if (this.transformHelper) this.transformHelper.visible = false;
      this.refreshSelectionBoxes();
      this.emitFurnitureStatus();
      return false;
    }
    const next = force ?? !this.furnitureMode;
    if (!next && this.carryingPlacedId) {
      this.placeCarried(0);
    }
    this.furnitureMode = next;
    if (next) {
      document.exitPointerLock?.();
      this.editTarget.set(
        THREE.MathUtils.clamp(this.playerPos.x * 0.45, -2.5, 2.5),
        0.9,
        THREE.MathUtils.clamp(this.playerPos.z * 0.45, -1.8, 2.8),
      );
      this.editYaw = 0.52;
      this.editPitch = 0.5;
      this.editDist = 6.2;
      this.editTargetDist = 6.2;
      this.syncGizmoAttachment();
    } else {
      this.selectedEditIds = [];
      this.isFloorDraggingEdit = false;
      this.isOrbitDraggingEdit = false;
      this.isPanDraggingEdit = false;
      this.transformControls?.detach();
      if (this.transformHelper) this.transformHelper.visible = false;
      this.refreshSelectionBoxes();
    }
    this.placementRing.visible = next && Boolean(this.carryingPlacedId);
    this.emitFurnitureStatus();
    return this.furnitureMode;
  }

  spawnOrPickupItem(itemId: string): boolean {
    if (this.zone !== 'apartment') return false;
    this.furnitureMode = true;
    const existing = [...this.placedEntries.values()].find((e) => e.body.itemId === itemId);
    if (existing) {
      return this.pickupPlacedById(existing.body.id);
    }
    const catalogItem = CATALOG_ITEMS.find((c) => c.id === itemId);
    if (!catalogItem) return false;
    const id = `placed_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const fx = this.playerPos.x - Math.sin(this.yaw) * 1.4;
    const fz = this.playerPos.z - Math.cos(this.yaw) * 1.4;
    const body = createFurnitureBody({ id, itemId, x: fx, y: 0.7, z: fz, rotY: this.yaw + Math.PI, settled: false });
    const built = buildEquipment3d(catalogItem);
    built.group.position.set(body.x, body.y, body.z);
    this.placedGroup.add(built.group);
    this.placedEntries.set(id, { body, built, isNew: true });
    this.registerEditableObject(id, catalogItem.name, catalogItem.nameAr, built.group);
    this.carryingPlacedId = id;
    this.carryingTiltX = 0;
    this.placementRing.visible = true;
    this.emitFurnitureStatus();
    return true;
  }

  pickupNearestFurniture(): boolean {
    if (this.zone !== 'apartment') return false;
    let bestId: string | null = null;
    let bestDist = 2.8;
    for (const [id, entry] of this.placedEntries.entries()) {
      const d = Math.hypot(entry.body.x - this.playerPos.x, entry.body.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        bestId = id;
      }
    }
    if (!bestId) return false;
    return this.pickupPlacedById(bestId);
  }

  private pickupPlacedById(id: string): boolean {
    const entry = this.placedEntries.get(id);
    if (!entry) return false;
    entry.prevPos = { x: entry.body.x, y: entry.body.y, z: entry.body.z, rotY: entry.body.rotY };
    this.carryingPlacedId = id;
    this.carryingTiltX = 0;
    this.furnitureMode = true;
    this.placementRing.visible = true;
    this.emitFurnitureStatus();
    return true;
  }

  rotateCarried(degDelta: number) {
    if (!this.carryingPlacedId) return;
    const entry = this.placedEntries.get(this.carryingPlacedId);
    if (!entry) return;
    entry.body.rotY += (degDelta * Math.PI) / 180;
  }

  tiltCarried(degDelta: number) {
    if (!this.carryingPlacedId) return;
    this.carryingTiltX = THREE.MathUtils.clamp(this.carryingTiltX + (degDelta * Math.PI) / 180, -0.35, 0.35);
  }

  placeCarried(throwSpeed = 0): boolean {
    if (!this.carryingPlacedId) return false;
    const entry = this.placedEntries.get(this.carryingPlacedId);
    if (!entry) return false;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    entry.body = {
      ...entry.body,
      x: this.placementPreview.x,
      y: throwSpeed > 0 ? 1.12 : 0.72,
      z: this.placementPreview.z,
      vx: fx * throwSpeed,
      vy: throwSpeed > 0 ? 2.1 : 0,
      vz: fz * throwSpeed,
      rotX: this.carryingTiltX,
      settled: false,
    };
    entry.isNew = false;
    this.carryingPlacedId = null;
    this.carryingTiltX = 0;
    this.placementRing.visible = false;
    this.emitFurnitureStatus();
    return true;
  }

  cancelCarried() {
    if (!this.carryingPlacedId) return;
    const entry = this.placedEntries.get(this.carryingPlacedId);
    if (entry) {
      if (entry.isNew || !entry.prevPos) {
        this.placedGroup.remove(entry.built.group);
        entry.built.dispose();
        this.placedEntries.delete(this.carryingPlacedId);
      } else {
        entry.body = { ...entry.body, ...entry.prevPos, vx: 0, vy: 0, vz: 0, rotX: 0, rotZ: 0, settled: true };
        entry.built.group.position.set(entry.body.x, entry.body.y, entry.body.z);
        entry.built.group.rotation.set(0, entry.body.rotY, 0);
      }
    }
    this.carryingPlacedId = null;
    this.carryingTiltX = 0;
    this.placementRing.visible = false;
    this.emitFurnitureStatus();
    this.emitPlacedSnapshot();
  }

  triggerJump() {
    if (this.mode !== 'play' || this.seatedAtPc || this.isSwimming || !this.isGrounded) return;
    this.verticalVel = 6.2;
    this.isGrounded = false;
  }

  enterPool() {
    if (this.zone !== 'city') return;
    this.isSwimming = true;
    this.isGrounded = true;
    this.verticalVel = 0;
    this.playerPos.set(-14.0, 0.92, 25.0);
  }

  exitPool() {
    this.isSwimming = false;
    this.isGrounded = true;
    this.verticalVel = 0;
    if (this.zone === 'city') {
      this.playerPos.set(-10.4, 1.72, 21.0);
    }
  }

  triggerActivityAnimation(action: HumanActionState, durationMs = 2400) {
    this.activityAnim = action;
    this.activityAnimUntil = performance.now() + durationMs;
  }

  setDebugPose(x: number, y: number, z: number, yaw: number, pitch: number) {
    this.playerPos.set(x, y, z);
    this.yaw = yaw;
    this.pitch = pitch;
    this.camera.position.set(x, y, z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = yaw;
    this.camera.rotation.x = pitch;
  }

  applyDeskRotations(rotations: Partial<Record<UpgradeSlot, number>>) {
    this.deskRotations = rotations;
    const pcRot = ((rotations.pc ?? 0) * Math.PI) / 180;
    this.pcAnchorGroup.rotation.y = pcRot;
    if (this.dynamicSlots.pc) this.dynamicSlots.pc.anchor.rotation.y = pcRot - 0.06;
    this.sofaGroup.rotation.y = ((rotations.sofa ?? 0) * Math.PI) / 180;
    this.cabinetGroup.rotation.y = ((rotations.cabinet ?? 0) * Math.PI) / 180;
  }

  setCompanionState(state: AiCompanionState | null | undefined, speakingMs = 0) {
    this.companionState = state ?? null;
    if (speakingMs > 0) this.companionSpeakingUntil = performance.now() + speakingMs;
    if (!this.companionRefs) return;
    if (state) {
      applyCompanionAppearance(this.companionRefs, state);
      this.companionRefs.group.visible = state.enabled && this.mode === 'play';
    } else {
      this.companionRefs.group.visible = false;
    }
  }

  getPerformanceStats() {
    const info = this.renderer.info;
    const estRamMb = Math.round(62 + info.memory.geometries * 0.45 + info.memory.textures * 2.2 + (this.settings.lowMemoryMode ? -18 : 12));
    return {
      fps: this.lastFps,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      culledCount: this.culledCount,
      memoryMbEstimate: Math.max(42, estRamMb),
    };
  }

  setDeliveryBoxState(hasArrived: boolean, opened: boolean) {
    this.hasArrivedDelivery = hasArrived;
    this.deliveryOpen = opened;
    this.deliveryBoxGroup.visible = hasArrived;
    if (this.deliveryFlapL && this.deliveryFlapR) {
      this.deliveryFlapL.rotation.z = opened ? 1.65 : 0;
      this.deliveryFlapL.position.set(opened ? -0.34 : -0.17, opened ? 0.42 : 0.24, 0);
      this.deliveryFlapR.rotation.z = opened ? -1.65 : 0;
      this.deliveryFlapR.position.set(opened ? 0.34 : 0.17, opened ? 0.42 : 0.24, 0);
    }
  }

  setMode(mode: 'menu' | 'play') {
    this.mode = mode;
    this.syncZoneVisibility();
  }

  setZone(zone: WorldZone) {
    if (this.zone === zone) return;
    this.zone = zone;
    this.isSwimming = false;
    this.furnitureMode = false;
    this.carryingPlacedId = null;
    this.placementRing.visible = false;
    this.currentHint = null;
    this.lastHintId = '';
    this.lastActionsSig = '';
    this.onHintChange?.(null);
    this.onNearbyActionsChange?.([]);
    this.emitFurnitureStatus();
    if (zone === 'city') {
      this.playerPos.set(-9.5, 1.72, -4.0);
      this.yaw = -Math.PI / 2;
      this.pitch = -0.02;
    } else {
      this.playerPos.set(-0.2, 1.65, 5.2);
      this.yaw = 0;
      this.pitch = -0.04;
    }
    this.syncZoneVisibility();
  }

  toggleDeskDrawer(): boolean {
    this.deskDrawerOpen = !this.deskDrawerOpen;
    return this.deskDrawerOpen;
  }

  toggleApartmentDoor(force?: boolean): boolean {
    this.aptDoorOpen = force !== undefined ? force : !this.aptDoorOpen;
    return this.aptDoorOpen;
  }

  getPlayerTransform(): SavedPlayerTransform {
    return {
      x: Math.round(this.playerPos.x * 100) / 100,
      y: Math.round(this.playerPos.y * 100) / 100,
      z: Math.round(this.playerPos.z * 100) / 100,
      yaw: Math.round(this.yaw * 1000) / 1000,
      pitch: Math.round(this.pitch * 1000) / 1000,
      zone: this.zone,
    };
  }

  setPlayerTransform(t: SavedPlayerTransform) {
    this.zone = t.zone;
    this.playerPos.set(t.x, Math.max(1.2, Math.min(2.6, t.y || 1.65)), t.z);
    this.yaw = t.yaw;
    this.pitch = THREE.MathUtils.clamp(t.pitch, -1.25, 1.25);
    this.syncZoneVisibility();
  }

  setSeatedAtPc(seated: boolean) {
    this.seatedAtPc = seated;
    if (seated) {
      document.exitPointerLock?.();
    } else {
      this.seatedYawOff = 0;
      this.seatedPitchOff = 0;
    }
  }

  nudgeSeatedLook(dx: number, dy: number) {
    if (!this.seatedAtPc) return;
    if (dx === 0 && dy === 0) {
      this.seatedYawOff = 0;
      this.seatedPitchOff = 0;
      return;
    }
    const s = 0.003 * this.settings.sensitivity;
    this.seatedYawOff = THREE.MathUtils.clamp(this.seatedYawOff - dx * s, -0.58, 0.58);
    this.seatedPitchOff = THREE.MathUtils.clamp(this.seatedPitchOff - dy * s, -0.32, 0.28);
  }

  setSettings(settings: GameSettings) {
    this.settings = settings;
    this.camera.fov = settings.fov;
    this.camera.far = settings.lowMemoryMode ? 90 : (settings.viewDistance ?? 160);
    this.camera.updateProjectionMatrix();
    const shadowsOn = !this.isSoftwareGl && settings.graphics !== 'low' && settings.shadowQuality !== 'off' && !settings.lowMemoryMode;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.applyPixelRatio();
  }

  setTimeAndWeather(minuteOfDay: number, weather: WeatherType) {
    this.minuteOfDay = minuteOfDay;
    this.weather = weather;
    this.updateSkyAndLights();
  }

  setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  nudgeLook(dx: number, dy: number) {
    const s = 0.004 * this.settings.sensitivity;
    this.yaw -= dx * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * s, -1.25, 1.25);
  }

  triggerCurrentInteract() {
    if (this.currentHint && this.onInteract) {
      this.onInteract(this.currentHint);
    }
  }

  private syncZoneVisibility() {
    const isMenu = this.mode === 'menu';
    this.menuGroup.visible = isMenu;
    this.apartmentGroup.visible = !isMenu && this.zone === 'apartment';
    this.cityGroup.visible = !isMenu && this.zone === 'city';
    this.handsGroup.visible = !isMenu;
    if (this.companionRefs) {
      this.companionRefs.group.visible = !isMenu && Boolean(this.companionState?.enabled);
    }
    if (typeof document !== 'undefined') {
      document.body.dataset.zone = isMenu ? 'menu' : this.zone;
    }
  }

  private updateSkyAndLights() {
    const hour = (this.minuteOfDay % 1440) / 60;

    if (this.mode === 'menu') {
      this.scene.background = _colA.set('#0a0f1c');
      (this.scene.fog as THREE.FogExp2).color.copy(_colA);
      (this.scene.fog as THREE.FogExp2).density = 0.035;
      return;
    }

    // 7-phase realistic day/night cycle: Morning, Noon, Afternoon, Sunset, Evening, Night, Midnight
    let skyHex = '#7ea8d8';
    let dirInt = 1.4;
    let hemiInt = 0.78;
    let sunAngle = ((hour - 6) / 14) * Math.PI;
    if (hour >= 5 && hour < 9) {
      // Morning
      skyHex = '#a8c6e8'; dirInt = 1.15; hemiInt = 0.72;
    } else if (hour >= 9 && hour < 13) {
      // Noon
      skyHex = '#7ea8d8'; dirInt = 1.5; hemiInt = 0.85;
    } else if (hour >= 13 && hour < 16.5) {
      // Afternoon
      skyHex = '#8db2d6'; dirInt = 1.35; hemiInt = 0.78;
    } else if (hour >= 16.5 && hour < 19) {
      // Sunset
      skyHex = '#c27d58'; dirInt = 1.05; hemiInt = 0.62;
    } else if (hour >= 19 && hour < 21) {
      // Evening
      skyHex = '#2a3354'; dirInt = 0.55; hemiInt = 0.42;
    } else if (hour >= 21 && hour < 23.5) {
      // Night
      skyHex = '#101930'; dirInt = 0.35; hemiInt = 0.32;
    } else {
      // Midnight
      skyHex = '#070c18'; dirInt = 0.25; hemiInt = 0.26;
    }

    if (this.weather === 'rain') {
      skyHex = '#475569'; dirInt *= 0.62;
    } else if (this.weather === 'cloudy') {
      skyHex = '#64748b'; dirInt *= 0.72;
    } else if (this.weather === 'fog') {
      skyHex = '#94a3b8'; dirInt *= 0.68;
    }

    _colA.set(skyHex);
    this.dirLight.intensity = dirInt;
    this.hemiLight.intensity = hemiInt;
    this.dirLight.position.set(Math.cos(sunAngle) * 20, Math.max(8, Math.sin(sunAngle) * 28), 14);

    this.scene.background = _colA.clone();
    (this.scene.fog as THREE.FogExp2).color.copy(_colA);
    (this.scene.fog as THREE.FogExp2).density = this.zone === 'city'
      ? (this.weather === 'fog' ? 0.042 : this.weather === 'rain' ? 0.025 : 0.014)
      : 0.02;

    const lampsOn = hour < 6.5 || hour >= 17.5 || this.weather === 'rain' || this.weather === 'fog';
    this.streetLampMats.forEach((m) => {
      m.emissiveIntensity = lampsOn ? 2.6 : 0.2;
    });
    this.windowLampMats.forEach((m) => {
      m.emissiveIntensity = lampsOn ? 2.6 : 0.25;
    });
    if (this.windowShaftMat) {
      const isGolden = (hour >= 6 && hour < 8.5) || (hour >= 16.5 && hour < 19);
      const isNight = hour < 6 || hour >= 19.5;
      this.windowShaftMat.color.set(
        isNight ? '#38bdf8' : isGolden ? '#fdba74' : this.weather === 'rain' ? '#93c5fd' : '#fef3c7',
      );
      this.windowShaftMat.opacity = isNight ? 0.032 : this.weather === 'rain' ? 0.045 : isGolden ? 0.085 : 0.065;
    }
    this.windowRainGroup.visible = this.zone === 'apartment' && this.weather === 'rain';
    this.rainMesh.visible = this.zone === 'city' && this.weather === 'rain';
  }

  private handleResize = () => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private getBindings(): KeyBindings {
    return this.settings.keyBindings ?? DEFAULT_KEY_BINDINGS;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.keys.add(e.code);
    if (this.mode !== 'play' || this.seatedAtPc) return;

    const kb = this.getBindings();
    if (this.furnitureMode && (e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
      e.preventDefault();
      if (e.shiftKey) this.redoFurnitureEdit();
      else this.undoFurnitureEdit();
      return;
    }
    if (this.furnitureMode && (e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
      e.preventDefault();
      this.redoFurnitureEdit();
      return;
    }
    if (e.code === kb.furnitureMode && this.zone === 'apartment') {
      this.toggleFurnitureMode();
    } else if (this.furnitureMode && !this.carryingPlacedId) {
      if (e.code === 'Digit1') this.setFurnitureTransformMode('translate');
      else if (e.code === 'Digit2') this.setFurnitureTransformMode('rotate');
      else if (e.code === 'Digit3') this.setFurnitureTransformMode('scale');
      else if (e.code === 'Equal' || e.code === 'NumpadAdd') this.nudgeEditZoom(-0.7);
      else if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.nudgeEditZoom(0.7);
      else if (e.code === kb.interact) {
        if (!this.pickupNearestFurniture() && this.currentHint) {
          this.onInteract?.(this.currentHint);
        }
      }
    } else if (e.code === kb.jump) {
      e.preventDefault();
      this.triggerJump();
    } else if (this.furnitureMode && this.carryingPlacedId && e.code === 'KeyQ') {
      this.rotateCarried(-22.5);
    } else if (this.furnitureMode && this.carryingPlacedId && e.code === kb.interact) {
      this.placeCarried(0);
    } else if (this.furnitureMode && this.carryingPlacedId && e.code === 'KeyG') {
      this.placeCarried(4.2);
    } else if (this.furnitureMode && this.carryingPlacedId && e.code === 'KeyT') {
      this.tiltCarried(10);
    } else if (this.furnitureMode && this.carryingPlacedId && e.code === 'Backspace') {
      this.cancelCarried();
    } else if (e.code === kb.interact && this.currentHint) {
      this.onInteract?.(this.currentHint);
    } else if ((e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') && this.nearbyActions.length > 0) {
      const idx = e.code === 'Digit1' ? 0 : e.code === 'Digit2' ? 1 : 2;
      if (this.nearbyActions[idx]) this.onInteract?.(this.nearbyActions[idx]);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onDoubleClick = (e: MouseEvent) => {
    if (this.mode !== 'play' || this.seatedAtPc || !this.furnitureMode || this.zone !== 'apartment') return;
    const hitId = this.raycastEditableUnderPointer(e.clientX, e.clientY);
    if (!hitId) {
      if (!e.shiftKey) {
        this.selectedEditIds = [];
        this.syncGizmoAttachment();
        this.emitFurnitureStatus();
      }
      return;
    }
    if (e.shiftKey) {
      this.selectedEditIds = this.selectedEditIds.includes(hitId)
        ? this.selectedEditIds.filter((id) => id !== hitId)
        : [...this.selectedEditIds, hitId];
    } else {
      this.selectedEditIds = [hitId];
    }
    const entry = this.editableObjects.get(hitId);
    if (entry) {
      this.editTarget.lerp(
        new THREE.Vector3(entry.root.position.x, Math.max(0.55, entry.root.position.y + 0.35), entry.root.position.z),
        0.45,
      );
    }
    this.syncGizmoAttachment();
    this.emitFurnitureStatus();
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'play' || this.seatedAtPc || !this.furnitureMode) return;
    e.preventDefault();
    this.nudgeEditZoom(e.deltaY > 0 ? 0.55 : -0.55);
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.furnitureMode && this.mode === 'play' && !this.seatedAtPc) {
      e.preventDefault();
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'play' || this.seatedAtPc) return;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (this.furnitureMode && this.zone === 'apartment') {
      if (this.transformControls?.dragging || this.transformControls?.axis) {
        return;
      }
      if (e.button === 2 || e.altKey) {
        this.isOrbitDraggingEdit = true;
        return;
      }
      if (e.button === 1) {
        this.isPanDraggingEdit = true;
        return;
      }
      if (e.button === 0) {
        const hitId = this.raycastEditableUnderPointer(e.clientX, e.clientY);
        if (e.shiftKey && hitId) {
          this.selectedEditIds = this.selectedEditIds.includes(hitId)
            ? this.selectedEditIds.filter((id) => id !== hitId)
            : [...this.selectedEditIds, hitId];
          this.syncGizmoAttachment();
          this.emitFurnitureStatus();
          return;
        }
        if (hitId && this.selectedEditIds.includes(hitId) && this.selectedEditIds.length === 1) {
          const entry = this.editableObjects.get(hitId);
          if (entry) {
            const rect = this.renderer.domElement.getBoundingClientRect();
            this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            this.raycaster.setFromCamera(this.pointerNdc, this.camera);
            this.floorDragPlane.constant = -entry.root.position.y;
            if (this.raycaster.ray.intersectPlane(this.floorDragPlane, this.floorDragHit)) {
              this.historyStack = pushFurnitureUndo(this.historyStack, this.currentTransforms);
              this.floorDragOffset.subVectors(entry.root.position, this.floorDragHit);
              this.isFloorDraggingEdit = true;
              return;
            }
          }
        }
        this.isOrbitDraggingEdit = true;
      }
      return;
    }
    this.isDragging = true;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.mode !== 'play' || this.seatedAtPc) return;
    if (this.furnitureMode && this.zone === 'apartment') {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      if (this.isFloorDraggingEdit && this.selectedEditIds.length === 1) {
        const sid = this.selectedEditIds[0];
        const entry = this.editableObjects.get(sid);
        if (entry) {
          const rect = this.renderer.domElement.getBoundingClientRect();
          this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.pointerNdc, this.camera);
          if (this.raycaster.ray.intersectPlane(this.floorDragPlane, this.floorDragHit)) {
            const cur = this.captureTransform(sid, entry.root);
            this.applySingleTransform(sid, {
              ...cur,
              x: this.floorDragHit.x + this.floorDragOffset.x,
              z: this.floorDragHit.z + this.floorDragOffset.z,
            });
            this.hasUnsavedFurnitureChanges = true;
            this.refreshSelectionBoxes();
            this.emitFurnitureStatus();
          }
        }
      } else if (this.isOrbitDraggingEdit) {
        this.editYaw -= dx * 0.0065;
        this.editPitch = THREE.MathUtils.clamp(this.editPitch + dy * 0.0055, 0.14, 1.32);
      } else if (this.isPanDraggingEdit) {
        _forward.set(Math.sin(this.editYaw), 0, Math.cos(this.editYaw)).normalize();
        _right.crossVectors(_up, _forward).normalize();
        this.editTarget.addScaledVector(_right, -dx * 0.012);
        this.editTarget.addScaledVector(_forward, -dy * 0.012);
        this.editTarget.x = THREE.MathUtils.clamp(this.editTarget.x, -4.8, 4.8);
        this.editTarget.z = THREE.MathUtils.clamp(this.editTarget.z, -3.5, 6.2);
      }
      return;
    }
    if (document.pointerLockElement === this.renderer.domElement) {
      this.nudgeLook(e.movementX, e.movementY);
    } else if (this.isDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.nudgeLook(dx, dy);
    }
  };

  private onPointerUp = () => {
    this.isDragging = false;
    this.isFloorDraggingEdit = false;
    this.isOrbitDraggingEdit = false;
    this.isPanDraggingEdit = false;
  };

  private onBlur = () => {
    this.keys.clear();
    this.isDragging = false;
    this.isFloorDraggingEdit = false;
    this.isOrbitDraggingEdit = false;
    this.isPanDraggingEdit = false;
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('dblclick', this.onDoubleClick);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: false });
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  private isBlocked(x: number, z: number): boolean {
    const pad = 0.35;
    if (this.zone === 'apartment') {
      if (x < -5.2 || x > 5.2 || z < -3.6 || z > 6.5) return true;
      for (const b of this.aptColliders) {
        if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return true;
      }
    } else {
      if (x < -38 || x > 38 || z < -42 || z > 42) return true;
      for (const b of this.cityColliders) {
        if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return true;
      }
    }
    return false;
  }

  private stepSimulation(dt: number) {
    this.elapsed += dt;

    // Animated RGB strips & keyboard on Menu + Apartment
    const hue = (this.elapsed * 0.14) % 1;
    this.rgbStripMats.forEach((mat, idx) => {
      _colB.setHSL((hue + idx * 0.18) % 1, 0.9, 0.55);
      mat.color.copy(_colB);
      mat.emissive.copy(_colB);
    });
    if (this.mode === 'menu') {
      for (let i = 0; i < this.rgbKeyMats.length; i++) {
        _colB.setHSL((hue + i * 0.025) % 1, 0.9, 0.52);
        this.rgbKeyMats[i].emissive.copy(_colB);
      }
      for (const rotor of this.menuFanRotors) {
        rotor.rotation.z += dt * 7.5;
      }
      this.camera.position.set(
        Math.sin(this.elapsed * 0.25) * 0.62,
        1.54 + Math.sin(this.elapsed * 0.42) * 0.07,
        0.58 + Math.cos(this.elapsed * 0.22) * 0.14,
      );
      this.camera.lookAt(-0.08, 1.1, -1.24);
      return;
    }

    // Room RGB lighting wash when upgraded
    if (this.equipped.lighting === 'light_rgb') {
      _colB.setHSL(hue, 0.85, 0.6);
      this.roomRgbLight.color.copy(_colB);
    }

    // Sit / stand smooth damped blend
    const targetSit = this.seatedAtPc ? 1 : 0;
    this.sitBlend = THREE.MathUtils.damp(this.sitBlend, targetSit, 6.5, dt);
    const kb = this.getBindings();
    const isSprinting = this.keys.has(kb.sprint) || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    let movedThisFrame = false;
    let carryMultiplier = 1;
    if (this.carryingPlacedId) {
      const cEntry = this.placedEntries.get(this.carryingPlacedId);
      if (cEntry) carryMultiplier = computeCarrySpeedMultiplier(cEntry.body.mass);
    }

    // In 3D Furniture Editor mode (when not carrying), WASD smoothly pans the 3D orbit camera instead of walking
    const editingCameraActive = this.furnitureMode && this.zone === 'apartment' && !this.carryingPlacedId && !this.seatedAtPc;
    this.editCameraBlend = THREE.MathUtils.damp(this.editCameraBlend, editingCameraActive ? 1 : 0, 7.5, dt);
    if (editingCameraActive) {
      let px = 0;
      let pz = 0;
      if (this.keys.has(kb.forward) || this.keys.has('ArrowUp')) pz += 1;
      if (this.keys.has(kb.backward) || this.keys.has('ArrowDown')) pz -= 1;
      if (this.keys.has(kb.left) || this.keys.has('ArrowLeft')) px -= 1;
      if (this.keys.has(kb.right) || this.keys.has('ArrowRight')) px += 1;
      if (px !== 0 || pz !== 0) {
        const panSpeed = isSprinting ? 6.5 : 3.8;
        _forward.set(-Math.sin(this.editYaw), 0, -Math.cos(this.editYaw)).normalize();
        _right.crossVectors(_forward, _up).normalize();
        this.editTarget.addScaledVector(_forward, pz * panSpeed * dt);
        this.editTarget.addScaledVector(_right, px * panSpeed * dt);
        this.editTarget.x = THREE.MathUtils.clamp(this.editTarget.x, -4.8, 4.8);
        this.editTarget.z = THREE.MathUtils.clamp(this.editTarget.z, -3.5, 6.2);
      }
    } else if (this.sitBlend < 0.95 && !this.seatedAtPc) {
      let ix = this.touchMove.x;
      let iz = this.touchMove.y;
      if (this.keys.has(kb.forward) || this.keys.has('ArrowUp')) iz -= 1;
      if (this.keys.has(kb.backward) || this.keys.has('ArrowDown')) iz += 1;
      if (this.keys.has(kb.left) || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has(kb.right) || this.keys.has('ArrowRight')) ix += 1;

      if (ix !== 0 || iz !== 0) {
        movedThisFrame = true;
        const len = Math.hypot(ix, iz);
        ix /= len;
        iz /= len;
        const baseSpeed = this.isSwimming ? 2.6 : isSprinting ? 6.4 : 4.1;
        const speed = baseSpeed * carryMultiplier;
        _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        _right.crossVectors(_forward, _up).normalize();
        _vec3.set(0, 0, 0).addScaledVector(_forward, -iz).addScaledVector(_right, ix);

        const nx = this.playerPos.x + _vec3.x * speed * dt;
        const nz = this.playerPos.z + _vec3.z * speed * dt;
        if (this.isSwimming && this.zone === 'city') {
          this.playerPos.x = THREE.MathUtils.clamp(nx, -16.4, -11.6);
          this.playerPos.z = THREE.MathUtils.clamp(nz, 21.6, 28.4);
        } else {
          if (!this.isBlocked(nx, this.playerPos.z)) this.playerPos.x = nx;
          if (!this.isBlocked(this.playerPos.x, nz)) this.playerPos.z = nz;
        }
        this.walkDistance += speed * dt;
      }
    }

    this.playerMoveNorm = THREE.MathUtils.damp(this.playerMoveNorm, movedThisFrame ? (isSprinting ? 1.2 : 0.8) : 0, 10, dt);

    // Gravity & Jump vertical physics + Pool buoyancy
    const groundEyeY = this.isSwimming ? 0.92 : this.zone === 'city' ? 1.72 : 1.65;
    if (this.isSwimming) {
      this.playerPos.y = groundEyeY + Math.sin(this.elapsed * 2.8) * 0.04;
      this.verticalVel = 0;
      this.isGrounded = true;
    } else if (!this.isGrounded || this.playerPos.y > groundEyeY + 0.005) {
      this.verticalVel -= 18.0 * dt;
      this.playerPos.y += this.verticalVel * dt;
      if (this.playerPos.y <= groundEyeY) {
        this.playerPos.y = groundEyeY;
        this.verticalVel = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerPos.y = groundEyeY;
    }

    // Update carried furniture preview + step settling rigid bodies
    if (this.zone === 'apartment') {
      let anyJustSettled = false;
      for (const [id, entry] of this.placedEntries.entries()) {
        if (id === this.carryingPlacedId) {
          const forwardX = -Math.sin(this.yaw);
          const forwardZ = -Math.cos(this.yaw);
          const rawX = this.playerPos.x + forwardX * 1.48;
          const rawZ = this.playerPos.z + forwardZ * 1.48;
          const cosR = Math.abs(Math.cos(entry.body.rotY));
          const sinR = Math.abs(Math.sin(entry.body.rotY));
          const halfW = (entry.body.width * cosR + entry.body.depth * sinR) * 0.5;
          const halfD = (entry.body.width * sinR + entry.body.depth * cosR) * 0.5;
          const check = validateFurniturePlacement(rawX, rawZ, halfW, halfD);
          if (check.valid !== this.placementValid) {
            this.placementValid = check.valid;
            this.emitFurnitureStatus();
          }
          this.placementPreview = { x: check.clampedX, z: check.clampedZ };
          entry.built.group.position.set(rawX, 0.74, rawZ);
          entry.built.group.rotation.set(this.carryingTiltX, entry.body.rotY, 0);
          this.placementRing.visible = this.furnitureMode;
          this.placementRing.position.set(check.clampedX, 0.04, check.clampedZ);
          (this.placementRing.material as THREE.MeshBasicMaterial).color.set(check.valid ? '#22c55e' : '#ef4444');
        } else if (!entry.body.settled) {
          const nextBody = stepFurnitureBody(entry.body, dt);
          entry.body = nextBody;
          entry.built.group.position.set(nextBody.x, nextBody.y, nextBody.z);
          entry.built.group.rotation.set(nextBody.rotX, nextBody.rotY, nextBody.rotZ);
          if (nextBody.settled) anyJustSettled = true;
        }
      }
      if (anyJustSettled) {
        this.emitPlacedSnapshot();
      }
    }

    // Determine human avatar action state for realistic TPP/Free animations
    if (this.playerAvatar) {
      let humanAct: HumanActionState = 'idle';
      if (this.activityAnim && performance.now() < this.activityAnimUntil) {
        humanAct = this.activityAnim;
      } else if (this.seatedAtPc) {
        humanAct = 'sit';
      } else if (this.isSwimming) {
        humanAct = 'swim';
      } else if (!this.isGrounded) {
        humanAct = 'jump';
      } else if (this.carryingPlacedId) {
        humanAct = 'carry';
      } else if (movedThisFrame) {
        humanAct = isSprinting ? 'run' : 'walk';
      }
      const carryW = this.carryingPlacedId ? Math.min(1.4, (this.placedEntries.get(this.carryingPlacedId)?.body.mass ?? 12) / 35) : 0;
      this.playerAvatar.setActionState(humanAct, this.playerMoveNorm, carryW);
    }

    // Smooth camera position between standing FPP and seated desk FPP
    const deskCamX = -3.0;
    const deskCamY = 1.24;
    const deskCamZ = -2.32;

    if (this.sitBlend > 0.01) {
      this.targetPos.set(
        THREE.MathUtils.lerp(this.playerPos.x, deskCamX, this.sitBlend),
        THREE.MathUtils.lerp(this.playerPos.y, deskCamY, this.sitBlend),
        THREE.MathUtils.lerp(this.playerPos.z, deskCamZ, this.sitBlend),
      );
      this.camera.position.copy(this.targetPos);
      this.camera.rotation.order = 'YXZ';
      const targetSeatedYaw = THREE.MathUtils.clamp(this.seatedYawOff, -0.58, 0.58);
      const targetSeatedPitch = THREE.MathUtils.clamp(-0.06 + this.seatedPitchOff, -0.4, 0.3);
      this.camera.rotation.y = THREE.MathUtils.lerp(this.yaw, targetSeatedYaw, this.sitBlend);
      this.camera.rotation.x = THREE.MathUtils.lerp(this.pitch, targetSeatedPitch, this.sitBlend);
      if (this.playerAvatar) this.playerAvatar.group.visible = false;
      this.handsGroup.visible = this.mode === 'play';
    } else if (editingCameraActive || this.editCameraBlend > 0.05) {
      this.editDist = THREE.MathUtils.damp(this.editDist, this.editTargetDist, 9, dt);
      const horiz = Math.cos(this.editPitch) * this.editDist;
      const ex = THREE.MathUtils.clamp(this.editTarget.x + Math.sin(this.editYaw) * horiz, -5.25, 5.25);
      const ez = THREE.MathUtils.clamp(this.editTarget.z + Math.cos(this.editYaw) * horiz, -3.75, 6.65);
      const ey = THREE.MathUtils.clamp(this.editTarget.y + Math.sin(this.editPitch) * this.editDist, 0.85, 2.98);
      this.camera.position.lerp(new THREE.Vector3(ex, ey, ez), Math.min(1, this.editCameraBlend + 0.15));
      this.camera.lookAt(this.editTarget);
      this.handsGroup.visible = false;
      if (this.playerAvatar) {
        this.playerAvatar.group.visible = this.mode === 'play';
        this.playerAvatar.group.position.set(this.playerPos.x, this.playerPos.y - groundEyeY, this.playerPos.z);
        this.playerAvatar.group.rotation.y = this.yaw + Math.PI;
        this.playerAvatar.animate(this.elapsed, dt);
      }
      if (this.selectionHighlightGroup.children.length > 0) {
        this.selectionHighlightGroup.children.forEach((ch) => (ch as THREE.BoxHelper).update?.());
      }
    } else if (this.cameraMode === 'tpp' && this.playerAvatar) {
      const dist = 2.45;
      const cx = this.playerPos.x + Math.sin(this.yaw) * dist;
      const cz = this.playerPos.z + Math.cos(this.yaw) * dist;
      this.camera.position.set(
        this.zone === 'apartment' ? THREE.MathUtils.clamp(cx, -5.0, 5.0) : cx,
        this.playerPos.y + 0.55,
        this.zone === 'apartment' ? THREE.MathUtils.clamp(cz, -3.5, 6.2) : cz,
      );
      this.camera.lookAt(this.playerPos.x, this.playerPos.y - 0.35, this.playerPos.z);
      this.handsGroup.visible = false;
      this.playerAvatar.group.visible = this.mode === 'play';
      const avatarGroundOffset = this.playerPos.y - groundEyeY;
      this.playerAvatar.group.position.set(this.playerPos.x, (this.isSwimming ? -0.55 : this.zone === 'city' ? 0.16 : 0) + avatarGroundOffset, this.playerPos.z);
      this.playerAvatar.group.rotation.y = this.yaw + Math.PI;
      this.playerAvatar.animate(this.elapsed, dt);
    } else if (this.cameraMode === 'free' && this.zone === 'apartment') {
      const radius = 2.65;
      const angle = this.yaw * 0.65 + this.elapsed * 0.16;
      const fx = THREE.MathUtils.clamp(this.playerPos.x + Math.sin(angle) * radius, -4.85, 4.85);
      const fz = THREE.MathUtils.clamp(this.playerPos.z + Math.cos(angle) * radius, -3.15, 5.95);
      this.camera.position.set(fx, 2.08, fz);
      this.camera.lookAt(this.playerPos.x, 1.05, this.playerPos.z);
      this.handsGroup.visible = false;
      if (this.playerAvatar) {
        this.playerAvatar.group.visible = this.mode === 'play';
        this.playerAvatar.group.position.set(this.playerPos.x, this.playerPos.y - groundEyeY, this.playerPos.z);
        this.playerAvatar.group.rotation.y = this.yaw + Math.PI;
        this.playerAvatar.animate(this.elapsed, dt);
      }
    } else {
      const bob = this.isSwimming ? Math.sin(this.elapsed * 3.5) * 0.035 : Math.sin(this.walkDistance * 2.2) * 0.045;
      const sway = Math.cos(this.walkDistance * 1.1) * 0.02;
      this.camera.position.set(this.playerPos.x + sway, this.playerPos.y + bob, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      if (this.playerAvatar) this.playerAvatar.group.visible = false;
      this.handsGroup.visible = this.mode === 'play';
    }

    // Animate detailed 3D kitchen, bathroom, water cooler, and spinning PC fans/glass panels
    if (this.zone === 'apartment') {
      this.kitchenBuilt?.animate(dt, this.elapsed);
      this.bathroomBuilt?.animate(dt, this.elapsed);
      this.waterCoolerBuilt?.animate(dt, this.elapsed);
      Object.values(this.dynamicSlots).forEach((entry) => {
        entry?.built?.animate?.(dt, this.elapsed);
      });
    }

    // Animate visible First-Person Hands (including carrying / swimming / typing poses)
    if (this.sitBlend > 0.25) {
      const tapL = Math.sin(this.elapsed * 14) * 0.012;
      const tapR = Math.cos(this.elapsed * 12) * 0.012;
      this.leftHandGroup.position.set(-0.22, -0.22 + tapL, -0.44);
      this.leftHandGroup.rotation.set(0.28, 0.14, 0);
      this.rightHandGroup.position.set(0.24 + Math.sin(this.elapsed * 1.6) * 0.03, -0.22 + tapR, -0.42);
      this.rightHandGroup.rotation.set(0.25, -0.1, 0);
    } else if (this.carryingPlacedId) {
      this.leftHandGroup.position.set(-0.26, -0.24, -0.56);
      this.leftHandGroup.rotation.set(0.42, 0.12, 0.15);
      this.rightHandGroup.position.set(0.26, -0.24, -0.56);
      this.rightHandGroup.rotation.set(0.42, -0.12, -0.15);
    } else if (this.isSwimming) {
      const swL = Math.sin(this.elapsed * 5) * 0.14;
      const swR = -Math.sin(this.elapsed * 5) * 0.14;
      this.leftHandGroup.position.set(-0.32, -0.28 + swL, -0.58 - Math.cos(this.elapsed * 5) * 0.08);
      this.leftHandGroup.rotation.set(0.3, 0.2, 0.1);
      this.rightHandGroup.position.set(0.32, -0.28 + swR, -0.58 + Math.cos(this.elapsed * 5) * 0.08);
      this.rightHandGroup.rotation.set(0.3, -0.2, -0.1);
    } else {
      const handBob = Math.sin(this.walkDistance * 2.2) * 0.022;
      this.leftHandGroup.position.set(-0.34, -0.39 + handBob, -0.46);
      this.leftHandGroup.rotation.set(0.18, 0.24, 0.08);
      this.rightHandGroup.position.set(0.34, -0.39 - handBob, -0.46);
      this.rightHandGroup.rotation.set(0.18, -0.24, -0.08);
    }

    // Smoothly animate articulated front door hinge & sliding desk drawer
    this.aptDoorAngle = THREE.MathUtils.damp(this.aptDoorAngle, this.aptDoorOpen ? 1.28 : 0, 6.5, dt);
    this.aptDoorPivot.rotation.y = this.aptDoorAngle;
    this.deskDrawerZ = THREE.MathUtils.damp(this.deskDrawerZ, this.deskDrawerOpen ? 0.34 : 0, 8.5, dt);
    this.deskDrawerGroup.position.z = this.deskDrawerZ;

    // Animate city traffic (honors red traffic light stop line at crosswalk), pedestrians & rain
    if (this.zone === 'city') {
      const sigPhase = this.elapsed % 14;
      const isGreen = sigPhase < 6;
      const isYellow = sigPhase >= 6 && sigPhase < 8;
      const isRed = sigPhase >= 8;

      for (const car of this.cars) {
        // Real traffic-light braking before crosswalk (z = -4)
        const distToLine = car.dir === 1 ? -6.9 - car.z : car.z - -1.1;
        const shouldStop = (isRed || isYellow) && distToLine > 0 && distToLine < 4.5;
        if (!shouldStop) {
          car.z += car.speed * car.dir * dt;
          if (car.z > 46) car.z = -46;
          if (car.z < -46) car.z = 46;
        }
        car.group.position.z = car.z;
      }
      for (const ped of this.pedestrians) {
        ped.group.position.z += ped.speed * ped.dir * dt;
        if (ped.group.position.z > 30) {
          ped.dir = -1;
          ped.group.rotation.y = Math.PI;
        }
        if (ped.group.position.z < -30) {
          ped.dir = 1;
          ped.group.rotation.y = 0;
        }
        ped.group.position.y = 0.16 + Math.abs(Math.sin(this.elapsed * 6 + ped.phase)) * 0.04;
      }
      // Animate NEW cartoon-style outdoor NPCs with frustum & distance culling
      const useFrustum = this.settings.frustumCulling !== false;
      const useLod = this.settings.lodEnabled !== false;
      const maxDist = this.settings.lowMemoryMode ? 34 : (this.settings.viewDistance ?? 140) * 0.55;
      if (useFrustum) {
        _projMat.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
        _frustum.setFromProjectionMatrix(_projMat);
      }
      const hour = (this.minuteOfDay % 1440) / 60;
      const isNightRoutine = hour >= 21 || hour < 6.5;
      let culled = 0;
      this.extraNpcs.forEach((npc, idx) => {
        // Day/night routine: fewer pedestrians outside late at night
        if (isNightRoutine && idx % 2 === 1) {
          npc.refs.group.visible = false;
          culled++;
          return;
        }
        npc.refs.group.position.z += npc.speed * npc.dir * dt;
        if (npc.refs.group.position.z > 32) { npc.dir = -1; npc.refs.group.rotation.y = Math.PI; }
        if (npc.refs.group.position.z < -32) { npc.dir = 1; npc.refs.group.rotation.y = 0; }
        const dist = npc.refs.group.position.distanceTo(this.camera.position);
        let vis = dist <= maxDist;
        if (vis && useFrustum) {
          _sphere.set(npc.refs.group.position, 1.8);
          vis = _frustum.intersectsSphere(_sphere);
        }
        npc.refs.group.visible = vis;
        if (!vis) {
          culled++;
        } else if (!useLod || dist < 24) {
          animateStylizedCharacter(npc.refs, this.elapsed + npc.phase, npc.speed, 'happy', false);
        }
      });
      this.culledCount = culled;
      if (this.weather === 'rain') {
        for (let i = 0; i < this.rainCount; i++) {
          let ry = this.rainPositions[i * 3 + 1] - 18 * dt;
          if (ry < 0) ry = 18;
          this.rainPositions[i * 3 + 1] = ry;
          _dummy.position.set(this.rainPositions[i * 3], ry, this.rainPositions[i * 3 + 2]);
          _dummy.updateMatrix();
          this.rainMesh.setMatrixAt(i, _dummy.matrix);
        }
        this.rainMesh.instanceMatrix.needsUpdate = true;
      }
      for (const cloud of this.cityClouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x > 52) cloud.x = -52;
        cloud.group.position.x = cloud.x;
      }
      this.trafficLightMats.forEach((tl) => {
        tl.green.emissiveIntensity = isGreen ? 2.4 : 0.12;
        tl.yellow.emissiveIntensity = isYellow ? 2.4 : 0.12;
        tl.red.emissiveIntensity = isRed ? 2.4 : 0.12;
      });
    } else {
      this.culledCount = 0;
      for (const car of this.windowCars) {
        car.x += car.speed * car.dir * dt;
        if (car.x > 16) car.x = -16;
        if (car.x < -16) car.x = 16;
        car.group.position.x = car.x;
      }
      for (const cloud of this.windowClouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x > 14) cloud.x = -14;
        cloud.group.position.x = cloud.x;
      }
      const pulse = 0.6 + Math.pow(Math.max(0, Math.sin(this.elapsed * 2.2)), 4) * 2.4;
      this.windowBeacons.forEach((m, idx) => {
        m.emissiveIntensity = idx % 2 === 0 ? pulse : 3.0 - pulse * 0.7;
      });
      if (this.windowRainGroup.visible) {
        for (const drop of this.windowRainDrops) {
          drop.position.y -= 3.6 * dt;
          if (drop.position.y < 0.96) drop.position.y = 2.52;
        }
      }
    }

    // Animate optional AI Girlfriend companion smoothly beside the player
    if (this.companionRefs && this.companionState?.enabled && this.mode === 'play') {
      this.companionRefs.group.visible = true;
      const targetX = this.playerPos.x + Math.cos(this.yaw) * 1.15 - Math.sin(this.yaw) * 0.55;
      const targetZ = this.playerPos.z - Math.sin(this.yaw) * 1.15 - Math.cos(this.yaw) * 0.55;
      const clampedX = this.zone === 'apartment' ? THREE.MathUtils.clamp(targetX, -4.8, 4.8) : targetX;
      const clampedZ = this.zone === 'apartment' ? THREE.MathUtils.clamp(targetZ, -3.2, 6.2) : targetZ;
      const gPos = this.companionRefs.group.position;
      const prevDist = Math.hypot(clampedX - gPos.x, clampedZ - gPos.z);
      if (this.companionState.followPlayer && prevDist > 0.28) {
        gPos.x = THREE.MathUtils.damp(gPos.x, clampedX, 2.8, dt);
        gPos.z = THREE.MathUtils.damp(gPos.z, clampedZ, 2.8, dt);
      }
      gPos.y = this.zone === 'city' ? 0.16 : 0;
      const lookYaw = Math.atan2(this.playerPos.x - gPos.x, this.playerPos.z - gPos.z);
      this.companionRefs.group.rotation.y = THREE.MathUtils.damp(this.companionRefs.group.rotation.y, lookYaw, 4, dt);
      animateStylizedCharacter(
        this.companionRefs,
        this.elapsed,
        prevDist > 0.45 ? 1.8 : 0,
        this.companionState.emotion,
        performance.now() < this.companionSpeakingUntil,
      );
    }

    // Lightweight FPS tracker for Device & Hardware app
    this.fpsSamples += 1;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.8) {
      this.lastFps = Math.max(1, Math.round(this.fpsSamples / this.fpsTimer));
      this.fpsSamples = 0;
      this.fpsTimer = 0;
    }

    // Context interactable proximity check + multi-option nearby actions
    if (!this.seatedAtPc) {
      let best: InteractableDef | null = null;
      let bestDist = Infinity;
      const actions: InteractableHint[] = [];
      const addOpt = (opt: InteractableHint) => {
        if (!actions.some((a) => a.action === opt.action)) {
          actions.push({
            id: opt.id,
            label: opt.label,
            labelAr: opt.labelAr,
            action: opt.action,
            ...(opt.npcMeta ? { npcMeta: opt.npcMeta } : {}),
          });
        }
      };

      if (this.zone === 'city' && this.isSwimming) {
        best = {
          id: 'int_swim_pool',
          label: 'Swim Laps (+Health/Mood)',
          labelAr: 'السباحة (+صحة وسعادة)',
          action: 'swim_pool',
          pos: new THREE.Vector3(-14, 1, 25),
          radius: 10,
          zone: 'city',
        };
        addOpt(best);
        addOpt({
          id: 'int_exit_pool',
          label: 'Exit Pool',
          labelAr: 'الخروج من المسبح',
          action: 'exit_pool',
        });
      } else {
        for (const def of this.interactables) {
          if (def.zone !== this.zone) continue;
          const d = Math.hypot(def.pos.x - this.playerPos.x, def.pos.z - this.playerPos.z);
          if (d < def.radius) {
            if (def.action === 'pool') {
              const enterOpt: InteractableDef = {
                id: 'int_enter_pool',
                label: 'Enter Pool',
                labelAr: 'دخول المسبح',
                action: 'enter_pool',
                pos: def.pos,
                radius: def.radius,
                zone: def.zone,
              };
              addOpt(enterOpt);
              if (d < bestDist) {
                bestDist = d;
                best = enterOpt;
              }
            } else {
              addOpt(def);
              if (d < bestDist) {
                bestDist = d;
                best = def;
              }
            }
          }
        }

        // Expand multi-option contextual actions for Kitchen, Bathroom & Bedroom
        if (this.zone === 'apartment') {
          if (actions.some((a) => a.action === 'fridge' || a.action === 'faucet' || a.action === 'water_fill')) {
            addOpt({ id: 'int_prepare_food', label: 'Prepare Hot Meal', labelAr: 'تحضير وجبة ساخنة', action: 'prepare_food' });
            addOpt({ id: 'int_eat_food', label: 'Eat Quick Snack', labelAr: 'أكل وجبة خفيفة', action: 'eat_food' });
          }
          if (actions.some((a) => a.action === 'shower' || a.action === 'toilet')) {
            addOpt({ id: 'int_wash_hands', label: 'Wash Hands (+Hygiene)', labelAr: 'غسل اليدين (+نظافة)', action: 'wash_hands' });
          }
          if (actions.some((a) => a.action === 'bed')) {
            addOpt({ id: 'int_sit_bed', label: 'Sit & Relax (+Mood)', labelAr: 'الجلوس على السرير (+سعادة)', action: 'sit_bed' });
          }
          if (this.hasArrivedDelivery) {
            const boxDist = Math.hypot(-0.2 - this.playerPos.x, 5.75 - this.playerPos.z);
            if (boxDist < 2.2) {
              const delDef: InteractableDef = {
                id: 'int_delivery',
                label: this.deliveryOpen ? 'Collect Delivered Item' : 'Open Amazon Delivery Box',
                labelAr: this.deliveryOpen ? 'استلام الطلب من الصندوق' : 'فتح صندوق طلب أمازون',
                action: 'delivery',
                pos: new THREE.Vector3(-0.2, 0.4, 5.75),
                radius: 2.2,
                zone: 'apartment',
              };
              best = delDef;
              actions.unshift(delDef);
            }
          }
        }
        // Interactive street NPC proximity talk option
        if (this.zone === 'city') {
          let closestNpc: (typeof this.extraNpcs)[number] | null = null;
          let closestNpcDist = 2.85;
          for (const npc of this.extraNpcs) {
            if (!npc.refs.group.visible) continue;
            const d = Math.hypot(npc.refs.group.position.x - this.playerPos.x, npc.refs.group.position.z - this.playerPos.z);
            if (d < closestNpcDist) {
              closestNpcDist = d;
              closestNpc = npc;
            }
          }
          if (closestNpc) {
            const npcOpt: InteractableDef = {
              id: `int_npc_${closestNpc.name}`,
              label: `Talk to ${closestNpc.name} (${closestNpc.role})`,
              labelAr: `تحدث مع ${closestNpc.name}`,
              action: 'npc_talk',
              npcMeta: { name: closestNpc.name, role: closestNpc.role, color: closestNpc.color },
              pos: closestNpc.refs.group.position.clone(),
              radius: 2.85,
              zone: 'city',
            };
            addOpt(npcOpt);
            if (closestNpcDist < bestDist) {
              bestDist = closestNpcDist;
              best = npcOpt;
            }
          }
        }
      }

      this.currentHint = best;
      const nextId = best?.id ?? '';
      if (nextId !== this.lastHintId) {
        this.lastHintId = nextId;
        this.onHintChange?.(best);
      }
      this.nearbyActions = actions;
      const sig = actions.map((a) => a.action).join('|');
      if (sig !== this.lastActionsSig) {
        this.lastActionsSig = sig;
        this.onNearbyActionsChange?.(actions);
      }
    } else if (this.lastHintId !== '' || this.lastActionsSig !== '') {
      this.lastHintId = '';
      this.lastActionsSig = '';
      this.currentHint = null;
      this.nearbyActions = [];
      this.onHintChange?.(null);
      this.onNearbyActionsChange?.([]);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('dblclick', this.onDoubleClick);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.transformControls?.dispose();
    this.kitchenBuilt?.dispose();
    this.bathroomBuilt?.dispose();
    this.waterCoolerBuilt?.dispose();
    Object.values(this.dynamicSlots).forEach((entry) => entry?.built?.dispose());
    for (const entry of this.placedEntries.values()) entry.built.dispose();
    this.placedEntries.clear();
    this.playerAvatar?.dispose();
    this.renderer.dispose();
  }
}
