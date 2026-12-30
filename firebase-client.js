import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  EmailAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  linkWithCredential,
  updatePassword,
  sendEmailVerification,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export const BOOTSTRAP_ADMIN_EMAIL = 'chengniansun@gmail.com';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SAFE_EMBED_URL_REGEX = /^(https?:\/\/|\.\/)[^\s]+$/;

let app = null;
let auth = null;
let db = null;
let googleProvider = null;
let initialized = false;
let initError = null;

export function handleFirestoreError(error, operationType, path) {
  const currentUser = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser ? currentUser.uid : null,
      email: currentUser ? currentUser.email : null,
      emailVerified: currentUser ? currentUser.emailVerified : null,
      isAnonymous: currentUser ? currentUser.isAnonymous : null,
      tenantId: currentUser ? currentUser.tenantId : null,
      providerInfo:
        currentUser && Array.isArray(currentUser.providerData)
          ? currentUser.providerData.map((provider) => ({
              providerId: provider.providerId,
              email: provider.email,
            }))
          : [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function initFirebase() {
  if (initialized) {
    return { ready: Boolean(db), error: initError };
  }

  try {
    const res = await fetch('./firebase-applet-config.json', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Unable to load firebase-applet-config.json (HTTP ${res.status})`);
    }
    const cfg = await res.json();
    if (!cfg || !cfg.apiKey || !cfg.projectId || cfg.projectId === 'remixed-project-id') {
      throw new Error('Firebase configuration is missing or incomplete.');
    }

    app = getApps().length ? getApp() : initializeApp(cfg);
    // CRITICAL: Explicitly pass firestoreDatabaseId from firebase-applet-config.json
    db = getFirestore(app, cfg.firestoreDatabaseId);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    initialized = true;
    initError = null;

    if (typeof window !== 'undefined') {
      testConnection();
    }

    return { ready: true, error: null };
  } catch (err) {
    initialized = true;
    initError = err instanceof Error ? err.message : String(err);
    return { ready: false, error: initError };
  }
}

export function subscribeAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInAdmin() {
  if (!auth || !googleProvider) {
    throw new Error('Cloud authentication is unavailable.');
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signInAdminWithPassword(email, password) {
  if (!auth) {
    throw new Error('Cloud authentication is unavailable.');
  }
  const cleanEmail = String(email || '').trim();
  const cleanPassword = String(password || '');
  if (!cleanEmail || !cleanPassword) {
    throw new Error('Enter both your admin email and password.');
  }
  return signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
}

export function hasPasswordProvider(user) {
  if (!user || !Array.isArray(user.providerData)) return false;
  return user.providerData.some((p) => p && p.providerId === 'password');
}

export async function setAdminPassword(newPassword) {
  if (!auth || !auth.currentUser) {
    throw new Error('Sign in as Admin first to set a password.');
  }
  const pwd = String(newPassword || '');
  if (pwd.length < 6) {
    throw new Error('Admin password must be at least 6 characters.');
  }
  const user = auth.currentUser;
  if (hasPasswordProvider(user)) {
    await updatePassword(user, pwd);
    return 'updated';
  }
  if (!user.email) {
    throw new Error('Current account does not have an email address.');
  }
  const credential = EmailAuthProvider.credential(user.email, pwd);
  await linkWithCredential(user, credential);
  return 'linked';
}

export async function sendAdminVerificationEmail() {
  if (!auth || !auth.currentUser) {
    throw new Error('No signed-in account to verify.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadAdminUser() {
  if (!auth || !auth.currentUser) return null;
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}

export async function signOutAdmin() {
  if (!auth) return;
  return signOut(auth);
}

export async function checkIsAdmin(user) {
  if (!user || !user.emailVerified) return false;
  if (user.email && user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
    return true;
  }
  if (!db || !SAFE_ID_REGEX.test(user.uid)) return false;

  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

export function normalizeCloudUrl(rawUrl, allowEmpty = false) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return allowEmpty ? '' : null;
  if (/^(javascript|vbscript|data):/i.test(trimmed) || trimmed.startsWith('//')) {
    return null;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return SAFE_EMBED_URL_REGEX.test(trimmed) ? trimmed : null;
  }
  const normalized = trimmed.startsWith('./') ? trimmed : `./${trimmed.replace(/^\/+/, '')}`;
  return SAFE_EMBED_URL_REGEX.test(normalized) ? normalized : null;
}

export function sanitizeDocumentId(rawId, fallbackPrefix = 'game') {
  const cleaned = String(rawId || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  const candidate = cleaned || `${fallbackPrefix}-${Date.now().toString(36)}`;
  return SAFE_ID_REGEX.test(candidate) ? candidate : `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function mapDocToGame(docSnap) {
  const data = docSnap.data() || {};
  return {
    id: docSnap.id,
    title: String(data.title || '').trim(),
    category: String(data.category || 'Arcade').trim() || 'Arcade',
    description: String(data.description || 'Embedded browser game.').trim(),
    controls: String(data.controls || 'Keyboard or Mouse').trim(),
    thumbnail: String(data.thumbnail || '').trim(),
    featured: Boolean(data.featured),
    isPublished: data.isPublished !== false,
    source: 'cloud',
    createdBy: String(data.createdBy || ''),
    iframe: {
      src: String(data.iframeSrc || '').trim(),
      title: String(data.iframeTitle || `${data.title || 'Game'} Game`).trim(),
      allow: String(data.iframeAllow || 'fullscreen; autoplay').trim(),
      sandbox: String(
        data.iframeSandbox || 'allow-scripts allow-same-origin allow-forms allow-pointer-lock'
      ).trim(),
    },
  };
}

export function subscribePublishedGames(onGames, onError) {
  if (!db) {
    return () => {};
  }

  const path = 'games';
  const q = query(collection(db, path), where('isPublished', '==', true), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map(mapDocToGame)
        .filter((g) => g.title && g.iframe && g.iframe.src);
      onGames(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped);
      }
    }
  );
}

function buildValidatedGameFields(input) {
  const title = String(input.title || '').trim().slice(0, 80);
  const category = (String(input.category || 'Arcade').trim() || 'Arcade').slice(0, 30);
  const description = String(input.description || 'Embedded browser game.').trim().slice(0, 300);
  const controls = (String(input.controls || 'Keyboard or Mouse').trim() || 'Keyboard or Mouse').slice(0, 100);
  const thumbnail = normalizeCloudUrl(input.thumbnail || '', true);
  const iframeSrc = normalizeCloudUrl(input.iframeSrc || '', false);

  if (!title) throw new Error('Game title is required.');
  if (!iframeSrc || iframeSrc.length > 1000) {
    throw new Error('Enter a valid https:// URL or relative path for the iframe.');
  }
  if (thumbnail === null || thumbnail.length > 500) {
    throw new Error('Cover image must be a valid https:// URL or relative path.');
  }

  const iframeTitle = (String(input.iframeTitle || `${title} Game`).trim() || `${title} Game`).slice(0, 100);
  const iframeAllow = String(input.iframeAllow || 'fullscreen; autoplay').trim().slice(0, 120);
  const iframeSandbox = String(
    input.iframeSandbox || 'allow-scripts allow-same-origin allow-forms allow-pointer-lock'
  )
    .trim()
    .slice(0, 200);

  return {
    title,
    category,
    description,
    controls,
    thumbnail,
    iframeSrc,
    iframeTitle,
    iframeAllow,
    iframeSandbox,
    featured: Boolean(input.featured),
    isPublished: true,
  };
}

export async function clearOtherFeaturedGames(excludeId, currentCloudGames) {
  if (!db || !Array.isArray(currentCloudGames)) return;
  const toUnfeature = currentCloudGames.filter((g) => g.featured && g.id !== excludeId);
  for (const game of toUnfeature) {
    const path = `games/${game.id}`;
    try {
      await updateDoc(doc(db, 'games', game.id), {
        featured: false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function saveGlobalGame(input, existingId = '') {
  if (!db || !auth || !auth.currentUser) {
    throw new Error('Admin sign-in is required to save global games.');
  }

  const fields = buildValidatedGameFields(input);

  if (existingId) {
    const safeId = sanitizeDocumentId(existingId);
    const path = `games/${safeId}`;
    try {
      await updateDoc(doc(db, 'games', safeId), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
      return safeId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const gameId = sanitizeDocumentId(
    input.id || `${fields.title}-${Date.now().toString(36)}`
  );
  const path = `games/${gameId}`;

  try {
    await setDoc(doc(db, 'games', gameId), {
      ...fields,
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return gameId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGlobalGame(gameId) {
  if (!db || !auth || !auth.currentUser) {
    throw new Error('Admin sign-in is required to remove global games.');
  }
  const safeId = sanitizeDocumentId(gameId);
  const path = `games/${safeId}`;
  try {
    await deleteDoc(doc(db, 'games', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
