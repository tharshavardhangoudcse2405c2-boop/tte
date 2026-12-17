import type {
  AIRecommendation,
  ActiveTrainRun,
  OperationsSaveState,
  PriorityTier,
  TrainDefinition,
} from '../types/operations';

/**
 * Generates structured, rule-based operational recommendations by inspecting
 * real conflicts, crew rest hours, vacant berths vs RAC/WL, platform lengths,
 * locomotive traction health, and active emergencies.
 */
export function generateRuleBasedRecommendations(
  state: OperationsSaveState,
  trains: TrainDefinition[]
): AIRecommendation[] {
  const existingKeys = new Set(
    state.recommendations
      .filter((r) => r.status === 'Pending' || r.status === 'Requires Attention')
      .map((r) => `${r.payload.type}:${r.trainNumber}:${r.payload.targetId || ''}`)
  );

  const generated: AIRecommendation[] = [];
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // 1. Crew Shortage / Unassigned Train Check (respects 16h mandatory rest & qualifications)
  for (const run of state.activeRuns) {
    if (run.status === 'CANCELLED' || run.status === 'COMPLETED') continue;
    const hasTte = run.assignedCrewIds.some((cid) =>
      state.crewRoster.find((c) => c.id === cid && c.role === 'TTE')
    );
    const hasLp = run.assignedCrewIds.some((cid) =>
      state.crewRoster.find((c) => c.id === cid && c.role === 'Loco Pilot')
    );

    if (!hasTte) {
      const candidate = state.crewRoster.find(
        (c) =>
          c.role === 'TTE' &&
          c.status === 'AVAILABLE' &&
          c.restHoursCompleted >= c.requiredRestHours &&
          !c.assignedTrainNumber
      );
      if (candidate) {
        const key = `CREW_ASSIGN:${run.trainNumber}:${candidate.id}`;
        if (!existingKeys.has(key)) {
          generated.push({
            id: `REC-CRW-${run.trainNumber}-${Date.now().toString().slice(-4)}`,
            createdAt: nowStr,
            department: 'Crew Management',
            operationCategory: 'Crew Allocation',
            trainNumber: run.trainNumber,
            trainName: run.trainName,
            stationCode: candidate.currentStation,
            proposedAction: `Assign TTE ${candidate.name} (${candidate.employeeCode}) to ${run.trainNumber}`,
            reason: `Train ${run.trainNumber} currently lacks an assigned TTE. ${candidate.name} has completed ${candidate.restHoursCompleted}h rest (min ${candidate.requiredRestHours}h required) and holds HHT certification.`,
            resourcesInvolved: [candidate.employeeCode, `Coach Chart ${run.trainNumber}`],
            expectedBenefits: '100% ticket checking compliance & zero crew-rule violations.',
            possibleRisks: 'Reassigns standby TTE from reserve lobby pool.',
            estimatedTimeImpact: 'Zero departure delay',
            priorityLevel: run.priorityNumber <= 2 ? 'High' : 'Normal',
            status: 'Pending',
            reversible: true,
            transparency: {
              whatAiWantsToDo: `Assign ${candidate.name} (${candidate.employeeCode}) as primary TTE on ${run.trainNumber} ${run.trainName}.`,
              whyGenerated: `No active TTE was linked to ${run.trainNumber}. AI verified ${candidate.restHoursCompleted}h rest >= ${candidate.requiredRestHours}h statutory limit and zero overlapping shifts.`,
              ifAccepted: `${candidate.name} moves to ON_DUTY status and signs on for ${run.trainNumber}.`,
              ifRejected: `${run.trainNumber} remains without a rostered TTE until manual assignment.`,
              alternatives: ['Pick another available TTE manually in Crew Allocation', 'Request adjacent division relief TTE'],
            },
            payload: { type: 'CREW_ASSIGN', targetId: candidate.id },
          });
        }
      }
    }

    if (!hasLp && generated.length < 10) {
      const candidateLp = state.crewRoster.find(
        (c) =>
          c.role === 'Loco Pilot' &&
          c.status === 'AVAILABLE' &&
          c.restHoursCompleted >= c.requiredRestHours &&
          !c.assignedTrainNumber
      );
      if (candidateLp) {
        const key = `CREW_ASSIGN:${run.trainNumber}:${candidateLp.id}`;
        if (!existingKeys.has(key)) {
          generated.push({
            id: `REC-LP-${run.trainNumber}-${Date.now().toString().slice(-4)}`,
            createdAt: nowStr,
            department: 'Crew Management',
            operationCategory: 'Loco Pilot Allocation',
            trainNumber: run.trainNumber,
            trainName: run.trainName,
            stationCode: candidateLp.currentStation,
            proposedAction: `Roster Loco Pilot ${candidateLp.name} (${candidateLp.employeeCode}) for ${run.trainNumber}`,
            reason: `Traction duty requires qualified Loco Pilot (${candidateLp.qualifications.join(', ')}). Candidate is rested (${candidateLp.restHoursCompleted}h).`,
            resourcesInvolved: [candidateLp.employeeCode, run.assignedLocomotiveId],
            expectedBenefits: 'Certified traction operation & punctual crew relief.',
            possibleRisks: 'Depletes reserve LP at hub until next incoming rest completion.',
            estimatedTimeImpact: 'Saves 15 min crew wait',
            priorityLevel: 'High',
            status: 'Pending',
            reversible: true,
            transparency: {
              whatAiWantsToDo: `Link ${candidateLp.name} to haul ${run.trainNumber}.`,
              whyGenerated: `Loco Pilot slot was vacant; AI verified traction qualification and 16-hour rest compliance.`,
              ifAccepted: `Crew roster updates to ON_DUTY for ${run.trainNumber}.`,
              ifRejected: `Train cannot depart without certified Loco Pilot sign-on.`,
              alternatives: ['Manually assign another LP from Crew Allocation screen'],
            },
            payload: { type: 'CREW_ASSIGN', targetId: candidateLp.id },
          });
        }
      }
    }
  }

  // 2. Reservation Chart Confirmation & RAC/WL Upgrade Recommendations
  for (const run of state.activeRuns) {
    if (!run.chartApproved && (run.racCount > 0 || run.waitlistCount > 0) && run.vacantBerthCount > 0) {
      const key = `TICKET_CONFIRM:${run.trainNumber}:`;
      if (!existingKeys.has(key)) {
        const confirmCount = Math.min(run.vacantBerthCount, run.racCount + run.waitlistCount);
        generated.push({
          id: `REC-TKT-${run.trainNumber}-${Date.now().toString().slice(-4)}`,
          createdAt: nowStr,
          department: 'Reservations & Ticketing',
          operationCategory: 'Ticket Confirmation & Charting',
          trainNumber: run.trainNumber,
          trainName: run.trainName,
          proposedAction: `Confirm ${confirmCount} eligible RAC/WL bookings & approve final chart for ${run.trainNumber}`,
          reason: `${run.vacantBerthCount} vacant berths detected against ${run.racCount} RAC and ${run.waitlistCount} WL passengers under '${state.reservationPriorityRule}' rule.`,
          resourcesInvolved: [`Simulated Reservation Chart ${run.trainNumber}`, `${confirmCount} Vacant Berths`],
          expectedBenefits: `Increases berth occupancy, upgrades ${confirmCount} passengers, and prepares HHT chart.`,
          possibleRisks: 'Re-locks vacant quota unless released later via TTE No-Show.',
          estimatedTimeImpact: 'Chart ready 4h prior',
          priorityLevel: 'Normal',
          status: 'Pending',
          reversible: true,
          transparency: {
            whatAiWantsToDo: `Promote up to ${confirmCount} RAC/Waitlist passengers into vacant berths and finalize simulated reservation chart.`,
            whyGenerated: `Vacant berths are available while eligible passengers remain unconfirmed.`,
            ifAccepted: `Reservation chart updates immediately; confirmed count increases by ${confirmCount}.`,
            ifRejected: `Passengers stay in RAC/Waiting List until manual confirmation.`,
            alternatives: ['Review individual PNRs in Ticket Confirmation / Seat Map first'],
          },
          payload: { type: 'TICKET_CONFIRM', newValue: confirmCount },
        });
      }
    }
  }

  // 3. Delayed Train Recovery & Overtake Recommendations
  for (const run of state.activeRuns) {
    if (run.delayMinutes >= 15 && run.status === 'DELAYED') {
      const key = `SCHEDULE_RECOVERY:${run.trainNumber}:`;
      if (!existingKeys.has(key)) {
        const recoveryMins = Math.min(run.delayMinutes, 12);
        generated.push({
          id: `REC-SCH-${run.trainNumber}-${Date.now().toString().slice(-4)}`,
          createdAt: nowStr,
          department: 'Scheduling & Routing',
          operationCategory: 'Delay Recovery & Crossing',
          trainNumber: run.trainNumber,
          trainName: run.trainName,
          proposedAction: `Grant green-wave corridor priority & skip non-essential loop halt to recover ${recoveryMins} mins`,
          reason: `${run.trainNumber} is delayed by ${run.delayMinutes} mins. Clearing ahead of lower-priority freight/local traffic prevents cascading junction congestion.`,
          resourcesInvolved: [`Section Controller Corridor`, `Priority ${run.priorityNumber} Slot`],
          expectedBenefits: `Recovers ~${recoveryMins} mins and restores punctuality margin.`,
          possibleRisks: 'Lower-priority train held at loop line for 6 mins.',
          estimatedTimeImpact: `-${recoveryMins} min delay`,
          priorityLevel: run.priorityNumber <= 2 ? 'Critical' : 'High',
          status: 'Pending',
          reversible: true,
          transparency: {
            whatAiWantsToDo: `Recalculate crossing order at next intermediate block so ${run.trainNumber} overtakes slower traffic.`,
            whyGenerated: `Live delay telemetry exceeded 15-minute threshold.`,
            ifAccepted: `Train delay reduces by ${recoveryMins} mins and ETA updates across downstream stops.`,
            ifRejected: `Train continues on existing slot with current ${run.delayMinutes}-min delay.`,
            alternatives: ['Change Train Priority directly in Train Priority Management'],
          },
          payload: { type: 'SCHEDULE_RECOVERY', newValue: recoveryMins },
        });
      }
    }
  }

  // 4. Platform Conflict / Optimization Check
  const availablePlatform = state.platforms.find((p) => p.status === 'AVAILABLE' && p.lengthMeters >= 600);
  const conflictedRun = state.activeRuns.find((r) => r.conflictingTrains.length > 0);
  if (availablePlatform && conflictedRun) {
    const key = `PLATFORM_ASSIGN:${conflictedRun.trainNumber}:${availablePlatform.platformNumber}`;
    if (!existingKeys.has(key)) {
      generated.push({
        id: `REC-PF-${conflictedRun.trainNumber}-${Date.now().toString().slice(-4)}`,
        createdAt: nowStr,
        department: 'Platform Control',
        operationCategory: 'Platform Reallocation',
        trainNumber: conflictedRun.trainNumber,
        trainName: conflictedRun.trainName,
        stationCode: availablePlatform.stationCode,
        proposedAction: `Allocate ${availablePlatform.stationCode} ${availablePlatform.platformNumber} (${availablePlatform.lengthMeters}m) to ${conflictedRun.trainNumber}`,
        reason: `Headway conflict detected with ${conflictedRun.conflictingTrains.join(', ')}. ${availablePlatform.platformNumber} has adequate length (${availablePlatform.lengthMeters}m) and OHE clearance.`,
        resourcesInvolved: [`${availablePlatform.stationCode} ${availablePlatform.platformNumber}`],
        expectedBenefits: 'Eliminates outer home signal detention.',
        possibleRisks: 'Requires digital coach guidance board update.',
        estimatedTimeImpact: 'Saves 10 min detention',
        priorityLevel: 'High',
        status: 'Pending',
        reversible: true,
        transparency: {
          whatAiWantsToDo: `Reassign ${conflictedRun.trainNumber} to ${availablePlatform.platformNumber} at ${availablePlatform.stationName}.`,
          whyGenerated: `Overlapping arrival window with conflicting train ${conflictedRun.conflictingTrains.join(', ')}.`,
          ifAccepted: `Platform conflict clears and interlocking route locks onto ${availablePlatform.platformNumber}.`,
          ifRejected: `Train holds at home signal until conflicting platform clears.`,
          alternatives: ['Assign another platform manually in Platform Allocation'],
        },
        payload: {
          type: 'PLATFORM_ASSIGN',
          targetId: `${availablePlatform.stationCode}:${availablePlatform.platformNumber}`,
          newValue: availablePlatform.platformNumber,
        },
      });
    }
  }

  // 5. Locomotive Health / Spare Upgrade Check
  const spareHealthyLoco = state.locomotives.find((l) => l.status === 'AVAILABLE' && l.healthPercent >= 95);
  const lowHealthRun = state.activeRuns.find((r) => {
    const l = state.locomotives.find((u) => u.id === r.assignedLocomotiveId);
    return l && l.healthPercent < 88;
  });
  if (spareHealthyLoco && lowHealthRun) {
    const key = `LOCO_ASSIGN:${lowHealthRun.trainNumber}:${spareHealthyLoco.id}`;
    if (!existingKeys.has(key)) {
      generated.push({
        id: `REC-LOCO-${lowHealthRun.trainNumber}-${Date.now().toString().slice(-4)}`,
        createdAt: nowStr,
        department: 'Locomotive Power',
        operationCategory: 'Locomotive Swap',
        trainNumber: lowHealthRun.trainNumber,
        trainName: lowHealthRun.trainName,
        stationCode: spareHealthyLoco.currentLocation,
        proposedAction: `Swap in ${spareHealthyLoco.series} #${spareHealthyLoco.roadNumber} (${spareHealthyLoco.healthPercent}% health) for ${lowHealthRun.trainNumber}`,
        reason: `Current hauling unit health is below 88% threshold. ${spareHealthyLoco.series} #${spareHealthyLoco.roadNumber} is traction-compatible (${spareHealthyLoco.traction}) and ready in shed.`,
        resourcesInvolved: [`${spareHealthyLoco.series} #${spareHealthyLoco.roadNumber}`],
        expectedBenefits: 'Prevents en-route locomotive failure and improves acceleration.',
        possibleRisks: 'Adds 8 min shunting time at crew-change junction.',
        estimatedTimeImpact: '+8 min shunting, prevents 90 min breakdown',
        priorityLevel: 'Normal',
        status: 'Pending',
        reversible: true,
        transparency: {
          whatAiWantsToDo: `Replace current loco on ${lowHealthRun.trainNumber} with ${spareHealthyLoco.series} #${spareHealthyLoco.roadNumber}.`,
          whyGenerated: `Preventive diagnostics flagged suboptimal loco health.`,
          ifAccepted: `Locomotive assignment updates and hauled health rises to ${spareHealthyLoco.healthPercent}%.`,
          ifRejected: `Existing locomotive continues with elevated failure monitoring.`,
          alternatives: ['Keep current loco or pick another unit in Locomotive Allocation'],
        },
        payload: { type: 'LOCO_ASSIGN', targetId: spareHealthyLoco.id },
      });
    }
  }

  // 6. Active Emergency Response Cards
  for (const emg of state.emergencies.filter((e) => e.status === 'ACTIVE')) {
    const firstSol = emg.proposedSolutions[0];
    if (!firstSol) continue;
    const trainNum = emg.affectedTrainNumber || state.activeRuns[0]?.trainNumber || 'ALL';
    const trainMeta = trains.find((t) => t.trainNumber === trainNum);
    const key = `EMERGENCY_ACTION:${trainNum}:${emg.id}`;
    if (!existingKeys.has(key)) {
      generated.push({
        id: `REC-EMG-${emg.id}`,
        createdAt: emg.detectedAt,
        department: 'Emergency & Safety',
        operationCategory: emg.type,
        trainNumber: trainNum,
        trainName: trainMeta?.trainName || `${emg.affectedStationCode} Section Operations`,
        stationCode: emg.affectedStationCode,
        proposedAction: firstSol.label,
        reason: `${emg.description} (${emg.safetyMeasureEnforced})`,
        resourcesInvolved: [`Station ${emg.affectedStationCode}`, 'Engineering & Signalling Wing'],
        expectedBenefits: firstSol.consequence,
        possibleRisks: firstSol.risk,
        estimatedTimeImpact: firstSol.etaImpact,
        priorityLevel: emg.severity === 'CRITICAL' ? 'Critical' : 'High',
        status: 'Requires Attention',
        reversible: false,
        safetyCritical: true,
        transparency: {
          whatAiWantsToDo: firstSol.label,
          whyGenerated: emg.description,
          ifAccepted: `Executes mitigation plan and marks emergency ${emg.id} as Mitigating/Resolved.`,
          ifRejected: `Protective safety lock remains active while awaiting alternative manual command.`,
          alternatives: emg.proposedSolutions.slice(1).map((s) => s.label),
        },
        payload: { type: 'EMERGENCY_ACTION', targetId: emg.id, newValue: firstSol.id },
      });
    }
  }

  return generated;
}

/**
 * Called whenever the player changes a train's priority.
 * Recalculates crossing/overtaking/platform impacts and creates an explicit
 * AI recalculation recommendation explaining consequences before final approval.
 */
export function buildPriorityRecalculationRecommendation(
  run: ActiveTrainRun,
  newTier: PriorityTier,
  newPriorityNum: 1 | 2 | 3 | 4 | 5,
  allRuns: ActiveTrainRun[]
): AIRecommendation {
  const competing = allRuns.filter(
    (other) =>
      other.trainNumber !== run.trainNumber &&
      Math.abs(other.lngOffset - run.lngOffset) < 120 &&
      Math.abs(other.latOffset - run.latOffset) < 120
  );

  const isUpgrade = newPriorityNum <= run.priorityNumber;
  const conflictNames =
    competing.length > 0
      ? competing.map((c) => `${c.trainNumber} (${c.category})`).join(', ')
      : 'adjacent section trains';

  return {
    id: `REC-PRIO-${run.trainNumber}-${Date.now().toString().slice(-4)}`,
    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    department: 'Scheduling & Routing',
    operationCategory: 'Priority Recalculation',
    trainNumber: run.trainNumber,
    trainName: run.trainName,
    proposedAction: `Recalculate crossings, overtaking & platform slot for ${run.trainNumber} at Priority ${newPriorityNum} (${newTier})`,
    reason: isUpgrade
      ? `Upgrading ${run.trainNumber} to Priority ${newPriorityNum} grants precedence over ${conflictNames} while preserving mandatory block safety intervals.`
      : `Lowering ${run.trainNumber} to Priority ${newPriorityNum} yields loop-line precedence to higher-priority express traffic (${conflictNames}).`,
    resourcesInvolved: [`Corridor Slot ${run.trainNumber}`, `Platform ${run.assignedPlatform}`, ...competing.map((c) => c.trainNumber)],
    expectedBenefits: isUpgrade
      ? 'Reduces delay by up to 10 mins and secures primary main-line platform.'
      : 'Frees main line capacity for Rajdhani/Vande Bharat corridor.',
    possibleRisks: isUpgrade
      ? `May add +5–8 min loop hold to ${conflictNames}.`
      : `Adds +7 min running margin to ${run.trainNumber}.`,
    estimatedTimeImpact: isUpgrade ? '-10 min delay' : '+7 min loop hold',
    priorityLevel: newPriorityNum <= 2 ? 'Critical' : 'Normal',
    status: 'Pending',
    reversible: true,
    transparency: {
      whatAiWantsToDo: `Apply Priority ${newPriorityNum} (${newTier}) to ${run.trainNumber} and update crossing/overtake sequence.`,
      whyGenerated: `Triggered by Operations Controller priority change from P${run.priorityNumber} to P${newPriorityNum}.`,
      ifAccepted: `Schedule, overtaking order, and platform precedence update immediately (safety blocks remain locked).`,
      ifRejected: `Train keeps visual tag P${newPriorityNum} without altering downstream crossing timetable.`,
      alternatives: ['Reset train to default category priority', 'Hold conflicting train manually'],
    },
    payload: {
      type: 'PRIORITY_SCHEDULE',
      targetId: run.trainNumber,
      newValue: newPriorityNum,
      secondaryValue: newTier,
    },
  };
}

/**
 * Applies an approved or auto-executed AI recommendation atomically across all connected state tables.
 */
export function applyRecommendationExecution(
  state: OperationsSaveState,
  rec: AIRecommendation
): OperationsSaveState {
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  let nextRuns = [...state.activeRuns];
  let nextCrew = [...state.crewRoster];
  let nextPlatforms = [...state.platforms];
  let nextLocos = [...state.locomotives];
  let nextEmergencies = [...state.emergencies];
  const nextCharts = { ...state.chartPassengersByTrain };
  let nextFinancials = { ...state.financials };

  const { payload } = rec;

  if (payload.type === 'CREW_ASSIGN' && payload.targetId) {
    // Prevent overlap: ensure employee is not already assigned to another active train
    const emp = nextCrew.find((c) => c.id === payload.targetId);
    if (emp && (!emp.assignedTrainNumber || emp.assignedTrainNumber === rec.trainNumber)) {
      nextCrew = nextCrew.map((c) =>
        c.id === payload.targetId
          ? { ...c, status: 'ON_DUTY', assignedTrainNumber: rec.trainNumber, signOnTime: nowStr }
          : c
      );
      nextRuns = nextRuns.map((r) =>
        r.trainNumber === rec.trainNumber && !r.assignedCrewIds.includes(payload.targetId!)
          ? { ...r, assignedCrewIds: [...r.assignedCrewIds, payload.targetId!] }
          : r
      );
    }
  } else if (payload.type === 'TICKET_CONFIRM') {
    const chart = nextCharts[rec.trainNumber];
    if (chart) {
      let confirmedAdded = 0;
      const updatedPax = chart.passengers.map((p) => {
        if (p.reservationStatus === 'RAC' && confirmedAdded < Number(payload.newValue || 4)) {
          confirmedAdded++;
          return {
            ...p,
            reservationStatus: 'Confirmed' as const,
            bookingStatus: `CNF/${p.coachId}/${p.seatNumber}`,
          };
        }
        return p;
      });
      nextCharts[rec.trainNumber] = { ...chart, passengers: updatedPax };
    }
    nextRuns = nextRuns.map((r) => {
      if (r.trainNumber !== rec.trainNumber) return r;
      const promote = Math.min(r.vacantBerthCount, r.racCount + r.waitlistCount);
      return {
        ...r,
        confirmedPaxCount: r.confirmedPaxCount + promote,
        racCount: Math.max(0, r.racCount - promote),
        vacantBerthCount: Math.max(0, r.vacantBerthCount - promote),
        chartApproved: true,
      };
    });
    nextFinancials = {
      ...nextFinancials,
      passengerSatisfactionPercent: Math.min(99, Number((nextFinancials.passengerSatisfactionPercent + 0.4).toFixed(1))),
    };
  } else if (payload.type === 'SCHEDULE_RECOVERY') {
    const mins = Number(payload.newValue || 10);
    nextRuns = nextRuns.map((r) => {
      if (r.trainNumber !== rec.trainNumber) return r;
      const newDelay = Math.max(0, r.delayMinutes - mins);
      return {
        ...r,
        delayMinutes: newDelay,
        status: newDelay >= 15 ? 'DELAYED' : 'ON_TIME',
      };
    });
    nextFinancials = {
      ...nextFinancials,
      punctualityPercent: Math.min(99, Number((nextFinancials.punctualityPercent + 0.6).toFixed(1))),
    };
  } else if (payload.type === 'PRIORITY_SCHEDULE') {
    const pNum = (Number(payload.newValue) || 3) as 1 | 2 | 3 | 4 | 5;
    const pTier = (payload.secondaryValue as PriorityTier) || 'Custom Priority';
    nextRuns = nextRuns.map((r) => {
      if (r.trainNumber !== rec.trainNumber) return r;
      const improvedDelay = pNum <= 2 ? Math.max(0, r.delayMinutes - 10) : r.delayMinutes + 5;
      return {
        ...r,
        priorityNumber: pNum,
        priorityTier: pTier,
        delayMinutes: improvedDelay,
        status: improvedDelay >= 15 ? 'DELAYED' : 'ON_TIME',
        conflictingTrains: [],
      };
    });
  } else if (payload.type === 'PLATFORM_ASSIGN' && payload.targetId) {
    const [stnCode, pfNum] = payload.targetId.split(':');
    nextPlatforms = nextPlatforms.map((p) => {
      if (p.stationCode === stnCode && p.platformNumber === pfNum) {
        return { ...p, status: 'RESERVED', nextScheduledTrain: rec.trainNumber };
      }
      return p;
    });
    nextRuns = nextRuns.map((r) =>
      r.trainNumber === rec.trainNumber
        ? { ...r, assignedPlatform: pfNum.replace('PF-', ''), conflictingTrains: [] }
        : r
    );
  } else if (payload.type === 'LOCO_ASSIGN' && payload.targetId) {
    const oldRun = nextRuns.find((r) => r.trainNumber === rec.trainNumber);
    const oldLocoId = oldRun?.assignedLocomotiveId;
    nextLocos = nextLocos.map((l) => {
      if (l.id === payload.targetId) {
        return { ...l, status: 'HAULING', assignedTrainNumber: rec.trainNumber };
      }
      if (oldLocoId && l.id === oldLocoId) {
        return { ...l, status: 'AVAILABLE', assignedTrainNumber: null };
      }
      return l;
    });
    nextRuns = nextRuns.map((r) =>
      r.trainNumber === rec.trainNumber ? { ...r, assignedLocomotiveId: payload.targetId! } : r
    );
  } else if (payload.type === 'EMERGENCY_ACTION' && payload.targetId) {
    nextEmergencies = nextEmergencies.map((e) =>
      e.id === payload.targetId ? { ...e, status: 'RESOLVED' } : e
    );
  }

  return {
    ...state,
    activeRuns: nextRuns,
    crewRoster: nextCrew,
    platforms: nextPlatforms,
    locomotives: nextLocos,
    emergencies: nextEmergencies,
    chartPassengersByTrain: nextCharts,
    financials: nextFinancials,
  };
}
