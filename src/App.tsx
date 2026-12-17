import { useCallback, useEffect, useMemo, useState } from 'react';
import { BUILTIN_INDIAN_TRAINS } from './data/trainDatabase';
import {
  generateInitialStaffMessages,
  generatePassengersForTrain,
} from './engine/reservationGenerator';
import { audioEngine } from './services/audioEngine';
import {
  clearActiveSession,
  DEFAULT_SETTINGS,
  deleteJourneyState,
  ensureDemoEmployee,
  getActiveSession,
  getCustomTrains,
  getDutiesForEmployee,
  getEmployeeProfile,
  getJourneyState,
  getSettings,
  saveCustomTrains,
  saveDutyAssignment,
  saveEmployeeProfile,
  saveJourneyState,
  saveSettings,
  setActiveSession,
} from './services/storage';
import type {
  AppScreen,
  DutyAssignment,
  EmployeeDesignation,
  EmployeeProfile,
  GameSettings,
  JourneySimulationState,
  LeaveRecord,
  PassengerRecord,
  TrainDefinition,
} from './types/railway';
import { DutySignOffView, DutySignOnView } from './components/DutyWorkflowViews';
import { EmployeeDashboard } from './components/EmployeeDashboard';
import { GameplayView } from './components/GameplayView';
import { LoginScreen } from './components/LoginScreen';
import { MainMenu } from './components/MainMenu';
import { SeatBookingTab } from './components/SeatBookingTab';
import { TrainDatabaseView } from './components/TrainDatabaseView';
import {
  DutyRosterView,
  EmployeeProfileView,
  HelpManualView,
  SettingsView,
} from './components/UtilityScreens';

function createDutyFromTrain(employeeId: string, train: TrainDefinition, idx = 0): DutyAssignment {
  const passengerCoaches = train.coaches.filter((c) => c.coachClass !== 'PC');
  const assignedCoaches = passengerCoaches.slice(0, Math.min(6, passengerCoaches.length)).map((c) => c.coachId);
  const firstStop = train.stops[0];
  const lastStop = train.stops[train.stops.length - 1];
  const dep = firstStop?.departureTime && firstStop.departureTime !== 'Origin' ? firstStop.departureTime : '08:00';

  return {
    id: `duty-${train.trainNumber}-${Date.now()}-${idx}`,
    employeeId,
    trainNumber: train.trainNumber,
    trainName: train.trainName,
    category: train.category,
    zone: train.zone,
    reportingStationCode: firstStop?.code || train.sourceCode,
    reportingStationName: firstStop?.name || train.sourceName,
    startingStationCode: firstStop?.code || train.sourceCode,
    startingStationName: firstStop?.name || train.sourceName,
    endingStationCode: lastStop?.code || train.destinationCode,
    endingStationName: lastStop?.name || train.destinationName,
    reportingTime: dep,
    departureTime: dep,
    coachesAssigned: assignedCoaches,
    instructions: `Inspect reservations across coaches ${assignedCoaches.join(', ')}. Verify ID proofs, handle RAC/Waitlist allotments against vacant berths, issue EFT receipts for irregular travel, and coordinate with Train Guard.`,
    status: 'ASSIGNED',
    passengersChecked: 0,
    irregularitiesFound: 0,
    penaltyCollected: 0,
    vacantBerthsReported: 0,
    complaintsResolved: 0,
    isSimulatedRoster: true,
  };
}

function getDesignationForXp(xp: number): { designation: EmployeeDesignation; level: number; basePay: number } {
  if (xp >= 3000) return { designation: 'Chief Ticket Inspector', level: 5, basePay: 47600 };
  if (xp >= 1600) return { designation: 'Head TTE', level: 4, basePay: 44900 };
  if (xp >= 800) return { designation: 'Senior TTE', level: 3, basePay: 35400 };
  if (xp >= 300) return { designation: 'Travelling Ticket Examiner', level: 2, basePay: 31900 };
  return { designation: 'Probationary TTE', level: 1, basePay: 29200 };
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState<AppScreen>('MAIN_MENU');
  const [returnFromSeatTab, setReturnFromSeatTab] = useState<AppScreen>('DASHBOARD');
  const [seatTabCoachId, setSeatTabCoachId] = useState<string | undefined>(undefined);
  const [exitedStandby, setExitedStandby] = useState(false);

  const [trains, setTrains] = useState<TrainDefinition[]>(BUILTIN_INDIAN_TRAINS);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [employee, setEmployee] = useState<EmployeeProfile | null>(null);
  const [duties, setDuties] = useState<DutyAssignment[]>([]);
  const [pendingSignOnDuty, setPendingSignOnDuty] = useState<DutyAssignment | null>(null);
  const [activeJourney, setActiveJourney] = useState<JourneySimulationState | null>(null);
  const [previewChartCache, setPreviewChartCache] = useState<{
    trainNumber: string;
    passengers: PassengerRecord[];
    waitlistQueue: PassengerRecord[];
  } | null>(null);

  const activeDuty = useMemo(
    () => duties.find((d) => d.status === 'ON_DUTY') || null,
    [duties]
  );

  // Initialize IndexedDB & restore active session / duty on boot
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await ensureDemoEmployee();
        const [savedSettings, customTrains, session] = await Promise.all([
          getSettings(),
          getCustomTrains(),
          getActiveSession(),
        ]);

        if (!mounted) return;
        setSettings(savedSettings);
        audioEngine.applySettings(savedSettings);

        if (customTrains.length > 0) {
          const map = new Map<string, TrainDefinition>();
          for (const t of BUILTIN_INDIAN_TRAINS) map.set(t.trainNumber, t);
          for (const ct of customTrains) map.set(ct.trainNumber, ct);
          setTrains(Array.from(map.values()));
        }

        if (session?.employeeId) {
          const prof = await getEmployeeProfile(session.employeeId);
          if (prof && mounted) {
            setEmployee(prof);
            const empDuties = await loadOrSeedDuties(prof.employeeId, BUILTIN_INDIAN_TRAINS);
            if (mounted) {
              setDuties(empDuties);
              const onDuty = empDuties.find((d) => d.status === 'ON_DUTY');
              if (onDuty) {
                const savedJourney = await getJourneyState(onDuty.id);
                if (savedJourney && mounted) {
                  setActiveJourney(savedJourney);
                }
              }
            }
          }
        }
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function loadOrSeedDuties(employeeId: string, trainCatalog: TrainDefinition[]): Promise<DutyAssignment[]> {
    const existing = await getDutiesForEmployee(employeeId);
    if (existing.length > 0) return existing;

    const starterTrains = [trainCatalog[0], trainCatalog[2], trainCatalog[10]].filter(Boolean);
    const seeded: DutyAssignment[] = [];
    for (let i = 0; i < starterTrains.length; i++) {
      const duty = createDutyFromTrain(employeeId, starterTrains[i], i);
      await saveDutyAssignment(duty);
      seeded.push(duty);
    }
    return seeded;
  }

  const handleLoginSuccess = async (profile: EmployeeProfile) => {
    setEmployee(profile);
    const empDuties = await loadOrSeedDuties(profile.employeeId, trains);
    setDuties(empDuties);
    const onDuty = empDuties.find((d) => d.status === 'ON_DUTY');
    if (onDuty) {
      const j = await getJourneyState(onDuty.id);
      if (j) setActiveJourney(j);
    }
    setScreen('DASHBOARD');
  };

  const handleLogout = async () => {
    audioEngine.stopAmbience();
    await clearActiveSession();
    setEmployee(null);
    setDuties([]);
    setActiveJourney(null);
    setScreen('MAIN_MENU');
  };

  const handleImportTrains = async (imported: TrainDefinition[]) => {
    await saveCustomTrains(imported);
    setTrains((prev) => {
      const map = new Map<string, TrainDefinition>();
      for (const t of prev) map.set(t.trainNumber, t);
      for (const it of imported) map.set(it.trainNumber, it);
      return Array.from(map.values());
    });
  };

  const handleAssignDutyFromTrain = async (train: TrainDefinition) => {
    if (!employee) {
      setScreen('LOGIN');
      return;
    }
    const newDuty = createDutyFromTrain(employee.employeeId, train);
    await saveDutyAssignment(newDuty);
    setDuties((prev) => [newDuty, ...prev]);
    setScreen('DUTY_ROSTER');
  };

  const handleStartSignOn = (duty: DutyAssignment) => {
    setPendingSignOnDuty(duty);
    setScreen('SIGN_ON');
  };

  const handleConfirmSignOn = async (duty: DutyAssignment) => {
    if (!employee) return;
    if (activeDuty && activeDuty.id !== duty.id) return; // Prevent overlapping duty

    const train = trains.find((t) => t.trainNumber === duty.trainNumber) || trains[0];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const todayDate = new Date().toISOString().slice(0, 10);

    const updatedDuty: DutyAssignment = {
      ...duty,
      status: 'ON_DUTY',
      signOnTime: nowTime,
    };
    await saveDutyAssignment(updatedDuty);
    setDuties((prev) => prev.map((d) => (d.id === updatedDuty.id ? updatedDuty : d)));

    const { passengers, waitlistQueue } = generatePassengersForTrain(train, updatedDuty.coachesAssigned);
    const startClockParts = (train.stops[0]?.departureTime || '08:00').split(':');
    const simTimeMinutes =
      (Number(startClockParts[0]) || 8) * 60 + (Number(startClockParts[1]) || 0);

    const newJourney: JourneySimulationState = {
      dutyId: updatedDuty.id,
      trainNumber: train.trainNumber,
      journeyDate: todayDate,
      currentStopIndex: 0,
      segmentProgress: 0,
      isHaltedAtStation: true,
      haltTimerSeconds: 18,
      speedKmph: 0,
      simTimeMinutes,
      weather: 'Clear',
      activeCoachId: updatedDuty.coachesAssigned[0] || train.coaches[0].coachId,
      tteX: 280,
      tteY: 540,
      tteFacing: 'right',
      passengers,
      waitlistQueue,
      staffMessages: generateInitialStaffMessages(train),
      announcementsLog: [
        `Train ${train.trainNumber} ${train.trainName} ready at ${train.sourceName} (${train.sourceCode}).`,
      ],
      lastSavedAt: new Date().toISOString(),
    };

    await saveJourneyState(newJourney);
    setActiveJourney(newJourney);
    await setActiveSession({
      id: 'active',
      employeeId: employee.employeeId,
      activeDutyId: updatedDuty.id,
      loggedInAt: new Date().toISOString(),
    });

    const updatedEmp: EmployeeProfile = {
      ...employee,
      attendanceHistory: [
        {
          id: `att-${updatedDuty.id}`,
          date: todayDate,
          trainNumber: train.trainNumber,
          trainName: train.trainName,
          reportingStation: updatedDuty.reportingStationCode,
          signOnTime: nowTime,
          status: 'ON_DUTY',
        },
        ...employee.attendanceHistory,
      ],
    };
    await saveEmployeeProfile(updatedEmp);
    setEmployee(updatedEmp);
    setPendingSignOnDuty(null);
    audioEngine.playTrainHorn();
    setScreen('GAMEPLAY');
  };

  const handleUpdateJourney = useCallback((nextJourney: JourneySimulationState) => {
    setActiveJourney(nextJourney);
    saveJourneyState(nextJourney).catch(() => {});
  }, []);

  const handleUpdateDutyMetrics = useCallback(
    (patch: Partial<DutyAssignment>) => {
      setDuties((prev) =>
        prev.map((d) => {
          if (d.status !== 'ON_DUTY') return d;
          const updated = { ...d, ...patch };
          saveDutyAssignment(updated).catch(() => {});
          return updated;
        })
      );
    },
    []
  );

  const handleConfirmSignOff = async (notes: string, vacantReportedCount: number) => {
    if (!employee || !activeDuty) return;
    audioEngine.stopAmbience();
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const rating = Math.min(
      5.0,
      Number((4.2 + activeDuty.passengersChecked * 0.02 + activeDuty.irregularitiesFound * 0.05).toFixed(1))
    );

    const completedDuty: DutyAssignment = {
      ...activeDuty,
      status: 'COMPLETED',
      signOffTime: nowTime,
      vacantBerthsReported: vacantReportedCount,
      dutyRating: rating,
      diaryNotes: notes,
    };
    await saveDutyAssignment(completedDuty);
    await deleteJourneyState(activeDuty.id);

    const xpEarned =
      80 +
      completedDuty.passengersChecked * 6 +
      completedDuty.irregularitiesFound * 15 +
      completedDuty.complaintsResolved * 12;
    const nextXp = employee.experienceXp + xpEarned;
    const tier = getDesignationForXp(nextXp);
    const nextAchievements = new Set(employee.achievements);
    if (completedDuty.passengersChecked >= 5) nextAchievements.add('Diligent Ticket Examiner');
    if (completedDuty.penaltyCollected >= 500) nextAchievements.add('Revenue Protection Shield');
    if (tier.level >= 2) nextAchievements.add(`Promoted to ${tier.designation}`);

    const updatedEmployee: EmployeeProfile = {
      ...employee,
      experienceXp: nextXp,
      level: tier.level,
      designation: tier.designation,
      baseSalarySimulated: tier.basePay,
      runningAllowanceSimulated: employee.runningAllowanceSimulated + 850 + completedDuty.passengersChecked * 20,
      completedDutiesCount: employee.completedDutiesCount + 1,
      totalPassengersChecked: employee.totalPassengersChecked + completedDuty.passengersChecked,
      totalIrregularitiesHandled: employee.totalIrregularitiesHandled + completedDuty.irregularitiesFound,
      totalPenaltiesCollected: employee.totalPenaltiesCollected + completedDuty.penaltyCollected,
      totalVacanciesAllotted: employee.totalVacanciesAllotted + vacantReportedCount,
      averageRating: Number(((employee.averageRating + rating) / 2).toFixed(2)),
      restDaysEarned: employee.restDaysEarned + 1,
      achievements: Array.from(nextAchievements),
      attendanceHistory: employee.attendanceHistory.map((att) =>
        att.id === `att-${completedDuty.id}`
          ? { ...att, signOffTime: nowTime, status: 'PRESENT', hoursWorked: 8.5 }
          : att
      ),
      notifications: [
        {
          id: `notif-off-${Date.now()}`,
          title: `Duty Report Filed: ${completedDuty.trainNumber}`,
          message: `Earned +${xpEarned} XP and simulated running allowance. Checked ${completedDuty.passengersChecked} passengers.`,
          timestamp: new Date().toISOString(),
          read: false,
          category: 'CAREER',
        },
        ...employee.notifications,
      ],
    };

    await saveEmployeeProfile(updatedEmployee);
    await setActiveSession({
      id: 'active',
      employeeId: updatedEmployee.employeeId,
      activeDutyId: null,
      loggedInAt: new Date().toISOString(),
    });

    setEmployee(updatedEmployee);
    setDuties((prev) => prev.map((d) => (d.id === completedDuty.id ? completedDuty : d)));
    setActiveJourney(null);
    setScreen('DASHBOARD');
  };

  // Resolve train & chart for Seat & Booking Management (either live duty or preview of assigned train)
  const seatTabTrain = useMemo(() => {
    const targetNumber =
      activeDuty?.trainNumber ||
      duties.find((d) => d.status === 'ASSIGNED')?.trainNumber ||
      trains[0].trainNumber;
    return trains.find((t) => t.trainNumber === targetNumber) || trains[0];
  }, [activeDuty, duties, trains]);

  const seatTabData = useMemo(() => {
    if (activeDuty && activeJourney) {
      return {
        passengers: activeJourney.passengers,
        waitlistQueue: activeJourney.waitlistQueue,
        journeyDate: activeJourney.journeyDate,
      };
    }
    if (previewChartCache && previewChartCache.trainNumber === seatTabTrain.trainNumber) {
      return {
        passengers: previewChartCache.passengers,
        waitlistQueue: previewChartCache.waitlistQueue,
        journeyDate: new Date().toISOString().slice(0, 10),
      };
    }
    const generated = generatePassengersForTrain(seatTabTrain, []);
    return {
      passengers: generated.passengers,
      waitlistQueue: generated.waitlistQueue,
      journeyDate: new Date().toISOString().slice(0, 10),
    };
  }, [activeDuty, activeJourney, previewChartCache, seatTabTrain]);

  const handleOpenSeatBooking = (from: AppScreen, coachId?: string) => {
    setReturnFromSeatTab(from);
    setSeatTabCoachId(coachId);
    if (!activeJourney && (!previewChartCache || previewChartCache.trainNumber !== seatTabTrain.trainNumber)) {
      const gen = generatePassengersForTrain(seatTabTrain, []);
      setPreviewChartCache({
        trainNumber: seatTabTrain.trainNumber,
        passengers: gen.passengers,
        waitlistQueue: gen.waitlistQueue,
      });
    }
    setScreen('SEAT_BOOKING');
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center font-mono text-sm">
        Initializing Indian Railways TTE Crew Terminal...
      </div>
    );
  }

  if (exitedStandby) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center space-y-5">
        <h1 className="font-display text-2xl font-bold">TTE Terminal Session Ended</h1>
        <p className="text-sm text-slate-400 max-w-md">
          All employee records, active duty logs, and settings remain safely persisted in IndexedDB.
        </p>
        <button
          onClick={() => {
            setExitedStandby(false);
            setScreen('MAIN_MENU');
          }}
          className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold rounded-lg cursor-pointer"
        >
          Reopen TTE Simulator
        </button>
      </div>
    );
  }

  if (screen === 'MAIN_MENU') {
    return (
      <MainMenu
        employee={employee}
        activeDuty={activeDuty}
        onNavigate={(target) => {
          if (target === 'SEAT_BOOKING') handleOpenSeatBooking('MAIN_MENU');
          else setScreen(target);
        }}
        onNewGame={() => {
          if (employee) setScreen('DUTY_ROSTER');
          else setScreen('LOGIN');
        }}
        onContinueGame={() => {
          if (!employee) setScreen('LOGIN');
          else if (activeDuty && activeJourney) setScreen('GAMEPLAY');
          else setScreen('DASHBOARD');
        }}
        onExitSession={() => setExitedStandby(true)}
      />
    );
  }

  if (screen === 'LOGIN') {
    return <LoginScreen onSuccess={handleLoginSuccess} onBack={() => setScreen('MAIN_MENU')} />;
  }

  if (screen === 'TRAIN_DATABASE') {
    return (
      <TrainDatabaseView
        trains={trains}
        onImportTrains={handleImportTrains}
        onAssignDuty={handleAssignDutyFromTrain}
        onBack={() => setScreen(employee ? 'DASHBOARD' : 'MAIN_MENU')}
      />
    );
  }

  if (screen === 'SETTINGS') {
    return (
      <SettingsView
        settings={settings}
        onSaveSettings={async (next) => {
          setSettings(next);
          audioEngine.applySettings(next);
          await saveSettings(next);
        }}
        onBack={() => setScreen(employee ? 'DASHBOARD' : 'MAIN_MENU')}
      />
    );
  }

  if (screen === 'HELP') {
    return <HelpManualView onBack={() => setScreen(employee ? 'DASHBOARD' : 'MAIN_MENU')} />;
  }

  if (screen === 'SEAT_BOOKING') {
    return (
      <SeatBookingTab
        train={seatTabTrain}
        journeyDate={seatTabData.journeyDate}
        passengers={seatTabData.passengers}
        waitlistQueue={seatTabData.waitlistQueue}
        initialCoachId={seatTabCoachId}
        isOnDuty={Boolean(activeDuty && activeJourney)}
        onUpdatePassengers={(nextPax, nextWl) => {
          if (activeJourney) {
            handleUpdateJourney({
              ...activeJourney,
              passengers: nextPax,
              waitlistQueue: nextWl,
            });
          } else {
            setPreviewChartCache({
              trainNumber: seatTabTrain.trainNumber,
              passengers: nextPax,
              waitlistQueue: nextWl,
            });
          }
        }}
        onBack={() => setScreen(returnFromSeatTab)}
        onJumpToCoach={(cid) => {
          if (activeJourney) {
            handleUpdateJourney({ ...activeJourney, activeCoachId: cid, tteX: 250 });
            setScreen('GAMEPLAY');
          }
        }}
      />
    );
  }

  // Protected Crew Views require authenticated employee
  if (!employee) {
    return <LoginScreen onSuccess={handleLoginSuccess} onBack={() => setScreen('MAIN_MENU')} />;
  }

  if (screen === 'DASHBOARD' || screen === 'CAREER') {
    return (
      <EmployeeDashboard
        key={screen}
        employee={employee}
        duties={duties}
        activeDuty={activeDuty}
        initialTab={screen === 'CAREER' ? 'CAREER' : 'OVERVIEW'}
        onNavigate={(target) => {
          if (target === 'SEAT_BOOKING') handleOpenSeatBooking('DASHBOARD');
          else setScreen(target);
        }}
        onStartSignOn={handleStartSignOn}
        onContinueActiveDuty={() => setScreen('GAMEPLAY')}
        onStartSignOff={() => setScreen('SIGN_OFF')}
        onApplyLeave={async (leave: LeaveRecord) => {
          const nextEmp: EmployeeProfile = {
            ...employee,
            casualLeaveBalance:
              leave.type === 'CL'
                ? Math.max(0, employee.casualLeaveBalance - leave.days)
                : employee.casualLeaveBalance,
            earnedLeaveBalance:
              leave.type === 'LAP'
                ? Math.max(0, employee.earnedLeaveBalance - leave.days)
                : employee.earnedLeaveBalance,
            leaveHistory: [leave, ...employee.leaveHistory],
          };
          await saveEmployeeProfile(nextEmp);
          setEmployee(nextEmp);
        }}
        onMarkNotificationsRead={async () => {
          const nextEmp: EmployeeProfile = {
            ...employee,
            notifications: employee.notifications.map((n) => ({ ...n, read: true })),
          };
          await saveEmployeeProfile(nextEmp);
          setEmployee(nextEmp);
        }}
        onLogout={handleLogout}
      />
    );
  }

  if (screen === 'DUTY_ROSTER') {
    return (
      <DutyRosterView
        duties={duties}
        trains={trains}
        activeDuty={activeDuty}
        onStartSignOn={handleStartSignOn}
        onCreateDutyFromTrain={handleAssignDutyFromTrain}
        onBack={() => setScreen('DASHBOARD')}
      />
    );
  }

  if (screen === 'PROFILE') {
    return (
      <EmployeeProfileView
        employee={employee}
        onProfileUpdated={setEmployee}
        onLogout={handleLogout}
        onBack={() => setScreen('DASHBOARD')}
      />
    );
  }

  if (screen === 'SIGN_ON' && pendingSignOnDuty) {
    return (
      <DutySignOnView
        employee={employee}
        duty={pendingSignOnDuty}
        hasActiveDutyOverlap={Boolean(activeDuty && activeDuty.id !== pendingSignOnDuty.id)}
        onConfirmSignOn={handleConfirmSignOn}
        onCancel={() => setScreen('DASHBOARD')}
      />
    );
  }

  if (screen === 'SIGN_OFF' && activeDuty && activeJourney) {
    const activeTrain = trains.find((t) => t.trainNumber === activeDuty.trainNumber) || trains[0];
    return (
      <DutySignOffView
        employee={employee}
        duty={activeDuty}
        journey={activeJourney}
        totalStops={activeTrain.stops.length}
        onConfirmSignOff={handleConfirmSignOff}
        onCancel={() => setScreen('GAMEPLAY')}
      />
    );
  }

  if (screen === 'GAMEPLAY' && activeDuty && activeJourney) {
    const activeTrain = trains.find((t) => t.trainNumber === activeDuty.trainNumber) || trains[0];
    return (
      <GameplayView
        train={activeTrain}
        duty={activeDuty}
        journey={activeJourney}
        settings={settings}
        onUpdateJourney={handleUpdateJourney}
        onUpdateDutyMetrics={handleUpdateDutyMetrics}
        onOpenSeatBooking={(cid) => handleOpenSeatBooking('GAMEPLAY', cid)}
        onOpenSignOff={() => setScreen('SIGN_OFF')}
        onExitToDashboard={() => setScreen('DASHBOARD')}
      />
    );
  }

  return (
    <EmployeeDashboard
      employee={employee}
      duties={duties}
      activeDuty={activeDuty}
      onNavigate={(target) => {
        if (target === 'SEAT_BOOKING') handleOpenSeatBooking('DASHBOARD');
        else setScreen(target);
      }}
      onStartSignOn={handleStartSignOn}
      onContinueActiveDuty={() => setScreen('GAMEPLAY')}
      onStartSignOff={() => setScreen('SIGN_OFF')}
      onApplyLeave={() => {}}
      onMarkNotificationsRead={() => {}}
      onLogout={handleLogout}
    />
  );
}
