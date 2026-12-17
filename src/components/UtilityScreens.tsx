import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  LogOut,
  Settings as SettingsIcon,
  Shield,
  Sliders,
} from 'lucide-react';
import { changeEmployeePassword } from '../services/storage';
import type {
  DutyAssignment,
  EmployeeProfile,
  GameSettings,
  TrainDefinition,
} from '../types/railway';

export const DutyRosterView: React.FC<{
  duties: DutyAssignment[];
  trains: TrainDefinition[];
  activeDuty: DutyAssignment | null;
  onStartSignOn: (duty: DutyAssignment) => void;
  onCreateDutyFromTrain: (train: TrainDefinition) => void;
  onBack: () => void;
}> = ({ duties, trains, activeDuty, onStartSignOn, onCreateDutyFromTrain, onBack }) => {
  const [selectedTrainNum, setSelectedTrainNum] = useState(trains[0]?.trainNumber || '');

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="font-display text-lg font-bold">Duty Roster &amp; Diary</h1>
            <p className="text-xs text-slate-500">
              Assigned trains, reporting stations, coach assignments &amp; previous duty records (Simulated)
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto p-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end justify-between gap-4">
          <div className="flex-1 min-w-[260px]">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Schedule New Simulated Duty from Train Database
            </label>
            <select
              value={selectedTrainNum}
              onChange={(e) => setSelectedTrainNum(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg"
            >
              {trains.map((t) => (
                <option key={t.trainNumber} value={t.trainNumber}>
                  {t.trainNumber} — {t.trainName} ({t.sourceCode}→{t.destinationCode})
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => {
              const found = trains.find((t) => t.trainNumber === selectedTrainNum);
              if (found) onCreateDutyFromTrain(found);
            }}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Add to Duty Roster
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2 font-display text-sm font-bold">
            <CalendarClock className="w-4 h-4 text-slate-600" />
            <span>All Rostered Duties ({duties.length})</span>
          </div>
          <div className="divide-y divide-slate-100">
            {duties.map((d) => (
              <div
                key={d.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-red-700">{d.trainNumber}</span>
                    <span>·</span>
                    <span className="font-semibold text-slate-700">{d.status}</span>
                    <span>·</span>
                    <span className="font-mono text-slate-500">
                      Report {d.reportingTime} at {d.reportingStationCode}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-slate-900">{d.trainName}</div>
                  <div className="text-xs text-slate-500">
                    {d.startingStationCode} → {d.endingStationCode} · Coaches:{' '}
                    {d.coachesAssigned.join(', ')}
                  </div>
                </div>
                {d.status === 'ASSIGNED' && (
                  <button
                    disabled={Boolean(activeDuty)}
                    onClick={() => onStartSignOn(d)}
                    className="px-4 py-2 bg-red-700 hover:bg-red-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {activeDuty ? 'Active Duty Open' : 'Sign On'}
                  </button>
                )}
                {d.status === 'COMPLETED' && (
                  <div className="text-xs font-mono text-emerald-700 font-semibold">
                    Checked {d.passengersChecked} · EFT ₹{d.penaltyCollected}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export const EmployeeProfileView: React.FC<{
  employee: EmployeeProfile;
  onProfileUpdated: (next: EmployeeProfile) => void;
  onLogout: () => void;
  onBack: () => void;
}> = ({ employee, onProfileUpdated, onLogout, onBack }) => {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const updated = await changeEmployeePassword(employee.employeeId, currentPw, newPw);
      onProfileUpdated(updated);
      setCurrentPw('');
      setNewPw('');
      setMsg('Password updated securely in IndexedDB.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Password change failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h1 className="font-display text-lg font-bold">Employee Profile &amp; Security</h1>
        </div>
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-red-700 hover:bg-red-800 text-white rounded-lg cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </header>

      <main className="max-w-4xl w-full mx-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-4">
            <img
              src={employee.photoUrl}
              alt={employee.name}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-xl object-cover border border-slate-200"
            />
            <div>
              <div className="font-mono text-xs font-bold text-red-700">{employee.employeeId}</div>
              <h2 className="font-display text-xl font-bold">{employee.name}</h2>
              <div className="text-xs text-slate-600">{employee.designation}</div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-100 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Railway Zone</span>
              <span className="font-semibold">{employee.zone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Division</span>
              <span className="font-semibold">{employee.division}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Service Level / XP</span>
              <span className="font-mono font-semibold">
                Level {employee.level} ({employee.experienceXp} XP)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Duties Completed</span>
              <span className="font-mono font-semibold">{employee.completedDutiesCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Penalties Collected (Sim)</span>
              <span className="font-mono font-semibold">₹{employee.totalPenaltiesCollected}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <Shield className="w-4 h-4 text-slate-600" />
            <h2 className="font-display text-base font-bold">Change Crew Password</h2>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Password (min 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            {err && <div className="text-xs text-red-700 font-semibold">{err}</div>}
            {msg && <div className="text-xs text-emerald-700 font-semibold">{msg}</div>}

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>Update Password</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export const SettingsView: React.FC<{
  settings: GameSettings;
  onSaveSettings: (next: GameSettings) => void;
  onBack: () => void;
}> = ({ settings, onSaveSettings, onBack }) => {
  const [draft, setDraft] = useState<GameSettings>(settings);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = () => {
    onSaveSettings(draft);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-4 h-4 text-slate-700" />
            <h1 className="font-display text-lg font-bold">Simulator Audio, Graphics &amp; Controls</h1>
          </div>
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto p-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <Sliders className="w-4 h-4 text-slate-600" />
            <h2 className="font-display text-base font-bold">Audio &amp; Announcements</h2>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Master Volume</span>
                <span className="font-mono">{Math.round(draft.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.masterVolume}
                onChange={(e) => setDraft({ ...draft, masterVolume: Number(e.target.value) })}
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Track &amp; Coach Ambience Volume</span>
                <span className="font-mono">{Math.round(draft.ambientVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.ambientVolume}
                onChange={(e) => setDraft({ ...draft, ambientVolume: Number(e.target.value) })}
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Horn, Radio &amp; HHT Effects Volume</span>
                <span className="font-mono">{Math.round(draft.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.sfxVolume}
                onChange={(e) => setDraft({ ...draft, sfxVolume: Number(e.target.value) })}
                className="w-full accent-slate-900"
              />
            </div>

            <label className="flex items-center justify-between pt-2">
              <span className="font-semibold">Station Arrival Voice Announcements</span>
              <input
                type="checkbox"
                checked={draft.announcementsEnabled}
                onChange={(e) => setDraft({ ...draft, announcementsEnabled: e.target.checked })}
                className="w-4 h-4 accent-slate-900"
              />
            </label>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
          <h2 className="font-display text-base font-bold pb-2 border-b border-slate-200">
            Graphics, Journey Speed &amp; Controls
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1.5">Render Quality</label>
              <select
                value={draft.graphicsQuality}
                onChange={(e) =>
                  setDraft({ ...draft, graphicsQuality: e.target.value as GameSettings['graphicsQuality'] })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="FHD_HIGH">Full HD / QHD / 4K Crisp (High DPR)</option>
                <option value="MEDIUM">Balanced (1.25x DPR)</option>
                <option value="MOBILE_ECO">Mobile Battery Saver (1x DPR)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Movement Controls</label>
              <select
                value={draft.controlScheme}
                onChange={(e) =>
                  setDraft({ ...draft, controlScheme: e.target.value as GameSettings['controlScheme'] })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="AUTO">Auto-Detect (PC Keyboard + Mobile Touch)</option>
                <option value="KEYBOARD">PC Keyboard &amp; Mouse Only</option>
                <option value="TOUCH">Force On-Screen Touch Joystick</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Journey Simulation Speed</label>
              <select
                value={draft.timeScale}
                onChange={(e) => setDraft({ ...draft, timeScale: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value={1}>1x Realistic Pace</option>
                <option value={2}>2x Brisk Pace</option>
                <option value={4}>4x Fast Express Pace</option>
              </select>
            </div>

            <label className="flex items-center justify-between pt-5">
              <span className="font-semibold">Show Coach &amp; Berth Signage</span>
              <input
                type="checkbox"
                checked={draft.showCoachLabels}
                onChange={(e) => setDraft({ ...draft, showCoachLabels: e.target.checked })}
                className="w-4 h-4 accent-slate-900"
              />
            </label>
          </div>

          <div className="pt-3 flex items-center justify-between">
            {savedToast ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Settings saved to IndexedDB.
              </span>
            ) : (
              <span />
            )}
            <button
              onClick={handleSave}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export const HelpManualView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-slate-700" />
          <h1 className="font-display text-lg font-bold">TTE Operations Manual &amp; Controls</h1>
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto p-6 space-y-6 text-sm leading-relaxed text-slate-700">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">1. Working Day Workflow</h2>
          <p>
            Log in with your Employee ID (or use pre-seeded Probationary Officer <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">TTE-NR-4021</code> / <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">Railways@2026</code>). Review your assigned train in the Crew Dashboard, complete <strong>Duty Sign-On</strong>, walk through every assigned coach inspecting passengers, manage vacant berths and RAC upgrades in <strong>Seat &amp; Booking Management</strong>, and submit your <strong>Sign-Off Report</strong> upon completing the shift.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">2. PC &amp; Mobile Controls</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
            <li><strong>Walk Inside Coaches:</strong> <code className="font-mono bg-slate-100 px-1">W A S D</code> or Arrow Keys, or click anywhere along the coach corridor. On mobile, use the bottom-left Touch Joystick.</li>
            <li><strong>Inspect Passenger / Use Vestibule Door:</strong> Press <code className="font-mono bg-slate-100 px-1">E</code> or click/tap directly on any passenger or coach door.</li>
            <li><strong>Open Seat &amp; Booking HHT Chart:</strong> Press <code className="font-mono bg-slate-100 px-1">B</code> or tap <em>Seat &amp; Booking</em> in the top bar.</li>
            <li><strong>Staff VHF Radio:</strong> Press <code className="font-mono bg-slate-100 px-1">R</code> to coordinate with the Guard, Station Master, or Control Office.</li>
            <li><strong>Pause / Sign-Off Menu:</strong> Press <code className="font-mono bg-slate-100 px-1">ESC</code>.</li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">3. Simulation Notice</h2>
          <p className="text-xs text-slate-600">
            All passenger PNRs, ID numbers, reservation charts, timetables, salary credits, and EFT fine receipts in this simulator are fictional simulation records generated locally in IndexedDB for gameplay and training entertainment.
          </p>
        </div>
      </main>
    </div>
  );
};
