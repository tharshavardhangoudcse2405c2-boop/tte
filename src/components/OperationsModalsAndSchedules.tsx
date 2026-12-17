import React, { useState } from 'react';
import { Check, Clock, Edit3, RefreshCw, ShieldCheck, Train, X } from 'lucide-react';
import type {
  AIRecommendation,
  ActiveTrainRun,
  LocomotiveUnit,
  TrainDefinition,
} from '../types/operations';

export const TrainSchedulingView: React.FC<{
  activeRuns: ActiveTrainRun[];
  trains: TrainDefinition[];
  onRecoverDelay: (trainNumber: string) => void;
  onHoldOrReleaseTrain: (trainNumber: string) => void;
  onCancelOrRestoreTrain: (trainNumber: string) => void;
  onOpenTrainDetails: (trainNumber: string) => void;
}> = ({
  activeRuns,
  trains,
  onRecoverDelay,
  onHoldOrReleaseTrain,
  onCancelOrRestoreTrain,
  onOpenTrainDetails,
}) => {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            AI Train Scheduling, Crossings &amp; Delay Recovery
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor section congestion, crossings, overtakes, and apply Controller overrides or AI recovery plans. (Simulated Schedules)
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Train</th>
                <th className="py-3 px-4 font-semibold">Current / Next Station</th>
                <th className="py-3 px-4 font-semibold">Speed &amp; Priority</th>
                <th className="py-3 px-4 font-semibold">Status &amp; Delay</th>
                <th className="py-3 px-4 font-semibold">Conflicts</th>
                <th className="py-3 px-4 font-semibold text-right">Controller Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeRuns.map((run) => {
                const def = trains.find((t) => t.trainNumber === run.trainNumber);
                const curStop = def?.stops[run.currentStopIndex];
                const nxtStop = def?.stops[Math.min((def.stops.length || 1) - 1, run.currentStopIndex + 1)];
                return (
                  <tr key={run.trainNumber} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <button
                        onClick={() => onOpenTrainDetails(run.trainNumber)}
                        className="text-left hover:underline cursor-pointer"
                      >
                        <div className="font-mono font-bold text-red-700">{run.trainNumber}</div>
                        <div className="font-semibold text-slate-900">{run.trainName}</div>
                      </button>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {curStop?.code} → {nxtStop?.code} (PF-{run.assignedPlatform})
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {run.speedKmph} km/h · P{run.priorityNumber}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span
                        className={`font-bold ${
                          run.status === 'DELAYED'
                            ? 'text-amber-700'
                            : run.status === 'CANCELLED'
                            ? 'text-red-700'
                            : run.status === 'HOLDING'
                            ? 'text-purple-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {run.status} {run.delayMinutes > 0 ? `(+${run.delayMinutes}m)` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {run.conflictingTrains.length > 0 ? run.conflictingTrains.join(', ') : 'None'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      {run.delayMinutes > 0 && run.status !== 'CANCELLED' && (
                        <button
                          onClick={() => onRecoverDelay(run.trainNumber)}
                          className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded cursor-pointer"
                        >
                          AI Recover
                        </button>
                      )}
                      {run.status !== 'CANCELLED' && (
                        <button
                          onClick={() => onHoldOrReleaseTrain(run.trainNumber)}
                          className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold rounded cursor-pointer"
                        >
                          {run.status === 'HOLDING' ? 'Release' : 'Hold'}
                        </button>
                      )}
                      <button
                        onClick={() => onCancelOrRestoreTrain(run.trainNumber)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded cursor-pointer"
                      >
                        {run.status === 'CANCELLED' ? 'Restore' : 'Cancel'}
                      </button>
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

export const RecommendationTransparencyModal: React.FC<{
  rec: AIRecommendation;
  onAccept: () => void;
  onReject: () => void;
  onModify: () => void;
  onClose: () => void;
}> = ({ rec, onAccept, onReject, onModify, onClose }) => {
  const actionable = rec.status === 'Pending' || rec.status === 'Requires Attention';
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-amber-300">
              AI TRANSPARENCY REPORT · {rec.id} · {rec.department}
            </div>
            <h2 className="font-display text-lg font-bold mt-0.5">{rec.proposedAction}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-bold text-slate-900">1. What the AI wants to do</div>
            <p className="text-slate-700 leading-relaxed">{rec.transparency.whatAiWantsToDo}</p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-bold text-slate-900">2. Why it generated this recommendation</div>
            <p className="text-slate-700 leading-relaxed">{rec.transparency.whyGenerated}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
              <div className="font-bold text-emerald-900">3. If Accepted</div>
              <p className="text-emerald-800 leading-relaxed">{rec.transparency.ifAccepted}</p>
            </div>
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 space-y-1">
              <div className="font-bold text-rose-900">4. If Rejected</div>
              <p className="text-rose-800 leading-relaxed">{rec.transparency.ifRejected}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-1.5">
            <div className="font-bold text-amber-950">5. Alternative Options</div>
            <ul className="list-disc pl-4 text-amber-900 space-y-1">
              {rec.transparency.alternatives.map((alt) => (
                <li key={alt}>{alt}</li>
              ))}
            </ul>
          </div>

          {actionable && (
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                onClick={onReject}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-semibold rounded-lg cursor-pointer"
              >
                REJECT
              </button>
              <button
                onClick={onModify}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold rounded-lg cursor-pointer"
              >
                MODIFY
              </button>
              <button
                onClick={onAccept}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer"
              >
                ACCEPT &amp; EXECUTE
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const RecommendationModifyModal: React.FC<{
  rec: AIRecommendation;
  locomotives: LocomotiveUnit[];
  onApproveModified: (modifiedRec: AIRecommendation) => void;
  onClose: () => void;
}> = ({ rec, locomotives, onApproveModified, onClose }) => {
  const [actionText, setActionText] = useState(rec.proposedAction);
  const [note, setNote] = useState('Controller modified operational parameters.');
  const [targetVal, setTargetVal] = useState(String(rec.payload.newValue ?? ''));
  const [targetId, setTargetId] = useState(rec.payload.targetId || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApproveModified({
      ...rec,
      proposedAction: actionText,
      modifiedActionNote: note,
      payload: {
        ...rec.payload,
        targetId: targetId || rec.payload.targetId,
        newValue: targetVal ? (isNaN(Number(targetVal)) ? targetVal : Number(targetVal)) : rec.payload.newValue,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white text-slate-900 rounded-xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl"
      >
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-base font-bold">Modify &amp; Approve Decision ({rec.id})</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded bg-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Revised Action Summary</label>
            <input
              type="text"
              required
              value={actionText}
              onChange={(e) => setActionText(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
          </div>

          {rec.payload.type === 'LOCO_ASSIGN' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Replacement Locomotive</label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono"
              >
                {locomotives
                  .filter((l) => l.status === 'AVAILABLE')
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.series} #{l.roadNumber} ({l.traction}, {l.healthPercent}% health)
                    </option>
                  ))}
              </select>
            </div>
          )}

          {(rec.payload.type === 'SCHEDULE_RECOVERY' || rec.payload.type === 'TICKET_CONFIRM') && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {rec.payload.type === 'SCHEDULE_RECOVERY'
                  ? 'Target Delay Recovery (minutes)'
                  : 'Confirmed Berths Count'}
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={targetVal}
                onChange={(e) => setTargetVal(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Controller Override Remarks</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Approve Revised Decision</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export const TrainOperationalInspectorModal: React.FC<{
  train: TrainDefinition;
  run?: ActiveTrainRun;
  onClose: () => void;
  onChangePriority: (trainNumber: string, num: 1 | 2 | 3 | 4 | 5) => void;
  onOpenSeatMap: (trainNumber: string) => void;
}> = ({ train, run, onClose, onChangePriority, onOpenSeatMap }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-amber-300">
              {train.trainNumber} · {train.category} · {train.zone}
            </div>
            <h2 className="font-display text-lg font-bold mt-0.5">{train.trainName}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded bg-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-slate-500">Operational Status</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {run ? `${run.status} (${run.delayMinutes}m delay) · Priority P${run.priorityNumber}` : 'Scheduled Directory Entry'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {run && (
                <select
                  value={run.priorityNumber}
                  onChange={(e) =>
                    onChangePriority(train.trainNumber, Number(e.target.value) as 1 | 2 | 3 | 4 | 5)
                  }
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono font-semibold"
                >
                  {[1, 2, 3, 4, 5].map((p) => (
                    <option key={p} value={p}>
                      Priority {p}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={() => onOpenSeatMap(train.trainNumber)}
                className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-lg cursor-pointer"
              >
                Open Seat Map
              </button>
            </div>
          </div>

          <div className="text-slate-500">{train.dataSourceLabel}</div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3">Stn</th>
                  <th className="py-2 px-3">Station Name</th>
                  <th className="py-2 px-3">Arr</th>
                  <th className="py-2 px-3">Dep</th>
                  <th className="py-2 px-3 text-right">PF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {train.stops.map((s) => (
                  <tr key={s.code}>
                    <td className="py-2 px-3 font-mono font-bold">{s.code}</td>
                    <td className="py-2 px-3">{s.name}</td>
                    <td className="py-2 px-3 font-mono">{s.arrivalTime}</td>
                    <td className="py-2 px-3 font-mono">{s.departureTime}</td>
                    <td className="py-2 px-3 font-mono text-right">{s.platform}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
