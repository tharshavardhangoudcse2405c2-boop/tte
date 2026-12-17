import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  Grid,
  LogOut,
  Pause,
  Play,
  Radio,
  Sun,
  UserCheck,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../assets/media';
import { audioEngine } from '../services/audioEngine';
import type {
  DutyAssignment,
  GameSettings,
  JourneySimulationState,
  PassengerRecord,
  StaffMessage,
  TrainDefinition,
  WeatherCondition,
} from '../types/railway';
import { CoachGameCanvas } from './CoachGameCanvas';

interface GameplayViewProps {
  train: TrainDefinition;
  duty: DutyAssignment;
  journey: JourneySimulationState;
  settings: GameSettings;
  onUpdateJourney: (nextJourney: JourneySimulationState) => void;
  onUpdateDutyMetrics: (patch: Partial<DutyAssignment>) => void;
  onOpenSeatBooking: (coachId: string) => void;
  onOpenSignOff: () => void;
  onExitToDashboard: () => void;
}

const WEATHERS: WeatherCondition[] = ['Clear', 'Light Rain', 'Monsoon', 'Morning Mist', 'Haze'];

export const GameplayView: React.FC<GameplayViewProps> = ({
  train,
  duty,
  journey,
  settings,
  onUpdateJourney,
  onUpdateDutyMetrics,
  onOpenSeatBooking,
  onOpenSignOff,
  onExitToDashboard,
}) => {
  const passengerCoaches = useMemo(
    () => train.coaches.filter((c) => c.coachClass !== 'PC'),
    [train.coaches]
  );
  const activeCoach = useMemo(
    () => passengerCoaches.find((c) => c.coachId === journey.activeCoachId) || passengerCoaches[0],
    [passengerCoaches, journey.activeCoachId]
  );

  const [isPaused, setIsPaused] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isMoving, setIsMoving] = useState(false);
  const [inspectedPassengerId, setInspectedPassengerId] = useState<string | null>(null);
  const [showRadio, setShowRadio] = useState(false);
  const [showPlatformView, setShowPlatformView] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [radioReplyText, setRadioReplyText] = useState('');

  const keysPressed = useRef<Set<string>>(new Set());
  const touchVector = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const targetWalkX = useRef<number | null>(null);
  const journeyRef = useRef(journey);
  journeyRef.current = journey;
  const dutyRef = useRef(duty);
  dutyRef.current = duty;

  const inspectedPassenger = useMemo(
    () => journey.passengers.find((p) => p.id === inspectedPassengerId) || null,
    [journey.passengers, inspectedPassengerId]
  );

  const coachPassengers = useMemo(
    () =>
      journey.passengers.filter(
        (p) => p.coachId === activeCoach.coachId && p.reservationStatus !== 'Cancelled'
      ),
    [journey.passengers, activeCoach.coachId]
  );

  const nearestPassenger = useMemo(() => {
    let best: PassengerRecord | null = null;
    let bestDist = 75;
    for (const p of coachPassengers) {
      const dist = Math.abs(p.xPos - journey.tteX);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    }
    return best;
  }, [coachPassengers, journey.tteX]);

  const nearestDoorSide: 'left' | 'right' | 'platform' | null = useMemo(() => {
    if (journey.tteX < 135) return 'left';
    if (journey.tteX > 1665) return 'right';
    if (journey.isHaltedAtStation && Math.abs(journey.tteX - 905) < 85) return 'platform';
    return null;
  }, [journey.tteX, journey.isHaltedAtStation]);

  // Start ambient railway soundscape
  useEffect(() => {
    const isAC = ['1A', '2A', '3A', '3E', 'CC', 'EC'].includes(activeCoach.coachClass);
    audioEngine.startAmbience(isAC);
    audioEngine.setTrainSpeed(journey.speedKmph);
    return () => {
      audioEngine.stopAmbience();
    };
  }, [activeCoach.coachClass]);

  useEffect(() => {
    audioEngine.setTrainSpeed(journey.speedKmph);
  }, [journey.speedKmph]);

  const switchCoach = useCallback(
    (direction: 'prev' | 'next') => {
      const idx = passengerCoaches.findIndex((c) => c.coachId === activeCoach.coachId);
      const nextIdx = direction === 'next' ? idx + 1 : idx - 1;
      if (nextIdx < 0 || nextIdx >= passengerCoaches.length) {
        setFeedbackBanner(
          nextIdx < 0
            ? 'You are at the first passenger coach (near Locomotive).'
            : 'You are at the rear passenger coach (near Guard Van).'
        );
        return;
      }
      audioEngine.playDoorLatch();
      const nextCoach = passengerCoaches[nextIdx];
      onUpdateJourney({
        ...journeyRef.current,
        activeCoachId: nextCoach.coachId,
        tteX: direction === 'next' ? 140 : 1650,
        tteFacing: direction === 'next' ? 'right' : 'left',
      });
      setInspectedPassengerId(null);
      setFeedbackBanner(`Entered Coach ${nextCoach.coachId} (${nextCoach.label})`);
    },
    [passengerCoaches, activeCoach.coachId, onUpdateJourney]
  );

  const handleDoorInteract = useCallback(
    (side: 'left' | 'right' | 'platform') => {
      if (side === 'left') switchCoach('prev');
      else if (side === 'right') switchCoach('next');
      else if (side === 'platform') {
        audioEngine.playDoorLatch();
        setShowPlatformView(true);
      }
    },
    [switchCoach]
  );

  // Keyboard Listeners (WASD, Arrows, E, B, R, ESC)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        if (inspectedPassengerId) setInspectedPassengerId(null);
        else if (showRadio) setShowRadio(false);
        else if (showPlatformView) setShowPlatformView(false);
        else setIsPaused((p) => !p);
        return;
      }
      if (key === 'b') {
        onOpenSeatBooking(activeCoach.coachId);
        return;
      }
      if (key === 'r') {
        setShowRadio((r) => !r);
        return;
      }
      if (key === 'e') {
        if (nearestPassenger) {
          audioEngine.playHhtBeep(true);
          setInspectedPassengerId(nearestPassenger.id);
        } else if (nearestDoorSide) {
          handleDoorInteract(nearestDoorSide);
        }
        return;
      }
      keysPressed.current.add(key);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    activeCoach.coachId,
    handleDoorInteract,
    inspectedPassengerId,
    nearestDoorSide,
    nearestPassenger,
    onOpenSeatBooking,
    showPlatformView,
    showRadio,
  ]);

  // Continuous Movement & Train Journey Simulation Loop
  useEffect(() => {
    let lastTick = performance.now();
    let stepAccum = 0;

    const timer = window.setInterval(() => {
      if (isPaused) {
        lastTick = performance.now();
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;

      const cur = journeyRef.current;
      let nextX = cur.tteX;
      let nextY = cur.tteY;
      let facing = cur.tteFacing;
      let moving = false;

      // Keyboard / Touch movement
      let vx = touchVector.current.dx;
      let vy = touchVector.current.dy;
      if (keysPressed.current.has('a') || keysPressed.current.has('arrowleft')) vx -= 1;
      if (keysPressed.current.has('d') || keysPressed.current.has('arrowright')) vx += 1;
      if (keysPressed.current.has('w') || keysPressed.current.has('arrowup')) vy -= 1;
      if (keysPressed.current.has('s') || keysPressed.current.has('arrowdown')) vy += 1;

      if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
        targetWalkX.current = null;
        nextX += vx * 240 * dt;
        nextY += vy * 120 * dt;
        facing = vx < 0 ? 'left' : vx > 0 ? 'right' : facing;
        moving = true;
      } else if (targetWalkX.current !== null) {
        const diff = targetWalkX.current - nextX;
        if (Math.abs(diff) > 8) {
          nextX += Math.sign(diff) * 230 * dt;
          facing = diff < 0 ? 'left' : 'right';
          moving = true;
        } else {
          targetWalkX.current = null;
        }
      }

      nextX = Math.max(85, Math.min(1715, nextX));
      nextY = Math.max(480, Math.min(605, nextY));
      setIsMoving(moving);

      if (moving) {
        stepAccum += dt;
        if (stepAccum > 0.34) {
          stepAccum = 0;
          audioEngine.playFootstep();
        }
      }

      // Advance Train Journey between stations
      const stops = train.stops;
      let stopIdx = cur.currentStopIndex;
      let segProg = cur.segmentProgress;
      let halted = cur.isHaltedAtStation;
      let haltSec = cur.haltTimerSeconds;
      let speed = cur.speedKmph;
      const announcements = [...cur.announcementsLog];
      const staffMsgs = [...cur.staffMessages];

      const speedMult = settings.timeScale || 1;
      const simMins = (cur.simTimeMinutes + dt * 0.65 * speedMult) % 1440;

      if (stopIdx < stops.length - 1) {
        if (halted) {
          speed = 0;
          haltSec -= dt * speedMult;
          if (haltSec <= 0) {
            halted = false;
            audioEngine.playTrainHorn();
            const depStation = stops[stopIdx];
            announcements.unshift(
              `${train.trainNumber} ${train.trainName} departed ${depStation.name} (${depStation.code}).`
            );
          }
        } else {
          const targetCruising =
            train.category === 'Vande Bharat' || train.category === 'Rajdhani' || train.category === 'Shatabdi'
              ? 130
              : train.category === 'Superfast' || train.category === 'Duronto'
              ? 110
              : 85;
          speed = Math.min(targetCruising, speed + 28 * dt);
          segProg += dt * 0.012 * speedMult;

          if (segProg >= 1) {
            stopIdx += 1;
            segProg = 0;
            halted = true;
            haltSec = Math.max(18, (stops[stopIdx].haltMinutes || 3) * 4);
            speed = 0;
            const arrived = stops[stopIdx];
            const msg = `Train ${train.trainNumber} ${train.trainName} arriving at Platform ${arrived.platform}, ${arrived.name}.`;
            announcements.unshift(msg);
            audioEngine.playStationAnnouncement(msg);
            staffMsgs.unshift({
              id: `sm-${Date.now()}`,
              sender: 'Station Master',
              senderName: `SM ${arrived.code}`,
              channel: 'VHF Ch-01',
              message: `Welcome to ${arrived.name} (${arrived.code}), PF-${arrived.platform}. Halt duration: ${arrived.haltMinutes || 3} mins. Deboarded & newly boarded chart synced.`,
              timestamp: arrived.arrivalTime,
              requiresAck: false,
              acknowledged: true,
            });
          }
        }
      } else {
        // Reached destination terminus
        halted = true;
        speed = 0;
      }

      onUpdateJourney({
        ...cur,
        tteX: nextX,
        tteY: nextY,
        tteFacing: facing,
        currentStopIndex: stopIdx,
        segmentProgress: segProg,
        isHaltedAtStation: halted,
        haltTimerSeconds: Math.max(0, haltSec),
        speedKmph: Math.round(speed),
        simTimeMinutes: simMins,
        announcementsLog: announcements.slice(0, 12),
        staffMessages: staffMsgs.slice(0, 15),
      });
    }, 50);

    return () => clearInterval(timer);
  }, [isPaused, onUpdateJourney, settings.timeScale, train]);

  const currentStop = train.stops[journey.currentStopIndex] || train.stops[0];
  const nextStop = train.stops[Math.min(train.stops.length - 1, journey.currentStopIndex + 1)];
  const reachedTerminus = journey.currentStopIndex >= train.stops.length - 1;

  const formatSimClock = (mins: number) => {
    const h = Math.floor(mins / 60) % 24;
    const m = Math.floor(mins % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  // Passenger Inspection Resolution Handlers
  const resolvePassenger = (
    pax: PassengerRecord,
    opts: {
      verified?: boolean;
      newStatus?: PassengerRecord['reservationStatus'];
      newBooking?: string;
      penalty?: number;
      complaintHandled?: boolean;
      message: string;
    }
  ) => {
    audioEngine.playHhtBeep(true);
    const wasChecked = pax.checked;
    const updatedPax: PassengerRecord = {
      ...pax,
      checked: opts.verified ?? true,
      checkedAt: formatSimClock(journey.simTimeMinutes),
      reservationStatus: opts.newStatus ?? pax.reservationStatus,
      bookingStatus: opts.newBooking ?? pax.bookingStatus,
      irregularityResolved: true,
      penaltyCharged: (pax.penaltyCharged || 0) + (opts.penalty || 0),
    };

    const nextPassengers =
      opts.newStatus === 'Cancelled'
        ? journey.passengers.map((p) => (p.id === pax.id ? { ...updatedPax, isSeated: false } : p))
        : journey.passengers.map((p) => (p.id === pax.id ? updatedPax : p));

    onUpdateJourney({
      ...journey,
      passengers: nextPassengers,
    });

    onUpdateDutyMetrics({
      passengersChecked: dutyRef.current.passengersChecked + (wasChecked ? 0 : 1),
      irregularitiesFound:
        dutyRef.current.irregularitiesFound + (pax.scenario !== 'VALID' && !pax.irregularityResolved ? 1 : 0),
      penaltyCollected: dutyRef.current.penaltyCollected + (opts.penalty || 0),
      complaintsResolved: dutyRef.current.complaintsResolved + (opts.complaintHandled ? 1 : 0),
    });

    setFeedbackBanner(opts.message);
    setInspectedPassengerId(null);
  };

  const handleAckStaffMsg = (id: string) => {
    audioEngine.playRadioSquelch();
    onUpdateJourney({
      ...journey,
      staffMessages: journey.staffMessages.map((m) => (m.id === id ? { ...m, acknowledged: true } : m)),
    });
  };

  const handleSendRadioMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!radioReplyText.trim()) return;
    audioEngine.playRadioSquelch();
    const reply: StaffMessage = {
      id: `tte-${Date.now()}`,
      sender: 'Co-TTE',
      senderName: 'You (TTE On Duty)',
      channel: 'Crew Radio · All Call',
      message: radioReplyText.trim(),
      timestamp: formatSimClock(journey.simTimeMinutes),
      acknowledged: true,
    };
    const autoAck: StaffMessage = {
      id: `ctrl-${Date.now() + 1}`,
      sender: 'Control Office',
      senderName: 'Guard / Control Desk',
      channel: 'Walkie Ch-04',
      message: `Copy that, Coach ${activeCoach.coachId}. Message logged at ${formatSimClock(journey.simTimeMinutes)}.`,
      timestamp: formatSimClock(journey.simTimeMinutes),
      acknowledged: true,
    };
    onUpdateJourney({
      ...journey,
      staffMessages: [autoAck, reply, ...journey.staffMessages].slice(0, 18),
    });
    setRadioReplyText('');
  };

  const cycleWeather = () => {
    const idx = WEATHERS.indexOf(journey.weather);
    const next = WEATHERS[(idx + 1) % WEATHERS.length];
    onUpdateJourney({ ...journey, weather: next });
  };

  const showTouchControls =
    settings.controlScheme === 'TOUCH' ||
    (settings.controlScheme === 'AUTO' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 select-none flex flex-col">
      {/* Top Unobtrusive Operational HUD */}
      <header className="relative z-20 bg-slate-950/92 border-b border-white/10 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="px-2.5 py-1 rounded bg-red-700 text-white font-mono text-xs font-bold shrink-0">
            {train.trainNumber}
          </div>
          <div className="min-w-0">
            <div className="font-display text-xs sm:text-sm font-bold text-white truncate">
              {train.trainName}
            </div>
            <div className="text-[11px] font-mono text-slate-400 truncate">
              Coach {activeCoach.coachId} ({activeCoach.coachClass}) ·{' '}
              {reachedTerminus
                ? `Terminus Reached: ${currentStop.name}`
                : journey.isHaltedAtStation
                ? `Halted at ${currentStop.name} (PF ${currentStop.platform})`
                : `Next: ${nextStop.name} (${Math.round((1 - journey.segmentProgress) * 100)}% left)`}
            </div>
          </div>
        </div>

        {/* Live Telemetry Counters */}
        <div className="hidden lg:flex items-center gap-5 text-xs font-mono text-slate-300">
          <span>{formatSimClock(journey.simTimeMinutes)} hrs</span>
          <span>{journey.speedKmph} km/h</span>
          <span>{journey.weather}</span>
          <span>Checked: {duty.passengersChecked}</span>
          <span className="text-amber-300">EFT: ₹{duty.penaltyCollected}</span>
        </div>

        {/* Primary HUD Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onOpenSeatBooking(activeCoach.coachId)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Seat &amp; Booking</span>
          </button>

          <button
            onClick={() => setShowRadio((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Radio className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Staff Radio</span>
          </button>

          <button
            onClick={() => setIsPaused(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer"
            title="Pause / Duty Menu (ESC)"
          >
            <Pause className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </header>

      {/* Main Photorealistic 2D Coach Canvas */}
      <div className="relative flex-1 w-full overflow-hidden">
        <CoachGameCanvas
          coach={activeCoach}
          passengers={journey.passengers}
          tteX={journey.tteX}
          tteY={journey.tteY}
          tteFacing={journey.tteFacing}
          isMoving={isMoving}
          speedKmph={journey.speedKmph}
          isHaltedAtStation={journey.isHaltedAtStation}
          stationName={currentStop.name}
          simTimeMinutes={journey.simTimeMinutes}
          weather={journey.weather}
          zoom={zoom}
          graphicsQuality={settings.graphicsQuality}
          showCoachLabels={settings.showCoachLabels}
          nearestPassengerId={nearestPassenger?.id || null}
          nearestDoorSide={nearestDoorSide}
          onSelectPassenger={(pax) => {
            audioEngine.playHhtBeep(true);
            setInspectedPassengerId(pax.id);
          }}
          onClickWorldX={(wx) => {
            targetWalkX.current = wx;
          }}
          onDoorInteract={handleDoorInteract}
        />

        {/* Coach Selector & Camera Bar (Top-Left floating compact bar) */}
        <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5 bg-slate-950/80 backdrop-blur-md border border-white/15 rounded-lg p-1.5">
          <button
            onClick={() => switchCoach('prev')}
            className="p-2 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
            title="Previous Coach"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="px-2 font-mono text-xs font-bold text-amber-300">
            {activeCoach.coachId}
          </span>
          <button
            onClick={() => switchCoach('next')}
            className="p-2 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
            title="Next Coach"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <span className="text-white/20">|</span>
          <button
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="p-2 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            className="p-2 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={cycleWeather}
            className="p-2 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
            title={`Weather: ${journey.weather} (Click to change)`}
          >
            {journey.weather === 'Clear' ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <CloudRain className="w-4 h-4 text-sky-300" />
            )}
          </button>
          <button
            onClick={() => audioEngine.playTrainHorn()}
            className="p-2 rounded hover:bg-white/10 text-slate-200 cursor-pointer"
            title="Sound Train Horn"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback Toast */}
        {feedbackBanner && (
          <div className="absolute top-3 right-3 z-10 max-w-sm bg-slate-900/95 border border-amber-400/50 text-white px-4 py-2.5 rounded-lg text-xs flex items-center gap-2 shadow-xl">
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="flex-1">{feedbackBanner}</span>
            <button
              onClick={() => setFeedbackBanner(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Proximity Action Prompt (Desktop) */}
        {(nearestPassenger || nearestDoorSide) && !inspectedPassenger && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
            <button
              onClick={() => {
                if (nearestPassenger) {
                  audioEngine.playHhtBeep(true);
                  setInspectedPassengerId(nearestPassenger.id);
                } else if (nearestDoorSide) {
                  handleDoorInteract(nearestDoorSide);
                }
              }}
              className="px-5 py-3 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-amber-400 text-white text-xs font-semibold shadow-2xl flex items-center gap-2.5 cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4 text-amber-400" />
              <span>
                {nearestPassenger
                  ? `Inspect ${nearestPassenger.name} (Seat #${nearestPassenger.seatNumber}) [E]`
                  : nearestDoorSide === 'left'
                  ? 'Walk into Previous Coach [E]'
                  : nearestDoorSide === 'right'
                  ? 'Walk into Next Coach [E]'
                  : `Step onto ${currentStop.name} Platform [E]`}
              </span>
            </button>
          </div>
        )}

        {/* Terminus Completion Banner */}
        {reachedTerminus && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10 bg-emerald-950/95 border border-emerald-400 px-5 py-3 rounded-xl flex items-center gap-4 shadow-2xl">
            <div className="text-xs">
              <div className="font-bold text-emerald-300">
                Terminus Reached: {currentStop.name} ({currentStop.code})
              </div>
              <div className="text-emerald-100 mt-0.5">
                Journey complete. You may proceed to TTE Sign-Off &amp; Duty Report.
              </div>
            </div>
            <button
              onClick={onOpenSignOff}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap"
            >
              Complete Duty &amp; Sign Off
            </button>
          </div>
        )}

        {/* Mobile Virtual Joystick & Action Buttons */}
        {showTouchControls && (
          <>
            <div
              className="absolute bottom-5 left-5 z-20 w-28 h-28 rounded-full bg-slate-900/70 border border-white/20 flex items-center justify-center touch-none"
              onTouchMove={(e) => {
                const touch = e.touches[0];
                const rect = e.currentTarget.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const dx = Math.max(-1, Math.min(1, (touch.clientX - cx) / 40));
                const dy = Math.max(-1, Math.min(1, (touch.clientY - cy) / 40));
                touchVector.current = { dx, dy };
              }}
              onTouchEnd={() => {
                touchVector.current = { dx: 0, dy: 0 };
              }}
            >
              <div className="w-11 h-11 rounded-full bg-amber-400/80 border border-white/40 pointer-events-none" />
            </div>

            <div className="absolute bottom-5 right-5 z-20 flex flex-col gap-2">
              <button
                onClick={() => {
                  if (nearestPassenger) setInspectedPassengerId(nearestPassenger.id);
                  else if (nearestDoorSide) handleDoorInteract(nearestDoorSide);
                }}
                className="min-h-[44px] px-4 py-2.5 bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg cursor-pointer"
              >
                Inspect / Use
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => switchCoach('prev')}
                  className="min-h-[44px] px-3 py-2 bg-slate-900/90 border border-white/20 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Prev Coach
                </button>
                <button
                  onClick={() => switchCoach('next')}
                  className="min-h-[44px] px-3 py-2 bg-slate-900/90 border border-white/20 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Next Coach
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Passenger Ticket Inspection & Dialogue Modal */}
      {inspectedPassenger && (
        <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-amber-300">
                  HHT TICKET VERIFICATION · {inspectedPassenger.coachId} / SEAT {inspectedPassenger.seatNumber} ({inspectedPassenger.berthType})
                </div>
                <h2 className="font-display text-lg font-bold mt-0.5">
                  {inspectedPassenger.name} ({inspectedPassenger.age} / {inspectedPassenger.gender})
                </h2>
              </div>
              <button
                onClick={() => setInspectedPassengerId(null)}
                className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Passenger Dialogue */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 italic">
                &ldquo;{inspectedPassenger.dialoguePrompt}&rdquo;
              </div>

              {/* Ticket & Chart Comparison */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200">
                  <div className="text-slate-500">PNR (Simulated)</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {inspectedPassenger.pnr}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <div className="text-slate-500">Booking Status</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {inspectedPassenger.bookingStatus}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <div className="text-slate-500">Reservation State</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {inspectedPassenger.reservationStatus}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <div className="text-slate-500">Journey Sector</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">
                    {inspectedPassenger.boardingCode} → {inspectedPassenger.destinationCode}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <div className="text-slate-500">Simulated ID Proof</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">
                    {inspectedPassenger.idDocumentNumber}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <div className="text-slate-500">Situation Assessment</div>
                  <div className="font-semibold text-red-700 mt-0.5">
                    {inspectedPassenger.scenario.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>

              {/* TTE Context-Sensitive Action Buttons */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-700">TTE Officer Actions:</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {inspectedPassenger.scenario === 'VALID' && (
                    <button
                      onClick={() =>
                        resolvePassenger(inspectedPassenger, {
                          verified: true,
                          message: `Verified valid ticket for ${inspectedPassenger.name}.`,
                        })
                      }
                      className="py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Verify ID &amp; Mark Checked</span>
                    </button>
                  )}

                  {(inspectedPassenger.scenario === 'RAC' ||
                    inspectedPassenger.scenario === 'REQUEST_BERTH_CHANGE' ||
                    inspectedPassenger.scenario === 'WAITLIST') && (
                    <button
                      onClick={() => {
                        setInspectedPassengerId(null);
                        onOpenSeatBooking(activeCoach.coachId);
                      }}
                      className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Open Seat Map to Allot / Swap Berth
                    </button>
                  )}

                  {(inspectedPassenger.scenario === 'NO_TICKET' ||
                    inspectedPassenger.scenario === 'BEYOND_DESTINATION' ||
                    inspectedPassenger.scenario === 'WAITLIST') && (
                    <button
                      onClick={() => {
                        const penaltyAmt =
                          inspectedPassenger.scenario === 'NO_TICKET'
                            ? inspectedPassenger.ticketFare + 250
                            : 450;
                        resolvePassenger(inspectedPassenger, {
                          verified: true,
                          newStatus: 'Confirmed',
                          newBooking: `EFT-${Math.floor(1000 + Math.random() * 8999)}`,
                          penalty: penaltyAmt,
                          message: `Issued simulated EFT receipt of ₹${penaltyAmt} to ${inspectedPassenger.name}.`,
                        });
                      }}
                      className="py-2.5 px-4 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Issue EFT Receipt (Collect Fare + ₹250 Penalty)
                    </button>
                  )}

                  {(inspectedPassenger.scenario === 'WRONG_COACH' ||
                    inspectedPassenger.scenario === 'WRONG_BERTH') && (
                    <button
                      onClick={() =>
                        resolvePassenger(inspectedPassenger, {
                          verified: true,
                          message: `Guided ${inspectedPassenger.name} to correct coach/berth (${inspectedPassenger.bookingStatus}).`,
                        })
                      }
                      className="py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Direct Passenger to Assigned Coach / Berth
                    </button>
                  )}

                  {inspectedPassenger.scenario === 'COMPLAINT_ASSISTANCE' && (
                    <button
                      onClick={() =>
                        resolvePassenger(inspectedPassenger, {
                          verified: true,
                          complaintHandled: true,
                          message: `Logged maintenance/bedroll assistance for ${inspectedPassenger.name} and updated ETA.`,
                        })
                      }
                      className="py-2.5 px-4 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Resolve Complaint &amp; Notify Coach Attendant
                    </button>
                  )}

                  <button
                    onClick={() =>
                      resolvePassenger(inspectedPassenger, {
                        verified: true,
                        newStatus: 'Cancelled',
                        message: `${inspectedPassenger.name} instructed to deboard at next station (${nextStop.name}).`,
                      })
                    }
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Deboard at Next Halt / Release Seat
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Railway Staff Radio Panel */}
      {showRadio && (
        <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-xl border border-slate-200 max-w-xl w-full overflow-hidden shadow-2xl">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-sky-400" />
                <h2 className="font-display text-base font-bold">
                  Railway Staff Communication (Simulated VHF / Control)
                </h2>
              </div>
              <button
                onClick={() => setShowRadio(false)}
                className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
              {journey.staffMessages.map((msg) => (
                <div key={msg.id} className="pt-3 first:pt-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      {msg.sender} · {msg.senderName}
                    </span>
                    <span className="font-mono text-slate-500">
                      {msg.channel} · {msg.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{msg.message}</p>
                  {msg.requiresAck && !msg.acknowledged && (
                    <button
                      onClick={() => handleAckStaffMsg(msg.id)}
                      className="mt-1 px-3 py-1 bg-slate-900 text-white text-[11px] font-semibold rounded cursor-pointer"
                    >
                      Acknowledge Copy
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendRadioMessage}
              className="p-4 bg-slate-50 border-t border-slate-200 flex gap-2"
            >
              <input
                type="text"
                value={radioReplyText}
                onChange={(e) => setRadioReplyText(e.target.value)}
                placeholder="Transmit message to Guard / Station Master / Control..."
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Transmit
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Station Platform View Modal (When Halted & Stepped Out) */}
      {showPlatformView && (
        <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-xl border border-white/15 max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="relative h-56 sm:h-72">
              <img
                src={MEDIA_ASSETS.platformAmbience}
                alt="Station Platform"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-amber-300">
                    PLATFORM {currentStop.platform} · HALTING
                  </div>
                  <h2 className="font-display text-2xl font-bold">{currentStop.name} ({currentStop.code})</h2>
                </div>
                <button
                  onClick={() => {
                    audioEngine.playDoorLatch();
                    setShowPlatformView(false);
                  }}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Board Coach {activeCoach.coachId}
                </button>
              </div>
            </div>

            <div className="p-6 space-y-3 text-xs text-slate-300">
              <p>
                You are standing on Platform {currentStop.platform} at {currentStop.name}. Station vendors, passengers boarding/deboarding, and the Train Guard on the rear SLR are active.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => {
                    audioEngine.playStationAnnouncement(
                      `Attention please. Train number ${train.trainNumber} ${train.trainName} is ready to depart from Platform ${currentStop.platform}.`
                    );
                    setFeedbackBanner('Requested platform departure announcement.');
                  }}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Trigger Platform Announcement
                </button>
                <button
                  onClick={() => {
                    setShowPlatformView(false);
                    setShowRadio(true);
                  }}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Check with Station Master / Guard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pause / Duty Menu Modal */}
      {isPaused && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Duty Paused — {train.trainNumber}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Active progress is auto-saved in IndexedDB.
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5 font-mono">
              <div>Passengers Checked: {duty.passengersChecked}</div>
              <div>Irregularities Handled: {duty.irregularitiesFound}</div>
              <div>Simulated EFT Collected: ₹{duty.penaltyCollected}</div>
              <div>Current Station: {currentStop.name} ({currentStop.code})</div>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => setIsPaused(false)}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Resume Coach Duty</span>
              </button>

              <button
                onClick={() => {
                  setIsPaused(false);
                  onOpenSeatBooking(activeCoach.coachId);
                }}
                className="w-full py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold rounded-lg cursor-pointer"
              >
                Open Seat &amp; Booking Management
              </button>

              <button
                onClick={() => {
                  setIsPaused(false);
                  onOpenSignOff();
                }}
                className="w-full py-2.5 px-4 bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Proceed to Duty Sign-Off</span>
              </button>

              <button
                onClick={() => {
                  setIsPaused(false);
                  onExitToDashboard();
                }}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Save &amp; Return to Crew Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
