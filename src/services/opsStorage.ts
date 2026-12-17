import type { OperationsSaveState } from '../types/operations';

const DB_NAME = 'ir_ops_ai_simulator_db';
const DB_VERSION = 1;
const STORE_STATE = 'masterState';

function openOpsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE, { keyPath: 'id' });
      }
    };
  });
}

export async function loadOperationsState(): Promise<OperationsSaveState | null> {
  const db = await openOpsDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_STATE, 'readonly');
    const req = tx.objectStore(STORE_STATE).get('ops_master_state');
    req.onsuccess = () => resolve((req.result as OperationsSaveState) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOperationsState(state: OperationsSaveState): Promise<void> {
  const db = await openOpsDB();
  const payload: OperationsSaveState = {
    ...state,
    id: 'ops_master_state',
    lastSavedAt: new Date().toISOString(),
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_STATE, 'readwrite');
    const req = tx.objectStore(STORE_STATE).put(payload);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function resetOperationsState(): Promise<void> {
  const db = await openOpsDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_STATE, 'readwrite');
    const req = tx.objectStore(STORE_STATE).delete('ops_master_state');
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
