import type {
  DutyAssignment,
  EmployeeProfile,
  GameSettings,
  JourneySimulationState,
  TrainDefinition,
} from '../types/railway';
import { MEDIA_ASSETS } from '../assets/media';

const DB_NAME = 'ir_tte_simulator_db';
const DB_VERSION = 1;

const STORES = {
  EMPLOYEES: 'employees',
  SESSIONS: 'sessions',
  DUTIES: 'duties',
  JOURNEYS: 'journeys',
  SETTINGS: 'settings',
  CUSTOM_TRAINS: 'customTrains',
} as const;

export const DEFAULT_SETTINGS: GameSettings = {
  id: 'user_settings',
  masterVolume: 0.75,
  ambientVolume: 0.6,
  sfxVolume: 0.85,
  announcementsEnabled: true,
  graphicsQuality: 'FHD_HIGH',
  controlScheme: 'AUTO',
  showCoachLabels: true,
  timeScale: 1,
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.EMPLOYEES)) {
        db.createObjectStore(STORES.EMPLOYEES, { keyPath: 'employeeId' });
      }
      if (!db.objectStoreNames.contains(STORES.SESSIONS)) {
        db.createObjectStore(STORES.SESSIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.DUTIES)) {
        const dutyStore = db.createObjectStore(STORES.DUTIES, { keyPath: 'id' });
        dutyStore.createIndex('employeeId', 'employeeId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.JOURNEYS)) {
        db.createObjectStore(STORES.JOURNEYS, { keyPath: 'dutyId' });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.CUSTOM_TRAINS)) {
        db.createObjectStore(STORES.CUSTOM_TRAINS, { keyPath: 'trainNumber' });
      }
    };
  });
}

async function idbGet<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(storeName: string, key: IDBValidKey): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function generateSaltHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 60000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hashArray = Array.from(new Uint8Array(derivedBits));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHash: string
): Promise<boolean> {
  const computed = await hashPassword(password, saltHex);
  return computed === expectedHash;
}

export interface ActiveSession {
  id: 'active';
  employeeId: string;
  activeDutyId: string | null;
  loggedInAt: string;
}

export async function ensureDemoEmployee(): Promise<EmployeeProfile> {
  const existing = await idbGet<EmployeeProfile>(STORES.EMPLOYEES, 'TTE-NR-4021');
  if (existing) {
    return existing;
  }
  const salt = generateSaltHex();
  const passwordHash = await hashPassword('Railways@2026', salt);
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);

  const demo: EmployeeProfile = {
    employeeId: 'TTE-NR-4021',
    passwordHash,
    salt,
    name: 'Rajeshwar Sharma',
    designation: 'Probationary TTE',
    division: 'Delhi Division (DLI)',
    zone: 'Northern Railway (NR)',
    photoUrl: MEDIA_ASSETS.ttePortrait,
    experienceXp: 120,
    level: 1,
    completedDutiesCount: 1,
    totalPassengersChecked: 64,
    totalIrregularitiesHandled: 4,
    totalPenaltiesCollected: 1850,
    totalVacanciesAllotted: 3,
    averageRating: 4.4,
    baseSalarySimulated: 29200,
    runningAllowanceSimulated: 6400,
    casualLeaveBalance: 10,
    earnedLeaveBalance: 15,
    restDaysEarned: 2,
    achievements: ['First Sign-On Completed', 'Zero Complaint Shift'],
    attendanceHistory: [
      {
        id: 'att-init-1',
        date: today,
        trainNumber: '12417',
        trainName: 'Prayagraj Express',
        reportingStation: 'PRYJ',
        signOnTime: '21:30',
        signOffTime: '07:05',
        status: 'PRESENT',
        hoursWorked: 9.5,
      },
    ],
    leaveHistory: [
      {
        id: 'lv-1',
        type: 'REST',
        startDate: today,
        endDate: today,
        days: 1,
        reason: 'Mandatory 16-hr Headquarter Rest after night duty',
        status: 'Approved',
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        title: 'Simulated Duty Roster Published',
        message: 'You are rostered for today’s express check duty. Report at the Crew Lobby 30 minutes prior to departure.',
        timestamp: nowIso,
        read: false,
        category: 'DUTY',
      },
      {
        id: 'notif-2',
        title: 'HHT Chart Sync Ready',
        message: 'Hand-Held Terminal offline simulation chart module initialized for Sleeper, 3AC, 2AC, and Chair Car coaches.',
        timestamp: nowIso,
        read: false,
        category: 'SYSTEM',
      },
    ],
    createdAt: nowIso,
    lastLoginAt: nowIso,
  };

  await idbPut(STORES.EMPLOYEES, demo);
  return demo;
}

export async function registerEmployee(params: {
  employeeId: string;
  password: string;
  name: string;
  division: string;
  zone: string;
  photoUrl?: string;
}): Promise<EmployeeProfile> {
  const cleanId = params.employeeId.trim().toUpperCase();
  if (!cleanId || params.password.length < 6 || !params.name.trim()) {
    throw new Error('Employee ID, Name, and Password (min 6 characters) are required.');
  }
  const existing = await idbGet<EmployeeProfile>(STORES.EMPLOYEES, cleanId);
  if (existing) {
    throw new Error(`Employee ID ${cleanId} is already registered.`);
  }
  const salt = generateSaltHex();
  const passwordHash = await hashPassword(params.password, salt);
  const nowIso = new Date().toISOString();

  const profile: EmployeeProfile = {
    employeeId: cleanId,
    passwordHash,
    salt,
    name: params.name.trim(),
    designation: 'Probationary TTE',
    division: params.division.trim() || 'Delhi Division (DLI)',
    zone: params.zone.trim() || 'Northern Railway (NR)',
    photoUrl: params.photoUrl || MEDIA_ASSETS.ttePortrait,
    experienceXp: 0,
    level: 1,
    completedDutiesCount: 0,
    totalPassengersChecked: 0,
    totalIrregularitiesHandled: 0,
    totalPenaltiesCollected: 0,
    totalVacanciesAllotted: 0,
    averageRating: 4.0,
    baseSalarySimulated: 29200,
    runningAllowanceSimulated: 0,
    casualLeaveBalance: 10,
    earnedLeaveBalance: 15,
    restDaysEarned: 0,
    achievements: ['Newly Appointed TTE'],
    attendanceHistory: [],
    leaveHistory: [],
    notifications: [
      {
        id: `notif-${Date.now()}`,
        title: 'Welcome to Indian Railways TTE Service (Simulated)',
        message: 'Report to the Crew Lobby Dashboard to review your assigned train duty and perform Sign-On.',
        timestamp: nowIso,
        read: false,
        category: 'CAREER',
      },
    ],
    createdAt: nowIso,
    lastLoginAt: nowIso,
  };

  await idbPut(STORES.EMPLOYEES, profile);
  return profile;
}

export async function authenticateEmployee(
  employeeId: string,
  password: string
): Promise<EmployeeProfile> {
  const cleanId = employeeId.trim().toUpperCase();
  const profile = await idbGet<EmployeeProfile>(STORES.EMPLOYEES, cleanId);
  if (!profile) {
    throw new Error('Employee ID not found. Check ID or register as a new TTE.');
  }
  const ok = await verifyPassword(password, profile.salt, profile.passwordHash);
  if (!ok) {
    throw new Error('Incorrect password. Please try again.');
  }
  profile.lastLoginAt = new Date().toISOString();
  await idbPut(STORES.EMPLOYEES, profile);
  await setActiveSession({
    id: 'active',
    employeeId: profile.employeeId,
    activeDutyId: null,
    loggedInAt: profile.lastLoginAt,
  });
  return profile;
}

export async function changeEmployeePassword(
  employeeId: string,
  currentPassword: string,
  newPassword: string
): Promise<EmployeeProfile> {
  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }
  const profile = await idbGet<EmployeeProfile>(STORES.EMPLOYEES, employeeId);
  if (!profile) {
    throw new Error('Employee profile not found.');
  }
  const ok = await verifyPassword(currentPassword, profile.salt, profile.passwordHash);
  if (!ok) {
    throw new Error('Current password is incorrect.');
  }
  const newSalt = generateSaltHex();
  profile.salt = newSalt;
  profile.passwordHash = await hashPassword(newPassword, newSalt);
  await idbPut(STORES.EMPLOYEES, profile);
  return profile;
}

export async function saveEmployeeProfile(profile: EmployeeProfile): Promise<void> {
  await idbPut(STORES.EMPLOYEES, profile);
}

export async function getEmployeeProfile(employeeId: string): Promise<EmployeeProfile | undefined> {
  return idbGet<EmployeeProfile>(STORES.EMPLOYEES, employeeId);
}

export async function getActiveSession(): Promise<ActiveSession | undefined> {
  return idbGet<ActiveSession>(STORES.SESSIONS, 'active');
}

export async function setActiveSession(session: ActiveSession): Promise<void> {
  await idbPut(STORES.SESSIONS, session);
}

export async function clearActiveSession(): Promise<void> {
  await idbDelete(STORES.SESSIONS, 'active');
}

export async function saveDutyAssignment(duty: DutyAssignment): Promise<void> {
  await idbPut(STORES.DUTIES, duty);
}

export async function getDutiesForEmployee(employeeId: string): Promise<DutyAssignment[]> {
  const all = await idbGetAll<DutyAssignment>(STORES.DUTIES);
  return all
    .filter((d) => d.employeeId === employeeId)
    .sort((a, b) => (b.signOnTime || b.reportingTime).localeCompare(a.signOnTime || a.reportingTime));
}

export async function saveJourneyState(journey: JourneySimulationState): Promise<void> {
  journey.lastSavedAt = new Date().toISOString();
  await idbPut(STORES.JOURNEYS, journey);
}

export async function getJourneyState(dutyId: string): Promise<JourneySimulationState | undefined> {
  return idbGet<JourneySimulationState>(STORES.JOURNEYS, dutyId);
}

export async function deleteJourneyState(dutyId: string): Promise<void> {
  await idbDelete(STORES.JOURNEYS, dutyId);
}

export async function getSettings(): Promise<GameSettings> {
  const saved = await idbGet<GameSettings>(STORES.SETTINGS, 'user_settings');
  return saved || DEFAULT_SETTINGS;
}

export async function saveSettings(settings: GameSettings): Promise<void> {
  await idbPut(STORES.SETTINGS, settings);
}

export async function getCustomTrains(): Promise<TrainDefinition[]> {
  return idbGetAll<TrainDefinition>(STORES.CUSTOM_TRAINS);
}

export async function saveCustomTrains(trains: TrainDefinition[]): Promise<void> {
  for (const t of trains) {
    await idbPut(STORES.CUSTOM_TRAINS, t);
  }
}
