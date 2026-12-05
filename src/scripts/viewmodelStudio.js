import * as THREE from 'three';
import {
  VIEWMODEL_PRESETS,
  generateViewmodelConVars,
} from '../utils/autoexecCompiler.js';
import { drawCrosshairOnCanvas } from '../utils/crosshairCanvas.js';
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
import { DEFAULT_FALLBACK_BACKDROP } from '../utils/mapBackdrops.js';
import { DEFAULT_VIEWMODEL, loadState, saveState } from '../utils/storage.js';
import { attachGlbDropHandler, notify } from './clientBridge.js';

const VIEWMODEL_MODELS = [
  { id: 'ak47', label: 'AK-47', url: '/models/ak47.glb' },
  { id: 'm4a4', label: 'M4A4', url: '/models/m4a4.glb' },
  { id: 'm4a1s', label: 'M4A1-S', url: '/models/m4a1s.glb' },
  { id: 'awp', label: 'AWP', url: '/models/awp.glb' },
  { id: 'famas', label: 'FAMAS', url: '/models/famas.glb' },
  { id: 'galil', label: 'Galil AR', url: '/models/galil.glb' },
  { id: 'mp9', label: 'MP9', url: '/models/mp9.glb' },
  { id: 'deagle', label: 'Desert Eagle', url: '/models/deagle.glb' },
  { id: 'usps', label: 'USP-S', url: '/models/usps.glb' },
  { id: 'glock', label: 'Glock-18', url: '/models/glock.glb' },
];

export function mountViewmodelPage() {
  const stageEl = document.getElementById('vm-stage');
  const glCanvas = document.getElementById('vm-webgl');
  const fallbackImg = document.getElementById('vm-fallback-bg');
  const hudCanvas = document.getElementById('vm-crosshair');
  if (!stageEl || !glCanvas) return;

  const state = loadState();
  const persist = () => saveState(state);

  const weaponSelectEl = document.getElementById('vm-weapon-select');
  const fovEl = document.getElementById('vm-fov');
  const xEl = document.getElementById('vm-offset-x');
  const yEl = document.getElementById('vm-offset-y');
  const zEl = document.getElementById('vm-offset-z');
  const leftHandEl = document.getElementById('vm-left-handed');
  const classicBobEl = document.getElementById('vm-classic-bob');
  const presetBtns = document.querySelectorAll('[data-vm-preset]');
  const resetBtn = document.getElementById('btn-vm-reset');
  const copyBtn = document.getElementById('btn-vm-copy');
  const previewCodeEl = document.getElementById('vm-convars-preview');
  const modelLabelEl = document.getElementById('vm-model-label');
  const mapBadgeEl = document.getElementById('vm-map-badge');

  const valEls = {
    fov: document.getElementById('val-vm-fov'),
    x: document.getElementById('val-vm-x'),
    y: document.getElementById('val-vm-y'),
    z: document.getElementById('val-vm-z'),
  };

  if (weaponSelectEl) {
    weaponSelectEl.innerHTML = VIEWMODEL_MODELS.map(
      (m) => `<option value="${m.id}">${m.label}</option>`,
    ).join('');
    const initId = VIEWMODEL_MODELS.some((m) => m.id === state.arena.weaponId) ? state.arena.weaponId : 'ak47';
    weaponSelectEl.value = initId;
  }

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.autoClear = false;
  } catch {
    glCanvas.classList.add('hidden');
    if (fallbackImg) {
      fallbackImg.src = DEFAULT_FALLBACK_BACKDROP;
      fallbackImg.classList.remove('hidden');
    }
  }

  const worldScene = new THREE.Scene();
  const { maxAniso, envTexture } = setupDust2Lighting(worldScene, renderer);

  const worldCamera = new THREE.PerspectiveCamera(74, 16 / 9, 0.05, 180);
  worldCamera.rotation.order = 'YXZ';
  worldCamera.position.set(1.5, 1.62, -7.2);
  worldCamera.rotation.set(0, -Math.PI / 2, 0);
  worldScene.add(worldCamera);

  // Depth-isolated PBR Viewmodel scene so gun never clips walls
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

  loadDust2Map(worldScene, maxAniso).then((res) => {
    const layout = computeDust2RangeLayout(res.mapMeshes, 14);
    worldCamera.position.copy(layout.cameraPos);
    worldCamera.rotation.set(0, layout.yaw, 0);
    if (res.isFallback) {
      worldScene.background = null;
      renderer?.setClearColor(0x000000, 0);
      if (fallbackImg) {
        fallbackImg.src = DEFAULT_FALLBACK_BACKDROP;
        fallbackImg.classList.remove('hidden');
      }
      if (mapBadgeEl) mapBadgeEl.textContent = 'CS2 1080p · de_dust2';
    } else if (mapBadgeEl) {
      mapBadgeEl.textContent = '3D de_dust2 · Long A';
    }
  });

  const viewmodelRig = new THREE.Group();
  vmCamera.add(viewmodelRig);

  let currentWeaponMesh = null;
  let activeModelKey = 'ak47';

  function applyViewmodelTransform() {
    const vm = state.viewmodel;
    const pose = FPS_POSES[activeModelKey] || FPS_POSES.ak47;
    const isLeft = Boolean(vm.leftHanded);
    const handSign = isLeft ? -1 : 1;

    vmCamera.fov = Math.max(54, Math.min(68, Number(vm.fov ?? 68)));
    vmCamera.updateProjectionMatrix();

    const xShift = (Number(vm.offsetX ?? 2.5) - 2.5) * 0.028;
    const yShift = -(Number(vm.offsetY ?? 0)) * 0.038;
    const zShift = (Number(vm.offsetZ ?? -1.5) + 1.5) * 0.028;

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

  function mountWeapon(normalized, label) {
    if (currentWeaponMesh) viewmodelRig.remove(currentWeaponMesh);
    currentWeaponMesh = normalized;
    activeModelKey = normalized.userData?.modelKey || 'ak47';
    viewmodelRig.add(currentWeaponMesh);
    if (modelLabelEl) modelLabelEl.textContent = label;
    applyViewmodelTransform();
  }

  async function selectWeapon(id) {
    const entry = VIEWMODEL_MODELS.find((m) => m.id === id) || VIEWMODEL_MODELS[0];
    activeModelKey = inferModelKey(entry.url);
    try {
      const normalized = await loadNormalizedWeapon(entry.url);
      mountWeapon(normalized, `${entry.label} · HD`);
    } catch {
      notify('error', `Failed to load ${entry.url}`);
    }
  }

  attachGlbDropHandler(stageEl, async (file) => {
    const normalized = await loadNormalizedWeaponFromFile(file);
    mountWeapon(normalized, file.name);
    notify('success', file.name);
  });

  function syncUi() {
    const vm = state.viewmodel;
    if (fovEl) fovEl.value = String(vm.fov);
    if (xEl) xEl.value = String(vm.offsetX);
    if (yEl) yEl.value = String(vm.offsetY);
    if (zEl) zEl.value = String(vm.offsetZ);
    if (leftHandEl) leftHandEl.checked = Boolean(vm.leftHanded);
    if (classicBobEl) classicBobEl.checked = vm.classicBob !== false;

    if (valEls.fov) valEls.fov.textContent = String(vm.fov);
    if (valEls.x) valEls.x.textContent = Number(vm.offsetX).toFixed(1);
    if (valEls.y) valEls.y.textContent = Number(vm.offsetY).toFixed(1);
    if (valEls.z) valEls.z.textContent = Number(vm.offsetZ).toFixed(1);

    presetBtns.forEach((btn) => {
      const isActive = Number(vm.presetpos) === Number(btn.dataset.vmPreset);
      btn.classList.toggle('border-white/25', isActive);
      btn.classList.toggle('bg-zinc-800', isActive);
      btn.classList.toggle('text-zinc-50', isActive);
      btn.classList.toggle('border-white/10', !isActive);
      btn.classList.toggle('bg-[#09090b]', !isActive);
      btn.classList.toggle('text-zinc-400', !isActive);
    });

    if (previewCodeEl) {
      previewCodeEl.textContent = generateViewmodelConVars(vm);
    }
    applyViewmodelTransform();
  }

  function updateVm(patch) {
    Object.assign(state.viewmodel, patch);
    syncUi();
    persist();
  }

  weaponSelectEl?.addEventListener('change', () => {
    state.arena.weaponId = weaponSelectEl.value;
    persist();
    selectWeapon(weaponSelectEl.value);
  });

  fovEl?.addEventListener('input', () => updateVm({ fov: Number(fovEl.value), presetpos: 0 }));
  xEl?.addEventListener('input', () => updateVm({ offsetX: Number(xEl.value), presetpos: 0 }));
  yEl?.addEventListener('input', () => updateVm({ offsetY: Number(yEl.value), presetpos: 0 }));
  zEl?.addEventListener('input', () => updateVm({ offsetZ: Number(zEl.value), presetpos: 0 }));
  leftHandEl?.addEventListener('change', () => updateVm({ leftHanded: leftHandEl.checked }));
  classicBobEl?.addEventListener('change', () => updateVm({ classicBob: classicBobEl.checked }));

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = VIEWMODEL_PRESETS[Number(btn.dataset.vmPreset)];
      if (preset) {
        updateVm({
          fov: preset.fov,
          offsetX: preset.offsetX,
          offsetY: preset.offsetY,
          offsetZ: preset.offsetZ,
          presetpos: preset.presetpos,
        });
      }
    });
  });

  resetBtn?.addEventListener('click', () => updateVm({ ...DEFAULT_VIEWMODEL }));

  copyBtn?.addEventListener('click', async () => {
    const txt = generateViewmodelConVars(state.viewmodel);
    try {
      await navigator.clipboard.writeText(txt);
      notify('success', 'ConVars copied!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      notify('success', 'ConVars copied!');
    }
  });

  const hudCtx = hudCanvas ? hudCanvas.getContext('2d') : null;
  let stageWidth = 800;
  let stageHeight = 450;

  function handleResize() {
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    stageWidth = rect.width;
    stageHeight = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (renderer) renderer.setSize(stageWidth, stageHeight, false);
    worldCamera.aspect = stageWidth / stageHeight;
    worldCamera.updateProjectionMatrix();
    vmCamera.aspect = stageWidth / stageHeight;
    vmCamera.updateProjectionMatrix();
    if (hudCanvas && hudCtx) {
      hudCanvas.width = Math.round(stageWidth * dpr);
      hudCanvas.height = Math.round(stageHeight * dpr);
      hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  new ResizeObserver(handleResize).observe(stageEl);
  handleResize();

  function animate(now) {
    requestAnimationFrame(animate);
    if (currentWeaponMesh) {
      const bobScale = state.viewmodel.classicBob !== false ? 0.0014 : 0.0034;
      currentWeaponMesh.position.y = Math.sin(now * 0.0024) * bobScale;
      currentWeaponMesh.rotation.z = Math.cos(now * 0.0015) * (bobScale * 1.1);
    }
    if (renderer) {
      renderer.clear();
      renderer.render(worldScene, worldCamera);
      renderer.clearDepth();
      renderer.render(vmScene, vmCamera);
    }
    if (hudCtx) {
      drawCrosshairOnCanvas(hudCtx, stageWidth, stageHeight, state.crosshair, 0, { x: 0, y: 0 }, 1.65);
    }
  }

  syncUi();
  selectWeapon(weaponSelectEl?.value || 'ak47');
  requestAnimationFrame(animate);
}
