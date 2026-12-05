import Swal from 'sweetalert2';
import { translateKey } from '../utils/i18n.js';

export function t(key, vars = {}) {
  const dict = typeof window !== 'undefined' && window.__CS2_I18N__ ? window.__CS2_I18N__ : {};
  return translateKey(dict, key, vars);
}

export function notify(icon, title) {
  Swal.fire({
    toast: true,
    position: 'bottom-end',
    showConfirmButton: false,
    timer: 2300,
    timerProgressBar: true,
    background: '#18181b',
    color: '#fafafa',
    customClass: {
      popup: 'border border-white/15 shadow-xl rounded-xl text-sm',
    },
    icon,
    title,
  });
}

export function attachGlbDropHandler(dropZoneEl, onLoaded) {
  if (!dropZoneEl || typeof onLoaded !== 'function') return;

  dropZoneEl.addEventListener('dragover', (e) => {
    const hasFiles = e.dataTransfer?.types && Array.from(e.dataTransfer.types).includes('Files');
    if (hasFiles) {
      e.preventDefault();
      dropZoneEl.classList.add('ring-2', 'ring-amber-500/60');
    }
  });

  dropZoneEl.addEventListener('dragleave', () => {
    dropZoneEl.classList.remove('ring-2', 'ring-amber-500/60');
  });

  dropZoneEl.addEventListener('drop', async (e) => {
    const file = e.dataTransfer?.files?.[0];
    dropZoneEl.classList.remove('ring-2', 'ring-amber-500/60');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb')) return;
    e.preventDefault();
    try {
      await onLoaded(file);
    } catch {
      notify('error', `Failed to load ${file.name}`);
    }
  });
}
