import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { defaultPriorityForCategory } from '../engine/operationsSeed';
import type {
  AIRecommendation,
  ActiveTrainRun,
  DepartmentName,
  PriorityTier,
  RecommendationStatus,
} from '../types/operations';

export const AIRecommendationCentre: React.FC<{
  recommendations: AIRecommendation[];
  onAccept: (rec: AIRecommendation) => void;
  onReject: (rec: AIRecommendation) => void;
  onModify: (rec: AIRecommendation) => void;
  onViewDetails: (rec: AIRecommendation) => void;
  onRegenerate: () => void;
}> = ({ recommendations, onAccept, onReject, onModify, onViewDetails, onRegenerate }) => {
  const [statusTab, setStatusTab] = useState<RecommendationStatus | 'ALL'>('Pending');
  const [deptFilter, setDeptFilter] = useState<DepartmentName | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const statuses: (RecommendationStatus | 'ALL')[] = [
    'Pending',
    'Requires Attention',
    'Accepted',
    'Modified',
    'Executed',
    'Rejected',
    'Failed',
    'ALL',
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recommendations.filter((r) => {
      if (statusTab !== 'ALL' && r.status !== statusTab) return false;
      if (deptFilter !== 'ALL' && r.department !== deptFilter) return false;
      if (priorityFilter !== 'ALL' && r.priorityLevel !== priorityFilter) return false;
      if (q) {
        return (
          r.id.toLowerCase().includes(q) ||
          r.trainNumber.toLowerCase().includes(q) ||
          r.trainName.toLowerCase().includes(q) ||
          r.proposedAction.toLowerCase().includes(q) ||
          (r.stationCode || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [recommendations, statusTab, deptFilter, priorityFilter, search]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Railway Operations AI Recommendation Centre
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent decision queue &amp; complete audit trail. Every AI proposal requires Controller authorization unless configured for auto-execution.
          </p>
        </div>
        <button
          onClick={onRegenerate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Regenerate AI Plan</span>
        </button>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-2">
        {statuses.map((st) => {
          const count =
            st === 'ALL'
              ? recommendations.length
              : recommendations.filter((r) => r.status === st).length;
          return (
            <button
              key={st}
              onClick={() => setStatusTab(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                statusTab === st
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by ID, train, station, action..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value as DepartmentName | 'ALL')}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
        >
          <option value="ALL">All Departments</option>
          <option value="Scheduling & Routing">Scheduling &amp; Routing</option>
          <option value="Crew Management">Crew Management</option>
          <option value="Reservations & Ticketing">Reservations &amp; Ticketing</option>
          <option value="Platform Control">Platform Control</option>
          <option value="Locomotive Power">Locomotive Power</option>
          <option value="Emergency & Safety">Emergency &amp; Safety</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
        >
          <option value="ALL">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Normal">Normal</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {/* Decision Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            No recommendations found in &ldquo;{statusTab}&rdquo;.
          </div>
        ) : (
          filtered.map((rec) => {
            const actionable = rec.status === 'Pending' || rec.status === 'Requires Attention';
            return (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="font-bold text-slate-900">{rec.id}</span>
                    <span>·</span>
                    <span className="text-red-700 font-semibold">{rec.operationCategory}</span>
                    <span>·</span>
                    <span className="text-slate-600">
                      {rec.trainNumber} {rec.trainName}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-slate-500">{rec.createdAt}</span>
                    <span
                      className={`font-bold ${
                        rec.priorityLevel === 'Critical'
                          ? 'text-red-700'
                          : rec.priorityLevel === 'High'
                          ? 'text-amber-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {rec.priorityLevel} · {rec.status}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {rec.proposedAction}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{rec.reason}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <div className="text-slate-500">Resources</div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5">
                      {rec.resourcesInvolved.join(', ')}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Expected Benefit</div>
                    <div className="text-emerald-800 font-medium mt-0.5">{rec.expectedBenefits}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Possible Risk</div>
                    <div className="text-amber-800 font-medium mt-0.5">{rec.possibleRisks}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Time Impact</div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5">
                      {rec.estimatedTimeImpact}
                    </div>
                  </div>
                </div>

                {rec.modifiedActionNote && (
                  <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                    Controller Modification Note: {rec.modifiedActionNote}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {actionable && (
                      <>
                        <button
                          onClick={() => onAccept(rec)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>ACCEPT</span>
                        </button>
                        <button
                          onClick={() => onReject(rec)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>REJECT</span>
                        </button>
                        <button
                          onClick={() => onModify(rec)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>MODIFY</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => onViewDetails(rec)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>VIEW DETAILS</span>
                    </button>
                  </div>
                  {rec.resolvedAt && (
                    <span className="text-xs font-mono text-slate-500">
                      Resolved at {rec.resolvedAt} ({rec.resolvedBy || 'Controller'})
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const TrainPriorityManagement: React.FC<{
  activeRuns: ActiveTrainRun[];
  onChangeTrainPriority: (
    trainNumbers: string[],
    tier: PriorityTier,
    priorityNum: 1 | 2 | 3 | 4 | 5
  ) => void;
}> = ({ activeRuns, onChangeTrainPriority }) => {
  const [selectedTrainNums, setSelectedTrainNums] = useState<string[]>([]);
  const [customTier, setCustomTier] = useState<PriorityTier>('High Priority');
  const [customNum, setCustomNum] = useState<1 | 2 | 3 | 4 | 5>(2);

  const toggleSelect = (num: string) => {
    setSelectedTrainNums((prev) =>
      prev.includes(num) ? prev.filter((x) => x !== num) : [...prev, num]
    );
  };

  const tierOptions: { tier: PriorityTier; num: 1 | 2 | 3 | 4 | 5 }[] = [
    { tier: 'Critical Priority', num: 1 },
    { tier: 'Highest Priority', num: 1 },
    { tier: 'High Priority', num: 2 },
    { tier: 'Normal Priority', num: 3 },
    { tier: 'Low Priority', num: 5 },
    { tier: 'Custom Priority', num: customNum },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Train Priority Management &amp; AI Corridor Recalculation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changing any train&apos;s priority triggers Railway Operations AI to recalculate crossings, overtakes, platforms, and delay recovery while enforcing mandatory safety locks.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Safety &amp; Block Interlocking Always Protected</span>
          </div>
        </div>

        {/* Bulk / Custom Priority Controls */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Priority Tier
            </label>
            <select
              value={customTier}
              onChange={(e) => {
                const chosen = tierOptions.find((t) => t.tier === e.target.value);
                setCustomTier(e.target.value as PriorityTier);
                if (chosen && chosen.tier !== 'Custom Priority') setCustomNum(chosen.num);
              }}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            >
              {tierOptions.map((o) => (
                <option key={o.tier} value={o.tier}>
                  {o.tier}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Numeric Priority (1=Top, 5=Low)
            </label>
            <select
              value={customNum}
              onChange={(e) => setCustomNum(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
              className="px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  Priority {n}
                </option>
              ))}
            </select>
          </div>

          <button
            disabled={selectedTrainNums.length === 0}
            onClick={() => onChangeTrainPriority(selectedTrainNums, customTier, customNum)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Apply to Selected ({selectedTrainNums.length})
          </button>

          <button
            disabled={selectedTrainNums.length === 0}
            onClick={() => {
              for (const num of selectedTrainNums) {
                const r = activeRuns.find((x) => x.trainNumber === num);
                if (r) {
                  const def = defaultPriorityForCategory(r.category);
                  onChangeTrainPriority([num], def.tier, def.num);
                }
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Selected to Default</span>
          </button>
        </div>
      </div>

      {/* Train Priority Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-3">Sel</th>
                <th className="py-3 px-3 font-semibold">Train</th>
                <th className="py-3 px-3 font-semibold">Category</th>
                <th className="py-3 px-3 font-semibold">Priority</th>
                <th className="py-3 px-3 font-semibold">Delay</th>
                <th className="py-3 px-3 font-semibold">Conflicting Trains</th>
                <th className="py-3 px-3 font-semibold text-right">Quick Priority Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeRuns.map((run) => {
                const checked = selectedTrainNums.includes(run.trainNumber);
                return (
                  <tr key={run.trainNumber} className="hover:bg-slate-50">
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(run.trainNumber)}
                        className="w-4 h-4 accent-slate-900"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-mono font-bold text-red-700">{run.trainNumber}</div>
                      <div className="font-semibold text-slate-900">{run.trainName}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{run.category}</td>
                    <td className="py-3 px-3 font-mono">
                      <span className="font-bold text-slate-900">P{run.priorityNumber}</span> ·{' '}
                      <span className="text-slate-600">{run.priorityTier}</span>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      <span className={run.delayMinutes > 0 ? 'text-amber-700 font-bold' : 'text-emerald-700 font-semibold'}>
                        {run.delayMinutes > 0 ? `+${run.delayMinutes}m` : 'On Time'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      {run.conflictingTrains.length > 0 ? run.conflictingTrains.join(', ') : 'Clear'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          disabled={run.priorityNumber <= 1}
                          onClick={() => {
                            const nextNum = Math.max(1, run.priorityNumber - 1) as 1 | 2 | 3 | 4 | 5;
                            onChangeTrainPriority(
                              [run.trainNumber],
                              nextNum === 1 ? 'Highest Priority' : 'High Priority',
                              nextNum
                            );
                          }}
                          className="p-1.5 rounded bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-emerald-800 border border-emerald-200 cursor-pointer"
                          title="Increase Priority"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={run.priorityNumber >= 5}
                          onClick={() => {
                            const nextNum = Math.min(5, run.priorityNumber + 1) as 1 | 2 | 3 | 4 | 5;
                            onChangeTrainPriority(
                              [run.trainNumber],
                              nextNum >= 4 ? 'Low Priority' : 'Normal Priority',
                              nextNum
                            );
                          }}
                          className="p-1.5 rounded bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-800 border border-amber-200 cursor-pointer"
                          title="Decrease Priority"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const def = defaultPriorityForCategory(run.category);
                            onChangeTrainPriority([run.trainNumber], def.tier, def.num);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>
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
