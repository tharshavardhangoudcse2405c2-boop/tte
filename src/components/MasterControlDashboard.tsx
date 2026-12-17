import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  Eye,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  Sliders,
  X,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../assets/media';
import { STATION_COORDS } from '../engine/operationsSeed';
import type {
  AIRecommendation,
  ActiveTrainRun,
  AutomationLevel,
  OperationsSaveState,
  OpsScreen,
  TrainDefinition,
} from '../types/operations';
import { NetworkMapCanvas } from './NetworkMapCanvas';

interface MasterControlDashboardProps {
  state: OperationsSaveState;
  trains: TrainDefinition[];
  selectedTrainNumber: string | null;
  selectedStationCode: string | null;
  onSelectTrain: (trainNumber: string) => void;
  onSelectStation: (stationCode: string) => void;
  onNavigate: (screen: OpsScreen) => void;
  onAcceptRec: (rec: AIRecommendation) => void;
  onRejectRec: (rec: AIRecommendation) => void;
  onOpenModifyRec: (rec: AIRecommendation) => void;
  onViewRecDetails: (rec: AIRecommendation) => void;
  onRegenerateAI: () => void;
  onToggleAutomationPause: () => void;
  onChangeAutomationLevel: (level: AutomationLevel) => void;
}

export const MasterControlDashboard: React.FC<MasterControlDashboardProps> = ({
  state,
  trains,
  selectedTrainNumber,
  selectedStationCode,
  onSelectTrain,
  onSelectStation,
  onNavigate,
  onAcceptRec,
  onRejectRec,
  onOpenModifyRec,
  onViewRecDetails,
  onRegenerateAI,
  onToggleAutomationPause,
  onChangeAutomationLevel,
}) => {
  const kpis = useMemo(() => {
    const active = state.activeRuns.filter((r) => r.status !== 'CANCELLED');
    const onTime = active.filter((r) => r.status === 'ON_TIME').length;
    const delayed = active.filter((r) => r.status === 'DELAYED').length;
    const cancelled = state.activeRuns.filter((r) => r.status === 'CANCELLED').length;
    const crewAvail = state.crewRoster.filter((c) => c.status === 'AVAILABLE').length;
    const crewReq = active.reduce((acc, r) => acc + Math.max(0, 3 - r.assignedCrewIds.length), 0);
    const confirmed = active.reduce((acc, r) => acc + r.confirmedPaxCount, 0);
    const wl = active.reduce((acc, r) => acc + r.waitlistCount, 0);
    const vacant = active.reduce((acc, r) => acc + r.vacantBerthCount, 0);
    const occPf = state.platforms.filter((p) => p.status === 'OCCUPIED').length;
    const availPf = state.platforms.filter((p) => p.status === 'AVAILABLE').length;
    const availLoco = state.locomotives.filter((l) => l.status === 'AVAILABLE').length;
    const pendingAI = state.recommendations.filter(
      (r) => r.status === 'Pending' || r.status === 'Requires Attention'
    ).length;
    const activeEmg = state.emergencies.filter((e) => e.status !== 'RESOLVED').length;

    return {
      totalActive: active.length,
      onTime,
      delayed,
      cancelled,
      crewAvail,
      crewReq,
      confirmed,
      wl,
      vacant,
      occPf,
      availPf,
      availLoco,
      pendingAI,
      activeEmg,
    };
  }, [state]);

  const pendingRecs = useMemo(
    () =>
      state.recommendations.filter(
        (r) => r.status === 'Pending' || r.status === 'Requires Attention'
      ),
    [state.recommendations]
  );

  const selectedRun: ActiveTrainRun | null = useMemo(
    () =>
      state.activeRuns.find((r) => r.trainNumber === selectedTrainNumber) ||
      state.activeRuns[0] ||
      null,
    [state.activeRuns, selectedTrainNumber]
  );

  const selectedTrainDef = useMemo(
    () =>
      trains.find((t) => t.trainNumber === selectedRun?.trainNumber) || trains[0],
    [trains, selectedRun]
  );

  return (
    <div className="space-y-6">
      {/* Control Room Hero Strip */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950 text-white">
        <img
          src={MEDIA_ASSETS.controlRoom}
          alt="Indian Railways Divisional Operations Control Centre"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 p-5 sm:p-6 bg-gradient-to-r from-slate-950/95 via-slate-950/85 to-slate-950/60 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-amber-300">
              RAILWAY OPERATIONS AI · {state.divisionName.toUpperCase()}
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              Master Control Dashboard — AI Proposes, Controller Decides
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              {state.automation.paused
                ? 'Automatic AI planning is PAUSED. Resume anytime or inspect queued actions manually.'
                : `Automation Level ${state.automation.level} active. ${kpis.pendingAI} decision(s) awaiting Controller approval.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 bg-slate-900/90 border border-white/15 rounded-lg p-1">
              {([1, 2, 3, 4] as AutomationLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => onChangeAutomationLevel(lvl)}
                  className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded cursor-pointer transition-colors ${
                    state.automation.level === lvl
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title={`Set Automation Level ${lvl}`}
                >
                  L{lvl}
                </button>
              ))}
            </div>

            <button
              onClick={onToggleAutomationPause}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                state.automation.paused
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border border-white/15'
              }`}
            >
              {state.automation.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{state.automation.paused ? 'Resume AI' : 'Pause AI'}</span>
            </button>

            <button
              onClick={onRegenerateAI}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-red-700 hover:bg-red-600 text-white rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate Plan</span>
            </button>
          </div>
        </div>
      </div>

      {/* Operational KPI Strip (All 15 Master Dashboard Metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Active Trains', value: `${kpis.totalActive}`, sub: `${kpis.onTime} On-Time · ${kpis.delayed} Delay`, onClick: () => onNavigate('TRAIN_MANAGEMENT') },
          { label: 'Cancelled', value: `${kpis.cancelled}`, sub: 'Schedule Impact', onClick: () => onNavigate('SCHEDULING') },
          { label: 'Crew Pool', value: `${kpis.crewAvail} Avail`, sub: `${kpis.crewReq} Slots Need Crew`, onClick: () => onNavigate('CREW_ALLOCATION') },
          { label: 'Passengers', value: `${kpis.confirmed}`, sub: `${kpis.wl} WL · ${kpis.vacant} Vacant`, onClick: () => onNavigate('TICKET_CONFIRMATION') },
          { label: 'Platforms', value: `${kpis.occPf} Occ / ${kpis.availPf} Free`, sub: 'Junction Berthing', onClick: () => onNavigate('PLATFORM_ALLOCATION') },
          { label: 'Locomotives', value: `${kpis.availLoco} Spare`, sub: 'WAP / WAG / WDP Pool', onClick: () => onNavigate('LOCOMOTIVE_ALLOCATION') },
          { label: 'AI & Alerts', value: `${kpis.pendingAI} Pending`, sub: `${kpis.activeEmg} Emergencies`, onClick: () => onNavigate('AI_CENTRE') },
        ].map((card) => (
          <button
            key={card.label}
            onClick={card.onClick}
            className="bg-white border border-slate-200 hover:border-slate-400 rounded-xl p-3.5 text-left transition-colors cursor-pointer"
          >
            <div className="text-[11px] font-semibold text-slate-500">{card.label}</div>
            <div className="font-mono text-base font-bold text-slate-900 mt-1">{card.value}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">{card.sub}</div>
          </button>
        ))}
      </div>

      {/* Main Split: Live Network Map + Pending AI Decision Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Live Railway Network Map + Selected Train/Station Inspector */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Live Railway Network Map
              </h3>
              <p className="text-xs text-slate-500">
                Click any moving train or junction node to inspect status, change priority, or review platform slots.
              </p>
            </div>
            <button
              onClick={() => onNavigate('NETWORK_MAP')}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg cursor-pointer"
            >
              Expand Full Map
            </button>
          </div>

          <div className="h-[340px] sm:h-[390px] w-full rounded-lg overflow-hidden border border-slate-200">
            <NetworkMapCanvas
              activeRuns={state.activeRuns}
              trains={trains}
              selectedTrainNumber={selectedRun?.trainNumber || null}
              selectedStationCode={selectedStationCode}
              onSelectTrain={onSelectTrain}
              onSelectStation={onSelectStation}
            />
          </div>

          {/* Selected Train Quick Operations Strip */}
          {selectedRun && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-red-700">{selectedRun.trainNumber}</span>
                  <span>·</span>
                  <span className="font-semibold text-slate-900 truncate">{selectedRun.trainName}</span>
                </div>
                <div className="text-xs font-mono text-slate-600 mt-0.5">
                  Priority P{selectedRun.priorityNumber} ({selectedRun.priorityTier}) · {selectedRun.status} ({selectedRun.delayMinutes}m) · Next Stop: {selectedTrainDef.stops[Math.min(selectedTrainDef.stops.length - 1, selectedRun.currentStopIndex + 1)]?.name} · PF-{selectedRun.assignedPlatform}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate('PRIORITY_MANAGEMENT')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Priority</span>
                </button>
                <button
                  onClick={() => onNavigate('SEAT_MAP')}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Seat Map
                </button>
              </div>
            </div>
          )}

          {selectedStationCode && STATION_COORDS[selectedStationCode] && (
            <div className="text-xs text-slate-600 flex items-center justify-between px-1">
              <span>
                Selected Junction: <strong>{STATION_COORDS[selectedStationCode].name} ({selectedStationCode})</strong>
              </span>
              <button
                onClick={() => onNavigate('PLATFORM_ALLOCATION')}
                className="text-red-700 font-semibold hover:underline cursor-pointer"
              >
                Open Platform Layout →
              </button>
            </div>
          )}
        </div>

        {/* Right: AI Approval Queue + Active Emergencies */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Active Emergencies Alert Box */}
          {state.emergencies.filter((e) => e.status !== 'RESOLVED').length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-red-900">
                  <ShieldAlert className="w-4 h-4 text-red-700" />
                  <span>Active Safety &amp; Operational Alerts ({kpis.activeEmg})</span>
                </div>
                <button
                  onClick={() => onNavigate('EMERGENCY_MANAGEMENT')}
                  className="text-xs font-semibold text-red-800 underline cursor-pointer"
                >
                  Manage All
                </button>
              </div>
              {state.emergencies
                .filter((e) => e.status !== 'RESOLVED')
                .slice(0, 2)
                .map((emg) => (
                  <div key={emg.id} className="text-xs text-red-900 bg-white/80 p-2.5 rounded-lg border border-red-200">
                    <div className="font-semibold">{emg.title}</div>
                    <div className="text-[11px] text-red-700 mt-0.5">{emg.safetyMeasureEnforced}</div>
                  </div>
                ))}
            </div>
          )}

          {/* Pending AI Recommendation Cards */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex-1 flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  AI Approval Queue ({pendingRecs.length})
                </h3>
                <p className="text-xs text-slate-500">Review, modify, or approve Railway Operations AI proposals</p>
              </div>
              <button
                onClick={() => onNavigate('AI_CENTRE')}
                className="text-xs font-semibold text-red-700 hover:underline cursor-pointer whitespace-nowrap"
              >
                Open AI Centre →
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
              {pendingRecs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 space-y-2">
                  <AlertTriangle className="w-6 h-6 text-slate-300 mx-auto" />
                  <p>All current AI proposals have been processed.</p>
                  <button
                    onClick={onRegenerateAI}
                    className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg font-semibold cursor-pointer"
                  >
                    Scan Operations &amp; Generate Plan
                  </button>
                </div>
              ) : (
                pendingRecs.slice(0, 5).map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-bold text-slate-800">{rec.id}</span>
                      <span className="text-slate-500">
                        {rec.department} · {rec.priorityLevel}
                      </span>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{rec.proposedAction}</div>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{rec.reason}</p>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      Impact: {rec.estimatedTimeImpact} · Status: {rec.status}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        onClick={() => onAcceptRec(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold rounded cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>ACCEPT</span>
                      </button>
                      <button
                        onClick={() => onRejectRec(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-semibold rounded cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>REJECT</span>
                      </button>
                      <button
                        onClick={() => onOpenModifyRec(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-semibold rounded cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>MODIFY</span>
                      </button>
                      <button
                        onClick={() => onViewRecDetails(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-semibold rounded cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>VIEW DETAILS</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
