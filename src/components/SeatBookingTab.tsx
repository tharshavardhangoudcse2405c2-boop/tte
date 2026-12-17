import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardCheck,
  Search,
  Ticket,
  UserPlus,
  X,
} from 'lucide-react';
import { getBerthTypeForSeat } from '../engine/reservationGenerator';
import { audioEngine } from '../services/audioEngine';
import type {
  BerthType,
  CoachSpec,
  PassengerRecord,
  ReservationStatus,
  TrainDefinition,
} from '../types/railway';

interface SeatBookingTabProps {
  train: TrainDefinition;
  journeyDate: string;
  passengers: PassengerRecord[];
  waitlistQueue: PassengerRecord[];
  initialCoachId?: string;
  isOnDuty: boolean;
  onUpdatePassengers: (
    nextPassengers: PassengerRecord[],
    nextWaitlist: PassengerRecord[],
    auditNote?: string
  ) => void;
  onBack: () => void;
  onJumpToCoach?: (coachId: string) => void;
}

interface SeatSlot {
  seatNumber: number;
  berthType: BerthType;
  passenger: PassengerRecord | null;
  status: ReservationStatus;
}

export const SeatBookingTab: React.FC<SeatBookingTabProps> = ({
  train,
  journeyDate,
  passengers,
  waitlistQueue,
  initialCoachId,
  isOnDuty,
  onUpdatePassengers,
  onBack,
  onJumpToCoach,
}) => {
  const passengerCoaches = useMemo(
    () => train.coaches.filter((c) => c.coachClass !== 'PC'),
    [train.coaches]
  );

  const [selectedCoachId, setSelectedCoachId] = useState<string>(
    initialCoachId && passengerCoaches.some((c) => c.coachId === initialCoachId)
      ? initialCoachId
      : passengerCoaches[0]?.coachId || 'S1'
  );
  const [subView, setSubView] = useState<'SEAT_MAP' | 'CHART' | 'RAC_WL'>('SEAT_MAP');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | 'ALL'>('ALL');
  const [selectedSeatNumber, setSelectedSeatNumber] = useState<number | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const activeCoach: CoachSpec = useMemo(
    () => passengerCoaches.find((c) => c.coachId === selectedCoachId) || passengerCoaches[0],
    [passengerCoaches, selectedCoachId]
  );

  const coachPassengers = useMemo(
    () => passengers.filter((p) => p.coachId === activeCoach.coachId),
    [passengers, activeCoach.coachId]
  );

  const seatSlots: SeatSlot[] = useMemo(() => {
    const slots: SeatSlot[] = [];
    for (let seat = 1; seat <= activeCoach.totalBerths; seat++) {
      const occupant =
        coachPassengers.find(
          (p) => p.seatNumber === seat && p.reservationStatus !== 'Cancelled'
        ) ||
        coachPassengers.find((p) => p.seatNumber === seat) ||
        null;
      const status: ReservationStatus = occupant ? occupant.reservationStatus : 'Vacant';
      slots.push({
        seatNumber: seat,
        berthType: getBerthTypeForSeat(activeCoach.coachClass, seat),
        passenger: occupant,
        status,
      });
    }
    return slots;
  }, [activeCoach, coachPassengers]);

  const coachStats = useMemo(() => {
    let confirmed = 0;
    let rac = 0;
    let cancelled = 0;
    let vacant = 0;
    let checked = 0;
    for (const s of seatSlots) {
      if (s.status === 'Confirmed' || s.status === 'Partially Confirmed') confirmed++;
      else if (s.status === 'RAC') rac++;
      else if (s.status === 'Cancelled') cancelled++;
      else if (s.status === 'Vacant') vacant++;
      if (s.passenger?.checked && s.status !== 'Cancelled') checked++;
    }
    return { confirmed, rac, cancelled, vacant, checked };
  }, [seatSlots]);

  const selectedSlot = useMemo(
    () =>
      selectedSeatNumber !== null
        ? seatSlots.find((s) => s.seatNumber === selectedSeatNumber) || null
        : null,
    [seatSlots, selectedSeatNumber]
  );

  const filteredChartRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return passengers
      .filter((p) => {
        if (statusFilter !== 'ALL' && p.reservationStatus !== statusFilter) return false;
        if (!q) return true;
        return (
          p.pnr.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.coachId.toLowerCase().includes(q) ||
          String(p.seatNumber) === q ||
          p.boardingCode.toLowerCase().includes(q) ||
          p.destinationCode.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.coachId.localeCompare(b.coachId) || a.seatNumber - b.seatNumber);
  }, [passengers, searchTerm, statusFilter]);

  const racPassengers = useMemo(
    () => passengers.filter((p) => p.reservationStatus === 'RAC'),
    [passengers]
  );

  const vacantSlotsAcrossTrain = useMemo(() => {
    const results: { coachId: string; seatNumber: number; berthType: BerthType }[] = [];
    for (const c of passengerCoaches) {
      for (let seat = 1; seat <= c.totalBerths; seat++) {
        const occ = passengers.find(
          (p) => p.coachId === c.coachId && p.seatNumber === seat && p.reservationStatus !== 'Cancelled'
        );
        if (!occ) {
          results.push({
            coachId: c.coachId,
            seatNumber: seat,
            berthType: getBerthTypeForSeat(c.coachClass, seat),
          });
        }
      }
    }
    return results;
  }, [passengerCoaches, passengers]);

  const handleMarkChecked = (pax: PassengerRecord) => {
    audioEngine.playHhtBeep(true);
    const next = passengers.map((p) =>
      p.id === pax.id
        ? {
            ...p,
            checked: true,
            checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
        : p
    );
    onUpdatePassengers(next, waitlistQueue, `Verified PNR ${pax.pnr} (${pax.coachId}/${pax.seatNumber})`);
    setActionFeedback(`Ticket verified for ${pax.name} (${pax.coachId}/${pax.seatNumber}).`);
  };

  const handleMarkNoShowCancel = (pax: PassengerRecord) => {
    audioEngine.playHhtBeep(false);
    const next = passengers.map((p) =>
      p.id === pax.id
        ? {
            ...p,
            reservationStatus: 'Cancelled' as ReservationStatus,
            bookingStatus: 'NO-SHOW / CAN',
            checked: true,
            isSeated: false,
          }
        : p
    );
    onUpdatePassengers(
      next,
      waitlistQueue,
      `Marked No-Show & vacated ${pax.coachId}/${pax.seatNumber}`
    );
    setActionFeedback(`Berth ${pax.coachId}/${pax.seatNumber} released as Vacant.`);
  };

  const handleAllotBerthToPassenger = (
    targetCoachId: string,
    targetSeatNumber: number,
    candidate: PassengerRecord,
    fromWaitlistQueue: boolean
  ) => {
    audioEngine.playHhtBeep(true);
    const coachSpec = passengerCoaches.find((c) => c.coachId === targetCoachId) || activeCoach;
    const berthType = getBerthTypeForSeat(coachSpec.coachClass, targetSeatNumber);
    const updatedCandidate: PassengerRecord = {
      ...candidate,
      coachId: targetCoachId,
      seatNumber: targetSeatNumber,
      berthType,
      reservationStatus: 'Confirmed',
      bookingStatus: `CNF/${targetCoachId}/${targetSeatNumber} (TTE ALLOT)`,
      checked: true,
      isSeated: true,
      scenario: 'VALID',
      irregularityResolved: true,
      dialoguePrompt: `Thank you Sir for allotting confirmed berth ${targetSeatNumber} in ${targetCoachId}!`,
    };

    const nextPassengers = fromWaitlistQueue
      ? [...passengers, updatedCandidate]
      : passengers.map((p) => (p.id === candidate.id ? updatedCandidate : p));

    const nextWaitlist = fromWaitlistQueue
      ? waitlistQueue.filter((w) => w.id !== candidate.id)
      : waitlistQueue;

    onUpdatePassengers(
      nextPassengers,
      nextWaitlist,
      `Allotted ${targetCoachId}/${targetSeatNumber} to ${candidate.name}`
    );
    setActionFeedback(
      `Allotted ${targetCoachId} Berth ${targetSeatNumber} (${berthType}) to ${candidate.name}.`
    );
  };

  // Group seats into realistic Indian Railways 8-berth or 6-berth bays
  const bayGroups = useMemo(() => {
    const cls = activeCoach.coachClass;
    const groupSize = cls === '2A' ? 6 : cls === 'CC' || cls === 'EC' ? 5 : cls === '1A' ? 4 : 8;
    const bays: SeatSlot[][] = [];
    for (let i = 0; i < seatSlots.length; i += groupSize) {
      bays.push(seatSlots.slice(i, i + groupSize));
    }
    return bays;
  }, [activeCoach.coachClass, seatSlots]);

  const getSlotStyle = (slot: SeatSlot, isSelected: boolean) => {
    const ring = isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : '';
    if (slot.status === 'Vacant') {
      return `bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100 ${ring}`;
    }
    if (slot.status === 'Cancelled') {
      return `bg-slate-100 border-slate-300 text-slate-500 hover:bg-slate-200 ${ring}`;
    }
    if (slot.status === 'RAC') {
      return `bg-amber-50 border-amber-400 text-amber-950 hover:bg-amber-100 ${ring}`;
    }
    if (slot.status === 'Waiting List') {
      return `bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100 ${ring}`;
    }
    if (slot.passenger?.checked) {
      return `bg-sky-50 border-sky-400 text-sky-950 hover:bg-sky-100 ${ring}`;
    }
    return `bg-white border-slate-300 text-slate-900 hover:bg-slate-50 ${ring}`;
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isOnDuty ? 'Return to Coach' : 'Dashboard'}</span>
          </button>

          <div>
            <h1 className="font-display text-lg font-bold text-slate-900">
              Seat &amp; Booking Management (HHT Chart)
            </h1>
            <p className="text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">{train.trainNumber}</span> · {train.trainName} · Date: <span className="font-mono">{journeyDate}</span> · Simulated CRIS Reservation Records
            </p>
          </div>
        </div>

        {/* Sub-view Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setSubView('SEAT_MAP')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subView === 'SEAT_MAP'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Interactive Seat Map
          </button>
          <button
            onClick={() => setSubView('CHART')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subView === 'CHART'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Reservation Chart ({passengers.length})
          </button>
          <button
            onClick={() => setSubView('RAC_WL')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subView === 'RAC_WL'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            RAC &amp; Waitlist ({racPassengers.length + waitlistQueue.length})
          </button>
        </div>
      </header>

      {actionFeedback && (
        <div className="bg-emerald-900 text-white px-6 py-2.5 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
          <button
            onClick={() => setActionFeedback(null)}
            className="text-emerald-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Coach Strip */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-2 whitespace-nowrap">
            Select Coach:
          </span>
          {passengerCoaches.map((c) => {
            const active = c.coachId === activeCoach.coachId;
            return (
              <button
                key={c.coachId}
                onClick={() => {
                  setSelectedCoachId(c.coachId);
                  setSelectedSeatNumber(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {c.coachId} · {c.coachClass}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6">
        {subView === 'SEAT_MAP' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Visual Berth Layout */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Coach {activeCoach.coachId} — {activeCoach.label} ({activeCoach.totalBerths} Berths)
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1 font-mono">
                    <span>CNF: {coachStats.confirmed}</span>
                    <span>·</span>
                    <span className="text-emerald-700 font-semibold">Vacant: {coachStats.vacant}</span>
                    <span>·</span>
                    <span className="text-amber-700 font-semibold">RAC: {coachStats.rac}</span>
                    <span>·</span>
                    <span>Cancelled: {coachStats.cancelled}</span>
                    <span>·</span>
                    <span className="text-sky-700 font-semibold">Checked: {coachStats.checked}</span>
                  </div>
                </div>

                {onJumpToCoach && isOnDuty && (
                  <button
                    onClick={() => onJumpToCoach(activeCoach.coachId)}
                    className="px-3.5 py-2 text-xs font-semibold bg-red-700 hover:bg-red-800 text-white rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Walk into {activeCoach.coachId}
                  </button>
                )}
              </div>

              {/* Legend (Explicit Text + Color) */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-slate-300 bg-white inline-block" />
                  <span>Unchecked Occupied</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-sky-400 bg-sky-50 inline-block" />
                  <span>Verified / Checked</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-emerald-400 bg-emerald-50 inline-block" />
                  <span>Vacant Berth</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-amber-400 bg-amber-50 inline-block" />
                  <span>RAC Sharing</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-slate-300 bg-slate-100 inline-block" />
                  <span>Cancelled</span>
                </div>
              </div>

              {/* Bay Grid */}
              <div className="space-y-4">
                {bayGroups.map((bay, bayIdx) => (
                  <div
                    key={bayIdx}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70"
                  >
                    <div className="text-xs font-mono font-semibold text-slate-500 mb-2.5">
                      Bay {bayIdx + 1} · Berths {bay[0]?.seatNumber}–{bay[bay.length - 1]?.seatNumber}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {bay.map((slot) => {
                        const isSelected = selectedSeatNumber === slot.seatNumber;
                        const statusShort =
                          slot.status === 'Vacant'
                            ? 'VAC'
                            : slot.status === 'Cancelled'
                            ? 'CAN'
                            : slot.status === 'RAC'
                            ? 'RAC'
                            : slot.status === 'Waiting List'
                            ? 'WL'
                            : slot.passenger?.checked
                            ? 'CHK'
                            : 'CNF';
                        return (
                          <button
                            key={slot.seatNumber}
                            onClick={() => setSelectedSeatNumber(slot.seatNumber)}
                            className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer min-h-[60px] flex flex-col justify-between ${getSlotStyle(
                              slot,
                              isSelected
                            )}`}
                          >
                            <div className="flex items-center justify-between gap-1 w-full">
                              <span className="font-mono text-xs font-bold">
                                #{slot.seatNumber} {slot.berthType}
                              </span>
                              <span className="font-mono text-[11px] font-semibold">
                                {statusShort}
                              </span>
                            </div>
                            <div className="text-[11px] truncate mt-1">
                              {slot.passenger && slot.status !== 'Cancelled'
                                ? slot.passenger.name
                                : slot.status === 'Cancelled'
                                ? 'Cancelled'
                                : 'Available to Allot'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Selected Berth Action Drawer */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 sticky top-6">
              {selectedSlot ? (
                <div className="space-y-4">
                  <div className="pb-3 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-xs text-slate-500">
                        {activeCoach.coachId} · Seat {selectedSlot.seatNumber} ({selectedSlot.berthType})
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                        {selectedSlot.status}
                      </h3>
                    </div>
                    <Ticket className="w-5 h-5 text-slate-400" />
                  </div>

                  {selectedSlot.passenger && selectedSlot.status !== 'Cancelled' ? (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                        <div>
                          <div className="text-slate-500">Passenger</div>
                          <div className="font-semibold text-slate-900 mt-0.5">
                            {selectedSlot.passenger.name}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Age / Gender</div>
                          <div className="font-mono font-semibold text-slate-900 mt-0.5">
                            {selectedSlot.passenger.age} / {selectedSlot.passenger.gender}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">PNR (Simulated)</div>
                          <div className="font-mono font-semibold text-slate-900 mt-0.5">
                            {selectedSlot.passenger.pnr}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Booking Status</div>
                          <div className="font-mono font-semibold text-slate-900 mt-0.5">
                            {selectedSlot.passenger.bookingStatus}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Boarding → Dest</div>
                          <div className="font-mono font-semibold text-slate-900 mt-0.5">
                            {selectedSlot.passenger.boardingCode} → {selectedSlot.passenger.destinationCode}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Inspection</div>
                          <div className="font-semibold text-slate-900 mt-0.5">
                            {selectedSlot.passenger.checked ? 'Checked' : 'Pending Check'}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2">
                        {!selectedSlot.passenger.checked && (
                          <button
                            onClick={() => handleMarkChecked(selectedSlot.passenger!)}
                            className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <ClipboardCheck className="w-4 h-4" />
                            <span>Verify &amp; Mark Checked</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleMarkNoShowCancel(selectedSlot.passenger!)}
                          className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-semibold rounded-lg cursor-pointer"
                        >
                          Mark No-Show / Release as Vacant
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 text-xs">
                      <p className="text-slate-600 leading-relaxed">
                        This berth is currently <span className="font-semibold text-emerald-700">{selectedSlot.status}</span>. As TTE, you may allot it to an RAC passenger for full berth upgrade or to a Waiting List passenger.
                      </p>

                      {racPassengers.length > 0 && (
                        <div className="space-y-2">
                          <div className="font-semibold text-slate-800">
                            Upgrade RAC Passenger:
                          </div>
                          {racPassengers.slice(0, 3).map((rac) => (
                            <button
                              key={rac.id}
                              onClick={() =>
                                handleAllotBerthToPassenger(
                                  activeCoach.coachId,
                                  selectedSlot.seatNumber,
                                  rac,
                                  false
                                )
                              }
                              className="w-full p-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-left flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div>
                                <div className="font-semibold text-slate-900">{rac.name}</div>
                                <div className="font-mono text-[11px] text-amber-900">
                                  {rac.bookingStatus} · {rac.boardingCode}→{rac.destinationCode}
                                </div>
                              </div>
                              <ArrowRightLeft className="w-4 h-4 text-amber-800 shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}

                      {waitlistQueue.length > 0 && (
                        <div className="space-y-2">
                          <div className="font-semibold text-slate-800">
                            Allot to Waiting List Queue:
                          </div>
                          {waitlistQueue.slice(0, 3).map((wl) => (
                            <button
                              key={wl.id}
                              onClick={() =>
                                handleAllotBerthToPassenger(
                                  activeCoach.coachId,
                                  selectedSlot.seatNumber,
                                  wl,
                                  true
                                )
                              }
                              className="w-full p-2.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-left flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div>
                                <div className="font-semibold text-slate-900">{wl.name}</div>
                                <div className="font-mono text-[11px] text-emerald-900">
                                  {wl.bookingStatus} · {wl.boardingCode}→{wl.destinationCode}
                                </div>
                              </div>
                              <UserPlus className="w-4 h-4 text-emerald-800 shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-16 text-center text-xs text-slate-500 space-y-2">
                  <Ticket className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="font-semibold text-slate-700">Select Any Berth on the Coach Map</p>
                  <p>
                    Inspect passenger PNR, mark tickets checked, release no-shows, or allot vacant berths to RAC/Waitlist passengers.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {subView === 'CHART' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Lookup PNR, passenger name, coach (e.g. B1), seat #, or station..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ReservationStatus | 'ALL')}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="ALL">All Reservation Statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="RAC">RAC</option>
                <option value="Waiting List">Waiting List</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Partially Confirmed">Partially Confirmed</option>
              </select>
            </div>

            <div className="overflow-x-auto max-h-[65vh]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                  <tr>
                    <th className="py-3 px-3 font-semibold">Coach / Seat</th>
                    <th className="py-3 px-3 font-semibold">PNR (Sim)</th>
                    <th className="py-3 px-3 font-semibold">Passenger</th>
                    <th className="py-3 px-3 font-semibold">Age/Sex</th>
                    <th className="py-3 px-3 font-semibold">Route</th>
                    <th className="py-3 px-3 font-semibold">Booking Status</th>
                    <th className="py-3 px-3 font-semibold">Reservation</th>
                    <th className="py-3 px-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredChartRows.slice(0, 150).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                        {p.coachId} / {p.seatNumber} ({p.berthType})
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">{p.pnr}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{p.name}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        {p.age}/{p.gender}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">
                        {p.boardingCode} → {p.destinationCode}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{p.bookingStatus}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`font-semibold ${
                            p.reservationStatus === 'Confirmed'
                              ? 'text-emerald-700'
                              : p.reservationStatus === 'RAC'
                              ? 'text-amber-700'
                              : p.reservationStatus === 'Cancelled'
                              ? 'text-slate-500'
                              : 'text-rose-700'
                          }`}
                        >
                          {p.reservationStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {p.checked ? (
                          <span className="text-sky-700 font-semibold">Checked</span>
                        ) : (
                          <button
                            onClick={() => handleMarkChecked(p)}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-[11px] font-semibold cursor-pointer"
                          >
                            Verify
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subView === 'RAC_WL' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                RAC &amp; Waiting List Queue ({racPassengers.length + waitlistQueue.length})
              </h2>
              <div className="divide-y divide-slate-100">
                {[...racPassengers, ...waitlistQueue].map((pax) => {
                  const firstVacant = vacantSlotsAcrossTrain[0];
                  return (
                    <div key={pax.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{pax.name}</div>
                        <div className="text-xs font-mono text-slate-500 mt-0.5">
                          PNR {pax.pnr} · {pax.bookingStatus} · {pax.boardingCode}→{pax.destinationCode}
                        </div>
                      </div>
                      {firstVacant ? (
                        <button
                          onClick={() =>
                            handleAllotBerthToPassenger(
                              firstVacant.coachId,
                              firstVacant.seatNumber,
                              pax,
                              pax.reservationStatus === 'Waiting List'
                            )
                          }
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          Allot {firstVacant.coachId}/{firstVacant.seatNumber}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">No Vacant Berths</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Vacant Berths Available Across Train ({vacantSlotsAcrossTrain.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[55vh] overflow-y-auto">
                {vacantSlotsAcrossTrain.slice(0, 60).map((v) => (
                  <button
                    key={`${v.coachId}-${v.seatNumber}`}
                    onClick={() => {
                      setSelectedCoachId(v.coachId);
                      setSelectedSeatNumber(v.seatNumber);
                      setSubView('SEAT_MAP');
                    }}
                    className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-left cursor-pointer"
                  >
                    <div className="font-mono text-xs font-bold text-emerald-900">
                      {v.coachId} · #{v.seatNumber}
                    </div>
                    <div className="text-[11px] text-emerald-700">Berth {v.berthType} · Vacant</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
