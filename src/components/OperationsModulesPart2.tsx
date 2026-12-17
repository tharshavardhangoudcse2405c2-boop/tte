import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  IndianRupee,
  RefreshCw,
  Search,
  ShieldAlert,
  Sliders,
  Ticket,
  Users,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../assets/media';
import type {
  ActiveTrainRun,
  AutomationConfig,
  AutomationLevel,
  CrewMember,
  DepartmentName,
  EnvironmentSceneId,
  FinancialSummary,
  OperationalEmergency,
  OperationsSaveState,
} from '../types/operations';

export const TicketConfirmationView: React.FC<{
  state: OperationsSaveState;
  onChangePriorityRule: (rule: OperationsSaveState['reservationPriorityRule']) => void;
  onApproveChart: (trainNumber: string) => void;
  onOpenSeatMapForTrain: (trainNumber: string) => void;
}> = ({ state, onChangePriorityRule, onApproveChart, onOpenSeatMapForTrain }) => {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            AI Ticket Confirmation &amp; Reservation Chart Control
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Simulated CRIS/PRS Booking Data — AI calculates eligible RAC/Waiting List upgrades against vacant berths for Controller chart approval.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Confirmation Rule:</span>
          <select
            value={state.reservationPriorityRule}
            onChange={(e) =>
              onChangePriorityRule(e.target.value as OperationsSaveState['reservationPriorityRule'])
            }
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg font-semibold"
          >
            <option value="RAC_FIRST">RAC First, then WL</option>
            <option value="SENIOR_CITIZEN_LB">Senior Citizen Lower Berth Priority</option>
            <option value="LONGEST_DISTANCE">Longest Journey Sector Priority</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Train</th>
                <th className="py-3 px-4 font-semibold">Confirmed</th>
                <th className="py-3 px-4 font-semibold">RAC</th>
                <th className="py-3 px-4 font-semibold">Waitlist</th>
                <th className="py-3 px-4 font-semibold">Vacant Berths</th>
                <th className="py-3 px-4 font-semibold">Chart Status</th>
                <th className="py-3 px-4 font-semibold text-right">Controller Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.activeRuns.map((r) => (
                <tr key={r.trainNumber} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="font-mono font-bold text-red-700">{r.trainNumber}</div>
                    <div className="font-semibold text-slate-900">{r.trainName}</div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-emerald-700">{r.confirmedPaxCount}</td>
                  <td className="py-3 px-4 font-mono font-bold text-amber-700">{r.racCount}</td>
                  <td className="py-3 px-4 font-mono font-bold text-rose-700">{r.waitlistCount}</td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.vacantBerthCount}</td>
                  <td className="py-3 px-4 font-semibold">
                    {r.chartApproved ? (
                      <span className="text-emerald-700">Chart Approved</span>
                    ) : (
                      <span className="text-amber-700">Pending Approval</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => onOpenSeatMapForTrain(r.trainNumber)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg cursor-pointer"
                    >
                      Inspect Seat Map
                    </button>
                    {!r.chartApproved && (
                      <button
                        onClick={() => onApproveChart(r.trainNumber)}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer"
                      >
                        Approve AI Confirmations
                      </button>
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

export const EmergencyManagementView: React.FC<{
  emergencies: OperationalEmergency[];
  onExecuteSolution: (emergencyId: string, solutionId: string) => void;
  onTriggerSimulatedEmergency: (type: OperationalEmergency['type']) => void;
}> = ({ emergencies, onExecuteSolution, onTriggerSimulatedEmergency }) => {
  const [newType, setNewType] = useState<OperationalEmergency['type']>('Locomotive Failure');

  const types: OperationalEmergency['type'][] = [
    'Locomotive Failure',
    'Crew Shortage',
    'Track Blockage',
    'Signal Failure',
    'Platform Congestion',
    'Heavy Rainfall & Flooding',
    'Coach Failure',
    'Sudden Passenger Demand',
    'Maintenance Block',
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Emergency &amp; Safety Management Centre
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Safety-critical measures (caution orders &amp; block locks) enforce automatically without delay; AI generates mitigation solutions for Controller approval.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as OperationalEmergency['type'])}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <button
            onClick={() => onTriggerSimulatedEmergency(newType)}
            className="px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Simulate Incident
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {emergencies.map((emg) => (
          <div
            key={emg.id}
            className={`rounded-xl border p-5 space-y-3 ${
              emg.status === 'RESOLVED'
                ? 'bg-white border-slate-200 opacity-75'
                : 'bg-red-50/70 border-red-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert
                  className={`w-5 h-5 ${emg.status === 'RESOLVED' ? 'text-emerald-600' : 'text-red-700'}`}
                />
                <h3 className="font-display text-base font-bold text-slate-900">{emg.title}</h3>
              </div>
              <div className="text-xs font-mono font-bold">
                {emg.severity} · {emg.affectedStationCode} · {emg.status} ({emg.detectedAt})
              </div>
            </div>

            <p className="text-xs text-slate-700">{emg.description}</p>

            <div className="p-3 rounded-lg bg-slate-900 text-amber-300 text-xs font-mono">
              {emg.safetyMeasureEnforced}
            </div>

            {emg.status !== 'RESOLVED' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {emg.proposedSolutions.map((sol) => (
                  <div
                    key={sol.id}
                    className="p-3.5 rounded-lg bg-white border border-slate-200 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="font-bold text-slate-900">{sol.label}</div>
                      <div className="text-emerald-800">{sol.consequence}</div>
                      <div className="text-amber-800">Risk: {sol.risk} · {sol.etaImpact}</div>
                    </div>
                    <button
                      onClick={() => onExecuteSolution(emg.id, sol.id)}
                      className="w-full py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Approve &amp; Execute Mitigation
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const EmployeeSignOnOffView: React.FC<{
  crewRoster: CrewMember[];
  activeRuns: ActiveTrainRun[];
  onSignOnCrew: (crewId: string, trainNumber: string) => void;
  onSignOffCrew: (crewId: string, diaryNote: string) => void;
}> = ({ crewRoster, activeRuns, onSignOnCrew, onSignOffCrew }) => {
  const [diaryNotes, setDiaryNotes] = useState<Record<string, string>>({});
  const [trainPick, setTrainPick] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950 text-white">
        <img
          src={MEDIA_ASSETS.crewLobby}
          alt="Indian Railways Crew Lobby & Sign-On Hall"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative z-10 p-6 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-transparent">
          <div className="text-xs font-mono text-amber-300">CMS CREW LOBBY · ATTENDANCE &amp; DIARY</div>
          <h2 className="font-display text-2xl font-bold mt-1">
            Employee Management, Duty Sign-On &amp; Sign-Off
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Manage shift reporting, attendance verification, sign-on timestamps, active duty diaries, and sign-off completion reports.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {crewRoster.map((c) => (
          <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-red-700">
                  {c.employeeCode} · {c.role}
                </div>
                <div className="font-display text-base font-bold text-slate-900">{c.name}</div>
              </div>
              <span
                className={`text-xs font-mono font-bold ${
                  c.status === 'ON_DUTY'
                    ? 'text-emerald-700'
                    : c.status === 'AVAILABLE'
                    ? 'text-sky-700'
                    : 'text-amber-700'
                }`}
              >
                {c.status}
              </span>
            </div>

            <div className="text-xs font-mono text-slate-600 grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded border border-slate-200">
              <div>Station: {c.currentStation}</div>
              <div>Rest: {c.restHoursCompleted}h / {c.requiredRestHours}h</div>
              <div>Sign-On: {c.signOnTime || '-'}</div>
              <div>Sign-Off: {c.signOffTime || '-'}</div>
            </div>

            {c.diaryNote && (
              <div className="text-xs text-slate-600 italic">Last Report: {c.diaryNote}</div>
            )}

            {c.status === 'ON_DUTY' ? (
              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={diaryNotes[c.id] || ''}
                  onChange={(e) => setDiaryNotes({ ...diaryNotes, [c.id]: e.target.value })}
                  placeholder="Enter shift diary / completion remark..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                />
                <button
                  onClick={() =>
                    onSignOffCrew(
                      c.id,
                      diaryNotes[c.id] || `Completed duty on ${c.assignedTrainNumber} safely.`
                    )
                  }
                  className="w-full py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Record Sign-Off &amp; Complete Shift ({c.assignedTrainNumber})
                </button>
              </div>
            ) : c.status === 'AVAILABLE' ? (
              <div className="flex items-center gap-2 pt-1">
                <select
                  value={trainPick[c.id] || activeRuns[0]?.trainNumber || ''}
                  onChange={(e) => setTrainPick({ ...trainPick, [c.id]: e.target.value })}
                  className="flex-1 px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
                >
                  {activeRuns.map((r) => (
                    <option key={r.trainNumber} value={r.trainNumber}>
                      {r.trainNumber} · {r.trainName}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    onSignOnCrew(c.id, trainPick[c.id] || activeRuns[0]?.trainNumber || '')
                  }
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Sign On
                </button>
              </div>
            ) : (
              <div className="text-xs text-amber-700 font-semibold">
                Mandatory Rest Period Active (Last duty ended {c.lastDutyEndTime})
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const FinancialAndReportsView: React.FC<{
  financials: FinancialSummary;
  state: OperationsSaveState;
  onApproveFinancialOptimization: () => void;
}> = ({ financials, state, onApproveFinancialOptimization }) => {
  const netMargin =
    financials.simulatedTicketRevenueInr -
    financials.simulatedOperatingCostInr -
    financials.simulatedStaffCostInr -
    financials.simulatedMaintenanceCostInr;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Financial Management &amp; Operations Analytics (Simulated Figures)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            All revenue, operating cost, and efficiency metrics below represent simulated railway division game figures.
          </p>
        </div>
        <button
          onClick={onApproveFinancialOptimization}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <IndianRupee className="w-3.5 h-3.5" />
          <span>Approve AI Revenue &amp; Energy Plan</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Simulated Ticket Revenue', val: `₹${(financials.simulatedTicketRevenueInr / 100000).toFixed(1)}L` },
          { label: 'Operating & Traction Cost', val: `₹${(financials.simulatedOperatingCostInr / 100000).toFixed(1)}L` },
          { label: 'Staff & Maintenance Cost', val: `₹${((financials.simulatedStaffCostInr + financials.simulatedMaintenanceCostInr) / 100000).toFixed(1)}L` },
          { label: 'Net Simulated Margin', val: `₹${(netMargin / 100000).toFixed(1)}L` },
          { label: 'Punctuality / Satisfaction', val: `${financials.punctualityPercent}% / ${financials.passengerSatisfactionPercent}%` },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{k.label}</div>
            <div className="font-mono text-lg font-bold text-slate-900 mt-1">{k.val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 font-display text-base font-bold">
            <BarChart3 className="w-4 h-4 text-slate-700" />
            <span>7-Day Simulated Revenue vs Operating Cost (₹ Lakhs)</span>
          </div>
          <div className="space-y-3">
            {financials.dailyRevenueHistory.map((d) => (
              <div key={d.day} className="space-y-1 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-800">{d.day}</span>
                  <span>
                    Rev ₹{d.revenue}L · Cost ₹{d.cost}L · Punctuality {d.punctuality}%
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                  <div
                    style={{ width: `${Math.min(100, d.revenue * 1.6)}%` }}
                    className="bg-emerald-600 h-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold">Resource Utilization &amp; AI Audit</h3>
          <div className="space-y-3 text-xs">
            {[
              { label: 'Crew Utilization', pct: financials.crewUtilizationPercent },
              { label: 'Platform Utilization', pct: financials.platformUtilizationPercent },
              { label: 'Locomotive Utilization', pct: financials.locoUtilizationPercent },
              { label: 'Passenger Satisfaction', pct: financials.passengerSatisfactionPercent },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex justify-between font-mono mb-1">
                  <span>{m.label}</span>
                  <span className="font-bold">{m.pct}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div style={{ width: `${m.pct}%` }} className="h-full bg-slate-900" />
                </div>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-200 text-xs font-mono text-slate-600">
            Total AI Recommendations Audited: {state.recommendations.length} · Accepted/Executed:{' '}
            {state.recommendations.filter((r) => r.status === 'Executed' || r.status === 'Accepted').length}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PassengerManagementView: React.FC<{
  state: OperationsSaveState;
  onOpenSeatMapForTrain: (trainNumber: string) => void;
}> = ({ state, onOpenSeatMapForTrain }) => {
  const [query, setQuery] = useState('');
  const [selectedTrain, setSelectedTrain] = useState(state.activeRuns[0]?.trainNumber || '');

  const rows = useMemo(() => {
    const chart = state.chartPassengersByTrain[selectedTrain];
    if (!chart) return [];
    const q = query.trim().toLowerCase();
    return chart.passengers.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.pnr.toLowerCase().includes(q) ||
        p.coachId.toLowerCase().includes(q) ||
        p.boardingCode.toLowerCase().includes(q)
      );
    });
  }, [state.chartPassengersByTrain, selectedTrain, query]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Passenger Operations &amp; Boarding Tracker (Simulated)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Fictional simulation passenger manifest across trains. Never displays real private passenger records.
          </p>
        </div>
        <button
          onClick={() => onOpenSeatMapForTrain(selectedTrain)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>Open Visual Seat &amp; Berth Map</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3">
        <select
          value={selectedTrain}
          onChange={(e) => setSelectedTrain(e.target.value)}
          className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
        >
          {state.activeRuns.map((r) => (
            <option key={r.trainNumber} value={r.trainNumber}>
              {r.trainNumber} — {r.trainName}
            </option>
          ))}
        </select>
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search simulated passenger name, PNR, coach..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[60vh] overflow-y-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
            <tr>
              <th className="py-3 px-4 font-semibold">PNR (Sim)</th>
              <th className="py-3 px-4 font-semibold">Passenger</th>
              <th className="py-3 px-4 font-semibold">Coach / Berth</th>
              <th className="py-3 px-4 font-semibold">Boarding → Dest</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, 80).map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-mono">{p.pnr}</td>
                <td className="py-2.5 px-4 font-semibold text-slate-900">
                  {p.name} ({p.age}/{p.gender})
                </td>
                <td className="py-2.5 px-4 font-mono">
                  {p.coachId} / #{p.seatNumber} ({p.berthType})
                </td>
                <td className="py-2.5 px-4 font-mono">
                  {p.boardingCode} → {p.destinationCode}
                </td>
                <td className="py-2.5 px-4 font-semibold">{p.reservationStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PhotorealisticEnvironmentsView: React.FC<{
  onOpenCoachWalkthrough: () => void;
}> = ({ onOpenCoachWalkthrough }) => {
  const scenes: { id: EnvironmentSceneId; title: string; role: string; image: string; desc: string }[] = [
    { id: 'CONTROL_ROOM', title: 'Divisional Operations Control Centre', role: 'Central Command & Signalling Mimic', image: MEDIA_ASSETS.controlRoom, desc: 'Real-time multi-screen operations floor supervising all trunk routes, crossings, and AI dispatch.' },
    { id: 'STATION_MASTER', title: "Station Master's Office", role: 'Electronic Interlocking & VHF Desk', image: MEDIA_ASSETS.stationMasterOffice, desc: 'Station route interlocking VDU console, signal levers, and platform dispatch desk.' },
    { id: 'DIVISIONAL_OFFICE', title: 'Divisional Railway Office', role: 'Operations Manager Executive Chamber', image: MEDIA_ASSETS.divisionalOffice, desc: 'Divisional network planning desk overlooking the marshalling yard and junction approaches.' },
    { id: 'CREW_LOBBY', title: 'Crew Lobby & Sign-On Hall', role: 'CMS Kiosks & Running Room', image: MEDIA_ASSETS.crewLobby, desc: 'Loco Pilots, Guards, and TTEs signing on/off via biometric CMS kiosks and duty rosters.' },
    { id: 'LOCO_SHED', title: 'Electric Locomotive Shed & Yard', role: 'WAP-7 / WAP-5 Traction Bays', image: MEDIA_ASSETS.locomotiveShedYard, desc: '25kV OHE inspection bays staging electric locomotives for scheduled express departures.' },
    { id: 'PLATFORM', title: 'Junction Passenger Platform', role: 'Coach Guidance & Boarding', image: MEDIA_ASSETS.platformAmbience, desc: 'Active junction platform with overhead digital coach boards and passenger boarding.' },
    { id: 'SLEEPER_COACH', title: 'Sleeper Class Coach Interior', role: '72-Berth LHB Coach', image: MEDIA_ASSETS.sleeperInterior, desc: 'Classic blue cushioned berths, overhead fans, and barred windows overlooking countryside.' },
    { id: 'AC_COACH', title: 'AC 3-Tier / 2-Tier Coach Interior', role: 'Air-Conditioned LHB Corridor', image: MEDIA_ASSETS.acInterior, desc: 'Sealed panoramic glass windows, reading lights, bedrolls, and stainless vestibule doors.' },
    { id: 'CHAIR_CAR', title: 'Vande Bharat / Shatabdi Chair Car', role: 'Executive & AC Chair Car', image: MEDIA_ASSETS.chairCarInterior, desc: 'Ergonomic reclining blue seats, digital passenger info displays, and wide sunlight windows.' },
  ];

  const [activeScene, setActiveScene] = useState(scenes[0]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Photorealistic Indian Railways Environments
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect every operational facility in Full HD photographic 2D or enter the live interactive 2D coach walkthrough.
          </p>
        </div>
        <button
          onClick={onOpenCoachWalkthrough}
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Enter Interactive 2D Coach Simulation</span>
        </button>
      </div>

      <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
        <div className="relative aspect-video max-h-[540px] w-full">
          <img
            src={activeScene.image}
            alt={activeScene.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 text-white">
            <div className="text-xs font-mono text-amber-300">{activeScene.role}</div>
            <h3 className="font-display text-2xl font-bold mt-0.5">{activeScene.title}</h3>
            <p className="text-xs text-slate-200 mt-1 max-w-2xl">{activeScene.desc}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {scenes.map((sc) => (
          <button
            key={sc.id}
            onClick={() => setActiveScene(sc)}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeScene.id === sc.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
            }`}
          >
            <div className="text-xs font-bold truncate">{sc.title}</div>
            <div
              className={`text-[11px] truncate mt-0.5 ${
                activeScene.id === sc.id ? 'text-amber-300' : 'text-slate-500'
              }`}
            >
              {sc.role}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const OperationsSettingsView: React.FC<{
  automation: AutomationConfig;
  onUpdateAutomation: (next: AutomationConfig) => void;
  onResetAllOperations: () => void;
}> = ({ automation, onUpdateAutomation, onResetAllOperations }) => {
  const depts: DepartmentName[] = [
    'Scheduling & Routing',
    'Crew Management',
    'Reservations & Ticketing',
    'Platform Control',
    'Locomotive Power',
    'Coaching & Rakes',
    'Emergency & Safety',
    'Finance & Commercial',
  ];

  const levels: { lvl: AutomationLevel; title: string; desc: string }[] = [
    { lvl: 1, title: 'Level 1 — Manual', desc: 'AI only provides suggestions. Player handles all approvals and execution.' },
    { lvl: 2, title: 'Level 2 — Approval Required', desc: 'AI prepares complete operational plans. Player approves or rejects each action.' },
    { lvl: 3, title: 'Level 3 — Department Automation', desc: 'Selected departments auto-execute routine reversible actions; important decisions still require approval.' },
    { lvl: 4, title: 'Level 4 — Full Simulation Automation', desc: 'AI manages routine operations automatically. Player supervises, changes priorities, and overrides decisions.' },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-slate-700" />
          <h2 className="font-display text-xl font-bold text-slate-900">
            AI Automation Levels &amp; Control Policy
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {levels.map((item) => (
            <button
              key={item.lvl}
              onClick={() => onUpdateAutomation({ ...automation, level: item.lvl })}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                automation.level === item.lvl
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-900 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="font-display text-sm font-bold">{item.title}</div>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  automation.level === item.lvl ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {item.desc}
              </p>
            </button>
          ))}
        </div>

        {automation.level === 3 && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="text-xs font-bold text-slate-800">
              Level 3 Department Auto-Execute Permissions (Routine Reversible Actions Only):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {depts.map((d) => (
                <label
                  key={d}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs cursor-pointer"
                >
                  <span className="font-semibold text-slate-800">{d}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(automation.departmentAutoExecute[d])}
                    onChange={(e) =>
                      onUpdateAutomation({
                        ...automation,
                        departmentAutoExecute: {
                          ...automation.departmentAutoExecute,
                          [d]: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-slate-900"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-slate-700">Simulation Tick Speed:</span>
            {([1, 2, 4] as const).map((spd) => (
              <button
                key={spd}
                onClick={() => onUpdateAutomation({ ...automation, simSpeed: spd })}
                className={`px-3 py-1.5 rounded font-mono font-semibold cursor-pointer ${
                  automation.simSpeed === spd
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            onClick={onResetAllOperations}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Operations Save State</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-3 text-xs text-slate-600">
        <Building2 className="w-5 h-5 text-slate-500 shrink-0" />
        <span>
          All priorities, crew allocations, platform slots, locomotive pairings, AI decision history, and automation settings are saved automatically in IndexedDB.
        </span>
      </div>
    </div>
  );
};
