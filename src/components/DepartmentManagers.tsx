import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldAlert, Train, Users, Wrench } from 'lucide-react';
import { MEDIA_ASSETS } from '../assets/media';
import type {
  ActiveTrainRun,
  CoachRake,
  CrewMember,
  LocomotiveUnit,
  StationPlatform,
} from '../types/operations';

export const CrewAllocationView: React.FC<{
  crewRoster: CrewMember[];
  activeRuns: ActiveTrainRun[];
  onAssignCrew: (crewId: string, trainNumber: string) => void;
  onReleaseCrew: (crewId: string) => void;
  onRequestAICrewPlan: () => void;
}> = ({ crewRoster, activeRuns, onAssignCrew, onReleaseCrew, onRequestAICrewPlan }) => {
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [targetTrainMap, setTargetTrainMap] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(
    () => crewRoster.filter((c) => roleFilter === 'ALL' || c.role === roleFilter),
    [crewRoster, roleFilter]
  );

  const handleManualAssign = (crew: CrewMember) => {
    setErrorMsg(null);
    if (crew.assignedTrainNumber) {
      setErrorMsg(`Overlap Blocked: ${crew.name} is already on duty for ${crew.assignedTrainNumber}.`);
      return;
    }
    if (crew.restHoursCompleted < crew.requiredRestHours) {
      setErrorMsg(
        `Safety Rest Rule Blocked: ${crew.name} has only ${crew.restHoursCompleted}h rest (requires ${crew.requiredRestHours}h minimum).`
      );
      return;
    }
    const chosenTrain = targetTrainMap[crew.id] || activeRuns[0]?.trainNumber;
    if (!chosenTrain) return;
    onAssignCrew(crew.id, chosenTrain);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Crew Allocation &amp; Statutory Rest Compliance
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            AI checks 16-hour rest rules, traction/HHT qualifications, and prevents overlapping duty assignments.
          </p>
        </div>
        <button
          onClick={onRequestAICrewPlan}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Generate AI Crew Plan</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {['ALL', 'Loco Pilot', 'Assistant Loco Pilot', 'Train Manager (Guard)', 'TTE'].map((r) => (
          <button
            key={r}
            onClick={() => setRoleFilter(r)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              roleFilter === r
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Employee</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Qualifications</th>
                <th className="py-3 px-4 font-semibold">Rest Status</th>
                <th className="py-3 px-4 font-semibold">Duty</th>
                <th className="py-3 px-4 font-semibold text-right">Controller Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const restOk = c.restHoursCompleted >= c.requiredRestHours;
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{c.employeeCode}</div>
                      <div className="font-semibold text-slate-800">{c.name}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{c.role}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {c.currentStation} (Base: {c.homeStation})
                    </td>
                    <td className="py-3 px-4 text-slate-600">{c.qualifications.join(', ')}</td>
                    <td className="py-3 px-4 font-mono">
                      <span className={restOk ? 'text-emerald-700 font-semibold' : 'text-red-700 font-bold'}>
                        {c.restHoursCompleted}h / {c.requiredRestHours}h
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {c.assignedTrainNumber ? (
                        <span className="font-bold text-slate-900">
                          {c.status} ({c.assignedTrainNumber})
                        </span>
                      ) : (
                        <span className="text-slate-600">{c.status}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {c.assignedTrainNumber ? (
                        <button
                          onClick={() => onReleaseCrew(c.id)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg cursor-pointer"
                        >
                          Relieve / Sign-Off
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <select
                            value={targetTrainMap[c.id] || activeRuns[0]?.trainNumber || ''}
                            onChange={(e) =>
                              setTargetTrainMap({ ...targetTrainMap, [c.id]: e.target.value })
                            }
                            className="px-2 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono"
                          >
                            {activeRuns.map((r) => (
                              <option key={r.trainNumber} value={r.trainNumber}>
                                {r.trainNumber}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleManualAssign(c)}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer"
                          >
                            Assign
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const PlatformAllocationView: React.FC<{
  platforms: StationPlatform[];
  activeRuns: ActiveTrainRun[];
  onAssignPlatform: (stationCode: string, platformNumber: string, trainNumber: string) => void;
  onRequestAIPlatform: () => void;
}> = ({ platforms, activeRuns, onAssignPlatform, onRequestAIPlatform }) => {
  const stations = useMemo(
    () => Array.from(new Set(platforms.map((p) => p.stationCode))),
    [platforms]
  );
  const [selectedStation, setSelectedStation] = useState(stations[0] || 'NDLS');
  const [trainPick, setTrainPick] = useState<Record<string, string>>({});

  const stationPlatforms = useMemo(
    () => platforms.filter((p) => p.stationCode === selectedStation),
    [platforms, selectedStation]
  );

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Station Platform Allocation &amp; Track Layout
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Graphical junction platform layout verifying train length vs platform length, OHE clearance, and arrival overlap.
          </p>
        </div>
        <button
          onClick={onRequestAIPlatform}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Ask AI for Alternative Platforms</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {stations.map((st) => (
          <button
            key={st}
            onClick={() => setSelectedStation(st)}
            className={`px-3.5 py-2 text-xs font-mono font-bold rounded-lg cursor-pointer ${
              selectedStation === st
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Graphical Station Track & Platform Diagram */}
      <div className="bg-slate-950 text-white rounded-xl border border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-amber-300">
          <span>JUNCTION INTERLOCKING SCHEMATIC · {selectedStation}</span>
          <span>25kV AC OHE · TRACK CIRCUIT MONITOR</span>
        </div>

        <div className="space-y-3">
          {stationPlatforms.map((pf) => {
            const key = `${pf.stationCode}-${pf.platformNumber}`;
            const isOccupied = pf.status === 'OCCUPIED';
            const isMaint = pf.status === 'MAINTENANCE';
            return (
              <div
                key={key}
                className="p-4 rounded-lg bg-slate-900 border border-white/10 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-amber-300">
                      {pf.platformNumber}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {pf.lengthMeters}m · {pf.electrified ? 'Electrified' : 'Non-OHE'}
                    </span>
                    <span
                      className={`text-xs font-mono font-bold ${
                        isOccupied
                          ? 'text-red-400'
                          : isMaint
                          ? 'text-amber-400'
                          : pf.status === 'RESERVED'
                          ? 'text-sky-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {pf.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={trainPick[key] || activeRuns[0]?.trainNumber || ''}
                      onChange={(e) => setTrainPick({ ...trainPick, [key]: e.target.value })}
                      className="px-2.5 py-1.5 text-xs font-mono bg-slate-800 border border-white/15 text-white rounded"
                    >
                      {activeRuns.map((r) => (
                        <option key={r.trainNumber} value={r.trainNumber}>
                          {r.trainNumber} ({r.category})
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={isMaint}
                      onClick={() =>
                        onAssignPlatform(
                          pf.stationCode,
                          pf.platformNumber,
                          trainPick[key] || activeRuns[0]?.trainNumber || ''
                        )
                      }
                      className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-xs font-bold rounded cursor-pointer"
                    >
                      Assign Platform
                    </button>
                  </div>
                </div>

                {/* Visual Track Line */}
                <div className="relative h-9 bg-slate-950 rounded border border-white/10 flex items-center px-3 overflow-hidden">
                  <div className="absolute inset-x-0 top-1/2 h-0.5 bg-slate-700" />
                  {pf.occupiedByTrain ? (
                    <div className="relative z-10 px-4 py-1 rounded bg-red-700 text-white font-mono text-xs font-bold">
                      TRAIN {pf.occupiedByTrain} BERTHED
                    </div>
                  ) : pf.nextScheduledTrain ? (
                    <div className="relative z-10 px-4 py-1 rounded bg-sky-800 text-sky-100 font-mono text-xs">
                      RESERVED FOR {pf.nextScheduledTrain} (ETA {pf.nextArrivalTime})
                    </div>
                  ) : (
                    <div className="relative z-10 text-xs font-mono text-emerald-400">
                      LINE CLEAR — READY FOR INCOMING RAKE
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const LocomotiveAllocationView: React.FC<{
  locomotives: LocomotiveUnit[];
  activeRuns: ActiveTrainRun[];
  onAssignLoco: (locoId: string, trainNumber: string) => void;
}> = ({ locomotives, activeRuns, onAssignLoco }) => {
  const [targetTrainMap, setTargetTrainMap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950 text-white">
        <img
          src={MEDIA_ASSETS.locomotiveShedYard}
          alt="Indian Railways Electric Locomotive Shed"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative z-10 p-6 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-transparent">
          <div className="text-xs font-mono text-amber-300">ELECTRIC &amp; DIESEL LOCO SHED CONTROL</div>
          <h2 className="font-display text-2xl font-bold mt-1">
            Locomotive Allocation &amp; Traction Compatibility
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Manage WAP-7, WAP-5, WAG-9, WAG-12B, WDM-3D, WDP-4D, and Vande Bharat trainsets. Verify traction compatibility, health %, and energy reserves.
          </p>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {locomotives.map((loco) => (
          <div
            key={loco.id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-red-700">
                  {loco.series} #{loco.roadNumber}
                </span>
                <span
                  className={`font-bold ${
                    loco.status === 'AVAILABLE'
                      ? 'text-emerald-700'
                      : loco.status === 'HAULING'
                      ? 'text-sky-700'
                      : 'text-amber-700'
                  }`}
                >
                  {loco.status}
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {loco.traction} · Shed: {loco.homeShed} · Loc: {loco.currentLocation}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono">
                <div>
                  <div className="text-[10px] text-slate-500">Health</div>
                  <div className={loco.healthPercent < 70 ? 'text-red-700 font-bold' : 'font-bold text-slate-900'}>
                    {loco.healthPercent}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Energy/Fuel</div>
                  <div className="font-bold text-slate-900">{loco.energyOrFuelPercent}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Max Speed</div>
                  <div className="font-bold text-slate-900">{loco.maxSpeedKmph} km/h</div>
                </div>
              </div>
            </div>

            {loco.assignedTrainNumber ? (
              <div className="text-xs font-mono font-semibold text-slate-700 pt-2 border-t border-slate-100">
                Assigned to Train {loco.assignedTrainNumber}
              </div>
            ) : loco.status === 'AVAILABLE' ? (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <select
                  value={targetTrainMap[loco.id] || activeRuns[0]?.trainNumber || ''}
                  onChange={(e) => setTargetTrainMap({ ...targetTrainMap, [loco.id]: e.target.value })}
                  className="flex-1 px-2 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded"
                >
                  {activeRuns.map((r) => (
                    <option key={r.trainNumber} value={r.trainNumber}>
                      {r.trainNumber} ({r.category})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    const tn = targetTrainMap[loco.id] || activeRuns[0]?.trainNumber;
                    if (tn) {
                      onAssignLoco(loco.id, tn);
                      setMsg(`Assigned ${loco.series} #${loco.roadNumber} to Train ${tn}.`);
                    }
                  }}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Assign Loco
                </button>
              </div>
            ) : (
              <div className="text-xs text-amber-700 font-semibold pt-2 border-t border-slate-100 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                <span>In Shed Maintenance</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const CoachRakeManagementView: React.FC<{
  rakes: CoachRake[];
  activeRuns: ActiveTrainRun[];
  onAssignRake: (rakeId: string, trainNumber: string) => void;
  onInspectInterior: (trainNumber: string) => void;
}> = ({ rakes, activeRuns, onAssignRake, onInspectInterior }) => {
  const [targetTrainMap, setTargetTrainMap] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Coach &amp; Rake Formation Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track LHB, ICF, Vande Bharat, MEMU &amp; DEMU rake fitness, primary maintenance (PM) status, and inspect photorealistic coach interiors.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Rake Code</th>
                <th className="py-3 px-4 font-semibold">Type / Coaches</th>
                <th className="py-3 px-4 font-semibold">Classes</th>
                <th className="py-3 px-4 font-semibold">Base Yard</th>
                <th className="py-3 px-4 font-semibold">Fitness</th>
                <th className="py-3 px-4 font-semibold">Assigned Train</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rakes.map((rk) => (
                <tr key={rk.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{rk.rakeCode}</td>
                  <td className="py-3 px-4 font-mono">
                    {rk.type} · {rk.coachCount} coaches ({rk.lengthMeters}m)
                  </td>
                  <td className="py-3 px-4 font-mono">{rk.classes.join(', ')}</td>
                  <td className="py-3 px-4 font-mono">{rk.baseYard}</td>
                  <td className="py-3 px-4 font-mono">
                    {rk.fitnessStatus === 'FIT' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> FIT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" /> {rk.fitnessStatus}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-red-700">
                    {rk.assignedTrainNumber || 'Spare in Yard'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {rk.assignedTrainNumber ? (
                      <button
                        onClick={() => onInspectInterior(rk.assignedTrainNumber!)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer"
                      >
                        <Train className="w-3.5 h-3.5" />
                        <span>Inspect Coaches</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <select
                          value={targetTrainMap[rk.id] || activeRuns[0]?.trainNumber || ''}
                          onChange={(e) =>
                            setTargetTrainMap({ ...targetTrainMap, [rk.id]: e.target.value })
                          }
                          className="px-2 py-1.5 bg-slate-50 border border-slate-300 rounded font-mono"
                        >
                          {activeRuns.map((r) => (
                            <option key={r.trainNumber} value={r.trainNumber}>
                              {r.trainNumber}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            onAssignRake(rk.id, targetTrainMap[rk.id] || activeRuns[0]?.trainNumber || '')
                          }
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer"
                        >
                          Deploy Rake
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
