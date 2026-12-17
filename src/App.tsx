import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cpu,
  Grid,
  Image as ImageIcon,
  IndianRupee,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Pause,
  Play,
  Settings,
  ShieldAlert,
  Sliders,
  Ticket,
  Train,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { MEDIA_ASSETS } from './assets/media';
import { BUILTIN_INDIAN_TRAINS } from './data/trainDatabase';
import { createInitialOperationsState, STATION_COORDS } from './engine/operationsSeed';
import {
  applyRecommendationExecution,
  buildPriorityRecalculationRecommendation,
  generateRuleBasedRecommendations,
} from './engine/railwayOperationsAI';
import { generateInitialStaffMessages, generatePassengersForTrain } from './engine/reservationGenerator';
import { audioEngine } from './services/audioEngine';
import {
  loadOperationsState,
  resetOperationsState,
  saveOperationsState,
} from './services/opsStorage';
import { getCustomTrains, saveCustomTrains } from './services/storage';
import type {
  AIRecommendation,
  AutomationConfig,
  AutomationLevel,
  OperationalEmergency,
  OperationsSaveState,
  OpsScreen,
  PriorityTier,
  TrainDefinition,
} from './types/operations';
import type { DutyAssignment, JourneySimulationState } from './types/railway';
import { AIRecommendationCentre, TrainPriorityManagement } from './components/AICentreAndPriority';
import {
  CoachRakeManagementView,
  CrewAllocationView,
  LocomotiveAllocationView,
  PlatformAllocationView,
} from './components/DepartmentManagers';
import { GameplayView } from './components/GameplayView';
import { MasterControlDashboard } from './components/MasterControlDashboard';
import { NetworkMapCanvas } from './components/NetworkMapCanvas';
import {
  RecommendationModifyModal,
  RecommendationTransparencyModal,
  TrainOperationalInspectorModal,
  TrainSchedulingView,
} from './components/OperationsModalsAndSchedules';
import {
  EmergencyManagementView,
  EmployeeSignOnOffView,
  FinancialAndReportsView,
  OperationsSettingsView,
  PassengerManagementView,
  PhotorealisticEnvironmentsView,
  TicketConfirmationView,
} from './components/OperationsModulesPart2';
import { SeatBookingTab } from './components/SeatBookingTab';
import { TrainDatabaseView } from './components/TrainDatabaseView';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [trains, setTrains] = useState<TrainDefinition[]>(BUILTIN_INDIAN_TRAINS);
  const [opsState, setOpsState] = useState<OperationsSaveState>(() =>
    createInitialOperationsState(BUILTIN_INDIAN_TRAINS)
  );
  const [screen, setScreen] = useState<OpsScreen>('DASHBOARD');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedTrainNumber, setSelectedTrainNumber] = useState<string>('12301');
  const [selectedStationCode, setSelectedStationCode] = useState<string | null>('CNB');
  const [inspectTrainModal, setInspectTrainModal] = useState<TrainDefinition | null>(null);
  const [detailRec, setDetailRec] = useState<AIRecommendation | null>(null);
  const [modifyRec, setModifyRec] = useState<AIRecommendation | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Live 2D Coach Walkthrough overlay state (for inspecting coach interiors directly)
  const [coachWalkthrough, setCoachWalkthrough] = useState<{
    train: TrainDefinition;
    duty: DutyAssignment;
    journey: JourneySimulationState;
  } | null>(null);

  const stateRef = useRef(opsState);
  stateRef.current = opsState;
  const trainsRef = useRef(trains);
  trainsRef.current = trains;

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Boot from IndexedDB
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedOps, customTrains] = await Promise.all([
          loadOperationsState(),
          getCustomTrains(),
        ]);

        let mergedTrains = BUILTIN_INDIAN_TRAINS;
        if (customTrains.length > 0) {
          const map = new Map<string, TrainDefinition>();
          for (const t of BUILTIN_INDIAN_TRAINS) map.set(t.trainNumber, t);
          for (const ct of customTrains) map.set(ct.trainNumber, ct);
          mergedTrains = Array.from(map.values());
        }

        if (!active) return;
        setTrains(mergedTrains);

        if (savedOps) {
          setOpsState(savedOps);
        } else {
          const initial = createInitialOperationsState(mergedTrains);
          const initialRecs = generateRuleBasedRecommendations(initial, mergedTrains);
          const seeded = { ...initial, recommendations: initialRecs };
          setOpsState(seeded);
          await saveOperationsState(seeded);
        }
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const commitState = useCallback((updater: (prev: OperationsSaveState) => OperationsSaveState) => {
    setOpsState((prev) => {
      const next = updater(prev);
      saveOperationsState(next).catch(() => {});
      return next;
    });
  }, []);

  // Process Automation Level 3 & 4 eligible items safely
  const processAutomationRules = useCallback((state: OperationsSaveState): OperationsSaveState => {
    if (state.automation.paused || state.automation.level <= 2) return state;

    let current = state;
    const updatedRecs = current.recommendations.map((rec) => {
      if (rec.status !== 'Pending') return rec;
      // Never auto-execute safety-critical or non-reversible decisions in L3
      if (rec.safetyCritical) return rec;
      const canAutoL3 =
        current.automation.level === 3 &&
        rec.reversible &&
        Boolean(current.automation.departmentAutoExecute[rec.department]);
      const canAutoL4 = current.automation.level === 4 && rec.reversible;

      if (canAutoL3 || canAutoL4) {
        current = applyRecommendationExecution(current, rec);
        return {
          ...rec,
          status: 'Executed' as const,
          resolvedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          resolvedBy: `AI Auto (L${current.automation.level})`,
        };
      }
      return rec;
    });

    return { ...current, recommendations: updatedRecs };
  }, []);

  // Continuous Real-Time Simulation & AI Monitoring Loop
  useEffect(() => {
    const timer = window.setInterval(() => {
      const cur = stateRef.current;
      if (cur.automation.paused) return;

      const speedMult = cur.automation.simSpeed || 1;
      const nextClock = (cur.simClockMinutes + 0.5 * speedMult) % 1440;

      // Move active trains smoothly along their corridor routes
      const nextRuns = cur.activeRuns.map((run) => {
        if (run.status === 'CANCELLED' || run.status === 'HOLDING' || run.status === 'COMPLETED') {
          return run;
        }
        const def = trainsRef.current.find((t) => t.trainNumber === run.trainNumber);
        if (!def || def.stops.length < 2) return run;

        let stopIdx = run.currentStopIndex;
        let prog = run.segmentProgress + 0.008 * speedMult * (run.priorityNumber === 1 ? 1.15 : 0.95);
        if (prog >= 1) {
          prog = 0;
          stopIdx = (stopIdx + 1) % (def.stops.length - 1);
        }

        const stA = def.stops[stopIdx] || def.stops[0];
        const stB = def.stops[Math.min(def.stops.length - 1, stopIdx + 1)] || stA;
        const cA = STATION_COORDS[stA.code] || { x: 500, y: 450 };
        const cB = STATION_COORDS[stB.code] || cA;

        return {
          ...run,
          currentStopIndex: stopIdx,
          segmentProgress: prog,
          latOffset: cA.y + (cB.y - cA.y) * prog,
          lngOffset: cA.x + (cB.x - cA.x) * prog,
        };
      });

      let updated: OperationsSaveState = {
        ...cur,
        simClockMinutes: nextClock,
        activeRuns: nextRuns,
      };

      // Periodically scan for new AI recommendations
      if (Math.floor(nextClock) % 7 === 0) {
        const fresh = generateRuleBasedRecommendations(updated, trainsRef.current);
        if (fresh.length > 0) {
          updated = {
            ...updated,
            recommendations: [...fresh, ...updated.recommendations].slice(0, 80),
          };
        }
      }

      updated = processAutomationRules(updated);
      setOpsState(updated);
      saveOperationsState(updated).catch(() => {});
    }, 1800);

    return () => clearInterval(timer);
  }, [processAutomationRules]);

  const handleRegenerateAI = () => {
    audioEngine.playHhtBeep(true);
    commitState((prev) => {
      const fresh = generateRuleBasedRecommendations(prev, trains);
      const next = {
        ...prev,
        recommendations: [...fresh, ...prev.recommendations].slice(0, 80),
      };
      return processAutomationRules(next);
    });
    notify('Railway Operations AI scanned network state and updated recommendations.');
  };

  const handleAcceptRec = (rec: AIRecommendation) => {
    audioEngine.playHhtBeep(true);
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    commitState((prev) => {
      const executed = applyRecommendationExecution(prev, rec);
      return {
        ...executed,
        recommendations: executed.recommendations.map((r) =>
          r.id === rec.id
            ? { ...r, status: 'Executed', resolvedAt: nowStr, resolvedBy: 'Controller Approved' }
            : r
        ),
      };
    });
    setDetailRec(null);
    notify(`Approved & executed: ${rec.proposedAction}`);
  };

  const handleRejectRec = (rec: AIRecommendation) => {
    audioEngine.playHhtBeep(false);
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    commitState((prev) => ({
      ...prev,
      recommendations: prev.recommendations.map((r) =>
        r.id === rec.id
          ? { ...r, status: 'Rejected', resolvedAt: nowStr, resolvedBy: 'Controller Rejected' }
          : r
      ),
    }));
    setDetailRec(null);
    notify(`Rejected AI proposal ${rec.id}.`);
  };

  const handleApproveModifiedRec = (mod: AIRecommendation) => {
    audioEngine.playHhtBeep(true);
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    commitState((prev) => {
      const executed = applyRecommendationExecution(prev, mod);
      return {
        ...executed,
        recommendations: executed.recommendations.map((r) =>
          r.id === mod.id
            ? {
                ...mod,
                status: 'Modified',
                resolvedAt: nowStr,
                resolvedBy: 'Controller Modified & Approved',
              }
            : r
        ),
      };
    });
    setModifyRec(null);
    notify(`Modified decision approved & applied (${mod.id}).`);
  };

  const handleChangeTrainPriority = (
    trainNumbers: string[],
    tier: PriorityTier,
    priorityNum: 1 | 2 | 3 | 4 | 5
  ) => {
    audioEngine.playHhtBeep(true);
    commitState((prev) => {
      const newRecs: AIRecommendation[] = [];
      const nextRuns = prev.activeRuns.map((run) => {
        if (!trainNumbers.includes(run.trainNumber)) return run;
        const rec = buildPriorityRecalculationRecommendation(run, tier, priorityNum, prev.activeRuns);
        newRecs.push(rec);
        return {
          ...run,
          priorityTier: tier,
          priorityNumber: priorityNum,
        };
      });

      const nextState: OperationsSaveState = {
        ...prev,
        activeRuns: nextRuns,
        recommendations: [...newRecs, ...prev.recommendations].slice(0, 80),
      };
      return processAutomationRules(nextState);
    });
    notify(
      `Priority updated to P${priorityNum} (${tier}) for ${trainNumbers.join(', ')}. AI recalculated crossing impacts.`
    );
  };

  const openCoachWalkthrough = (trainNumber: string) => {
    const train = trains.find((t) => t.trainNumber === trainNumber) || trains[0];
    const chart = opsState.chartPassengersByTrain[train.trainNumber] || generatePassengersForTrain(train, []);
    const coaches = train.coaches.filter((c) => c.coachClass !== 'PC').slice(0, 5).map((c) => c.coachId);
    const duty: DutyAssignment = {
      id: `ops-walk-${train.trainNumber}`,
      employeeId: opsState.controllerId,
      trainNumber: train.trainNumber,
      trainName: train.trainName,
      category: train.category,
      zone: train.zone,
      reportingStationCode: train.sourceCode,
      reportingStationName: train.sourceName,
      startingStationCode: train.sourceCode,
      startingStationName: train.sourceName,
      endingStationCode: train.destinationCode,
      endingStationName: train.destinationName,
      reportingTime: train.stops[0]?.departureTime || '08:00',
      departureTime: train.stops[0]?.departureTime || '08:00',
      coachesAssigned: coaches,
      instructions: 'Controller Inspection Walkthrough',
      status: 'ON_DUTY',
      signOnTime: 'Active',
      passengersChecked: 0,
      irregularitiesFound: 0,
      penaltyCollected: 0,
      vacantBerthsReported: 0,
      complaintsResolved: 0,
      isSimulatedRoster: true,
    };
    const journey: JourneySimulationState = {
      dutyId: duty.id,
      trainNumber: train.trainNumber,
      journeyDate: new Date().toISOString().slice(0, 10),
      currentStopIndex: 0,
      segmentProgress: 0.2,
      isHaltedAtStation: false,
      haltTimerSeconds: 0,
      speedKmph: 105,
      simTimeMinutes: opsState.simClockMinutes,
      weather: opsState.weather,
      activeCoachId: coaches[0] || 'S1',
      tteX: 280,
      tteY: 540,
      tteFacing: 'right',
      passengers: chart.passengers,
      waitlistQueue: chart.waitlist,
      staffMessages: generateInitialStaffMessages(train),
      announcementsLog: [`Controller inspecting ${train.trainNumber} ${train.trainName}.`],
      lastSavedAt: new Date().toISOString(),
    };
    setCoachWalkthrough({ train, duty, journey });
  };

  const pendingCount = useMemo(
    () =>
      opsState.recommendations.filter(
        (r) => r.status === 'Pending' || r.status === 'Requires Attention'
      ).length,
    [opsState.recommendations]
  );

  const activeEmgCount = useMemo(
    () => opsState.emergencies.filter((e) => e.status !== 'RESOLVED').length,
    [opsState.emergencies]
  );

  const selectedSeatTrain = useMemo(
    () => trains.find((t) => t.trainNumber === selectedTrainNumber) || trains[0],
    [trains, selectedTrainNumber]
  );

  const selectedSeatData = useMemo(() => {
    const existing = opsState.chartPassengersByTrain[selectedSeatTrain.trainNumber];
    if (existing) return existing;
    const gen = generatePassengersForTrain(selectedSeatTrain, []);
    return { passengers: gen.passengers, waitlist: gen.waitlistQueue };
  }, [opsState.chartPassengersByTrain, selectedSeatTrain]);

  const formatSimClock = (mins: number) => {
    const h = Math.floor(mins / 60) % 24;
    const m = Math.floor(mins % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const navGroups: { group: string; items: { id: OpsScreen; label: string; badge?: number; icon: React.ReactNode }[] }[] = [
    {
      group: 'Command & AI',
      items: [
        { id: 'DASHBOARD', label: 'Master Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'AI_CENTRE', label: 'AI Recommendations', badge: pendingCount, icon: <Bot className="w-4 h-4" /> },
        { id: 'NETWORK_MAP', label: 'Railway Network Map', icon: <MapIcon className="w-4 h-4" /> },
        { id: 'EMERGENCY_MANAGEMENT', label: 'Emergency Control', badge: activeEmgCount, icon: <ShieldAlert className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Trains & Priority',
      items: [
        { id: 'TRAIN_MANAGEMENT', label: 'Train Management', icon: <Train className="w-4 h-4" /> },
        { id: 'PRIORITY_MANAGEMENT', label: 'Train Priority', icon: <Sliders className="w-4 h-4" /> },
        { id: 'SCHEDULING', label: 'Train Scheduling', icon: <CalendarClock className="w-4 h-4" /> },
        { id: 'PLATFORM_ALLOCATION', label: 'Platform Allocation', icon: <Grid className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Resources & Crew',
      items: [
        { id: 'LOCOMOTIVE_ALLOCATION', label: 'Locomotive Allocation', icon: <Cpu className="w-4 h-4" /> },
        { id: 'COACH_RAKE', label: 'Coach & Rake Yard', icon: <Wrench className="w-4 h-4" /> },
        { id: 'CREW_ALLOCATION', label: 'Crew Allocation', icon: <Users className="w-4 h-4" /> },
        { id: 'EMPLOYEE_MANAGEMENT', label: 'Employee & Sign-On', icon: <UserCheck className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Bookings & Finance',
      items: [
        { id: 'TICKET_CONFIRMATION', label: 'Ticket Confirmation', icon: <Ticket className="w-4 h-4" /> },
        { id: 'RESERVATION_MANAGEMENT', label: 'Reservation Charts', icon: <ClipboardCheck className="w-4 h-4" /> },
        { id: 'SEAT_MAP', label: 'Seat & Berth Map', icon: <Grid className="w-4 h-4" /> },
        { id: 'PASSENGER_MANAGEMENT', label: 'Passenger Tracking', icon: <Users className="w-4 h-4" /> },
        { id: 'FINANCIAL_MANAGEMENT', label: 'Financials & Reports', icon: <IndianRupee className="w-4 h-4" /> },
        { id: 'REPORTS_ANALYTICS', label: 'Analytics Audit', icon: <BarChart3 className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Facilities & System',
      items: [
        { id: 'ENVIRONMENTS', label: '2D Scenes & Coaches', icon: <ImageIcon className="w-4 h-4" /> },
        { id: 'SIGN_ON_OFF', label: 'Shift Sign-On/Off', icon: <Clock className="w-4 h-4" /> },
        { id: 'SETTINGS', label: 'AI & System Settings', icon: <Settings className="w-4 h-4" /> },
      ],
    },
  ];

  if (booting) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center font-mono text-sm">
        Initializing Railway Operations AI Control Centre...
      </div>
    );
  }

  // Interactive 2D Photorealistic Coach Walkthrough View
  if (coachWalkthrough) {
    return (
      <GameplayView
        train={coachWalkthrough.train}
        duty={coachWalkthrough.duty}
        journey={coachWalkthrough.journey}
        settings={{
          id: 'user_settings',
          masterVolume: 0.7,
          ambientVolume: 0.5,
          sfxVolume: 0.8,
          announcementsEnabled: true,
          graphicsQuality: 'FHD_HIGH',
          controlScheme: 'AUTO',
          showCoachLabels: true,
          timeScale: 1,
        }}
        onUpdateJourney={(nextJ) => {
          setCoachWalkthrough((prev) => (prev ? { ...prev, journey: nextJ } : null));
        }}
        onUpdateDutyMetrics={(patch) => {
          setCoachWalkthrough((prev) =>
            prev ? { ...prev, duty: { ...prev.duty, ...patch } } : null
          );
        }}
        onOpenSeatBooking={() => {
          setSelectedTrainNumber(coachWalkthrough.train.trainNumber);
          setCoachWalkthrough(null);
          setScreen('SEAT_MAP');
        }}
        onOpenSignOff={() => setCoachWalkthrough(null)}
        onExitToDashboard={() => setCoachWalkthrough(null)}
      />
    );
  }

  // Full-Screen Train Database / Seat & Booking Views render seamlessly inside the workspace or full width
  const renderMainViewport = () => {
    switch (screen) {
      case 'DASHBOARD':
        return (
          <MasterControlDashboard
            state={opsState}
            trains={trains}
            selectedTrainNumber={selectedTrainNumber}
            selectedStationCode={selectedStationCode}
            onSelectTrain={(num) => {
              setSelectedTrainNumber(num);
              const found = trains.find((t) => t.trainNumber === num);
              if (found) setInspectTrainModal(found);
            }}
            onSelectStation={(code) => setSelectedStationCode(code)}
            onNavigate={setScreen}
            onAcceptRec={handleAcceptRec}
            onRejectRec={handleRejectRec}
            onOpenModifyRec={setModifyRec}
            onViewRecDetails={setDetailRec}
            onRegenerateAI={handleRegenerateAI}
            onToggleAutomationPause={() =>
              commitState((prev) => ({
                ...prev,
                automation: { ...prev.automation, paused: !prev.automation.paused },
              }))
            }
            onChangeAutomationLevel={(lvl: AutomationLevel) =>
              commitState((prev) => ({
                ...prev,
                automation: { ...prev.automation, level: lvl },
              }))
            }
          />
        );

      case 'AI_CENTRE':
        return (
          <AIRecommendationCentre
            recommendations={opsState.recommendations}
            onAccept={handleAcceptRec}
            onReject={handleRejectRec}
            onModify={setModifyRec}
            onViewDetails={setDetailRec}
            onRegenerate={handleRegenerateAI}
          />
        );

      case 'PRIORITY_MANAGEMENT':
        return (
          <TrainPriorityManagement
            activeRuns={opsState.activeRuns}
            onChangeTrainPriority={handleChangeTrainPriority}
          />
        );

      case 'TRAIN_MANAGEMENT':
        return (
          <TrainDatabaseView
            trains={trains}
            onImportTrains={async (imported) => {
              await saveCustomTrains(imported);
              setTrains((prev) => {
                const map = new Map<string, TrainDefinition>();
                for (const t of prev) map.set(t.trainNumber, t);
                for (const it of imported) map.set(it.trainNumber, it);
                return Array.from(map.values());
              });
              notify(`Imported ${imported.length} train(s) into operational database.`);
            }}
            onAssignDuty={(t) => {
              setSelectedTrainNumber(t.trainNumber);
              setInspectTrainModal(t);
            }}
            onBack={() => setScreen('DASHBOARD')}
          />
        );

      case 'CREW_ALLOCATION':
        return (
          <CrewAllocationView
            crewRoster={opsState.crewRoster}
            activeRuns={opsState.activeRuns}
            onAssignCrew={(crewId, trainNumber) => {
              const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              commitState((prev) => ({
                ...prev,
                crewRoster: prev.crewRoster.map((c) =>
                  c.id === crewId
                    ? { ...c, status: 'ON_DUTY', assignedTrainNumber: trainNumber, signOnTime: nowStr }
                    : c
                ),
                activeRuns: prev.activeRuns.map((r) =>
                  r.trainNumber === trainNumber && !r.assignedCrewIds.includes(crewId)
                    ? { ...r, assignedCrewIds: [...r.assignedCrewIds, crewId] }
                    : r
                ),
              }));
              notify(`Crew assigned to Train ${trainNumber}.`);
            }}
            onReleaseCrew={(crewId) => {
              const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              commitState((prev) => ({
                ...prev,
                crewRoster: prev.crewRoster.map((c) =>
                  c.id === crewId
                    ? {
                        ...c,
                        status: 'RESTING',
                        assignedTrainNumber: null,
                        restHoursCompleted: 0,
                        signOffTime: nowStr,
                      }
                    : c
                ),
              }));
              notify('Crew relieved and placed on mandatory rest.');
            }}
            onRequestAICrewPlan={handleRegenerateAI}
          />
        );

      case 'PLATFORM_ALLOCATION':
        return (
          <PlatformAllocationView
            platforms={opsState.platforms}
            activeRuns={opsState.activeRuns}
            onAssignPlatform={(stationCode, platformNumber, trainNumber) => {
              commitState((prev) => ({
                ...prev,
                platforms: prev.platforms.map((p) =>
                  p.stationCode === stationCode && p.platformNumber === platformNumber
                    ? { ...p, status: 'RESERVED', nextScheduledTrain: trainNumber }
                    : p
                ),
                activeRuns: prev.activeRuns.map((r) =>
                  r.trainNumber === trainNumber
                    ? {
                        ...r,
                        assignedPlatform: platformNumber.replace('PF-', ''),
                        conflictingTrains: [],
                      }
                    : r
                ),
              }));
              notify(`Assigned ${stationCode} ${platformNumber} to Train ${trainNumber}.`);
            }}
            onRequestAIPlatform={handleRegenerateAI}
          />
        );

      case 'LOCOMOTIVE_ALLOCATION':
        return (
          <LocomotiveAllocationView
            locomotives={opsState.locomotives}
            activeRuns={opsState.activeRuns}
            onAssignLoco={(locoId, trainNumber) => {
              commitState((prev) => {
                const oldLocoId = prev.activeRuns.find((r) => r.trainNumber === trainNumber)?.assignedLocomotiveId;
                return {
                  ...prev,
                  locomotives: prev.locomotives.map((l) =>
                    l.id === locoId
                      ? { ...l, status: 'HAULING', assignedTrainNumber: trainNumber }
                      : l.id === oldLocoId
                      ? { ...l, status: 'AVAILABLE', assignedTrainNumber: null }
                      : l
                  ),
                  activeRuns: prev.activeRuns.map((r) =>
                    r.trainNumber === trainNumber ? { ...r, assignedLocomotiveId: locoId } : r
                  ),
                };
              });
            }}
          />
        );

      case 'COACH_RAKE':
        return (
          <CoachRakeManagementView
            rakes={opsState.rakes}
            activeRuns={opsState.activeRuns}
            onAssignRake={(rakeId, trainNumber) => {
              commitState((prev) => ({
                ...prev,
                rakes: prev.rakes.map((rk) =>
                  rk.id === rakeId ? { ...rk, assignedTrainNumber: trainNumber } : rk
                ),
                activeRuns: prev.activeRuns.map((r) =>
                  r.trainNumber === trainNumber ? { ...r, assignedRakeId: rakeId } : r
                ),
              }));
              notify(`Deployed rake ${rakeId} to Train ${trainNumber}.`);
            }}
            onInspectInterior={openCoachWalkthrough}
          />
        );

      case 'SCHEDULING':
        return (
          <TrainSchedulingView
            activeRuns={opsState.activeRuns}
            trains={trains}
            onRecoverDelay={(trainNumber) => {
              commitState((prev) => ({
                ...prev,
                activeRuns: prev.activeRuns.map((r) =>
                  r.trainNumber === trainNumber
                    ? { ...r, delayMinutes: Math.max(0, r.delayMinutes - 15), status: 'ON_TIME' }
                    : r
                ),
              }));
              notify(`Applied green-wave recovery to ${trainNumber}.`);
            }}
            onHoldOrReleaseTrain={(trainNumber) => {
              commitState((prev) => ({
                ...prev,
                activeRuns: prev.activeRuns.map((r) =>
                  r.trainNumber === trainNumber
                    ? {
                        ...r,
                        status: r.status === 'HOLDING' ? 'ON_TIME' : 'HOLDING',
                      }
                    : r
                ),
              }));
            }}
            onCancelOrRestoreTrain={(trainNumber) => {
              commitState((prev) => ({
                ...prev,
                activeRuns: prev.activeRuns.map((r) =>
                  r.trainNumber === trainNumber
                    ? {
                        ...r,
                        status: r.status === 'CANCELLED' ? 'ON_TIME' : 'CANCELLED',
                      }
                    : r
                ),
              }));
            }}
            onOpenTrainDetails={(trainNumber) => {
              const def = trains.find((t) => t.trainNumber === trainNumber);
              if (def) setInspectTrainModal(def);
            }}
          />
        );

      case 'NETWORK_MAP':
        return (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  All-India Trunk Corridor Network Control Map
                </h2>
                <p className="text-xs text-slate-500">
                  Live moving train markers · Green = Priority 1 On-Time · Sky = Express On-Time · Amber = Delayed
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span>Selected: {selectedTrainNumber}</span>
                <button
                  onClick={() => openCoachWalkthrough(selectedTrainNumber)}
                  className="px-3 py-1.5 bg-red-700 text-white font-semibold rounded-lg cursor-pointer"
                >
                  Inspect Train Coaches
                </button>
              </div>
            </div>
            <div className="h-[72vh] w-full bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
              <NetworkMapCanvas
                activeRuns={opsState.activeRuns}
                trains={trains}
                selectedTrainNumber={selectedTrainNumber}
                selectedStationCode={selectedStationCode}
                onSelectTrain={(num) => {
                  setSelectedTrainNumber(num);
                  const found = trains.find((t) => t.trainNumber === num);
                  if (found) setInspectTrainModal(found);
                }}
                onSelectStation={setSelectedStationCode}
              />
            </div>
          </div>
        );

      case 'TICKET_CONFIRMATION':
        return (
          <TicketConfirmationView
            state={opsState}
            onChangePriorityRule={(rule) =>
              commitState((prev) => ({ ...prev, reservationPriorityRule: rule }))
            }
            onApproveChart={(trainNumber) => {
              audioEngine.playHhtBeep(true);
              commitState((prev) => ({
                ...prev,
                activeRuns: prev.activeRuns.map((r) => {
                  if (r.trainNumber !== trainNumber) return r;
                  const promote = Math.min(r.vacantBerthCount, r.racCount + r.waitlistCount);
                  return {
                    ...r,
                    confirmedPaxCount: r.confirmedPaxCount + promote,
                    racCount: Math.max(0, r.racCount - promote),
                    vacantBerthCount: Math.max(0, r.vacantBerthCount - promote),
                    chartApproved: true,
                  };
                }),
              }));
              notify(`Approved simulated reservation chart & eligible confirmations for ${trainNumber}.`);
            }}
            onOpenSeatMapForTrain={(num) => {
              setSelectedTrainNumber(num);
              setScreen('SEAT_MAP');
            }}
          />
        );

      case 'RESERVATION_MANAGEMENT':
      case 'SEAT_MAP':
        return (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-600">Select Train Chart:</span>
                <select
                  value={selectedTrainNumber}
                  onChange={(e) => setSelectedTrainNumber(e.target.value)}
                  className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg font-semibold"
                >
                  {trains.map((t) => (
                    <option key={t.trainNumber} value={t.trainNumber}>
                      {t.trainNumber} — {t.trainName}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => openCoachWalkthrough(selectedTrainNumber)}
                className="px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Walk Inside {selectedTrainNumber} Coaches
              </button>
            </div>
            <SeatBookingTab
              train={selectedSeatTrain}
              journeyDate={new Date().toISOString().slice(0, 10)}
              passengers={selectedSeatData.passengers}
              waitlistQueue={selectedSeatData.waitlist}
              isOnDuty={true}
              onUpdatePassengers={(nextPax, nextWl) => {
                commitState((prev) => ({
                  ...prev,
                  chartPassengersByTrain: {
                    ...prev.chartPassengersByTrain,
                    [selectedSeatTrain.trainNumber]: {
                      passengers: nextPax,
                      waitlist: nextWl,
                    },
                  },
                }));
              }}
              onBack={() => setScreen('DASHBOARD')}
            />
          </div>
        );

      case 'EMERGENCY_MANAGEMENT':
        return (
          <EmergencyManagementView
            emergencies={opsState.emergencies}
            onExecuteSolution={(emergencyId, solutionId) => {
              audioEngine.playRadioSquelch();
              commitState((prev) => ({
                ...prev,
                emergencies: prev.emergencies.map((e) =>
                  e.id === emergencyId ? { ...e, status: 'RESOLVED' } : e
                ),
              }));
              notify(`Mitigation plan ${solutionId} approved and executed.`);
            }}
            onTriggerSimulatedEmergency={(type) => {
              audioEngine.playRadioSquelch();
              const targetRun = opsState.activeRuns[0];
              const newEmg: OperationalEmergency = {
                id: `emg-${Date.now()}`,
                title: `${type} Reported on ${targetRun?.trainNumber || 'Trunk Section'}`,
                type,
                severity: type === 'Track Blockage' || type === 'Locomotive Failure' ? 'CRITICAL' : 'HIGH',
                affectedTrainNumber: targetRun?.trainNumber,
                affectedStationCode: selectedStationCode || 'CNB',
                description: `Automated telemetry & Station Master alert detected ${type.toLowerCase()} requiring operational intervention.`,
                safetyMeasureEnforced:
                  'AUTOMATIC SAFETY LOCK: Adjacent block signal set to Danger (Red); emergency speed restriction activated immediately.',
                status: 'ACTIVE',
                detectedAt: formatSimClock(opsState.simClockMinutes),
                proposedSolutions: [
                  {
                    id: `sol-${Date.now()}-1`,
                    label: 'Deploy Relief Unit / Reroute via Parallel Loop Line',
                    consequence: 'Restores corridor flow safely within 20 minutes.',
                    risk: 'Minor delay to following freight consist.',
                    etaImpact: '+18 min',
                  },
                  {
                    id: `sol-${Date.now()}-2`,
                    label: 'Hold Approaching Trains at Upstream Junction Until Clearance',
                    consequence: 'Zero risk; clean maintenance access window.',
                    risk: 'Accumulates 30 min knock-on delay.',
                    etaImpact: '+30 min',
                  },
                ],
              };
              commitState((prev) => ({
                ...prev,
                emergencies: [newEmg, ...prev.emergencies],
              }));
              notify(`Simulated emergency triggered: ${type}`);
            }}
          />
        );

      case 'EMPLOYEE_MANAGEMENT':
      case 'SIGN_ON_OFF':
        return (
          <EmployeeSignOnOffView
            crewRoster={opsState.crewRoster}
            activeRuns={opsState.activeRuns}
            onSignOnCrew={(crewId, trainNumber) => {
              const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              commitState((prev) => ({
                ...prev,
                crewRoster: prev.crewRoster.map((c) =>
                  c.id === crewId
                    ? { ...c, status: 'ON_DUTY', assignedTrainNumber: trainNumber, signOnTime: nowStr }
                    : c
                ),
              }));
              notify(`Crew signed on for Train ${trainNumber} at ${nowStr}.`);
            }}
            onSignOffCrew={(crewId, diaryNote) => {
              const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              commitState((prev) => ({
                ...prev,
                crewRoster: prev.crewRoster.map((c) =>
                  c.id === crewId
                    ? {
                        ...c,
                        status: 'RESTING',
                        assignedTrainNumber: null,
                        signOffTime: nowStr,
                        restHoursCompleted: 0,
                        diaryNote,
                      }
                    : c
                ),
              }));
              notify(`Crew signed off at ${nowStr}. Duty diary saved.`);
            }}
          />
        );

      case 'PASSENGER_MANAGEMENT':
        return (
          <PassengerManagementView
            state={opsState}
            onOpenSeatMapForTrain={(num) => {
              setSelectedTrainNumber(num);
              setScreen('SEAT_MAP');
            }}
          />
        );

      case 'FINANCIAL_MANAGEMENT':
      case 'REPORTS_ANALYTICS':
        return (
          <FinancialAndReportsView
            financials={opsState.financials}
            state={opsState}
            onApproveFinancialOptimization={() => {
              commitState((prev) => ({
                ...prev,
                financials: {
                  ...prev.financials,
                  simulatedTicketRevenueInr: prev.financials.simulatedTicketRevenueInr + 450000,
                  simulatedOperatingCostInr: Math.max(
                    10000000,
                    prev.financials.simulatedOperatingCostInr - 220000
                  ),
                },
              }));
              notify('Approved simulated regenerative braking & dynamic quota optimization plan.');
            }}
          />
        );

      case 'ENVIRONMENTS':
        return (
          <PhotorealisticEnvironmentsView
            onOpenCoachWalkthrough={() => openCoachWalkthrough(selectedTrainNumber)}
          />
        );

      case 'SETTINGS':
        return (
          <OperationsSettingsView
            automation={opsState.automation}
            onUpdateAutomation={(nextAuto: AutomationConfig) => {
              commitState((prev) => ({ ...prev, automation: nextAuto }));
              notify(`Updated AI Automation Policy to Level ${nextAuto.level}.`);
            }}
            onResetAllOperations={async () => {
              await resetOperationsState();
              const fresh = createInitialOperationsState(trains);
              const recs = generateRuleBasedRecommendations(fresh, trains);
              const seeded = { ...fresh, recommendations: recs };
              setOpsState(seeded);
              await saveOperationsState(seeded);
              notify('Operations simulation reset to initial baseline.');
            }}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-slate-950 text-slate-200 flex-col border-r border-slate-800">
        <div className="p-4 border-b border-white/10 flex items-center gap-3">
          <img
            src={MEDIA_ASSETS.controllerPortrait}
            alt={opsState.controllerName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-lg object-cover border border-white/20 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-white truncate">
              Railway Operations AI
            </div>
            <div className="text-[11px] font-mono text-amber-300 truncate">
              {opsState.controllerName} · DOM
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {navGroups.map((grp) => (
            <div key={grp.group} className="space-y-1">
              <div className="px-2.5 text-[11px] font-semibold text-slate-500">
                {grp.group}
              </div>
              {grp.items.map((item) => {
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setScreen(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-red-700 text-white font-semibold'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-950/80 flex">
          <aside className="w-72 bg-slate-950 text-slate-200 flex flex-col h-full overflow-y-auto p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="font-display text-sm font-bold text-white">Operations Menu</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded bg-slate-800 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {navGroups.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <div className="px-2 text-[11px] font-semibold text-slate-500">{grp.group}</div>
                {grp.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setScreen(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium ${
                      screen === item.id ? 'bg-red-700 text-white' : 'text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="font-mono text-[11px] font-bold px-1.5 rounded bg-amber-400 text-slate-950">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ))}
          </aside>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Strict 3-zone Control Header) */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-100 text-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
              Indian Railways Operations Control
            </h1>
          </div>

          <div className="hidden md:flex items-center gap-5 text-xs font-mono text-slate-600">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>{formatSimClock(opsState.simClockMinutes)} IST</span>
            </span>
            <span>AI Level {opsState.automation.level}</span>
            <span>{opsState.automation.paused ? 'PAUSED' : 'ACTIVE'}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() =>
                commitState((prev) => ({
                  ...prev,
                  automation: { ...prev.automation, paused: !prev.automation.paused },
                }))
              }
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg cursor-pointer"
            >
              {opsState.automation.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{opsState.automation.paused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              onClick={() => openCoachWalkthrough(selectedTrainNumber)}
              className="px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              2D Coach View
            </button>
          </div>
        </header>

        {toast && (
          <div className="bg-slate-900 text-white px-6 py-2.5 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{toast}</span>
            </div>
            <button onClick={() => setToast(null)} className="text-slate-400 hover:text-white cursor-pointer">
              ×
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {renderMainViewport()}
        </main>
      </div>

      {/* Modals */}
      {detailRec && (
        <RecommendationTransparencyModal
          rec={detailRec}
          onAccept={() => handleAcceptRec(detailRec)}
          onReject={() => handleRejectRec(detailRec)}
          onModify={() => {
            setModifyRec(detailRec);
            setDetailRec(null);
          }}
          onClose={() => setDetailRec(null)}
        />
      )}

      {modifyRec && (
        <RecommendationModifyModal
          rec={modifyRec}
          locomotives={opsState.locomotives}
          onApproveModified={handleApproveModifiedRec}
          onClose={() => setModifyRec(null)}
        />
      )}

      {inspectTrainModal && (
        <TrainOperationalInspectorModal
          train={inspectTrainModal}
          run={opsState.activeRuns.find((r) => r.trainNumber === inspectTrainModal.trainNumber)}
          onClose={() => setInspectTrainModal(null)}
          onChangePriority={(trainNumber, num) => {
            handleChangeTrainPriority(
              [trainNumber],
              num === 1 ? 'Highest Priority' : num === 2 ? 'High Priority' : num >= 4 ? 'Low Priority' : 'Normal Priority',
              num
            );
          }}
          onOpenSeatMap={(trainNumber) => {
            setSelectedTrainNumber(trainNumber);
            setInspectTrainModal(null);
            setScreen('SEAT_MAP');
          }}
        />
      )}
    </div>
  );
}
