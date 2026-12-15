import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAZQg5mzOIBjiDiBlzjJ7j-kr4oXjV77bA",
  authDomain: "life-deck-2d13a.firebaseapp.com",
  projectId: "life-deck-2d13a",
  storageBucket: "life-deck-2d13a.firebasestorage.app",
  messagingSenderId: "397882051939",
  appId: "1:397882051939:web:e83cd0dcf0d810bce51756",
  measurementId: "G-7ER69ED2MB"
};

const CHUNK_CHAR_SIZE = 480000;
const SLOT_SIZE = 30;
const MAX_CHUNKS = 60;
const MEDIA_REF_PREFIX = "__lams_media__:";
const MAX_MEDIA_DOC_CHARS = 680000;
const MEDIA_COMPRESS_THRESHOLD = 140000; // ~105 KB
const MEDIA_IDB_NAME = "lams_cloud_media_v1";
const MEDIA_IDB_STORE = "blobs";

const cloudImgCache = new Map();
const mediaMemCache = new Map();
const uploadedMediaByUid = new Map();

function getSlotOffsetFromSnapshotId(snapshotId) {
  return String(snapshotId || "").startsWith("snapB_") ? SLOT_SIZE : 0;
}

function computeMediaId(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 255);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `m_${hex1}${hex2}_${str.length}`;
}

function getUploadedSet(uid) {
  if (!uploadedMediaByUid.has(uid)) {
    const s = new Set();
    try {
      const raw = localStorage.getItem(`lams_cloud_media_ids_${uid}`);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach((id) => { if (typeof id === "string") s.add(id); });
      }
    } catch {}
    uploadedMediaByUid.set(uid, s);
  }
  return uploadedMediaByUid.get(uid);
}

function saveUploadedSet(uid) {
  try {
    const s = uploadedMediaByUid.get(uid);
    if (!s) return;
    localStorage.setItem(`lams_cloud_media_ids_${uid}`, JSON.stringify(Array.from(s)));
  } catch {}
}

let mediaDbPromise = null;
function openMediaCacheDb() {
  if (mediaDbPromise) return mediaDbPromise;
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  mediaDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(MEDIA_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(MEDIA_IDB_STORE)) {
          idb.createObjectStore(MEDIA_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return mediaDbPromise;
}

async function mediaCacheGet(id) {
  if (mediaMemCache.has(id)) return mediaMemCache.get(id);
  try {
    const idb = await openMediaCacheDb();
    if (!idb) return null;
    const val = await new Promise((resolve) => {
      const tx = idb.transaction(MEDIA_IDB_STORE, "readonly");
      const req = tx.objectStore(MEDIA_IDB_STORE).get(id);
      req.onsuccess = () => resolve(typeof req.result === "string" ? req.result : null);
      req.onerror = () => resolve(null);
    });
    if (val) {
      if (mediaMemCache.size > 400) mediaMemCache.clear();
      mediaMemCache.set(id, val);
    }
    return val;
  } catch {
    return null;
  }
}

async function mediaCacheSet(id, dataUrl) {
  if (!id || typeof dataUrl !== "string") return;
  if (mediaMemCache.size > 400) mediaMemCache.clear();
  mediaMemCache.set(id, dataUrl);
  try {
    const idb = await openMediaCacheDb();
    if (!idb) return;
    await new Promise((resolve) => {
      const tx = idb.transaction(MEDIA_IDB_STORE, "readwrite");
      tx.objectStore(MEDIA_IDB_STORE).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
}

function getImgCacheKey(str, maxDim, quality, forceJpeg) {
  return `${maxDim}_${quality}_${forceJpeg ? 1 : 0}_${str.length}_${str.slice(0, 48)}_${str.slice(-24)}`;
}

function compressDataUrlForCloud(dataUrl, maxDim = 960, quality = 0.76, forceJpeg = false) {
  const key = getImgCacheKey(dataUrl, maxDim, quality, forceJpeg);
  if (cloudImgCache.has(key)) return Promise.resolve(cloudImgCache.get(key));

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const origW = img.naturalWidth || img.width || 1;
          const origH = img.naturalHeight || img.height || 1;
          const scale = Math.min(1, maxDim / Math.max(origW, origH));
          const w = Math.max(1, Math.round(origW * scale));
          const h = Math.max(1, Math.round(origH * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) { resolve(dataUrl); return; }

          const isPng = !forceJpeg && dataUrl.startsWith("data:image/png");
          if (!isPng) {
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);

          let out = "";
          if (isPng) {
            const webp = canvas.toDataURL("image/webp", quality);
            out = (webp && webp.startsWith("data:image/webp")) ? webp : canvas.toDataURL("image/png");
          } else {
            out = canvas.toDataURL("image/jpeg", quality);
          }
          const best = out && out.length > 0 && out.length < dataUrl.length ? out : dataUrl;
          if (cloudImgCache.size > 600) cloudImgCache.clear();
          cloudImgCache.set(key, best);
          resolve(best);
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    } catch {
      resolve(dataUrl);
    }
  });
}

async function normalizeMediaDataUrl(dataUrl) {
  let out = dataUrl;
  if (out.length > MEDIA_COMPRESS_THRESHOLD) {
    out = await compressDataUrlForCloud(out, 960, 0.76, false);
  }
  if (out.length > MAX_MEDIA_DOC_CHARS) {
    out = await compressDataUrlForCloud(out, 720, 0.65, false);
  }
  if (out.length > MAX_MEDIA_DOC_CHARS) {
    out = await compressDataUrlForCloud(out, 640, 0.58, true);
  }
  return out;
}

async function extractMediaRefs(node, mediaMap) {
  if (typeof node === "string") {
    if (node.startsWith("data:image/") && node.length > 1024) {
      const normalized = await normalizeMediaDataUrl(node);
      if (normalized.length <= MAX_MEDIA_DOC_CHARS) {
        const mediaId = computeMediaId(normalized);
        if (!mediaMap.has(mediaId)) mediaMap.set(mediaId, normalized);
        return MEDIA_REF_PREFIX + mediaId;
      }
      return normalized;
    }
    return node;
  }
  if (Array.isArray(node)) {
    const out = new Array(node.length);
    for (let i = 0; i < node.length; i++) {
      out[i] = await extractMediaRefs(node[i], mediaMap);
    }
    return out;
  }
  if (node && typeof node === "object") {
    const out = {};
    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      // Skip local trash bins in Cloud sync to avoid syncing deleted photos
      if (k === "placeTrash" || k === "wrapTrash" || k === "todoTrash") continue;
      out[k] = await extractMediaRefs(node[k], mediaMap);
    }
    return out;
  }
  return node;
}

function collectMediaRefIds(node, idSet) {
  if (typeof node === "string") {
    if (node.startsWith(MEDIA_REF_PREFIX)) {
      const id = node.slice(MEDIA_REF_PREFIX.length);
      if (id) idSet.add(id);
    }
    return;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) collectMediaRefIds(node[i], idSet);
    return;
  }
  if (node && typeof node === "object") {
    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) collectMediaRefIds(node[keys[i]], idSet);
  }
}

function hydrateMediaRefs(node, resolvedMap) {
  if (typeof node === "string") {
    if (node.startsWith(MEDIA_REF_PREFIX)) {
      const id = node.slice(MEDIA_REF_PREFIX.length);
      return resolvedMap.get(id) || "";
    }
    return node;
  }
  if (Array.isArray(node)) {
    const out = new Array(node.length);
    for (let i = 0; i < node.length; i++) out[i] = hydrateMediaRefs(node[i], resolvedMap);
    return out;
  }
  if (node && typeof node === "object") {
    const out = {};
    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      out[k] = hydrateMediaRefs(node[k], resolvedMap);
    }
    return out;
  }
  return node;
}

let app = null;
let auth = null;
let db = null;
let currentUser = null;
let authResolved = false;
const authListeners = new Set();

function serializeUser(u) {
  if (!u) return null;
  return {
    uid: u.uid,
    email: u.email || "",
    displayName: u.displayName || "",
    photoURL: u.photoURL || ""
  };
}

function notifyAuthListeners() {
  const safe = serializeUser(currentUser);
  authListeners.forEach((fn) => {
    try { fn(safe); } catch {}
  });
}

try {
  app = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getFirestore(app);

  // Resolve any pending mobile redirect sign-in silently
  getRedirectResult(auth).catch(() => {});

  onAuthStateChanged(auth, (user) => {
    currentUser = user || null;
    authResolved = true;
    notifyAuthListeners();
  });
} catch (err) {
  console.warn("[LamsCloud] Firebase init skipped (offline or unavailable):", err);
}

const LamsCloud = {
  isReady() {
    return Boolean(app && auth && db);
  },

  isAuthResolved() {
    return authResolved;
  },

  getUser() {
    return serializeUser(currentUser);
  },

  onAuthChange(cb) {
    if (typeof cb !== "function") return () => {};
    authListeners.add(cb);
    if (authResolved) {
      try { cb(serializeUser(currentUser)); } catch {}
    }
    return () => authListeners.delete(cb);
  },

  async signInGoogle() {
    if (!auth) throw new Error("cloud-unavailable");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const cred = await signInWithPopup(auth, provider);
      return serializeUser(cred?.user);
    } catch (err) {
      const code = String(err?.code || "");
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        await signInWithRedirect(auth, provider);
        return null;
      }
      throw err;
    }
  },

  async signInEmail(email, password) {
    if (!auth) throw new Error("cloud-unavailable");
    const cred = await signInWithEmailAndPassword(auth, String(email || "").trim(), String(password || ""));
    return serializeUser(cred?.user);
  },

  async signUpEmail(email, password) {
    if (!auth) throw new Error("cloud-unavailable");
    const cred = await createUserWithEmailAndPassword(auth, String(email || "").trim(), String(password || ""));
    return serializeUser(cred?.user);
  },

  async resetPassword(email) {
    if (!auth) throw new Error("cloud-unavailable");
    await sendPasswordResetEmail(auth, String(email || "").trim());
  },

  async signOutUser() {
    if (!auth) return;
    await signOut(auth);
  },

  async getCloudMeta(uid) {
    if (!db || !uid) return null;
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    return snap.data() || null;
  },

  subscribeCloudMeta(uid, onUpdate) {
    if (!db || !uid || typeof onUpdate !== "function") return () => {};
    try {
      return onSnapshot(
        doc(db, "users", uid),
        (snap) => {
          try { onUpdate(snap.exists() ? (snap.data() || null) : null); } catch {}
        },
        () => {}
      );
    } catch {
      return () => {};
    }
  },

  async pushBackupToCloud(uid, payloadObj, { deviceId = "", appVersion = "", itemCount = 0 } = {}) {
    if (!db || !uid) throw new Error("cloud-unavailable");

    // 1. Check previous metadata for A/B slot & whether Cloud was wiped
    let prevSnapId = "";
    try {
      const prevMeta = await this.getCloudMeta(uid);
      prevSnapId = String(prevMeta?.snapshotId || "");
    } catch {}
    const uploadedSet = getUploadedSet(uid);
    if (!prevSnapId) uploadedSet.clear();

    // 2. Separate all photos/media into deduplicated users/{uid}/media/{mediaId} docs
    const mediaMap = new Map();
    const slimPayload = await extractMediaRefs(payloadObj, mediaMap);
    const updatedAt = new Date().toISOString();

    const toUpload = [];
    for (const [mediaId, dataUrl] of mediaMap.entries()) {
      await mediaCacheSet(mediaId, dataUrl);
      if (!uploadedSet.has(mediaId)) {
        toUpload.push([mediaId, dataUrl]);
      }
    }

    // Upload only NEW photos in parallel batches of 5 (existing photos are never re-uploaded!)
    const MEDIA_BATCH = 5;
    for (let start = 0; start < toUpload.length; start += MEDIA_BATCH) {
      const batch = [];
      for (let i = start; i < Math.min(toUpload.length, start + MEDIA_BATCH); i++) {
        const [mediaId, dataUrl] = toUpload[i];
        batch.push(
          setDoc(doc(db, "users", uid, "media", mediaId), {
            data: dataUrl,
            size: dataUrl.length,
            updatedAt
          }).then(() => {
            uploadedSet.add(mediaId);
          })
        );
      }
      await Promise.all(batch);
    }
    if (toUpload.length > 0) saveUploadedSet(uid);

    // 3. Serialize the lightweight text-only payload (typically 1 tiny chunk!)
    const jsonStr = JSON.stringify(slimPayload);
    const totalChunks = Math.max(1, Math.ceil(jsonStr.length / CHUNK_CHAR_SIZE));
    if (totalChunks > MAX_CHUNKS) {
      throw new Error("cloud-payload-too-large");
    }

    // Atomic A/B double-buffering: write into the INACTIVE slot so an interrupted upload
    // NEVER corrupts the currently committed snapshot in the active slot!
    const useDoubleBuffer = totalChunks <= SLOT_SIZE;
    const prevWasB = prevSnapId.startsWith("snapB_");
    const nextSlotB = useDoubleBuffer ? !prevWasB : false;
    const slotOffset = nextSlotB ? SLOT_SIZE : 0;
    const prefix = useDoubleBuffer ? (nextSlotB ? "snapB_" : "snapA_") : "snap_";
    const snapshotId = `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    // 4. Write text chunks into the inactive slot first
    const BATCH_SIZE = 4;
    for (let start = 0; start < totalChunks; start += BATCH_SIZE) {
      const batch = [];
      for (let i = start; i < Math.min(totalChunks, start + BATCH_SIZE); i++) {
        const chunkIdx = slotOffset + i;
        const slice = jsonStr.slice(i * CHUNK_CHAR_SIZE, (i + 1) * CHUNK_CHAR_SIZE);
        batch.push(
          setDoc(doc(db, "users", uid, "syncChunks", `chunk_${chunkIdx}`), {
            snapshotId,
            index: chunkIdx,
            data: slice,
            updatedAt
          })
        );
      }
      await Promise.all(batch);
    }

    // 5. Commit metadata pointer atomically ONLY after all media + text chunks succeeded
    const userObj = serializeUser(currentUser);
    const meta = {
      email: String(userObj?.email || "").slice(0, 160),
      displayName: String(userObj?.displayName || "").slice(0, 120),
      updatedAt,
      deviceId: String(deviceId || "").slice(0, 80),
      appVersion: String(appVersion || "").slice(0, 24),
      snapshotId,
      chunkCount: totalChunks,
      itemCount: Math.max(0, Math.min(100000, Math.round(Number(itemCount) || 0)))
    };
    await setDoc(doc(db, "users", uid), meta);

    // 6. Best-effort cleanup of stale chunks outside active [slotOffset .. slotOffset + totalChunks - 1]
    try {
      const allSnap = await getDocs(collection(db, "users", uid, "syncChunks"));
      const deletions = [];
      allSnap.forEach((d) => {
        const dData = d.data();
        const idx = Number(dData?.index);
        if (!Number.isInteger(idx) || idx < slotOffset || idx >= slotOffset + totalChunks || dData?.snapshotId !== snapshotId) {
          deletions.push(deleteDoc(d.ref).catch(() => {}));
        }
      });
      if (deletions.length > 0) await Promise.all(deletions);
    } catch {}

    return meta;
  },

  async pullBackupFromCloud(uid) {
    if (!db || !uid) throw new Error("cloud-unavailable");
    const attemptPull = async () => {
      const meta = await this.getCloudMeta(uid);
      if (!meta || !meta.snapshotId || !Number.isInteger(meta.chunkCount) || meta.chunkCount < 1) {
        return null;
      }
      const slotOffset = getSlotOffsetFromSnapshotId(meta.snapshotId);
      const reads = [];
      for (let i = 0; i < meta.chunkCount; i++) {
        reads.push(getDoc(doc(db, "users", uid, "syncChunks", `chunk_${slotOffset + i}`)));
      }
      const snaps = await Promise.all(reads);
      const chunks = new Array(meta.chunkCount);
      for (let i = 0; i < meta.chunkCount; i++) {
        const cSnap = snaps[i];
        if (!cSnap.exists()) {
          console.warn("[LamsCloud] missing chunk", slotOffset + i, "for", meta.snapshotId);
          throw new Error("cloud-snapshot-incomplete");
        }
        const cData = cSnap.data();
        if (!cData || cData.snapshotId !== meta.snapshotId || typeof cData.data !== "string") {
          console.warn("[LamsCloud] chunk mismatch", slotOffset + i, "expected", meta.snapshotId, "got", cData?.snapshotId);
          throw new Error("cloud-snapshot-mismatch");
        }
        chunks[i] = cData.data;
      }
      let payload = JSON.parse(chunks.join(""));

      // Hydrate separated media refs (checking local IndexedDB cache first -> only fetch missing photos!)
      const refIds = new Set();
      collectMediaRefIds(payload, refIds);
      if (refIds.size > 0) {
        const uploadedSet = getUploadedSet(uid);
        const resolvedMap = new Map();
        const missingIds = [];
        for (const id of refIds) {
          const cached = await mediaCacheGet(id);
          if (cached) {
            resolvedMap.set(id, cached);
            uploadedSet.add(id);
          } else {
            missingIds.push(id);
          }
        }
        const FETCH_BATCH = 8;
        for (let start = 0; start < missingIds.length; start += FETCH_BATCH) {
          const slice = missingIds.slice(start, start + FETCH_BATCH);
          const mSnaps = await Promise.all(
            slice.map((id) => getDoc(doc(db, "users", uid, "media", id)).catch(() => null))
          );
          for (let i = 0; i < slice.length; i++) {
            const id = slice[i];
            const ms = mSnaps[i];
            const dataUrl = ms && ms.exists() ? ms.data()?.data : "";
            if (typeof dataUrl === "string" && dataUrl.length > 0) {
              resolvedMap.set(id, dataUrl);
              uploadedSet.add(id);
              await mediaCacheSet(id, dataUrl);
            }
          }
        }
        if (missingIds.length > 0) saveUploadedSet(uid);
        payload = hydrateMediaRefs(payload, resolvedMap);
      }

      return { meta, payload };
    };

    try {
      return await attemptPull();
    } catch (err) {
      const msg = String(err?.message || "");
      if (msg === "cloud-snapshot-mismatch" || msg === "cloud-snapshot-incomplete") {
        // Another device may be mid-upload -> wait briefly and retry once
        await new Promise((r) => setTimeout(r, 1500));
        return await attemptPull();
      }
      throw err;
    }
  }
};

window.LamsCloud = LamsCloud;
window.dispatchEvent(new CustomEvent("lams-cloud-ready"));
