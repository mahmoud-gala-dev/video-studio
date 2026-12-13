// Keyframe images are large, so they live in IndexedDB instead of localStorage.

const DB_NAME = 'vs-media';
const STORE = 'frames';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('no-indexeddb'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'key' });
        store.createIndex('project', 'project', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putFrame(projectId, shotKey, dataUrl) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ key: `${projectId}:${shotKey}`, project: projectId, shot: shotKey, dataUrl, ts: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (e) {
    return false;
  }
}

export async function getProjectFrames(projectId) {
  try {
    const db = await openDb();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const idx = tx.objectStore(STORE).index('project');
      const req = idx.getAll(projectId);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const map = {};
    rows.forEach((r) => {
      map[r.shot] = r.dataUrl;
    });
    return map;
  } catch (e) {
    return {};
  }
}

export async function deleteFrame(projectId, shotKey) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(`${projectId}:${shotKey}`);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (e) {
    return false;
  }
}

export async function deleteProjectFrames(projectId) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const idx = tx.objectStore(STORE).index('project');
      const req = idx.getAllKeys(projectId);
      req.onsuccess = () => {
        (req.result || []).forEach((k) => tx.objectStore(STORE).delete(k));
      };
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (e) {
    return false;
  }
}

/** Downscale an image data URL so stored frames stay small. */
export async function shrinkDataUrl(dataUrl, maxWidth = 1280, quality = 0.82) {
  if (!dataUrl || !dataUrl.startsWith('data:image')) return dataUrl;
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = dataUrl;
    });
    const scale = Math.min(1, maxWidth / (img.width || maxWidth));
    const w = Math.round((img.width || maxWidth) * scale);
    const h = Math.round((img.height || maxWidth) * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const out = canvas.toDataURL('image/jpeg', quality);
    return out.length < dataUrl.length ? out : dataUrl;
  } catch (e) {
    return dataUrl;
  }
}
