import * as THREE from 'three';
import {
  ARENA_WEAPON_LIST,
  getWeaponData,
  getCumulativeWallPoints,
} from '../utils/sprayPatterns.js';
import {
  FPS_POSES,
  inferModelKey,
  loadNormalizedWeapon,
  loadNormalizedWeaponFromFile,
} from '../utils/weaponModelLoader.js';
import {
  loadDust2Map,
  setupDust2Lighting,
  computeDust2RangeLayout,
} from '../utils/dust2MapLoader.js';
import {
  CROSSHAIR_COLOR_PRESETS,
  drawCrosshairOnCanvas,
  rgbToHex,
  hexToRgb,
} from '../utils/crosshairCanvas.js';
import { CS2_MAP_BACKDROPS, DEFAULT_FALLBACK_BACKDROP } from '../utils/mapBackdrops.js';
import { loadState, saveState } from '../utils/storage.js';
import { attachGlbDropHandler, notify } from './clientBridge.js';
import { mountProDatabase } from './proDatabaseWidget.js';
import { TacticalArenaAudio } from '../utils/arenaAudioEngine.js';

const RECOIL_RAD_SCALE = 0.00055;
const MAX_DECALS = 120;
const SHELL_POOL_SIZE = 48;
const SHELL_GRAVITY = 15.24;

// Pooled 3D brass shell casing ejection with floor bounce & audio callback (MIT physics pattern)
class PooledBrassShells {
  constructor(scene, onBounce) {
    this.onBounce = onBounce;
    this.slots = [];
    this.nextSlot = 0;
    this._dummy = new THREE.Object3D();
    this._zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

    const geom = new THREE.CylinderGeometry(0.0046, 0.0052, 0.022, 7);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xd9ab4c,
      metalness: 0.88,
      roughness: 0.24,
    });
    this.mesh = new THREE.InstancedMesh(geom, mat, SHELL_POOL_SIZE);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < SHELL_POOL_SIZE; i++) {
      this.slots.push({
        active: false,
        life: 0,
        bounced: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        angVel: new THREE.Vector3(),
        floorY: 0,
        leftHanded: false,
      });
      this.mesh.setMatrixAt(i, this._zeroMat);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    scene.add(this.mesh);
  }

  eject(camera, floorY, leftHanded = false, isRifle = true) {
    const s = this.slots[this.nextSlot];
    this.nextSlot = (this.nextSlot + 1) % SHELL_POOL_SIZE;

    const handSign = leftHanded ? -1 : 1;
    const right = new THREE.Vector3(1, 0, 0).applyEuler(camera.rotation);
    const up = new THREE.Vector3(0, 1, 0).applyEuler(camera.rotation);
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);

    s.active = true;
    s.life = 4.5;
    s.bounced = false;
    s.floorY = floorY + 0.012;
    s.leftHanded = leftHanded;

    s.pos
      .copy(camera.position)
      .addScaledVector(right, 0.2 * handSign)
      .addScaledVector(up, -0.1)
      .addScaledVector(fwd, 0.32);

    const ejectSpeed = (isRifle ? 2.1 : 1.55) + Math.random() * 0.7;
    s.vel
      .copy(right)
      .multiplyScalar(ejectSpeed * handSign)
      .addScaledVector(up, 1.15 + Math.random() * 0.45)
      .addScaledVector(fwd, 0.2 + (Math.random() - 0.5) * 0.4);

    s.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    s.angVel.set(
      (Math.random() - 0.5) * 28,
      (Math.random() - 0.5) * 28,
      (Math.random() - 0.5) * 28,
    );
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < SHELL_POOL_SIZE; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      dirty = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this.mesh.setMatrixAt(i, this._zeroMat);
        continue;
      }

      if (s.pos.y > s.floorY || s.vel.y > 0) {
        s.vel.y -= SHELL_GRAVITY * dt;
        s.pos.addScaledVector(s.vel, dt);
        s.rot.x += s.angVel.x * dt;
        s.rot.y += s.angVel.y * dt;
        s.rot.z += s.angVel.z * dt;

        if (s.pos.y <= s.floorY) {
          s.pos.y = s.floorY;
          if (!s.bounced) {
            s.bounced = true;
            this.onBounce?.(s.leftHanded);
          }
          if (Math.abs(s.vel.y) > 0.35) {
            s.vel.y = -s.vel.y * 0.38;
            s.vel.x *= 0.65;
            s.vel.z *= 0.65;
            s.angVel.multiplyScalar(0.55);
          } else {
            s.vel.set(0, 0, 0);
            s.angVel.set(0, 0, 0);
            s.rot.x = Math.PI / 2;
          }
        }
      }

      this._dummy.position.copy(s.pos);
      this._dummy.rotation.copy(s.rot);
      this._dummy.scale.setScalar(s.life < 0.5 ? s.life / 0.5 : 1);
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function drawAwpScopeOverlay(ctx, w, h, zoomLevel, swayX = 0, swayY = 0) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2 + swayX * 140;
  const cy = h / 2 + swayY * 140;
  const radius = Math.min(w, h) * (zoomLevel === 2 ? 0.44 : 0.41);

  // Subtle lens tint inside optic
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 18, 0.08)';
  ctx.fillRect(0, 0, w, h);

  // Authentic matte black CS2 scope mask outside circular aperture
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
  ctx.fillStyle = '#040406';
  ctx.fill('evenodd');

  // Optical edge falloff ring
  const edgeGrad = ctx.createRadialGradient(cx, cy, radius * 0.84, cx, cy, radius);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(0.75, 'rgba(0,0,0,0.28)');
  edgeGrad.addColorStop(1, 'rgba(0,0,0,0.96)');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = edgeGrad;
  ctx.fill();

  // Razor-thin authentic CS2 sniper crosshairs + range ticks
  ctx.strokeStyle = 'rgba(8, 8, 10, 0.92)';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(cx - radius, cy);
  ctx.lineTo(cx + radius, cy);
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx, cy + radius);
  ctx.stroke();

  // Subtle mil-dot stadia marks
  ctx.lineWidth = 1.1;
  const step = radius * 0.14;
  for (let i = 1; i <= 4; i++) {
    const tick = i === 2 ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(cx - tick, cy + i * step);
    ctx.lineTo(cx + tick, cy + i * step);
    ctx.moveTo(cx - tick, cy - i * step);
    ctx.lineTo(cx + tick, cy - i * step);
    ctx.moveTo(cx + i * step, cy - tick);
    ctx.lineTo(cx + i * step, cy + tick);
    ctx.moveTo(cx - i * step, cy - tick);
    ctx.lineTo(cx - i * step, cy + tick);
    ctx.stroke();
  }

  // Zoom level corner readout cleanly inside bright optic
  ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(zoomLevel === 2 ? 'AWP 2×' : 'AWP 1×', cx + radius * 0.36, cy + radius * 0.56);
  ctx.restore();
}

function createTargetTexture(type = 'silhouette') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 1024);

  if (type === 'silhouette') {
    // Authentic matte CS2 tactical shooting-range paper target
    ctx.fillStyle = 'rgba(20, 22, 27, 0.88)';
    ctx.strokeStyle = 'rgba(161, 161, 170, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(140, 64, 744, 896, 20);
    ctx.fill();
    ctx.stroke();

    // Subtle range calibration grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 2;
    for (let g = 200; g <= 840; g += 80) {
      ctx.beginPath();
      ctx.moveTo(g, 80);
      ctx.lineTo(g, 944);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(156, g);
      ctx.lineTo(868, g);
      ctx.stroke();
    }

    // Tactical CT/Bot torso silhouette (clean muted slate, zero neon arcade glow)
    ctx.fillStyle = '#323640';
    ctx.strokeStyle = 'rgba(212, 212, 216, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(310, 920);
    ctx.lineTo(328, 520);
    ctx.quadraticCurveTo(335, 360, 415, 345);
    ctx.lineTo(609, 345);
    ctx.quadraticCurveTo(689, 360, 696, 520);
    ctx.lineTo(714, 920);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle torso & center-mass scoring zones
    ctx.strokeStyle = 'rgba(228, 228, 231, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(512, 540, 110, 145, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Neck + Headshot paper zone (centered at cy=224 -> +0.605m on 2.15m board)
    ctx.fillStyle = '#3b3f49';
    ctx.fillRect(472, 285, 80, 70);

    ctx.fillStyle = '#3f4450';
    ctx.strokeStyle = 'rgba(244, 244, 245, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(512, 224, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle inner A-zone paper aim dot
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(512, 224, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Minimal range alignment ticks
    ctx.strokeStyle = 'rgba(161, 161, 170, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(512, 110);
    ctx.lineTo(512, 142);
    ctx.moveTo(512, 860);
    ctx.lineTo(512, 910);
    ctx.moveTo(190, 224);
    ctx.lineTo(250, 224);
    ctx.moveTo(774, 224);
    ctx.lineTo(834, 224);
    ctx.stroke();
  } else {
    // Classic IPSC / precision paper calibration rings
    ctx.fillStyle = 'rgba(24, 24, 27, 0.88)';
    ctx.beginPath();
    ctx.arc(512, 512, 460, 0, Math.PI * 2);
    ctx.fill();

    const rings = [
      { r: 440, stroke: 'rgba(212, 212, 216, 0.45)', fill: 'rgba(39, 39, 42, 0.45)', lw: 4 },
      { r: 300, stroke: 'rgba(228, 228, 231, 0.48)', fill: 'rgba(24, 24, 27, 0.35)', lw: 3 },
      { r: 160, stroke: 'rgba(244, 244, 245, 0.65)', fill: 'rgba(39, 39, 42, 0.5)', lw: 4 },
      { r: 54, stroke: 'rgba(245, 158, 11, 0.8)', fill: 'rgba(180, 83, 9, 0.25)', lw: 4 },
    ];
    rings.forEach((ring) => {
      ctx.beginPath();
      ctx.arc(512, 512, ring.r, 0, Math.PI * 2);
      ctx.fillStyle = ring.fill;
      ctx.fill();
      ctx.lineWidth = ring.lw;
      ctx.strokeStyle = ring.stroke;
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(512, 56);
    ctx.lineTo(512, 968);
    ctx.moveTo(56, 512);
    ctx.lineTo(968, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBulletDecalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 54);
  grad.addColorStop(0, 'rgba(5, 5, 6, 0.99)');
  grad.addColorStop(0.26, 'rgba(22, 18, 16, 0.94)');
  grad.addColorStop(0.54, 'rgba(92, 78, 64, 0.5)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMuzzleStarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const cx = 128;
  const cy = 128;

  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110);
  glow.addColorStop(0, 'rgba(255, 255, 240, 1)');
  glow.addColorStop(0.25, 'rgba(253, 224, 71, 0.92)');
  glow.addColorStop(0.55, 'rgba(249, 115, 22, 0.45)');
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255, 250, 210, 0.92)';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(116, 0);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function mountSprayArenaPage() {
  const sectionEl = document.getElementById('arena-section');
  const stageEl = document.getElementById('arena-stage');
  const glCanvas = document.getElementById('arena-webgl');
  const fallbackImg = document.getElementById('arena-fallback-bg');
  const hudCanvas = document.getElementById('arena-crosshair');
  if (!stageEl || !glCanvas || !hudCanvas) return;

  let v2Ui = {
    sfxOn: 'Audio On',
    sfxOff: 'Muted',
    fpsModeBtn: 'FPS Mode',
    fpsActiveBtn: 'FPS Active (ESC)',
    fpsLockedHud: 'FPS LOCKED · WASD MOVE · CTRL CROUCH · ESC EXIT',
    virtualFpsHud: 'VIRTUAL FPS · WASD MOVE · CTRL CROUCH · ESC EXIT',
    reloadingHud: 'RELOADING…',
    tipIdle: 'Hold LMB to spray at least 5 bullets — track the moving amber ghost dot.',
    tipHigh: 'Bullets landing high — pull down faster on shots 2–8.',
    tipLow: 'Over-pulling downward — ease your vertical pull slightly.',
    tipGreat: 'Tight pro-level grouping — lock in that muscle memory!',
    tipMid: 'Solid control — smooth out the horizontal pull after bullet 8.',
    sprayWord: 'Spray',
  };
  try {
    if (sectionEl?.dataset.v2Ui) {
      v2Ui = { ...v2Ui, ...JSON.parse(sectionEl.dataset.v2Ui) };
    }
  } catch {
    // Keep defaults
  }

  const state = loadState();
  const persist = () => saveState(state);

  const weaponSelectEl = document.getElementById('arena-weapon');
  const backdropSelectEl = document.getElementById('arena-backdrop-select');
  const rangeBtns = document.querySelectorAll('[data-arena-range]');
  const modeBtns = document.querySelectorAll('[data-arena-mode]');
  const targetBtns = document.querySelectorAll('[data-arena-target]');
  const ghostToggleEl = document.getElementById('arena-ghost-toggle');
  const slowmoToggleEl = document.getElementById('arena-slowmo-toggle');
  const infAmmoToggleEl = document.getElementById('arena-infammo-toggle');
  const noSpreadToggleEl = document.getElementById('arena-nospread-toggle');
  const strafeToggleEl = document.getElementById('arena-strafe-toggle');
  const sensInputEl = document.getElementById('arena-sens-input');
  const volSliderEl = document.getElementById('arena-vol-slider');
  const volValEl = document.getElementById('arena-vol-val');
  const switchHandsBtnEl = document.getElementById('btn-switch-hands');
  const inspectBtnEl = document.getElementById('btn-inspect-weapon');
  const recenterBtnEl = document.getElementById('btn-recenter-aim');
  const clearBtnEl = document.getElementById('btn-clear-decals');
  const resetStatsBtnEl = document.getElementById('btn-reset-stats');
  const pointerLockBtnEl = document.getElementById('btn-pointer-lock');
  const soundToggleEl = document.getElementById('btn-sound-toggle');

  const statShotsEl = document.getElementById('stat-shots');
  const statHitsEl = document.getElementById('stat-hits');
  const statHsEl = document.getElementById('stat-hs');
  const statAccuracyEl = document.getElementById('stat-accuracy');
  const magCounterEl = document.getElementById('arena-mag-counter');
  const weaponBadgeEl = document.getElementById('arena-weapon-badge');
  const mapBadgeEl = document.getElementById('arena-map-badge');
  const fpsStatusBadgeEl = document.getElementById('arena-fps-status');
  const telemetryHudEl = document.getElementById('arena-telemetry-hud');
  const burstReportEl = document.getElementById('arena-burst-report');

  // Live 2D Spray Telemetry DOM
  const sprayGraphCanvas = document.getElementById('arena-spray-graph');
  const sprayGraphCtx = sprayGraphCanvas ? sprayGraphCanvas.getContext('2d') : null;
  const telemetryWeaponEl = document.getElementById('arena-telemetry-weapon');
  const metricScoreEl = document.getElementById('arena-metric-score');
  const metricFirst10El = document.getElementById('arena-metric-first10');
  const metricDriftEl = document.getElementById('arena-metric-drift');
  const metricBestEl = document.getElementById('arena-metric-best');
  const coachTipEl = document.getElementById('arena-coach-tip');

  if (sensInputEl) {
    sensInputEl.value = String(Number(state.autoexecOpts.sensitivity ?? 1.85).toFixed(2));
  }

  if (weaponSelectEl) {
    weaponSelectEl.innerHTML = ARENA_WEAPON_LIST.map((id) => {
      const w = getWeaponData(id);
      return `<option value="${w.id}">${w.name} (${w.category}) — $${w.price}</option>`;
    }).join('');
    weaponSelectEl.value = state.arena.weaponId || 'ak47';
  }
  if (backdropSelectEl) {
    backdropSelectEl.value = state.arena.backdropId || '3d-dust2';
  }

  // Dual-Pass Source 2 Renderer (World Scene + Depth-Isolated Viewmodel Scene)
  let renderer = null;
  let webglAvailable = false;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.autoClear = false;
    webglAvailable = true;
  } catch {
    glCanvas.classList.add('hidden');
  }

  const worldScene = new THREE.Scene();
  const { maxAniso, envTexture } = setupDust2Lighting(worldScene, renderer);

  // Authentic CS2 Vertical World FOV (~73.7° vertical = 106.26° 16:9 horizontal)
  const worldCamera = new THREE.PerspectiveCamera(74, 16 / 9, 0.05, 180);
  worldCamera.rotation.order = 'YXZ';
  worldScene.add(worldCamera);

  // Isolated Depth Viewmodel Scene so guns never clip into walls and match exact viewmodel_fov
  const vmScene = new THREE.Scene();
  if (envTexture) vmScene.environment = envTexture;
  const vmHemi = new THREE.HemisphereLight(0xbcd4f5, 0x706556, 1.15);
  const vmSun = new THREE.DirectionalLight(0xfff1dc, 2.8);
  vmSun.position.set(1.5, 2.5, 1.2);
  const vmRim = new THREE.DirectionalLight(0x9bc2f2, 1.1);
  vmRim.position.set(-2.0, 1.0, -1.5);
  vmScene.add(vmHemi, vmSun, vmRim);

  const vmCamera = new THREE.PerspectiveCamera(Number(state.viewmodel.fov || 68), 16 / 9, 0.01, 10);
  vmScene.add(vmCamera);

  let mapMeshes = [];
  let has3dMap = false;
  let rangeLayout = {
    cameraPos: new THREE.Vector3(-5.85, 1.66, -7.2),
    floorY: 0,
    wallPoint: new THREE.Vector3(14.15, 1.08, -7.2),
    wallNormal: new THREE.Vector3(-1, 0, 0),
    yaw: -Math.PI / 2,
    pitch: 0,
    actualDistance: Number(state.arena.distanceMeters || 20),
  };

  function applyBackdropMode() {
    const chosen = state.arena.backdropId || '3d-dust2';
    const isScreenshot = !webglAvailable || chosen !== '3d-dust2' || !has3dMap;
    if (isScreenshot) {
      const entry = CS2_MAP_BACKDROPS.find((m) => m.id === chosen) || CS2_MAP_BACKDROPS[0];
      if (fallbackImg) {
        fallbackImg.src = entry.src || DEFAULT_FALLBACK_BACKDROP;
        fallbackImg.classList.remove('hidden');
      }
      worldScene.background = null;
      worldScene.fog = null;
      renderer?.setClearColor(0x000000, 0);
      mapMeshes.forEach((m) => {
        m.visible = false;
      });
      if (mapBadgeEl) {
        mapBadgeEl.textContent = `CS2 1080p · ${entry.label} · ${Math.round(rangeLayout.actualDistance)}m`;
      }
    } else {
      fallbackImg?.classList.add('hidden');
      worldScene.background = new THREE.Color('#c2d6ea');
      worldScene.fog = new THREE.FogExp2('#d8cdb8', 0.0075);
      mapMeshes.forEach((m) => {
        m.visible = true;
      });
      if (mapBadgeEl) {
        mapBadgeEl.textContent = `3D de_dust2 · ${Math.round(rangeLayout.actualDistance)}m`;
      }
    }
  }

  // Target Board & Bullet Impact System
  const targetTypeInit = state.arena.targetType || 'silhouette';
  let targetTex = createTargetTexture(targetTypeInit);
  const decalTex = createBulletDecalTexture();
  const muzzleTex = createMuzzleStarTexture();

  const targetWallGroup = new THREE.Group();
  worldScene.add(targetWallGroup);

  const targetMat = new THREE.MeshBasicMaterial({
    map: targetTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const targetPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), targetMat);
  targetWallGroup.add(targetPlane);

  // Sleek steel shooting-range frame around the target board so it stands crisply in 3D space
  const standMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.72,
    roughness: 0.36,
  });
  const standAccentMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const standLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.26, 0.06), standMat);
  standLeft.position.set(-1.11, 0, -0.04);
  const standRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.26, 0.06), standMat);
  standRight.position.set(1.11, 0, -0.04);
  const standTop = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.06, 0.08), standMat);
  standTop.position.set(0, 1.12, -0.04);
  const standTopGlow = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.025, 0.02), standAccentMat);
  standTopGlow.position.set(0, 1.12, 0.01);
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.08, 0.36), standMat);
  standBase.position.set(0, -1.09, -0.04);
  targetWallGroup.add(standLeft, standRight, standTop, standTopGlow, standBase);

  const ghostGroup = new THREE.Group();
  ghostGroup.position.set(0, 0, 0.015);
  targetWallGroup.add(ghostGroup);

  const guideDotMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.04, 0.065, 28),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.95, side: THREE.DoubleSide }),
  );
  guideDotMesh.position.set(0, 0, 0.025);
  ghostGroup.add(guideDotMesh);

  let ghostPathLine = null;
  function getTargetAimOffsetY() {
    // Silhouette head center (cy=224/1024 on 2.15m board) sits at +0.605m above board center
    return (state.arena.targetType || 'silhouette') === 'silhouette' ? 0.605 : 0;
  }

  function rebuildGhostPattern() {
    if (ghostPathLine) {
      ghostGroup.remove(ghostPathLine);
      ghostPathLine.geometry.dispose();
      ghostPathLine.material.dispose();
      ghostPathLine = null;
    }

    const wId = state.arena.weaponId || 'ak47';
    const dist = rangeLayout.actualDistance || Number(state.arena.distanceMeters || 20);
    const pts = getCumulativeWallPoints(wId, 1);
    const isControl = state.arena.mode === 'control';
    const yBase = getTargetAimOffsetY();

    const vertices = pts.map((pt) => {
      const sign = isControl ? -1 : 1;
      const dxRad = sign * pt.cumX * RECOIL_RAD_SCALE;
      const dyRad = sign * pt.cumY * RECOIL_RAD_SCALE;
      return new THREE.Vector3(Math.tan(dxRad) * dist, yBase + Math.tan(dyRad) * dist, 0.016);
    });

    const geom = new THREE.BufferGeometry().setFromPoints(vertices);
    const mat = new THREE.LineBasicMaterial({
      color: isControl ? '#f59e0b' : '#38bdf8',
      transparent: true,
      opacity: 0.78,
    });
    ghostPathLine = new THREE.Line(geom, mat);
    ghostGroup.add(ghostPathLine);
    ghostGroup.visible = Boolean(state.arena.showGhostGuide);
  }

  function setTargetType(type) {
    state.arena.targetType = type;
    if (targetTex) targetTex.dispose();
    targetTex = createTargetTexture(type);
    targetMat.map = targetTex;
    targetMat.needsUpdate = true;
    applyRangePosition();
    recenterAim();
  }

  const moveOffset = new THREE.Vector3(0, 0, 0);
  const targetBasePos = new THREE.Vector3();
  const targetRightTangent = new THREE.Vector3(0, 0, 1);

  function applyRangePosition() {
    rangeLayout = computeDust2RangeLayout(mapMeshes, Number(state.arena.distanceMeters || 20));
    moveOffset.set(0, 0, 0);
    worldCamera.position.copy(rangeLayout.cameraPos);

    // Ground the target stand on Dust2 floor; raise center cleanly when in calibration rings mode
    const boardCenter = rangeLayout.wallPoint.clone();
    boardCenter.y = (rangeLayout.floorY ?? 0) + (getTargetAimOffsetY() > 0 ? 1.08 : 1.56);

    targetBasePos.copy(boardCenter).addScaledVector(rangeLayout.wallNormal, 0.02);
    targetRightTangent.set(0, 1, 0).cross(rangeLayout.wallNormal).normalize();
    targetWallGroup.position.copy(targetBasePos);
    targetWallGroup.lookAt(boardCenter.clone().addScaledVector(rangeLayout.wallNormal, 2));
    guideDotMesh.position.set(0, getTargetAimOffsetY(), 0.025);
    rebuildGhostPattern();
    applyBackdropMode();
    updateTelemetryBadge();
  }

  applyRangePosition();

  loadDust2Map(worldScene, maxAniso).then((res) => {
    mapMeshes = res.mapMeshes;
    has3dMap = !res.isFallback && res.mapMeshes.length > 0;
    applyRangePosition();
    if (stats.shots === 0 && !isFiring) {
      recenterAim();
    }
  });

  // Impact Decals (world + target-attached), Tracers, Sparks & Dust Puffs
  const decalsWorldGroup = new THREE.Group();
  worldScene.add(decalsWorldGroup);
  const targetDecalsGroup = new THREE.Group();
  targetWallGroup.add(targetDecalsGroup);
  const decalPool = [];
  const tracers = [];
  const sparks = [];

  const decalMat = new THREE.MeshBasicMaterial({
    map: decalTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const decalGeom = new THREE.PlaneGeometry(0.105, 0.105);

  function addBulletDecalWorld(worldPt, worldNormal, onTarget = false) {
    const mesh = new THREE.Mesh(decalGeom, decalMat);
    const zOff = 0.014 + (decalPool.length % 40) * 0.00025;
    if (onTarget) {
      const localPt = targetWallGroup.worldToLocal(worldPt.clone());
      mesh.position.set(localPt.x, localPt.y, zOff);
      mesh.rotateZ(Math.random() * Math.PI * 2);
      targetDecalsGroup.add(mesh);
      decalPool.push({ mesh, parent: targetDecalsGroup });
    } else {
      mesh.position.copy(worldPt).addScaledVector(worldNormal, zOff);
      mesh.lookAt(worldPt.clone().add(worldNormal));
      mesh.rotateZ(Math.random() * Math.PI * 2);
      decalsWorldGroup.add(mesh);
      decalPool.push({ mesh, parent: decalsWorldGroup });
    }
    if (decalPool.length > MAX_DECALS) {
      const oldest = decalPool.shift();
      oldest.parent.remove(oldest.mesh);
    }
  }

  function clearDecals() {
    while (decalPool.length) {
      const entry = decalPool.pop();
      entry.parent.remove(entry.mesh);
    }
  }

  function spawnTracer(endWorld) {
    const handSign = state.viewmodel.leftHanded ? -1 : 1;
    const rightVec = new THREE.Vector3(1, 0, 0).applyEuler(worldCamera.rotation);
    const upVec = new THREE.Vector3(0, 1, 0).applyEuler(worldCamera.rotation);
    const fwdVec = new THREE.Vector3(0, 0, -1).applyEuler(worldCamera.rotation);
    const startWorld = worldCamera.position
      .clone()
      .addScaledVector(rightVec, 0.14 * handSign)
      .addScaledVector(upVec, -0.11)
      .addScaledVector(fwdVec, 0.42);

    const geom = new THREE.BufferGeometry().setFromPoints([startWorld, endWorld]);
    const mat = new THREE.LineBasicMaterial({ color: '#fef3c7', transparent: true, opacity: 0.65 });
    const line = new THREE.Line(geom, mat);
    worldScene.add(line);
    tracers.push({ line, life: 0.06 });
  }

  function spawnImpactSparks(point, normal, isWoodOrConcrete = true) {
    const count = isWoodOrConcrete ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const tone = i === 0 ? '#a8a29e' : '#d6cbb8';
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.012, 0.012),
        new THREE.MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.78 }),
      );
      m.position.copy(point).addScaledVector(normal, 0.025);
      const vel = normal
        .clone()
        .multiplyScalar(1.0 + Math.random() * 1.4)
        .add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.35 + Math.random() * 1.1, (Math.random() - 0.5) * 1.5));
      worldScene.add(m);
      sparks.push({ mesh: m, vel, life: 0.17, maxLife: 0.17, grow: false });
    }
    // Volumetric concrete/paper dust puff
    const puff = new THREE.Mesh(
      new THREE.CircleGeometry(isWoodOrConcrete ? 0.085 : 0.055, 10),
      new THREE.MeshBasicMaterial({
        color: isWoodOrConcrete ? '#cfc2ad' : '#9ca3af',
        transparent: true,
        opacity: isWoodOrConcrete ? 0.34 : 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    puff.position.copy(point).addScaledVector(normal, 0.04);
    puff.lookAt(worldCamera.position);
    worldScene.add(puff);
    sparks.push({ mesh: puff, vel: normal.clone().multiplyScalar(0.28), life: 0.32, maxLife: 0.32, grow: true });
  }

  // Viewmodel Rig inside isolated vmScene
  const viewmodelRig = new THREE.Group();
  vmCamera.add(viewmodelRig);

  const weaponContainer = new THREE.Group();
  viewmodelRig.add(weaponContainer);

  // Additive 3-plane Star Muzzle Flash
  const muzzleFlashGroup = new THREE.Group();
  const flashMat = new THREE.MeshBasicMaterial({
    map: muzzleTex,
    color: '#fffbeb',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), flashMat);
    p.rotation.z = (i * Math.PI) / 3;
    p.rotation.y = i === 1 ? Math.PI / 5 : 0;
    muzzleFlashGroup.add(p);
  }
  const muzzleLight = new THREE.PointLight('#fb923c', 0, 5);
  weaponContainer.add(muzzleFlashGroup);
  weaponContainer.add(muzzleLight);

  let currentWeaponMesh = null;
  let activeModelKey = 'ak47';

  function applyViewmodelTransform() {
    const vm = state.viewmodel;
    const pose = FPS_POSES[activeModelKey] || FPS_POSES.ak47;
    const isLeft = Boolean(vm.leftHanded);
    const handSign = isLeft ? -1 : 1;

    vmCamera.fov = Math.max(54, Math.min(68, Number(vm.fov ?? 68)));
    vmCamera.updateProjectionMatrix();

    const xShift = (Number(vm.offsetX ?? 2.5) - 2.5) * 0.025;
    const yShift = -(Number(vm.offsetY ?? 0)) * 0.036;
    const zShift = (Number(vm.offsetZ ?? -1.5) + 1.5) * 0.025;

    viewmodelRig.position.set(
      (pose.pos[0] + xShift) * handSign,
      pose.pos[1] + zShift,
      pose.pos[2] + yShift,
    );
    viewmodelRig.rotation.set(pose.rot[0], pose.rot[1] * handSign, pose.rot[2] * handSign);
    viewmodelRig.scale.set(handSign, 1, 1);

    if (currentWeaponMesh) {
      currentWeaponMesh.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            m.side = isLeft ? THREE.DoubleSide : THREE.FrontSide;
          });
        }
      });
    }
  }

  function mountWeaponObject(normalizedGroup, labelText) {
    if (currentWeaponMesh) {
      weaponContainer.remove(currentWeaponMesh);
    }
    currentWeaponMesh = normalizedGroup;
    weaponContainer.add(currentWeaponMesh);
    activeModelKey = normalizedGroup.userData?.modelKey || 'ak47';

    const muzzleOffset = normalizedGroup.userData?.muzzleOffset;
    if (muzzleOffset) {
      muzzleFlashGroup.position.copy(muzzleOffset);
      muzzleLight.position.copy(muzzleOffset);
    } else {
      muzzleFlashGroup.position.set(0, 0.05, -0.45);
      muzzleLight.position.set(0, 0.05, -0.45);
    }

    if (weaponBadgeEl && labelText) {
      weaponBadgeEl.textContent = labelText;
    }
    triggerDrawAnim();
    applyViewmodelTransform();
  }

  async function equipWeapon(weaponId) {
    const data = getWeaponData(weaponId);
    activeModelKey = inferModelKey(data.modelUrl);
    if (weaponBadgeEl) {
      weaponBadgeEl.textContent = `${data.name} · $${data.price}`;
    }

    try {
      const normalized = await loadNormalizedWeapon(data.modelUrl);
      mountWeaponObject(normalized, `${data.name} · $${data.price}`);
    } catch {
      notify('error', `Could not load model: ${data.modelUrl}`);
    }

    burstPoints = [];
    resetWeaponBurst(true);
    rebuildGhostPattern();
    updateHudStats();
    renderSprayTelemetry();
  }

  attachGlbDropHandler(stageEl, async (file) => {
    const normalized = await loadNormalizedWeaponFromFile(file);
    mountWeaponObject(normalized, file.name);
    notify('success', file.name);
  });

  // Ballistic, Recoil, Scope, Shell Ejection & Telemetry State
  const audio = new TacticalArenaAudio();
  audio.preload();
  const brassShells = new PooledBrassShells(worldScene, (leftHanded) => audio.playBrassDrop(leftHanded));
  const stats = { shots: 0, hits: 0, headshots: 0 };
  const shotRaycaster = new THREE.Raycaster();
  const keysDown = new Set();

  let isFiring = false;
  let isRightOrbiting = false;
  let isPointerLocked = false;
  let virtualFpsActive = false;

  // Recoil Master Pro Modifiers
  let bulletTime = false;
  let infiniteAmmo = false;
  let noSpread = false;
  let strafingTarget = false;
  let strafePhase = 0;

  // Authentic AWP Scope & Crouch State
  let awpZoomLevel = 0; // 0 = hipfire, 1 = 1x (40deg), 2 = 2x (15deg)
  let crouchLerp = 0;
  let fovKick = 0;
  let lastFootstepSign = 1;
  let awpBoltStage1Played = false;
  let awpBoltStage2Played = false;
  let awpShellEjected = false;

  // Live 2D Spray Telemetry State
  let burstPoints = [];
  let burstOriginYaw = 0;
  let burstOriginPitch = 0;
  let bestBurstScore = 0;

  function updateTelemetryBadge() {
    if (!telemetryWeaponEl) return;
    const w = getWeaponData(state.arena.weaponId || 'ak47');
    const dist = Math.round(rangeLayout.actualDistance || Number(state.arena.distanceMeters || 20));
    telemetryWeaponEl.textContent = `${w.name} · ${dist}m`;
  }

  function renderSprayTelemetry() {
    if (!sprayGraphCtx || !sprayGraphCanvas) return;
    const size = 220;
    const cx = size / 2;
    const cy = size / 2;
    const scalePxPerCm = 2.05; // 50cm radius fits nicely inside 102px

    sprayGraphCtx.clearRect(0, 0, size, size);
    sprayGraphCtx.fillStyle = '#09090b';
    sprayGraphCtx.fillRect(0, 0, size, size);

    // Concentric calibration rings (10cm head, 25cm chest, 45cm outer)
    const rings = [
      { cm: 45, stroke: 'rgba(161, 161, 170, 0.16)' },
      { cm: 25, stroke: 'rgba(245, 158, 11, 0.22)' },
      { cm: 10, stroke: 'rgba(16, 185, 129, 0.34)' },
    ];
    rings.forEach((r) => {
      sprayGraphCtx.beginPath();
      sprayGraphCtx.arc(cx, cy, r.cm * scalePxPerCm, 0, Math.PI * 2);
      sprayGraphCtx.strokeStyle = r.stroke;
      sprayGraphCtx.lineWidth = 1.2;
      sprayGraphCtx.stroke();
    });

    // Subtle crosshair axes
    sprayGraphCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    sprayGraphCtx.lineWidth = 1;
    sprayGraphCtx.beginPath();
    sprayGraphCtx.moveTo(cx, 8);
    sprayGraphCtx.lineTo(cx, size - 8);
    sprayGraphCtx.moveTo(8, cy);
    sprayGraphCtx.lineTo(size - 8, cy);
    sprayGraphCtx.stroke();

    // Faint ideal uncompensated pattern silhouette so user sees the weapon shape
    const wId = state.arena.weaponId || 'ak47';
    const dist = rangeLayout.actualDistance || Number(state.arena.distanceMeters || 20);
    const idealPts = getCumulativeWallPoints(wId, 1);
    if (idealPts.length > 1) {
      sprayGraphCtx.save();
      sprayGraphCtx.strokeStyle = 'rgba(161, 161, 170, 0.22)';
      sprayGraphCtx.setLineDash([3, 3]);
      sprayGraphCtx.lineWidth = 1.2;
      sprayGraphCtx.beginPath();
      idealPts.forEach((p, idx) => {
        const ix = cx + Math.tan(p.cumX * RECOIL_RAD_SCALE) * dist * 100 * scalePxPerCm * 0.45;
        const iy = cy - Math.tan(p.cumY * RECOIL_RAD_SCALE) * dist * 100 * scalePxPerCm * 0.45;
        if (idx === 0) sprayGraphCtx.moveTo(ix, iy);
        else sprayGraphCtx.lineTo(ix, iy);
      });
      sprayGraphCtx.stroke();
      sprayGraphCtx.restore();
    }

    // Plot actual burst impacts relative to initial aim point
    if (burstPoints.length > 0) {
      sprayGraphCtx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      sprayGraphCtx.lineWidth = 1.4;
      sprayGraphCtx.beginPath();
      burstPoints.forEach((pt, idx) => {
        const px = Math.max(8, Math.min(size - 8, cx + pt.dxCm * scalePxPerCm));
        const py = Math.max(8, Math.min(size - 8, cy - pt.dyCm * scalePxPerCm));
        if (idx === 0) sprayGraphCtx.moveTo(px, py);
        else sprayGraphCtx.lineTo(px, py);
      });
      sprayGraphCtx.stroke();

      burstPoints.forEach((pt, idx) => {
        const px = Math.max(8, Math.min(size - 8, cx + pt.dxCm * scalePxPerCm));
        const py = Math.max(8, Math.min(size - 8, cy - pt.dyCm * scalePxPerCm));
        sprayGraphCtx.beginPath();
        sprayGraphCtx.arc(px, py, idx === 0 ? 4.2 : 3.2, 0, Math.PI * 2);
        sprayGraphCtx.fillStyle =
          idx === 0
            ? '#ffffff'
            : pt.distCm <= 15
              ? '#10b981'
              : pt.distCm <= 32
                ? '#f59e0b'
                : '#f43f5e';
        sprayGraphCtx.fill();
      });
    }

    // Update telemetry numbers & localized coach tip
    if (burstPoints.length === 0) {
      if (metricScoreEl) metricScoreEl.textContent = '—';
      if (metricFirst10El) metricFirst10El.textContent = '—';
      if (metricDriftEl) metricDriftEl.textContent = '—';
      if (metricBestEl) metricBestEl.textContent = bestBurstScore > 0 ? `${bestBurstScore}%` : '—';
      if (coachTipEl) coachTipEl.textContent = v2Ui.tipIdle;
      return;
    }

    const avgDrift = burstPoints.reduce((acc, p) => acc + p.distCm, 0) / burstPoints.length;
    const score = Math.max(0, Math.min(100, Math.round(100 - avgDrift * 1.45)));
    const first10 = burstPoints.slice(0, 10);
    const first10Drift = first10.reduce((acc, p) => acc + p.distCm, 0) / first10.length;
    const first10Score = Math.max(0, Math.min(100, Math.round(100 - first10Drift * 1.45)));
    if (burstPoints.length >= 5 && score > bestBurstScore) {
      bestBurstScore = score;
    }

    if (metricScoreEl) metricScoreEl.textContent = `${score}%`;
    if (metricFirst10El) metricFirst10El.textContent = `${first10Score}%`;
    if (metricDriftEl) metricDriftEl.textContent = `${avgDrift.toFixed(1)} cm`;
    if (metricBestEl) metricBestEl.textContent = bestBurstScore > 0 ? `${bestBurstScore}%` : `${score}%`;

    if (coachTipEl) {
      if (burstPoints.length < 5) {
        coachTipEl.textContent = v2Ui.tipIdle;
      } else {
        const avgY = burstPoints.reduce((acc, p) => acc + p.dyCm, 0) / burstPoints.length;
        if (score >= 82) coachTipEl.textContent = v2Ui.tipGreat;
        else if (avgY > 12) coachTipEl.textContent = v2Ui.tipHigh;
        else if (avgY < -12) coachTipEl.textContent = v2Ui.tipLow;
        else coachTipEl.textContent = v2Ui.tipMid;
      }
    }
  }

  let magAmmo = getWeaponData(state.arena.weaponId || 'ak47').magSize;
  let burstIndex = 0;
  let burstShots = 0;
  let burstHits = 0;
  let burstHs = 0;
  let reloadTimer = 0;
  let reloadDuration = 1.25;
  let reloadMagOutPlayed = false;
  let reloadMagInPlayed = false;
  let reloadRackPlayed = false;
  let nextShotTime = 0;
  let recoilYaw = 0;
  let recoilPitch = 0;
  let aimYaw = 0;
  let aimPitch = 0;
  let dynamicSpreadPx = 0;
  let muzzleFlashTimer = 0;
  let lastPointer = { x: 0, y: 0 };
  let pointerInitialized = false;

  // Source 2 Procedural Weapon Animation State (Draw, Spring Recoil, Reload, Inspect, Bolt Cycle, Strafe Bob & Look Sway)
  let drawTimer = 0;
  const drawDuration = 0.42;
  let inspectTimer = 0;
  const inspectDuration = 2.4;
  let boltCycleTimer = 0;
  const boltCycleDuration = 0.85;
  let handSwitchTimer = 0;
  const handSwitchDuration = 0.22;
  let walkBobPhase = 0;
  let walkBobWeight = 0;
  let swayTargetYaw = 0;
  let swayTargetPitch = 0;
  let swayYaw = 0;
  let swayPitch = 0;

  const vmSpring = {
    z: 0, vz: 0,
    y: 0, vy: 0,
    pitch: 0, vPitch: 0,
    roll: 0, vRoll: 0,
    yaw: 0, vYaw: 0,
  };

  function triggerDrawAnim() {
    inspectTimer = 0;
    reloadTimer = 0;
    boltCycleTimer = 0;
    awpZoomLevel = 0;
    viewmodelRig.visible = true;
    drawTimer = drawDuration;
    if (audio.ctx) audio.playDraw();
  }

  function startReload() {
    const w = getWeaponData(state.arena.weaponId || 'ak47');
    if (reloadTimer > 0 || magAmmo >= w.magSize) return;
    isFiring = false;
    inspectTimer = 0;
    boltCycleTimer = 0;
    awpZoomLevel = 0;
    viewmodelRig.visible = true;
    reloadDuration = w.id === 'awp' ? 1.48 : w.category === 'Pistol' ? 1.05 : 1.28;
    reloadTimer = reloadDuration;
    reloadMagOutPlayed = false;
    reloadMagInPlayed = false;
    reloadRackPlayed = false;
    burstIndex = 0;
    updateMagCounter();
  }

  function triggerInspect() {
    if (reloadTimer > 0 || isFiring || awpZoomLevel > 0) return;
    inspectTimer = inspectTimer > 0.25 ? 0 : inspectDuration;
  }

  function updateMagCounter() {
    const w = getWeaponData(state.arena.weaponId || 'ak47');
    if (magCounterEl) {
      if (reloadTimer > 0) {
        magCounterEl.textContent = v2Ui.reloadingHud;
      } else if (infiniteAmmo) {
        magCounterEl.textContent = `∞ / ${w.magSize}`;
      } else {
        magCounterEl.textContent = `${Math.max(0, magAmmo)} / ${w.magSize}`;
      }
    }
  }

  function finishBurstSummary() {
    if (burstShots >= 2 && burstReportEl) {
      const pct = Math.round((burstHits / burstShots) * 100);
      burstReportEl.textContent = `${v2Ui.sprayWord}: ${burstHits}/${burstShots} (${pct}%) · ${burstHs} HS`;
      burstReportEl.classList.remove('hidden');
    }
    burstShots = 0;
    burstHits = 0;
    burstHs = 0;
  }

  function resetWeaponBurst(refillMag = true) {
    const w = getWeaponData(state.arena.weaponId || 'ak47');
    burstIndex = 0;
    recoilYaw = 0;
    recoilPitch = 0;
    if (refillMag) {
      magAmmo = w.magSize;
      reloadTimer = 0;
    }
    updateMagCounter();
    updateTelemetryBadge();
  }

  function updateHudStats() {
    if (statShotsEl) statShotsEl.textContent = String(stats.shots);
    if (statHitsEl) statHitsEl.textContent = String(stats.hits);
    if (statHsEl) statHsEl.textContent = String(stats.headshots);
    const pct = stats.shots > 0 ? Math.round((stats.hits / stats.shots) * 100) : 100;
    if (statAccuracyEl) statAccuracyEl.textContent = `${pct}%`;
    updateMagCounter();
  }

  function recenterAim() {
    aimYaw = 0;
    const dist = Math.max(4, rangeLayout.actualDistance || Number(state.arena.distanceMeters || 20));
    const bullseyeWorldY = targetWallGroup.position.y + getTargetAimOffsetY();
    aimPitch = Math.atan2(bullseyeWorldY - rangeLayout.cameraPos.y, dist);
    moveOffset.set(0, 0, 0);
    worldCamera.position.copy(rangeLayout.cameraPos);
  }

  function syncFpsUi() {
    const fpsActive = isPointerLocked || virtualFpsActive;
    stageEl.classList.toggle('is-aiming', fpsActive);
    if (fpsStatusBadgeEl) {
      fpsStatusBadgeEl.classList.toggle('hidden', !fpsActive);
      fpsStatusBadgeEl.textContent = isPointerLocked ? v2Ui.fpsLockedHud : v2Ui.virtualFpsHud;
    }
    if (pointerLockBtnEl) {
      pointerLockBtnEl.setAttribute('aria-pressed', String(fpsActive));
      pointerLockBtnEl.dataset.active = String(fpsActive);
      pointerLockBtnEl.classList.toggle('bg-emerald-500/20', fpsActive);
      pointerLockBtnEl.classList.toggle('border-emerald-500/50', fpsActive);
      pointerLockBtnEl.classList.toggle('text-emerald-200', fpsActive);
      pointerLockBtnEl.classList.toggle('bg-amber-500/10', !fpsActive);
      pointerLockBtnEl.classList.toggle('border-amber-500/40', !fpsActive);
      pointerLockBtnEl.classList.toggle('text-amber-200', !fpsActive);
      pointerLockBtnEl.textContent = fpsActive ? v2Ui.fpsActiveBtn : v2Ui.fpsModeBtn;
    }
  }

  function fireSingleShot(nowMs) {
    if (reloadTimer > 0) return;
    inspectTimer = 0;
    const weaponId = state.arena.weaponId || 'ak47';
    const w = getWeaponData(weaponId);

    if (!infiniteAmmo && magAmmo <= 0) {
      finishBurstSummary();
      startReload();
      return;
    }

    const step = w.pattern[Math.min(burstIndex, w.pattern.length - 1)] || { bulletDx: 0, bulletDy: 0, delayMs: w.fireIntervalMs };

    if (burstIndex === 0) {
      recoilYaw = 0;
      recoilPitch = 0;
      burstOriginYaw = aimYaw;
      burstOriginPitch = aimPitch;
      burstPoints = [];
    } else {
      recoilYaw -= step.bulletDx * RECOIL_RAD_SCALE;
      recoilPitch += step.bulletDy * RECOIL_RAD_SCALE;
    }

    const isCrouching = keysDown.has('control') || keysDown.has('c');
    const isMoving =
      (keysDown.has('w') || keysDown.has('a') || keysDown.has('s') || keysDown.has('d')) && !keysDown.has('shift') && !isCrouching;
    const moveSpreadBonus = isMoving ? 0.022 : 0;
    const crouchMul = isCrouching ? 0.75 : 1.0;
    const awpHipSpread = weaponId === 'awp' && awpZoomLevel === 0 ? 0.045 : 0;
    const spreadRad = noSpread ? 0 : (w.spreadBase * (1 + burstIndex * 0.04) * crouchMul + moveSpreadBonus + awpHipSpread);
    const randYaw = (Math.random() - 0.5) * spreadRad;
    const randPitch = (Math.random() - 0.5) * spreadRad;

    // ALWAYS shoot directly along where the player is looking (in both Control & Pattern Wall modes)
    const effectiveYaw = aimYaw + recoilYaw + randYaw;
    const effectivePitch = aimPitch + recoilPitch + randPitch;

    // Record live 2D spray telemetry point relative to initial shot aim
    const telemetryDist = rangeLayout.actualDistance || Number(state.arena.distanceMeters || 20);
    const dxCm = Math.tan(-(effectiveYaw - burstOriginYaw)) * telemetryDist * 100;
    const dyCm = Math.tan(effectivePitch - burstOriginPitch) * telemetryDist * 100;
    burstPoints.push({
      shotIdx: burstIndex + 1,
      dxCm,
      dyCm,
      distCm: Math.hypot(dxCm, dyCm),
    });
    renderSprayTelemetry();

    const shootEuler = new THREE.Euler(effectivePitch, rangeLayout.yaw + effectiveYaw, 0, 'YXZ');
    const shootDir = new THREE.Vector3(0, 0, -1).applyEuler(shootEuler).normalize();

    shotRaycaster.set(worldCamera.position, shootDir);
    const rayTargets = has3dMap && state.arena.backdropId === '3d-dust2' ? [targetPlane, ...mapMeshes] : [targetPlane];
    const hits = shotRaycaster.intersectObjects(rayTargets, false);

    let isHit = false;
    let isHs = false;
    let hitSurfaceDist = telemetryDist;
    let hitTargetBoard = false;
    let tracerEnd = worldCamera.position.clone().addScaledVector(shootDir, 85);

    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const hitPoint = hits[0].point.clone();
      hitSurfaceDist = hits[0].distance;
      hitTargetBoard = hitObj === targetPlane;
      tracerEnd = hitPoint;
      const hitNormal = rangeLayout.wallNormal.clone();
      if (hits[0].face) {
        hitNormal
          .copy(hits[0].face.normal)
          .transformDirection(hitObj.matrixWorld)
          .normalize();
      }
      // Ensure decal always faces toward shooter side even on double-sided map faces
      if (hitNormal.dot(shootDir) > 0) {
        hitNormal.negate();
      }

      addBulletDecalWorld(hitPoint, hitNormal, hitTargetBoard);
      spawnImpactSparks(hitPoint, hitNormal, !hitTargetBoard);

      if (hitTargetBoard) {
        const localImpact = targetWallGroup.worldToLocal(hitPoint.clone());
        const tType = state.arena.targetType || 'silhouette';
        if (tType === 'silhouette') {
          const hsDist = Math.hypot(localImpact.x, localImpact.y - 0.605);
          if (hsDist <= 0.16) {
            isHit = true;
            isHs = true;
          } else if (Math.abs(localImpact.x) <= 0.4 && localImpact.y >= -0.84 && localImpact.y <= 0.44) {
            isHit = true;
          }
        } else {
          const radialDist = Math.hypot(localImpact.x, localImpact.y);
          if (radialDist <= 0.62) {
            isHit = true;
            if (radialDist <= 0.17) isHs = true;
          }
        }
      }

      const yBase = getTargetAimOffsetY();
      const dist = rangeLayout.actualDistance || Number(state.arena.distanceMeters || 20);
      if (state.arena.mode === 'control') {
        guideDotMesh.position.set(Math.tan(recoilYaw) * dist, yBase + Math.tan(-recoilPitch) * dist, 0.025);
        // Emerald ghosthair confirmation when user is tracking within sweet-spot recoil curve
        const aimErr = Math.hypot((aimYaw - burstOriginYaw) + recoilYaw, (aimPitch - burstOriginPitch) + recoilPitch);
        guideDotMesh.material.color.set(aimErr <= 0.026 ? '#10b981' : '#f59e0b');
      } else if (hitTargetBoard) {
        const localImpact = targetWallGroup.worldToLocal(hitPoint.clone());
        guideDotMesh.position.set(localImpact.x, localImpact.y, 0.025);
        guideDotMesh.material.color.set('#38bdf8');
      }
    }

    spawnTracer(tracerEnd);

    stats.shots += 1;
    burstShots += 1;
    if (isHit) {
      stats.hits += 1;
      burstHits += 1;
      if (isHs) {
        stats.headshots += 1;
        burstHs += 1;
        audio.playHeadshot();
      } else {
        audio.playBodyHit();
      }
    } else if (hits.length > 0) {
      audio.playConcreteImpact(hitSurfaceDist);
    }

    // Authentic CS2 weapon-tuned recoil spring impulse + FOV punch + 3D brass casing
    const handSign = state.viewmodel.leftHanded ? -1 : 1;
    const dxImpulse = (step.bulletDx || 0) * 0.0025;
    if (weaponId === 'awp') {
      vmSpring.vz += 1.45;
      vmSpring.vy += 0.35;
      vmSpring.vPitch += 2.35;
      vmSpring.vRoll += -0.45 * handSign;
      fovKick = Math.min(2.2, fovKick + 1.35);
      boltCycleTimer = boltCycleDuration;
      awpBoltStage1Played = false;
      awpBoltStage2Played = false;
      awpShellEjected = false;
      // Auto-unscope after AWP shot just like CS2
      if (awpZoomLevel > 0) {
        awpZoomLevel = 0;
        viewmodelRig.visible = true;
      }
    } else {
      brassShells.eject(worldCamera, rangeLayout.floorY ?? 0, Boolean(state.viewmodel.leftHanded), w.category !== 'Pistol');
      if (weaponId === 'deagle') {
        vmSpring.vz += 0.95;
        vmSpring.vy += 0.32;
        vmSpring.vPitch += 3.15;
        vmSpring.vRoll += (Math.random() - 0.5) * 0.4;
        fovKick = Math.min(1.6, fovKick + 0.65);
      } else if (w.category === 'Pistol') {
        vmSpring.vz += 0.62;
        vmSpring.vy += 0.14;
        vmSpring.vPitch += 1.25;
        fovKick = Math.min(1.0, fovKick + 0.25);
      } else {
        const kickMul = weaponId === 'ak47' || weaponId === 'galil' ? 1.15 : weaponId === 'm4a1s' ? 0.72 : 0.85;
        vmSpring.vz += 0.88 * kickMul;
        vmSpring.vy += 0.16 * kickMul;
        vmSpring.vPitch += 1.05 * kickMul;
        vmSpring.vRoll += (-dxImpulse * 6.5 + (Math.random() - 0.5) * 0.42) * handSign;
        vmSpring.vYaw += (Math.random() - 0.5) * 0.28;
        fovKick = Math.min(1.4, fovKick + 0.38 * kickMul);
      }
    }

    const limitScale = Math.max(0.2, Math.min(2.2, Number(state.crosshair.dynamicSpreadLimit ?? 227) / 140));
    dynamicSpreadPx = Math.min(24 * limitScale, dynamicSpreadPx + 4.5 + (isMoving ? 6 : 0));
    muzzleFlashTimer = 0.042;
    audio.playShot(weaponId);

    if (!infiniteAmmo) {
      magAmmo -= 1;
    }
    burstIndex += 1;
    if (infiniteAmmo && burstIndex >= w.magSize) {
      burstIndex = 0;
    }
    const baseDelay = step.delayMs || w.fireIntervalMs || 100;
    nextShotTime = nowMs + (bulletTime ? baseDelay * 2.0 : baseDelay);
    if (!w.auto) isFiring = false;
    if (!infiniteAmmo && magAmmo <= 0) {
      isFiring = false;
      finishBurstSummary();
      startReload();
    }
    updateHudStats();
  }

  // Pointer & Keyboard Controls (Works cleanly in BOTH Normal and FPS Mode!)
  stageEl.addEventListener('contextmenu', (e) => e.preventDefault());

  stageEl.addEventListener('pointerenter', (e) => {
    lastPointer = { x: e.clientX, y: e.clientY };
    pointerInitialized = true;
  });

  stageEl.addEventListener('pointerdown', (e) => {
    stageEl.focus();
    audio.ensureCtx();
    lastPointer = { x: e.clientX, y: e.clientY };
    pointerInitialized = true;

    if (e.button === 2) {
      if ((state.arena.weaponId || 'ak47') === 'awp' && reloadTimer <= 0 && boltCycleTimer <= 0) {
        awpZoomLevel = (awpZoomLevel + 1) % 3;
        viewmodelRig.visible = awpZoomLevel === 0;
        audio.playScopeZoom(awpZoomLevel);
        return;
      }
      isRightOrbiting = true;
      stageEl.setPointerCapture?.(e.pointerId);
      return;
    }

    if (e.button === 1) {
      isRightOrbiting = true;
      stageEl.setPointerCapture?.(e.pointerId);
      return;
    }

    if (e.button === 0) {
      if (reloadTimer > 0) return;
      if (!infiniteAmmo && magAmmo <= 0) {
        startReload();
        return;
      }
      isFiring = true;
      const nowDown = performance.now();
      if (nowDown >= nextShotTime) {
        fireSingleShot(nowDown);
      }
      if (!isPointerLocked && !virtualFpsActive) {
        stageEl.setPointerCapture?.(e.pointerId);
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    const fpsActive = isPointerLocked || virtualFpsActive;
    if (!isFiring && !isRightOrbiting && !fpsActive) return;

    const sens = Number(state.autoexecOpts.sensitivity ?? 1.85);
    const zoomSensMul = awpZoomLevel === 2 ? 0.24 : awpZoomLevel === 1 ? 0.52 : 1.0;
    const radPerPx = 0.00072 * (sens / 1.85) * zoomSensMul;
    let dx = 0;
    let dy = 0;
    if (isPointerLocked) {
      dx = e.movementX || 0;
      dy = e.movementY || 0;
    } else if (virtualFpsActive && e.movementX !== undefined && (e.movementX !== 0 || e.movementY !== 0)) {
      dx = e.movementX;
      dy = e.movementY;
      lastPointer = { x: e.clientX, y: e.clientY };
    } else {
      if (!pointerInitialized) {
        lastPointer = { x: e.clientX, y: e.clientY };
        pointerInitialized = true;
        return;
      }
      dx = e.clientX - lastPointer.x;
      dy = e.clientY - lastPointer.y;
      lastPointer = { x: e.clientX, y: e.clientY };
    }

    // Clamp accidental huge entry delta if unfocused
    dx = THREE.MathUtils.clamp(dx, -160, 160);
    dy = THREE.MathUtils.clamp(dy, -160, 160);

    // Unlimited 360° yaw rotation + smooth full vertical look
    aimYaw -= dx * radPerPx;
    aimPitch = THREE.MathUtils.clamp(aimPitch - dy * radPerPx, -1.42, 1.42);
    swayTargetYaw = THREE.MathUtils.clamp(swayTargetYaw - dx * 0.00055, -0.04, 0.04);
    swayTargetPitch = THREE.MathUtils.clamp(swayTargetPitch - dy * 0.00055, -0.04, 0.04);
  });

  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) {
      isRightOrbiting = false;
    }
    if (e.button === 0) {
      isFiring = false;
      finishBurstSummary();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    isPointerLocked = document.pointerLockElement === glCanvas;
    if (isPointerLocked) virtualFpsActive = false;
    syncFpsUi();
  });

  document.addEventListener('pointerlockerror', () => {
    isPointerLocked = false;
    virtualFpsActive = true;
    syncFpsUi();
    notify('info', 'Pointer Lock blocked by browser — Virtual FPS Look enabled (ESC to exit)');
  });

  pointerLockBtnEl?.addEventListener('click', () => {
    stageEl.focus();
    if (isPointerLocked) {
      document.exitPointerLock?.();
      return;
    }
    if (virtualFpsActive) {
      virtualFpsActive = false;
      syncFpsUi();
      return;
    }

    const canNativeLock = !navigator.webdriver && typeof glCanvas.requestPointerLock === 'function';
    if (canNativeLock) {
      try {
        const res = glCanvas.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            virtualFpsActive = true;
            syncFpsUi();
          });
        }
        window.setTimeout(() => {
          if (!isPointerLocked && document.pointerLockElement !== glCanvas) {
            virtualFpsActive = true;
            syncFpsUi();
          }
        }, 140);
      } catch {
        virtualFpsActive = true;
        syncFpsUi();
      }
    } else {
      virtualFpsActive = true;
      syncFpsUi();
    }
  });

  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA') return;

    const k = e.key.toLowerCase();
    if (k === 'escape' && virtualFpsActive) {
      virtualFpsActive = false;
      syncFpsUi();
      return;
    }
    if (k === 'r') {
      startReload();
      return;
    }
    if (k === 'f') {
      triggerInspect();
      return;
    }
    if (k === 'v') {
      state.viewmodel.leftHanded = !state.viewmodel.leftHanded;
      handSwitchTimer = handSwitchDuration;
      applyViewmodelTransform();
      syncArenaControls();
      persist();
      return;
    }
    if (['w', 'a', 's', 'd', 'shift', 'control', 'c'].includes(k)) {
      keysDown.add(k);
    }
  });

  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.key.toLowerCase());
  });

  weaponSelectEl?.addEventListener('change', () => {
    state.arena.weaponId = weaponSelectEl.value;
    equipWeapon(state.arena.weaponId);
    persist();
  });

  backdropSelectEl?.addEventListener('change', () => {
    state.arena.backdropId = backdropSelectEl.value;
    applyBackdropMode();
    persist();
  });

  switchHandsBtnEl?.addEventListener('click', () => {
    state.viewmodel.leftHanded = !state.viewmodel.leftHanded;
    handSwitchTimer = handSwitchDuration;
    applyViewmodelTransform();
    syncArenaControls();
    persist();
  });

  inspectBtnEl?.addEventListener('click', () => {
    triggerInspect();
  });

  recenterBtnEl?.addEventListener('click', () => {
    resetWeaponBurst(true);
    recenterAim();
  });

  function syncArenaControls() {
    rangeBtns.forEach((btn) => {
      const active = Number(state.arena.distanceMeters) === Number(btn.dataset.arenaRange);
      btn.setAttribute('aria-pressed', String(active));
      btn.dataset.active = String(active);
      btn.classList.toggle('bg-zinc-800', active);
      btn.classList.toggle('border-white/25', active);
      btn.classList.toggle('text-zinc-50', active);
      btn.classList.toggle('bg-[#09090b]', !active);
      btn.classList.toggle('border-white/10', !active);
      btn.classList.toggle('text-zinc-400', !active);
    });
    modeBtns.forEach((btn) => {
      const active = state.arena.mode === btn.dataset.arenaMode;
      btn.setAttribute('aria-pressed', String(active));
      btn.dataset.active = String(active);
      btn.classList.toggle('bg-zinc-800', active);
      btn.classList.toggle('border-white/25', active);
      btn.classList.toggle('text-zinc-50', active);
      btn.classList.toggle('bg-[#09090b]', !active);
      btn.classList.toggle('border-white/10', !active);
      btn.classList.toggle('text-zinc-400', !active);
    });
    targetBtns.forEach((btn) => {
      const active = (state.arena.targetType || 'silhouette') === btn.dataset.arenaTarget;
      btn.setAttribute('aria-pressed', String(active));
      btn.dataset.active = String(active);
      btn.classList.toggle('bg-amber-500/20', active);
      btn.classList.toggle('border-amber-500/50', active);
      btn.classList.toggle('text-amber-200', active);
      btn.classList.toggle('bg-[#09090b]', !active);
      btn.classList.toggle('border-white/10', !active);
      btn.classList.toggle('text-zinc-400', !active);
    });
    if (ghostToggleEl) ghostToggleEl.checked = Boolean(state.arena.showGhostGuide);
    if (switchHandsBtnEl) {
      const left = Boolean(state.viewmodel.leftHanded);
      switchHandsBtnEl.setAttribute('aria-pressed', String(left));
      switchHandsBtnEl.dataset.active = String(left);
      switchHandsBtnEl.classList.toggle('text-amber-300', left);
      switchHandsBtnEl.classList.toggle('border-amber-500/40', left);
    }
  }

  rangeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.arena.distanceMeters = Number(btn.dataset.arenaRange);
      clearDecals();
      applyRangePosition();
      recenterAim();
      syncArenaControls();
      persist();
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.arena.mode = btn.dataset.arenaMode;
      recenterAim();
      resetWeaponBurst(true);
      clearDecals();
      rebuildGhostPattern();
      syncArenaControls();
      persist();
    });
  });

  targetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setTargetType(btn.dataset.arenaTarget);
      clearDecals();
      syncArenaControls();
      persist();
    });
  });

  ghostToggleEl?.addEventListener('change', () => {
    state.arena.showGhostGuide = ghostToggleEl.checked;
    ghostGroup.visible = ghostToggleEl.checked;
    persist();
  });

  slowmoToggleEl?.addEventListener('change', () => {
    bulletTime = slowmoToggleEl.checked;
  });

  infAmmoToggleEl?.addEventListener('change', () => {
    infiniteAmmo = infAmmoToggleEl.checked;
    updateMagCounter();
  });

  noSpreadToggleEl?.addEventListener('change', () => {
    noSpread = noSpreadToggleEl.checked;
  });

  strafeToggleEl?.addEventListener('change', () => {
    strafingTarget = strafeToggleEl.checked;
    if (!strafingTarget) {
      strafePhase = 0;
      targetWallGroup.position.copy(targetBasePos);
    }
  });

  sensInputEl?.addEventListener('input', () => {
    const val = parseFloat(sensInputEl.value);
    if (Number.isFinite(val) && val >= 0.1 && val <= 10) {
      state.autoexecOpts.sensitivity = Number(val.toFixed(2));
      persist();
    }
  });

  volSliderEl?.addEventListener('input', () => {
    const pct = Math.max(0, Math.min(100, Number(volSliderEl.value) || 0));
    audio.setVolume(pct / 100);
    if (volValEl) volValEl.textContent = `${pct}%`;
    if (pct > 0 && audio.muted) {
      audio.setMuted(false);
      if (soundToggleEl) {
        soundToggleEl.textContent = v2Ui.sfxOn;
        soundToggleEl.setAttribute('aria-pressed', 'true');
        soundToggleEl.classList.remove('text-zinc-500');
        soundToggleEl.classList.add('text-zinc-200');
      }
    }
  });

  soundToggleEl?.addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    soundToggleEl.textContent = audio.muted ? v2Ui.sfxOff : v2Ui.sfxOn;
    soundToggleEl.setAttribute('aria-pressed', String(!audio.muted));
    soundToggleEl.classList.toggle('text-zinc-500', audio.muted);
    soundToggleEl.classList.toggle('text-zinc-200', !audio.muted);
  });

  clearBtnEl?.addEventListener('click', () => {
    clearDecals();
    burstPoints = [];
    renderSprayTelemetry();
    resetWeaponBurst(true);
    burstReportEl?.classList.add('hidden');
  });

  resetStatsBtnEl?.addEventListener('click', () => {
    stats.shots = 0;
    stats.hits = 0;
    stats.headshots = 0;
    bestBurstScore = 0;
    burstPoints = [];
    clearDecals();
    resetWeaponBurst(true);
    burstReportEl?.classList.add('hidden');
    updateHudStats();
    renderSprayTelemetry();
  });

  const hudCtx = hudCanvas.getContext('2d');
  let stageWidth = 800;
  let stageHeight = 450;

  function handleResize() {
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    stageWidth = rect.width;
    stageHeight = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (renderer) {
      renderer.setSize(stageWidth, stageHeight, false);
    }
    worldCamera.aspect = stageWidth / stageHeight;
    worldCamera.updateProjectionMatrix();
    vmCamera.aspect = stageWidth / stageHeight;
    vmCamera.updateProjectionMatrix();
    hudCanvas.width = Math.round(stageWidth * dpr);
    hudCanvas.height = Math.round(stageHeight * dpr);
    hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  new ResizeObserver(handleResize).observe(stageEl);
  handleResize();

  // Crosshair Studio Controls + Shared Pro Database
  const styleEl = document.getElementById('ch-style');
  const lengthEl = document.getElementById('ch-length');
  const thicknessEl = document.getElementById('ch-thickness');
  const gapEl = document.getElementById('ch-gap');
  const alphaEl = document.getElementById('ch-alpha');
  const outlineEl = document.getElementById('ch-outline');
  const outlineThicknessEl = document.getElementById('ch-outline-thickness');
  const dotEl = document.getElementById('ch-dot');
  const tStyleEl = document.getElementById('ch-tstyle');
  const followRecoilEl = document.getElementById('ch-follow-recoil');
  const colorPickerEl = document.getElementById('ch-color-picker');
  const colorSwatchesEl = document.getElementById('ch-color-swatches');

  const valEls = {
    length: document.getElementById('val-ch-length'),
    thickness: document.getElementById('val-ch-thickness'),
    gap: document.getElementById('val-ch-gap'),
    alpha: document.getElementById('val-ch-alpha'),
    outlineThickness: document.getElementById('val-ch-outline-thickness'),
  };

  function renderSwatches() {
    if (!colorSwatchesEl) return;
    colorSwatchesEl.innerHTML = CROSSHAIR_COLOR_PRESETS.map((preset) => {
      const active =
        Math.abs(state.crosshair.red - preset.r) < 8 &&
        Math.abs(state.crosshair.green - preset.g) < 8 &&
        Math.abs(state.crosshair.blue - preset.b) < 8;
      return `<button type="button" data-color-preset="${preset.id}" title="${preset.label}"
        class="w-7 h-7 rounded-md border transition-transform hover:scale-110 cursor-pointer ${active ? 'border-white ring-2 ring-amber-400/70 scale-105' : 'border-white/15'}"
        style="background-color: rgb(${preset.r}, ${preset.g}, ${preset.b})"></button>`;
    }).join('');
  }

  let proDbCtrl = null;

  function syncCrosshairUi() {
    const ch = state.crosshair;
    if (styleEl) styleEl.value = String(ch.style);
    if (lengthEl) lengthEl.value = String(ch.length);
    if (thicknessEl) thicknessEl.value = String(ch.thickness);
    if (gapEl) gapEl.value = String(ch.gap);
    if (alphaEl) alphaEl.value = String(ch.alpha);
    if (outlineEl) outlineEl.value = String(ch.outlineMode);
    if (outlineThicknessEl) outlineThicknessEl.value = String(ch.outlineThickness ?? 1);
    if (dotEl) dotEl.checked = Boolean(ch.centerDotEnabled);
    if (tStyleEl) tStyleEl.checked = Boolean(ch.tStyleEnabled);
    if (followRecoilEl) followRecoilEl.checked = Boolean(ch.followRecoil);
    if (colorPickerEl) colorPickerEl.value = rgbToHex(ch.red, ch.green, ch.blue);

    if (valEls.length) valEls.length.textContent = String(ch.length);
    if (valEls.thickness) valEls.thickness.textContent = String(ch.thickness);
    if (valEls.gap) valEls.gap.textContent = String(ch.gap);
    if (valEls.alpha) valEls.alpha.textContent = String(ch.alpha);
    if (valEls.outlineThickness) valEls.outlineThickness.textContent = Number(ch.outlineThickness ?? 1).toFixed(1);
    renderSwatches();
    proDbCtrl?.sync();
  }

  function updateCrosshair(patch) {
    Object.assign(state.crosshair, patch);
    syncCrosshairUi();
    persist();
  }

  proDbCtrl = mountProDatabase({
    state,
    onApplyCrosshair: (patch) => updateCrosshair(patch),
  });

  styleEl?.addEventListener('change', () => updateCrosshair({ style: Number(styleEl.value), activeProId: null }));
  lengthEl?.addEventListener('input', () => updateCrosshair({ length: Number(lengthEl.value), activeProId: null }));
  thicknessEl?.addEventListener('input', () => updateCrosshair({ thickness: Number(thicknessEl.value), activeProId: null }));
  gapEl?.addEventListener('input', () => updateCrosshair({ gap: Number(gapEl.value), activeProId: null }));
  alphaEl?.addEventListener('input', () => updateCrosshair({ alpha: Number(alphaEl.value), activeProId: null }));
  outlineEl?.addEventListener('change', () => updateCrosshair({ outlineMode: Number(outlineEl.value), activeProId: null }));
  outlineThicknessEl?.addEventListener('input', () => updateCrosshair({ outlineThickness: Number(outlineThicknessEl.value), activeProId: null }));
  dotEl?.addEventListener('change', () => updateCrosshair({ centerDotEnabled: dotEl.checked, activeProId: null }));
  tStyleEl?.addEventListener('change', () => updateCrosshair({ tStyleEnabled: tStyleEl.checked, activeProId: null }));
  followRecoilEl?.addEventListener('change', () => updateCrosshair({ followRecoil: followRecoilEl.checked, activeProId: null }));
  colorPickerEl?.addEventListener('input', () => {
    const rgb = hexToRgb(colorPickerEl.value);
    if (rgb) updateCrosshair({ red: rgb.r, green: rgb.g, blue: rgb.b, activeProId: null });
  });

  colorSwatchesEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-color-preset]');
    if (!btn) return;
    const preset = CROSSHAIR_COLOR_PRESETS.find((p) => p.id === btn.dataset.colorPreset);
    if (preset) updateCrosshair({ red: preset.r, green: preset.g, blue: preset.b, activeProId: null });
  });

  let lastFrame = performance.now();
  let fpsFrames = 0;
  let fpsActiveMs = 0;
  let fpsLastCheck = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const frameDeltaMs = Math.max(0.5, now - lastFrame);
    const dt = Math.min(0.05, frameDeltaMs / 1000);
    const simDt = bulletTime ? dt * 0.5 : dt;
    lastFrame = now;

    // Telemetry FPS counter (skip background/screenshot pauses > 250ms so readings stay crisp)
    if (frameDeltaMs <= 250) {
      fpsFrames += 1;
      fpsActiveMs += frameDeltaMs;
    }
    if (now - fpsLastCheck >= 500 && telemetryHudEl && fpsFrames > 0) {
      const avgMs = fpsActiveMs / fpsFrames;
      const fps = Math.round(1000 / Math.max(1, avgMs));
      telemetryHudEl.textContent = `${fps} FPS · ${avgMs.toFixed(1)}ms`;
      fpsFrames = 0;
      fpsActiveMs = 0;
      fpsLastCheck = now;
    }

    // Multi-phase CS2 Reload Animation & Audio Cues
    let animX = 0;
    let animY = 0;
    let animZ = 0;
    let animPitch = 0;
    let animYaw = 0;
    let animRoll = 0;

    if (reloadTimer > 0) {
      reloadTimer -= dt;
      const p = THREE.MathUtils.clamp(1 - reloadTimer / Math.max(0.1, reloadDuration), 0, 1);
      if (p > 0.14 && !reloadMagOutPlayed) {
        reloadMagOutPlayed = true;
        audio.playReloadStage(1);
      }
      if (p > 0.5 && !reloadMagInPlayed) {
        reloadMagInPlayed = true;
        audio.playReloadStage(2);
      }
      if (p > 0.72 && !reloadRackPlayed) {
        reloadRackPlayed = true;
        audio.playReloadStage(3);
      }

      const dip = p < 0.25 ? p / 0.25 : p > 0.8 ? (1 - p) / 0.2 : 1;
      const smoothDip = dip * dip * (3 - 2 * dip);
      animRoll += 0.38 * smoothDip;
      animPitch -= 0.26 * smoothDip;
      animY -= 0.068 * smoothDip;
      animX -= 0.024 * smoothDip;

      // Slap / Mag-in bump at p ~ 0.52 and bolt rack pullback at p ~ 0.72
      if (p > 0.46 && p < 0.62) {
        const bump = Math.sin(((p - 0.46) / 0.16) * Math.PI);
        animY += 0.018 * bump;
        animPitch += 0.06 * bump;
      }
      if (p > 0.68 && p < 0.88) {
        const rack = Math.sin(((p - 0.68) / 0.2) * Math.PI);
        animZ += 0.032 * rack;
        animRoll += 0.14 * rack;
      }

      if (reloadTimer <= 0) {
        resetWeaponBurst(true);
      }
    }

    // Equip / Draw Sweep Animation
    if (drawTimer > 0) {
      drawTimer = Math.max(0, drawTimer - dt);
      const t = drawTimer / drawDuration;
      const e = t * t;
      animY -= 0.13 * e;
      animPitch -= 0.36 * e;
      animRoll += 0.24 * e;
    }

    // Switchhands quick dip
    if (handSwitchTimer > 0) {
      handSwitchTimer = Math.max(0, handSwitchTimer - dt);
      const u = Math.sin((handSwitchTimer / handSwitchDuration) * Math.PI);
      animY -= 0.08 * u;
      animPitch -= 0.18 * u;
    }

    // AWP Bolt-Action Cycle Animation & Real 2-Stage Bolt Audio + Brass Ejection
    if (boltCycleTimer > 0) {
      boltCycleTimer = Math.max(0, boltCycleTimer - simDt);
      const bp = 1 - boltCycleTimer / boltCycleDuration;
      if (bp > 0.2 && !awpBoltStage1Played) {
        awpBoltStage1Played = true;
        audio.playAwpBolt(1);
      }
      if (bp > 0.44 && !awpShellEjected) {
        awpShellEjected = true;
        brassShells.eject(worldCamera, rangeLayout.floorY ?? 0, Boolean(state.viewmodel.leftHanded), true);
      }
      if (bp > 0.56 && !awpBoltStage2Played) {
        awpBoltStage2Played = true;
        audio.playAwpBolt(2);
      }
      if (bp > 0.18 && bp < 0.88) {
        const w = Math.sin(((bp - 0.18) / 0.7) * Math.PI);
        animRoll -= 0.22 * w;
        animPitch += 0.08 * w;
        const pull = bp > 0.35 && bp < 0.72 ? Math.sin(((bp - 0.35) / 0.37) * Math.PI) : 0;
        animZ += 0.036 * pull;
        animX += 0.015 * pull;
      }
    }

    // CS2 Inspect Weapon Pose (F key)
    if (inspectTimer > 0) {
      inspectTimer = Math.max(0, inspectTimer - dt);
      const ip = 1 - inspectTimer / inspectDuration;
      const env = ip < 0.18 ? ip / 0.18 : ip > 0.82 ? (1 - ip) / 0.18 : 1;
      const sEnv = env * env * (3 - 2 * env);
      const twist = Math.sin(ip * Math.PI * 1.15) * 0.14;
      animYaw += (0.58 + twist) * sEnv;
      animRoll -= 0.36 * sEnv;
      animPitch += 0.16 * sEnv;
      animX -= 0.042 * sEnv;
      animZ += 0.035 * sEnv;
    }

    // Strafing Target Peek/Strafe Motion
    if (strafingTarget) {
      strafePhase += simDt * 1.45;
      const offset = Math.sin(strafePhase) * 1.55;
      targetWallGroup.position.copy(targetBasePos).addScaledVector(targetRightTangent, offset);
    }

    // Smooth Crouch Eye-Height Transition (Ctrl or C)
    const isCrouchingNow = keysDown.has('control') || keysDown.has('c');
    crouchLerp += ((isCrouchingNow ? 1 : 0) - crouchLerp) * Math.min(1, dt * 12);

    // WASD FPS Movement inside active Dust2 firing box + Authentic Walk Strafe Bob & Concrete Footsteps
    let moveIntensity = 0;
    if (isPointerLocked || virtualFpsActive || document.activeElement === stageEl) {
      const isSlow = keysDown.has('shift') || isCrouchingNow;
      const speed = isCrouchingNow ? 1.35 : keysDown.has('shift') ? 1.6 : 3.2;
      const yawFwd = new THREE.Vector3(-Math.sin(rangeLayout.yaw + aimYaw), 0, -Math.cos(rangeLayout.yaw + aimYaw));
      const yawRight = new THREE.Vector3(Math.cos(rangeLayout.yaw + aimYaw), 0, -Math.sin(rangeLayout.yaw + aimYaw));
      let moved = false;
      if (keysDown.has('w')) { moveOffset.addScaledVector(yawFwd, speed * dt); moved = true; }
      if (keysDown.has('s')) { moveOffset.addScaledVector(yawFwd, -speed * dt); moved = true; }
      if (keysDown.has('d')) { moveOffset.addScaledVector(yawRight, speed * dt); moved = true; }
      if (keysDown.has('a')) { moveOffset.addScaledVector(yawRight, -speed * dt); moved = true; }
      if (moved) {
        moveOffset.x = THREE.MathUtils.clamp(moveOffset.x, -4.5, 4.5);
        moveOffset.z = THREE.MathUtils.clamp(moveOffset.z, -4.5, 4.5);
        moveIntensity = isSlow ? 0.45 : 1.0;
        if (!isSlow) {
          dynamicSpreadPx = Math.min(18, dynamicSpreadPx + 1.8);
        }
      }
    }
    worldCamera.position.copy(rangeLayout.cameraPos).add(moveOffset);
    worldCamera.position.y -= crouchLerp * 0.42;

    walkBobWeight += (moveIntensity - walkBobWeight) * Math.min(1, dt * 10);
    walkBobPhase += dt * (keysDown.has('shift') || isCrouchingNow ? 6.2 : 9.6);
    const curStepSign = Math.sin(walkBobPhase) >= 0 ? 1 : -1;
    if (moveIntensity > 0.7 && curStepSign !== lastFootstepSign) {
      lastFootstepSign = curStepSign;
      audio.playFootstep();
    }
    const bobScale = state.viewmodel.classicBob ? 0.55 : 1.0;
    const strideX = Math.sin(walkBobPhase) * 0.009 * walkBobWeight * bobScale;
    const strideY = -Math.abs(Math.cos(walkBobPhase)) * 0.008 * walkBobWeight * bobScale;
    const strideZ = Math.cos(walkBobPhase * 2) * (state.viewmodel.classicBob ? 0.007 : 0.003) * walkBobWeight;

    // Damped Mouse-Look Sway Inertia
    swayTargetYaw *= Math.exp(-14 * dt);
    swayTargetPitch *= Math.exp(-14 * dt);
    swayYaw += (swayTargetYaw - swayYaw) * Math.min(1, dt * 16);
    swayPitch += (swayTargetPitch - swayPitch) * Math.min(1, dt * 16);

    if (isFiring) {
      const fireNow = performance.now();
      let shotsThisFrame = 0;
      while (isFiring && fireNow >= nextShotTime && shotsThisFrame < 3) {
        fireSingleShot(nextShotTime > 0 ? nextShotTime : fireNow);
        shotsThisFrame += 1;
      }
    } else {
      const recover = Math.exp(-8.5 * simDt);
      recoilYaw *= recover;
      recoilPitch *= recover;
      if (Math.abs(recoilPitch) < 0.0005 && Math.abs(recoilYaw) < 0.0005) {
        burstIndex = 0;
      }
    }

    // Dynamic FOV (AWP Scope 1x/2x + subtle recoil kick recovery)
    fovKick *= Math.exp(-14 * simDt);
    const targetFov = awpZoomLevel === 2 ? 15 : awpZoomLevel === 1 ? 40 : 74 + fovKick;
    if (Math.abs(worldCamera.fov - targetFov) > 0.04) {
      worldCamera.fov += (targetFov - worldCamera.fov) * Math.min(1, dt * 18);
      worldCamera.updateProjectionMatrix();
    }

    dynamicSpreadPx *= Math.exp(-10 * simDt);

    const camPunchScale = state.arena.mode === 'wall' ? 0.14 : 0.42;
    worldCamera.rotation.y = rangeLayout.yaw + aimYaw + recoilYaw * camPunchScale;
    worldCamera.rotation.x = aimPitch + recoilPitch * camPunchScale;

    // Update second-order Recoil Spring-Damper
    const k = 300;
    const d = 23;
    for (const [valKey, velKey] of [['z', 'vz'], ['y', 'vy'], ['pitch', 'vPitch'], ['roll', 'vRoll'], ['yaw', 'vYaw']]) {
      const accel = -k * vmSpring[valKey] - d * vmSpring[velKey];
      vmSpring[velKey] += accel * simDt;
      vmSpring[valKey] += vmSpring[velKey] * simDt;
    }

    // Update 3D Ejected Brass Shell Casings
    brassShells.update(simDt);

    const idleBobY = Math.sin(now * 0.0022) * (state.viewmodel.classicBob ? 0.0012 : 0.0024);
    weaponContainer.position.set(
      animX + strideX,
      animY + idleBobY + strideY + vmSpring.y,
      animZ + strideZ + vmSpring.z,
    );
    weaponContainer.rotation.set(
      animPitch + vmSpring.pitch + swayPitch,
      animYaw + vmSpring.yaw + swayYaw,
      animRoll + vmSpring.roll - swayYaw * 0.6,
    );

    if (muzzleFlashTimer > 0) {
      muzzleFlashTimer -= dt;
      flashMat.opacity = 0.96;
      muzzleFlashGroup.scale.setScalar(0.85 + Math.random() * 0.55);
      muzzleFlashGroup.rotation.z += 0.7;
      muzzleLight.intensity = 4.2;
    } else {
      flashMat.opacity = 0;
      muzzleLight.intensity = 0;
    }

    for (let i = tracers.length - 1; i >= 0; i--) {
      const tr = tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        worldScene.remove(tr.line);
        tr.line.geometry.dispose();
        tr.line.material.dispose();
        tracers.splice(i, 1);
      } else {
        tr.line.material.opacity = tr.life / 0.075;
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        worldScene.remove(sp.mesh);
        sp.mesh.geometry.dispose();
        sp.mesh.material.dispose();
        sparks.splice(i, 1);
      } else {
        const r = sp.life / sp.maxLife;
        if (sp.grow) {
          sp.mesh.scale.setScalar(1 + (1 - r) * 0.75);
        } else {
          sp.mesh.position.addScaledVector(sp.vel, dt);
          sp.vel.y -= 6.5 * dt;
        }
        sp.mesh.material.opacity = r;
      }
    }

    if (renderer) {
      renderer.clear();
      renderer.render(worldScene, worldCamera);
      renderer.clearDepth();
      renderer.render(vmScene, vmCamera);
    }

    // Pixel-accurate Source 2 follow-recoil projection (no arcade hitmarkers around crosshair)
    worldCamera.updateMatrixWorld();
    const recoilAimEuler = new THREE.Euler(aimPitch + recoilPitch, rangeLayout.yaw + aimYaw + recoilYaw, 0, 'YXZ');
    const recoilAimDir = new THREE.Vector3(0, 0, -1).applyEuler(recoilAimEuler);
    const projectedRecoil = worldCamera.position.clone().addScaledVector(recoilAimDir, 15).project(worldCamera);
    const offsetX = projectedRecoil.x * (stageWidth / 2);
    const offsetY = -projectedRecoil.y * (stageHeight / 2);

    if (awpZoomLevel > 0) {
      drawAwpScopeOverlay(hudCtx, stageWidth, stageHeight, awpZoomLevel, swayYaw, swayPitch);
    } else {
      drawCrosshairOnCanvas(
        hudCtx,
        stageWidth,
        stageHeight,
        state.crosshair,
        dynamicSpreadPx,
        { x: offsetX, y: offsetY },
        1.65,
      );
    }
  }

  syncArenaControls();
  syncCrosshairUi();
  syncFpsUi();
  recenterAim();
  equipWeapon(state.arena.weaponId || 'ak47');
  updateHudStats();
  renderSprayTelemetry();
  requestAnimationFrame(animate);
}
