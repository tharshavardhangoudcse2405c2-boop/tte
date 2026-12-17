import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  ChevronRight,
  Database,
  FileUp,
  MapPin,
  Search,
  Train as TrainIcon,
  X,
} from 'lucide-react';
import {
  ALL_TRAIN_CATEGORIES,
  INDIAN_RAILWAY_ZONES,
  parseImportedTrains,
} from '../data/trainDatabase';
import type { TrainCategory, TrainDefinition } from '../types/railway';

interface TrainDatabaseViewProps {
  trains: TrainDefinition[];
  onImportTrains: (imported: TrainDefinition[]) => Promise<void>;
  onAssignDuty: (train: TrainDefinition) => void;
  onBack: () => void;
}

export const TrainDatabaseView: React.FC<TrainDatabaseViewProps> = ({
  trains,
  onImportTrains,
  onAssignDuty,
  onBack,
}) => {
  const [query, setQuery] = useState('');
  const [stationQuery, setStationQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TrainCategory | 'ALL'>('ALL');
  const [selectedZone, setSelectedZone] = useState<string>('ALL');
  const [selectedTrain, setSelectedTrain] = useState<TrainDefinition | null>(trains[0] || null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const filteredTrains = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sq = stationQuery.trim().toLowerCase();
    return trains.filter((t) => {
      if (selectedCategory !== 'ALL' && t.category !== selectedCategory) return false;
      if (selectedZone !== 'ALL' && t.zone !== selectedZone) return false;
      if (q) {
        const matchesMain =
          t.trainNumber.toLowerCase().includes(q) ||
          t.trainName.toLowerCase().includes(q) ||
          t.sourceName.toLowerCase().includes(q) ||
          t.destinationName.toLowerCase().includes(q);
        if (!matchesMain) return false;
      }
      if (sq) {
        const matchesStop = t.stops.some(
          (s) => s.code.toLowerCase().includes(sq) || s.name.toLowerCase().includes(sq)
        );
        if (!matchesStop) return false;
      }
      return true;
    });
  }, [trains, query, stationQuery, selectedCategory, selectedZone]);

  const handleImportSubmit = async () => {
    setImportStatus(null);
    try {
      const parsed = parseImportedTrains(importText);
      await onImportTrains(parsed);
      setImportStatus(`Successfully imported ${parsed.length} train record(s) into IndexedDB.`);
      setImportText('');
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Failed to parse train data.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900">
              Indian Railways Passenger Train Directory
            </h1>
            <p className="text-xs text-slate-500">
              {trains.length} services loaded · Simulated Timetable &amp; Coach Roster · Scalable JSON/CSV Import
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowImportModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <FileUp className="w-4 h-4" />
          <span>Import Train Dataset</span>
        </button>
      </header>

      {/* Search & Filters */}
      <div className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Train number, name, origin, dest..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={stationQuery}
              onChange={(e) => setStationQuery(e.target.value)}
              placeholder="Filter by intermediate station (e.g. CNB)..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as TrainCategory | 'ALL')}
            className="px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="ALL">All Train Categories</option>
            {ALL_TRAIN_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            className="px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="ALL">All Railway Zones</option>
            {INDIAN_RAILWAY_ZONES.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Two-Column Directory + Route Detail */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Train List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Matching Trains ({filteredTrains.length})</span>
            <span className="font-mono">IR-NTES Sim</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[68vh] overflow-y-auto">
            {filteredTrains.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No trains match your search criteria. Clear filters or import a custom dataset.
              </div>
            ) : (
              filteredTrains.map((train) => {
                const isSelected = selectedTrain?.trainNumber === train.trainNumber;
                return (
                  <button
                    key={train.trainNumber}
                    onClick={() => setSelectedTrain(train)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`font-mono font-bold ${
                            isSelected ? 'text-amber-300' : 'text-red-700'
                          }`}
                        >
                          {train.trainNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                          {train.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-mono ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          {train.distanceKm} km
                        </span>
                      </div>
                      <div className="font-semibold text-sm truncate mt-1">{train.trainName}</div>
                      <div
                        className={`text-xs mt-0.5 truncate ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {train.sourceCode} ({train.sourceName}) → {train.destinationCode} ({train.destinationName})
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Train Detail Inspector */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          {selectedTrain ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-red-700">{selectedTrain.trainNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedTrain.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedTrain.zone}</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                    {selectedTrain.trainName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedTrain.dataSourceLabel}
                  </p>
                </div>

                <button
                  onClick={() => onAssignDuty(selectedTrain)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Roster This Train for Duty</span>
                </button>
              </div>

              {/* Key Journey Specs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">Origin</div>
                  <div className="font-semibold text-sm text-slate-900 mt-0.5">
                    {selectedTrain.sourceName} ({selectedTrain.sourceCode})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Terminus</div>
                  <div className="font-semibold text-sm text-slate-900 mt-0.5">
                    {selectedTrain.destinationName} ({selectedTrain.destinationCode})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Distance / Run</div>
                  <div className="font-mono font-semibold text-sm text-slate-900 mt-0.5">
                    {selectedTrain.distanceKm} km · {selectedTrain.durationText}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Available Classes</div>
                  <div className="font-mono font-semibold text-sm text-slate-900 mt-0.5">
                    {selectedTrain.availableClasses.join(', ')}
                  </div>
                </div>
              </div>

              {/* Coach Composition Strip */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Rake Coach Composition ({selectedTrain.coaches.length} Coaches)
                </h3>
                <div className="flex flex-wrap gap-2">
                  <div className="px-2.5 py-1.5 rounded bg-slate-900 text-white font-mono text-xs font-semibold">
                    LOCO
                  </div>
                  {selectedTrain.coaches.map((c) => (
                    <div
                      key={c.coachId}
                      title={`${c.coachId} - ${c.label}`}
                      className="px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 text-xs font-mono font-semibold text-slate-800"
                    >
                      {c.coachId} ({c.coachClass})
                    </div>
                  ))}
                </div>
              </div>

              {/* Intermediate Schedule Table */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Route &amp; Simulated Intermediate Stations ({selectedTrain.stops.length} Halts)
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Code</th>
                        <th className="py-2.5 px-3 font-semibold">Station Name</th>
                        <th className="py-2.5 px-3 font-semibold">Arr</th>
                        <th className="py-2.5 px-3 font-semibold">Dep</th>
                        <th className="py-2.5 px-3 font-semibold">Halt</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Dist</th>
                        <th className="py-2.5 px-3 font-semibold text-right">PF</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedTrain.stops.map((stop) => (
                        <tr key={`${stop.code}-${stop.distanceKm}`} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                            {stop.code}
                          </td>
                          <td className="py-2.5 px-3 text-slate-800">{stop.name}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{stop.arrivalTime}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{stop.departureTime}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">
                            {stop.haltMinutes > 0 ? `${stop.haltMinutes}m` : '-'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600 text-right">
                            {stop.distanceKm} km
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600 text-right">
                            {stop.platform}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-slate-500 flex flex-col items-center gap-2">
              <TrainIcon className="w-8 h-8 text-slate-400" />
              <span>Select a train from the directory to view route and coach details.</span>
            </div>
          )}
        </div>
      </div>

      {/* Scalable Train Data Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-slate-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Import Additional Indian Passenger Trains (JSON or CSV)
                </h2>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Paste JSON array or CSV rows (header: <code className="font-mono bg-slate-100 px-1">trainNumber,trainName,category,zone,sourceCode,sourceName,destinationCode,destinationName,distanceKm</code>) or upload a dataset file. Imported trains persist in IndexedDB and work across Duty Roster, Seat Charts, and Gameplay.
            </p>

            <input
              type="file"
              accept=".json,.csv,.txt"
              onChange={handleFileUpload}
              className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200"
            />

            <textarea
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`trainNumber,trainName,category,zone,sourceCode,sourceName,destinationCode,destinationName,distanceKm\n12004,New Delhi - Lucknow Swarna Shatabdi,Shatabdi,Northern Railway (NR),NDLS,New Delhi,LKO,Lucknow Jn,511`}
              className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />

            {importStatus && (
              <div className="p-3 rounded-lg bg-slate-100 text-xs font-medium text-slate-800">
                {importStatus}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handleImportSubmit}
                className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg cursor-pointer"
              >
                Import into Train Database
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
