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

const RECOIL_RAD_SCALE = 0.00055;
const MAX_DECALS = 120;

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

class SynthAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playShot(weaponId) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const isSilenced = weaponId === 'm4a1s' || weaponId === 'usps';
    const isHeavy = weaponId === 'awp' || weaponId === 'deagle' || weaponId === 'ak47';

    const duration = isSilenced ? 0.065 : isHeavy ? 0.16 : 0.1;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.24));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = isSilenced ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(isSilenced ? 1750 : isHeavy ? 1450 : 2300, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + duration);

    const gain = ctx.createGain();
    const vol = isSilenced ? 0.12 : isHeavy ? 0.24 : 0.18;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isHeavy ? 140 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.085);
    oscGain.gain.setValueAtTime(isSilenced ? 0.07 : 0.2, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playHeadshotDing() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Subtle authentic CS2 helmet dink metallic transient
    for (const [freq, vol] of [[2480, 0.11], [3720, 0.06]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, now + 0.085);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    }
  }

  playMechanicalClick(pitch = 680, duration = 0.045, vol = 0.08) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.18));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(pitch, now);
    filter.Q.setValueAtTime(3.2, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }
}

export function mountSprayArenaPage() {
  const stageEl = document.getElementById('arena-stage');
  const glCanvas = document.getElementById('arena-webgl');
  const fallbackImg = document.getElementById('arena-fallback-bg');
  const hudCanvas = document.getElementById('arena-crosshair');
  if (!stageEl || !glCanvas || !hudCanvas) return;

  const state = loadState();
  const persist = () => saveState(state);

  const weaponSelectEl = document.getElementById('arena-weapon');
  const backdropSelectEl = document.getElementById('arena-backdrop-select');
  const rangeBtns = document.querySelectorAll('[data-arena-range]');
  const modeBtns = document.querySelectorAll('[data-arena-mode]');
  const targetBtns = document.querySelectorAll('[data-arena-target]');
  const ghostToggleEl = document.getElementById('arena-ghost-toggle');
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
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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

  function applyRangePosition() {
    rangeLayout = computeDust2RangeLayout(mapMeshes, Number(state.arena.distanceMeters || 20));
    moveOffset.set(0, 0, 0);
    worldCamera.position.copy(rangeLayout.cameraPos);

    // Ground the target stand on Dust2 floor; raise center cleanly when in calibration rings mode
    const boardCenter = rangeLayout.wallPoint.clone();
    boardCenter.y = (rangeLayout.floorY ?? 0) + (getTargetAimOffsetY() > 0 ? 1.08 : 1.56);

    targetWallGroup.position.copy(boardCenter).addScaledVector(rangeLayout.wallNormal, 0.02);
    targetWallGroup.lookAt(boardCenter.clone().addScaledVector(rangeLayout.wallNormal, 2));
    guideDotMesh.position.set(0, getTargetAimOffsetY(), 0.025);
    rebuildGhostPattern();
    applyBackdropMode();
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

  // Impact Decals, Tracers & Sparks
  const decalsWorldGroup = new THREE.Group();
  worldScene.add(decalsWorldGroup);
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

  function addBulletDecalWorld(worldPt, worldNormal) {
    const mesh = new THREE.Mesh(decalGeom, decalMat);
    mesh.position.copy(worldPt).addScaledVector(worldNormal, 0.014 + (decalPool.length % 40) * 0.00025);
    mesh.lookAt(worldPt.clone().add(worldNormal));
    mesh.rotateZ(Math.random() * Math.PI * 2);
    decalsWorldGroup.add(mesh);
    decalPool.push(mesh);
    if (decalPool.length > MAX_DECALS) {
      decalsWorldGroup.remove(decalPool.shift());
    }
  }

  function clearDecals() {
    while (decalPool.length) {
      decalsWorldGroup.remove(decalPool.pop());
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
    const count = isWoodOrConcrete ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const tone = i === 0 ? '#a8a29e' : '#cfc5b4';
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.011, 0.011, 0.011),
        new THREE.MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.72 }),
      );
      m.position.copy(point).addScaledVector(normal, 0.025);
      const vel = normal
        .clone()
        .multiplyScalar(0.9 + Math.random() * 1.3)
        .add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.3 + Math.random() * 1.0, (Math.random() - 0.5) * 1.4));
      worldScene.add(m);
      sparks.push({ mesh: m, vel, life: 0.15, maxLife: 0.15, grow: false });
    }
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

    resetWeaponBurst(true);
    rebuildGhostPattern();
    updateHudStats();
  }

  attachGlbDropHandler(stageEl, async (file) => {
    const normalized = await loadNormalizedWeaponFromFile(file);
    mountWeaponObject(normalized, file.name);
    notify('success', file.name);
  });

  // Ballistic, Recoil & FPS State
  const audio = new SynthAudio();
  const stats = { shots: 0, hits: 0, headshots: 0 };
  const shotRaycaster = new THREE.Raycaster();
  const keysDown = new Set();

  let isFiring = false;
  let isRightOrbiting = false;
  let isPointerLocked = false;
  let virtualFpsActive = false;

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
    drawTimer = drawDuration;
    audio.playMechanicalClick(920, 0.04, 0.07);
  }

  function startReload() {
    const w = getWeaponData(state.arena.weaponId || 'ak47');
    if (reloadTimer > 0 || magAmmo >= w.magSize) return;
    isFiring = false;
    inspectTimer = 0;
    boltCycleTimer = 0;
    reloadDuration = w.id === 'awp' ? 1.48 : w.category === 'Pistol' ? 1.05 : 1.28;
    reloadTimer = reloadDuration;
    reloadMagOutPlayed = false;
    reloadMagInPlayed = false;
    reloadRackPlayed = false;
    burstIndex = 0;
    updateMagCounter();
  }

  function triggerInspect() {
    if (reloadTimer > 0 || isFiring) return;
    inspectTimer = inspectTimer > 0.25 ? 0 : inspectDuration;
  }

  function updateMagCounter() {
    const w = getWeaponData(state.arena.weaponId || 'ak47');
    if (magCounterEl) {
      magCounterEl.textContent = reloadTimer > 0 ? 'RELOADING...' : `${Math.max(0, magAmmo)} / ${w.magSize}`;
    }
  }

  function finishBurstSummary() {
    if (burstShots >= 2 && burstReportEl) {
      const pct = Math.round((burstHits / burstShots) * 100);
      burstReportEl.textContent = `Spray: ${burstHits}/${burstShots} (${pct}%) · ${burstHs} HS`;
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
      fpsStatusBadgeEl.textContent = isPointerLocked
        ? 'FPS LOCKED · WASD MOVE · ESC EXIT'
        : 'VIRTUAL FPS · WASD MOVE · ESC EXIT';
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
      pointerLockBtnEl.textContent = fpsActive ? 'FPS Active (ESC)' : 'FPS Mode';
    }
  }

  function fireSingleShot(nowMs) {
    if (reloadTimer > 0) return;
    inspectTimer = 0;
    const weaponId = state.arena.weaponId || 'ak47';
    const w = getWeaponData(weaponId);

    if (magAmmo <= 0) {
      finishBurstSummary();
      startReload();
      return;
    }

    const step = w.pattern[Math.min(burstIndex, w.pattern.length - 1)] || { bulletDx: 0, bulletDy: 0, delayMs: w.fireIntervalMs };

    if (burstIndex === 0) {
      recoilYaw = 0;
      recoilPitch = 0;
    } else {
      recoilYaw -= step.bulletDx * RECOIL_RAD_SCALE;
      recoilPitch += step.bulletDy * RECOIL_RAD_SCALE;
    }

    const isMoving =
      (keysDown.has('w') || keysDown.has('a') || keysDown.has('s') || keysDown.has('d')) && !keysDown.has('shift');
    const moveSpreadBonus = isMoving ? 0.022 : 0;
    const spreadRad = w.spreadBase * (1 + burstIndex * 0.04) + moveSpreadBonus;
    const randYaw = (Math.random() - 0.5) * spreadRad;
    const randPitch = (Math.random() - 0.5) * spreadRad;

    // ALWAYS shoot directly along where the player is looking (in both Control & Pattern Wall modes)
    const effectiveYaw = aimYaw + recoilYaw + randYaw;
    const effectivePitch = aimPitch + recoilPitch + randPitch;

    const shootEuler = new THREE.Euler(effectivePitch, rangeLayout.yaw + effectiveYaw, 0, 'YXZ');
    const shootDir = new THREE.Vector3(0, 0, -1).applyEuler(shootEuler).normalize();

    shotRaycaster.set(worldCamera.position, shootDir);
    const rayTargets = has3dMap && state.arena.backdropId === '3d-dust2' ? [targetPlane, ...mapMeshes] : [targetPlane];
    const hits = shotRaycaster.intersectObjects(rayTargets, false);

    let isHit = false;
    let isHs = false;
    let tracerEnd = worldCamera.position.clone().addScaledVector(shootDir, 85);

    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const hitPoint = hits[0].point.clone();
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

      addBulletDecalWorld(hitPoint, hitNormal);
      spawnImpactSparks(hitPoint, hitNormal, hitObj !== targetPlane);

      if (hitObj === targetPlane) {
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
      } else if (hitObj === targetPlane) {
        const localImpact = targetWallGroup.worldToLocal(hitPoint.clone());
        guideDotMesh.position.set(localImpact.x, localImpact.y, 0.025);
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
        audio.playHeadshotDing();
      }
    }

    // Authentic CS2 weapon-tuned recoil spring impulse
    const handSign = state.viewmodel.leftHanded ? -1 : 1;
    const dxImpulse = (step.bulletDx || 0) * 0.0025;
    if (weaponId === 'awp') {
      vmSpring.vz += 1.45;
      vmSpring.vy += 0.35;
      vmSpring.vPitch += 2.35;
      vmSpring.vRoll += -0.45 * handSign;
      boltCycleTimer = boltCycleDuration;
    } else if (weaponId === 'deagle') {
      vmSpring.vz += 0.95;
      vmSpring.vy += 0.32;
      vmSpring.vPitch += 3.15;
      vmSpring.vRoll += (Math.random() - 0.5) * 0.4;
    } else if (w.category === 'Pistol') {
      vmSpring.vz += 0.62;
      vmSpring.vy += 0.14;
      vmSpring.vPitch += 1.25;
    } else {
      const kickMul = weaponId === 'ak47' || weaponId === 'galil' ? 1.15 : weaponId === 'm4a1s' ? 0.72 : 0.85;
      vmSpring.vz += 0.88 * kickMul;
      vmSpring.vy += 0.16 * kickMul;
      vmSpring.vPitch += 1.05 * kickMul;
      vmSpring.vRoll += (-dxImpulse * 6.5 + (Math.random() - 0.5) * 0.42) * handSign;
      vmSpring.vYaw += (Math.random() - 0.5) * 0.28;
    }

    const limitScale = Math.max(0.2, Math.min(2.2, Number(state.crosshair.dynamicSpreadLimit ?? 227) / 140));
    dynamicSpreadPx = Math.min(24 * limitScale, dynamicSpreadPx + 4.5 + (isMoving ? 6 : 0));
    muzzleFlashTimer = 0.042;
    audio.playShot(weaponId);

    magAmmo -= 1;
    burstIndex += 1;
    nextShotTime = nowMs + (step.delayMs || w.fireIntervalMs || 100);
    if (!w.auto) isFiring = false;
    if (magAmmo <= 0) {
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

    if (e.button === 2 || e.button === 1) {
      isRightOrbiting = true;
      stageEl.setPointerCapture?.(e.pointerId);
      return;
    }

    if (e.button === 0) {
      if (reloadTimer > 0) return;
      if (magAmmo <= 0) {
        startReload();
        return;
      }
      isFiring = true;
      nextShotTime = performance.now();
      if (!isPointerLocked && !virtualFpsActive) {
        stageEl.setPointerCapture?.(e.pointerId);
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    const fpsActive = isPointerLocked || virtualFpsActive;
    if (!isFiring && !isRightOrbiting && !fpsActive) return;

    const sens = Number(state.autoexecOpts.sensitivity ?? 1.85);
    const radPerPx = 0.00072 * (sens / 1.85);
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
    if (['w', 'a', 's', 'd', 'shift'].includes(k)) {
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

  soundToggleEl?.addEventListener('click', () => {
    audio.muted = !audio.muted;
    soundToggleEl.textContent = audio.muted ? 'SFX Off' : 'SFX On';
    soundToggleEl.classList.toggle('text-zinc-500', audio.muted);
    soundToggleEl.classList.toggle('text-zinc-200', !audio.muted);
  });

  clearBtnEl?.addEventListener('click', () => {
    clearDecals();
    resetWeaponBurst(true);
    burstReportEl?.classList.add('hidden');
  });

  resetStatsBtnEl?.addEventListener('click', () => {
    stats.shots = 0;
    stats.hits = 0;
    stats.headshots = 0;
    clearDecals();
    resetWeaponBurst(true);
    burstReportEl?.classList.add('hidden');
    updateHudStats();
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
        audio.playMechanicalClick(540, 0.04, 0.06);
      }
      if (p > 0.5 && !reloadMagInPlayed) {
        reloadMagInPlayed = true;
        audio.playMechanicalClick(410, 0.05, 0.09);
      }
      if (p > 0.72 && !reloadRackPlayed) {
        reloadRackPlayed = true;
        audio.playMechanicalClick(1180, 0.045, 0.08);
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

    // AWP Bolt-Action Cycle Animation post-shot
    if (boltCycleTimer > 0) {
      boltCycleTimer = Math.max(0, boltCycleTimer - dt);
      const bp = 1 - boltCycleTimer / boltCycleDuration;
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

    // WASD FPS Movement inside active Dust2 firing box + Authentic Walk Strafe Bob
    let moveIntensity = 0;
    if (isPointerLocked || virtualFpsActive || document.activeElement === stageEl) {
      const isSlow = keysDown.has('shift');
      const speed = isSlow ? 1.6 : 3.2;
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
        worldCamera.position.copy(rangeLayout.cameraPos).add(moveOffset);
        moveIntensity = isSlow ? 0.45 : 1.0;
        if (!isSlow) {
          dynamicSpreadPx = Math.min(18, dynamicSpreadPx + 1.8);
        }
      }
    }

    walkBobWeight += (moveIntensity - walkBobWeight) * Math.min(1, dt * 10);
    walkBobPhase += dt * (keysDown.has('shift') ? 6.2 : 9.6);
    const bobScale = state.viewmodel.classicBob ? 0.55 : 1.0;
    const strideX = Math.sin(walkBobPhase) * 0.009 * walkBobWeight * bobScale;
    const strideY = -Math.abs(Math.cos(walkBobPhase)) * 0.008 * walkBobWeight * bobScale;
    const strideZ = Math.cos(walkBobPhase * 2) * (state.viewmodel.classicBob ? 0.007 : 0.003) * walkBobWeight;

    // Damped Mouse-Look Sway Inertia
    swayTargetYaw *= Math.exp(-14 * dt);
    swayTargetPitch *= Math.exp(-14 * dt);
    swayYaw += (swayTargetYaw - swayYaw) * Math.min(1, dt * 16);
    swayPitch += (swayTargetPitch - swayPitch) * Math.min(1, dt * 16);

    if (isFiring && now >= nextShotTime) {
      fireSingleShot(now);
    } else if (!isFiring) {
      const recover = Math.exp(-8.5 * dt);
      recoilYaw *= recover;
      recoilPitch *= recover;
      if (Math.abs(recoilPitch) < 0.0005 && Math.abs(recoilYaw) < 0.0005) {
        burstIndex = 0;
      }
    }

    dynamicSpreadPx *= Math.exp(-10 * dt);

    const camPunchScale = state.arena.mode === 'wall' ? 0.14 : 0.42;
    worldCamera.rotation.y = rangeLayout.yaw + aimYaw + recoilYaw * camPunchScale;
    worldCamera.rotation.x = aimPitch + recoilPitch * camPunchScale;

    // Update second-order Recoil Spring-Damper
    const k = 300;
    const d = 23;
    for (const [valKey, velKey] of [['z', 'vz'], ['y', 'vy'], ['pitch', 'vPitch'], ['roll', 'vRoll'], ['yaw', 'vYaw']]) {
      const accel = -k * vmSpring[valKey] - d * vmSpring[velKey];
      vmSpring[velKey] += accel * dt;
      vmSpring[valKey] += vmSpring[velKey] * dt;
    }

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

  syncArenaControls();
  syncCrosshairUi();
  syncFpsUi();
  recenterAim();
  equipWeapon(state.arena.weaponId || 'ak47');
  updateHudStats();
  requestAnimationFrame(animate);
}
