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

function getSlotOffsetFromSnapshotId(snapshotId) {
  return String(snapshotId || "").startsWith("snapB_") ? SLOT_SIZE : 0;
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
    const jsonStr = JSON.stringify(payloadObj);
    const totalChunks = Math.max(1, Math.ceil(jsonStr.length / CHUNK_CHAR_SIZE));
    if (totalChunks > MAX_CHUNKS) {
      throw new Error("cloud-payload-too-large");
    }

    // Atomic A/B double-buffering: write into the INACTIVE slot so an interrupted upload
    // NEVER corrupts the currently committed snapshot in the active slot!
    let prevSnapId = "";
    try {
      const prevMeta = await this.getCloudMeta(uid);
      prevSnapId = String(prevMeta?.snapshotId || "");
    } catch {}
    const useDoubleBuffer = totalChunks <= SLOT_SIZE;
    const prevWasB = prevSnapId.startsWith("snapB_");
    const nextSlotB = useDoubleBuffer ? !prevWasB : false;
    const slotOffset = nextSlotB ? SLOT_SIZE : 0;
    const prefix = useDoubleBuffer ? (nextSlotB ? "snapB_" : "snapA_") : "snap_";

    const updatedAt = new Date().toISOString();
    const snapshotId = `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    // 1. Write all chunks into the inactive slot first in parallel batches of 4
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

    // 2. Commit metadata pointer atomically ONLY after all chunks succeeded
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

    // 3. Best-effort cleanup of stale chunks outside active [slotOffset .. slotOffset + totalChunks - 1]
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
      const payload = JSON.parse(chunks.join(""));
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
