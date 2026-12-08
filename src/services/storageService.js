import { INDEXED_DB, STORAGE_KEYS } from '../constants/appConstants.js';
import { cloneSeedData } from '../constants/seedData.js';
import { normalizeStudents } from './studentService.js';

let database = null;

function readLocal(key) {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeLocal(key, value) {
  try {
    globalThis.localStorage?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function parseJson(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function initIndexedDb() {
  return new Promise((resolve) => {
    if (!globalThis.indexedDB) return resolve(null);
    try {
      const request = indexedDB.open(INDEXED_DB.name, INDEXED_DB.version);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(INDEXED_DB.store)) {
          db.createObjectStore(INDEXED_DB.store, { keyPath: 'key' });
        }
      };
      request.onsuccess = (event) => {
        database = event.target.result;
        resolve(database);
      };
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readIndexedDb(key) {
  return new Promise((resolve) => {
    if (!database) return resolve(null);
    try {
      const request = database.transaction(INDEXED_DB.store, 'readonly').objectStore(INDEXED_DB.store).get(key);
      request.onsuccess = () => resolve(request.result?.value ?? null);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function writeIndexedDb(key, value) {
  return new Promise((resolve) => {
    if (!database) return resolve(false);
    try {
      const transaction = database.transaction(INDEXED_DB.store, 'readwrite');
      transaction.objectStore(INDEXED_DB.store).put({ key, value, time: Date.now() });
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function markInitialized() {
  const local = writeLocal(STORAGE_KEYS.initialized, 'true');
  const idb = await writeIndexedDb(STORAGE_KEYS.initialized, 'true');
  return local || idb;
}

export function checkStorageHealth() {
  let localStorageAvailable = false;
  try {
    localStorage.setItem('__edu_storage_test', '1');
    localStorage.removeItem('__edu_storage_test');
    localStorageAvailable = true;
  } catch {
    localStorageAvailable = false;
  }
  return { localStorageAvailable, indexedDbAvailable: Boolean(database), persistent: localStorageAvailable || Boolean(database) };
}

export async function loadAppData() {
  await initIndexedDb();
  const currentRaw = readLocal(STORAGE_KEYS.students);
  const legacyV2Raw = readLocal(STORAGE_KEYS.legacyStudentsV2);
  const legacyV1Raw = readLocal(STORAGE_KEYS.legacyStudentsV1);
  const localInitialized = readLocal(STORAGE_KEYS.initialized) === 'true';
  const indexedInitialized = await readIndexedDb(STORAGE_KEYS.initialized);
  const initialized = localInitialized || indexedInitialized === true || indexedInitialized === 'true'
    || currentRaw !== null || legacyV2Raw !== null || legacyV1Raw !== null;

  let groups = parseJson(readLocal(STORAGE_KEYS.groups) || readLocal(STORAGE_KEYS.legacyGroupsV2));
  if (!groups) groups = await readIndexedDb('stageGroups');

  let students = parseJson(currentRaw || legacyV2Raw || legacyV1Raw);
  if (students === null) students = await readIndexedDb('students');

  if (!initialized) {
    const seed = cloneSeedData();
    await markInitialized();
    await Promise.all([saveStudents(seed.students), saveStageGroups(seed.stageGroups)]);
    return { ...seed, storage: checkStorageHealth(), seeded: true };
  }

  const seed = cloneSeedData();
  return {
    students: normalizeStudents(Array.isArray(students) ? students : []),
    stageGroups: groups && typeof groups === 'object' && !Array.isArray(groups) ? groups : seed.stageGroups,
    storage: checkStorageHealth(),
    seeded: false,
  };
}

export async function saveStudents(students) {
  await markInitialized();
  const json = JSON.stringify(students);
  const current = writeLocal(STORAGE_KEYS.students, json);
  writeLocal(STORAGE_KEYS.legacyStudentsV2, json);
  const idb = await writeIndexedDb('students', students);
  if (!current && !idb) throw new Error('تعذر حفظ بيانات الطلاب في المتصفح');
  return checkStorageHealth();
}

export async function saveStageGroups(stageGroups) {
  await markInitialized();
  const json = JSON.stringify(stageGroups);
  const current = writeLocal(STORAGE_KEYS.groups, json);
  writeLocal(STORAGE_KEYS.legacyGroupsV2, json);
  const idb = await writeIndexedDb('stageGroups', stageGroups);
  if (!current && !idb) throw new Error('تعذر حفظ بيانات المجموعات في المتصفح');
  return checkStorageHealth();
}

export const localRepository = {
  load: loadAppData,
  saveStudents,
  saveStageGroups,
  checkHealth: checkStorageHealth,
};
