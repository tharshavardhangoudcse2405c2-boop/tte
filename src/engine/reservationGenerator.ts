import type {
  BerthType,
  CoachSpec,
  PassengerRecord,
  PassengerScenario,
  ReservationStatus,
  StaffMessage,
  TrainDefinition,
} from '../types/railway';

const FIRST_NAMES_M = [
  'Aarav', 'Vikram', 'Rohan', 'Suresh', 'Mahesh', 'Karthik', 'Pranav', 'Siddharth',
  'Harish', 'Nikhil', 'Deepak', 'Arjun', 'Ramesh', 'Vivek', 'Sanjay', 'Manoj',
  'Tarun', 'Kunal', 'Ashok', 'Rajesh', 'Gaurav', 'Devendra', 'Pankaj', 'Yash',
];

const FIRST_NAMES_F = [
  'Ananya', 'Priya', 'Kavita', 'Sunita', 'Meera', 'Pooja', 'Neha', 'Divya',
  'Lakshmi', 'Shruti', 'Ritu', 'Suman', 'Rekha', 'Nandini', 'Swati', 'Asha',
  'Bhavna', 'Pallavi', 'Kiran', 'Geeta', 'Sneha', 'Jyoti',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Nair', 'Iyer', 'Kulkarni', 'Deshmukh', 'Singh',
  'Chatterjee', 'Banerjee', 'Gupta', 'Mehta', 'Reddy', 'Rao', 'Tiwari', 'Mishra',
  'Joshi', 'Chopra', 'Malhotra', 'Yadav', 'Das', 'Bose', 'Pillai', 'Bhatia',
];

const SKIN_TONES = ['#D8A47F', '#C68B59', '#A86E43', '#8D5524', '#E2B492'];
const GARMENT_COLORS = [
  '#1D4ED8', '#0F766E', '#B45309', '#7C2D12', '#4338CA',
  '#9D174D', '#374151', '#047857', '#9A3412', '#1E3A8A',
];

function seededPick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

export function getBerthTypeForSeat(coachClass: CoachSpec['coachClass'], seatNumber: number): BerthType {
  if (coachClass === 'CC' || coachClass === 'EC') {
    const mod = ((seatNumber - 1) % 5) + 1;
    if (mod === 1 || mod === 5) return 'WS';
    if (mod === 2 && coachClass === 'CC') return 'MS';
    return 'AS';
  }
  if (coachClass === '2A') {
    const mod = ((seatNumber - 1) % 6) + 1;
    if (mod === 1 || mod === 3) return 'LB';
    if (mod === 2 || mod === 4) return 'UB';
    if (mod === 5) return 'SL';
    return 'SU';
  }
  if (coachClass === '1A') {
    return seatNumber % 2 === 1 ? 'LB' : 'UB';
  }
  if (coachClass === 'GS' || coachClass === '2S') {
    return 'GEN';
  }
  // SL, 3A, 3E standard 8-berth bay
  const mod = ((seatNumber - 1) % 8) + 1;
  if (mod === 1 || mod === 4) return 'LB';
  if (mod === 2 || mod === 5) return 'MB';
  if (mod === 3 || mod === 6) return 'UB';
  if (mod === 7) return 'SL';
  return 'SU';
}

function generatePNR(seed: number): string {
  const prefix = 210 + (seed % 680);
  const mid = 1000 + ((seed * 37) % 8999);
  const tail = 100 + ((seed * 73) % 899);
  return `${prefix}${mid}${tail}`;
}

export function generatePassengersForTrain(
  train: TrainDefinition,
  assignedCoaches: string[]
): { passengers: PassengerRecord[]; waitlistQueue: PassengerRecord[] } {
  const passengers: PassengerRecord[] = [];
  const waitlistQueue: PassengerRecord[] = [];
  const stops = train.stops;
  const coachesToPopulate = train.coaches.filter(
    (c) => c.coachClass !== 'PC' && (assignedCoaches.length === 0 || assignedCoaches.includes(c.coachId))
  );

  let globalSeed = Number(train.trainNumber) || 12301;

  for (const coach of coachesToPopulate) {
    const capacity = coach.totalBerths;
    // Populate realistic occupancy (~82% occupied/RAC/issue, ~18% vacant or cancelled)
    const sampleStep = coach.coachClass === 'GS' ? 4 : 3;
    for (let seat = 1; seat <= capacity; seat++) {
      globalSeed += 17;
      const roll = (globalSeed * 31) % 100;

      // Keep ~16% berths Vacant or Cancelled so TTE has real vacant berth / RAC allotment work
      if (roll < 11) {
        continue; // Vacant berth
      }
      if (roll < 15) {
        // Cancelled ticket record
        const isFemale = (globalSeed % 2) === 0;
        const name = `${seededPick(isFemale ? FIRST_NAMES_F : FIRST_NAMES_M, globalSeed)} ${seededPick(LAST_NAMES, globalSeed + 3)}`;
        passengers.push({
          id: `pax-${coach.coachId}-${seat}-can`,
          pnr: generatePNR(globalSeed),
          coachId: coach.coachId,
          seatNumber: seat,
          berthType: getBerthTypeForSeat(coach.coachClass, seat),
          name,
          age: 22 + (globalSeed % 42),
          gender: isFemale ? 'F' : 'M',
          boardingCode: stops[0].code,
          destinationCode: stops[stops.length - 1].code,
          bookingStatus: 'CAN',
          reservationStatus: 'Cancelled',
          idDocumentNumber: `AADHAAR-XXXX-${1000 + (globalSeed % 8999)}`,
          ticketFare: 950,
          checked: true,
          scenario: 'VALID',
          dialoguePrompt: 'Cancelled prior to chart preparation.',
          attireStyle: 'casual',
          skinTone: seededPick(SKIN_TONES, globalSeed),
          garmentColor: seededPick(GARMENT_COLORS, globalSeed),
          isSeated: false,
          xPos: 120 + ((seat - 1) / Math.max(1, capacity)) * 1560,
          yLane: seat % 8 >= 7 ? 'bottom' : 'top',
          patience: 100,
        });
        continue;
      }

      // Only spawn visible interactive characters every few berths + keep full chart data!
      const isVisiblePassenger = seat % sampleStep === 1 || roll > 84;
      const isFemale = (globalSeed % 3) === 0;
      const firstName = seededPick(isFemale ? FIRST_NAMES_F : FIRST_NAMES_M, globalSeed);
      const lastName = seededPick(LAST_NAMES, globalSeed + 5);
      const age = 19 + (globalSeed % 56);
      const boardIdx = globalSeed % Math.max(1, stops.length - 1);
      const destIdx = Math.min(stops.length - 1, boardIdx + 1 + (globalSeed % Math.max(1, stops.length - 1 - boardIdx)));

      let scenario: PassengerScenario = 'VALID';
      let resStatus: ReservationStatus = 'Confirmed';
      let bookingStatus = `CNF/${coach.coachId}/${seat}`;
      let dialoguePrompt = `Namaste Sir, here is my ticket for berth ${seat} in ${coach.coachId}.`;
      let reportedIssue: string | undefined;

      if (isVisiblePassenger) {
        const scenarioRoll = (globalSeed * 13) % 100;
        if (scenarioRoll < 42) {
          scenario = 'VALID';
          dialoguePrompt = `Good day TTE Sir. My PNR is confirmed for ${coach.coachId}, Seat ${seat} up to ${stops[destIdx].name}.`;
        } else if (scenarioRoll < 54 && coach.coachClass !== 'EC' && coach.coachClass !== 'CC') {
          scenario = 'RAC';
          resStatus = 'RAC';
          bookingStatus = `RAC ${(globalSeed % 18) + 1}/${coach.coachId}/${seat}`;
          dialoguePrompt = `Sir, I am on RAC ${ (globalSeed % 18) + 1 } sharing Side Lower ${seat}. Is any full vacant berth available?`;
        } else if (scenarioRoll < 62) {
          scenario = 'WAITLIST';
          resStatus = 'Waiting List';
          bookingStatus = `WL ${(globalSeed % 15) + 1}`;
          dialoguePrompt = `Sir, my counter ticket is still Waiting List. I have an urgent family matter—can you adjust a vacant berth?`;
        } else if (scenarioRoll < 70) {
          scenario = 'WRONG_COACH';
          resStatus = 'Confirmed';
          bookingStatus = `CNF/S3/${seat}`;
          dialoguePrompt = `Excuse me Sir, I boarded ${coach.coachId} in a rush—isn't my berth ${seat} right here?`;
        } else if (scenarioRoll < 76) {
          scenario = 'WRONG_BERTH';
          resStatus = 'Confirmed';
          bookingStatus = `CNF/${coach.coachId}/${Math.min(capacity, seat + 4)}`;
          dialoguePrompt = `I thought Seat ${seat} was mine, someone else is sleeping on my upper berth.`;
        } else if (scenarioRoll < 83) {
          scenario = 'NO_TICKET';
          resStatus = 'Waiting List';
          bookingStatus = 'UNBOOKED';
          dialoguePrompt = `Sir, the station counter queue was huge and the train started moving... I will pay the fare right now.`;
        } else if (scenarioRoll < 89) {
          scenario = 'BEYOND_DESTINATION';
          resStatus = 'Confirmed';
          bookingStatus = `CNF/${coach.coachId}/${seat}`;
          dialoguePrompt = `My ticket was till the previous junction, Sir, but I need to travel two stops further.`;
        } else if (scenarioRoll < 95) {
          scenario = 'REQUEST_BERTH_CHANGE';
          resStatus = 'Confirmed';
          dialoguePrompt = `TTE Sir, I have knee pain and got an Upper Berth. Could you allot a Lower Berth if vacant?`;
        } else {
          scenario = 'COMPLAINT_ASSISTANCE';
          resStatus = 'Confirmed';
          reportedIssue =
            coach.coachClass === 'SL' || coach.coachClass === 'GS'
              ? 'Overhead bay fan is making rattling noise & window latch is loose.'
              : 'Bedroll packet missing / AC vent blowing too cold over this bay.';
          dialoguePrompt = `Sir, please help—${reportedIssue} Also, what time do we reach ${stops[destIdx].name}?`;
        }
      }

      const bayIndex = Math.floor((seat - 1) / 8);
      const xPos = 150 + bayIndex * 185 + ((seat - 1) % 4) * 34;

      const attirePool: PassengerRecord['attireStyle'][] = isFemale
        ? ['saree', 'casual', 'elderly']
        : age > 55
        ? ['elderly', 'kurta']
        : age < 26
        ? ['student', 'casual']
        : ['formal', 'kurta', 'casual'];

      passengers.push({
        id: `pax-${coach.coachId}-${seat}`,
        pnr: scenario === 'NO_TICKET' ? 'NO-PNR' : generatePNR(globalSeed),
        coachId: coach.coachId,
        seatNumber: seat,
        berthType: getBerthTypeForSeat(coach.coachClass, seat),
        name: `${firstName} ${lastName}`,
        age,
        gender: isFemale ? 'F' : 'M',
        boardingCode: stops[boardIdx].code,
        destinationCode: stops[destIdx].code,
        bookingStatus,
        reservationStatus: resStatus,
        idDocumentNumber:
          scenario === 'NO_TICKET' ? 'UNVERIFIED' : `AADHAAR-XXXX-${1000 + (globalSeed % 8999)}`,
        ticketFare:
          coach.coachClass === '1A'
            ? 3450
            : coach.coachClass === '2A'
            ? 2150
            : coach.coachClass === '3A' || coach.coachClass === 'EC'
            ? 1480
            : coach.coachClass === 'CC'
            ? 920
            : 485,
        checked: !isVisiblePassenger, // Non-visible background passengers start pre-checked or ready so gameplay focuses on meaningful encounters, while visible ones await inspection!
        scenario,
        reportedIssue,
        dialoguePrompt,
        attireStyle: seededPick(attirePool, globalSeed),
        skinTone: seededPick(SKIN_TONES, globalSeed + 2),
        garmentColor: seededPick(GARMENT_COLORS, globalSeed + 7),
        isSeated: scenario !== 'NO_TICKET' && scenario !== 'WAITLIST',
        xPos: Math.min(1680, Math.max(110, xPos)),
        yLane: seat % 8 === 7 || seat % 8 === 0 ? 'bottom' : scenario === 'NO_TICKET' ? 'aisle' : 'top',
        patience: 85 + (globalSeed % 15),
      });
    }
  }

  // Generate 5 Waitlist passengers in queue for RAC/WL management
  for (let w = 1; w <= 5; w++) {
    const seed = globalSeed + w * 43;
    const isF = w % 2 === 0;
    const coach = coachesToPopulate[0];
    waitlistQueue.push({
      id: `wl-q-${w}`,
      pnr: generatePNR(seed),
      coachId: coach?.coachId || 'S1',
      seatNumber: 0,
      berthType: 'LB',
      name: `${seededPick(isF ? FIRST_NAMES_F : FIRST_NAMES_M, seed)} ${seededPick(LAST_NAMES, seed + 1)}`,
      age: 26 + w * 5,
      gender: isF ? 'F' : 'M',
      boardingCode: stops[0].code,
      destinationCode: stops[stops.length - 1].code,
      bookingStatus: `WL ${w}`,
      reservationStatus: 'Waiting List',
      idDocumentNumber: `PAN-XXXX-${2000 + w * 111}`,
      ticketFare: 680,
      checked: false,
      scenario: 'WAITLIST',
      dialoguePrompt: `Waiting List ${w} requesting allotment if any berth falls vacant.`,
      attireStyle: isF ? 'saree' : 'formal',
      skinTone: seededPick(SKIN_TONES, seed),
      garmentColor: seededPick(GARMENT_COLORS, seed),
      isSeated: false,
      xPos: 140,
      yLane: 'aisle',
      patience: 90,
    });
  }

  return { passengers, waitlistQueue };
}

export function generateInitialStaffMessages(train: TrainDefinition): StaffMessage[] {
  return [
    {
      id: 'msg-1',
      sender: 'Station Master',
      senderName: `SM ${train.sourceCode}`,
      channel: 'VHF Ch-01 · Platform Desk',
      message: `${train.trainNumber} ${train.trainName} placed on Platform ${train.stops[0]?.platform || '1'}. Final reservation charts synced to HHT. Departure clear on starter signal.`,
      timestamp: train.stops[0]?.departureTime || '06:00',
      requiresAck: true,
      acknowledged: false,
    },
    {
      id: 'msg-2',
      sender: 'Train Manager (Guard)',
      senderName: 'Guard A. K. Verma',
      channel: 'Walkie Ch-04 · SLR Guard Van',
      message: 'Brake continuity test 100% normal. Please confirm all vestibule doors secured and coach headcount before departure.',
      timestamp: train.stops[0]?.departureTime || '06:00',
      requiresAck: true,
      acknowledged: false,
    },
    {
      id: 'msg-3',
      sender: 'Control Office',
      senderName: 'Divisional Commercial Control',
      channel: 'HHT Priority Bulletin',
      message: 'Check for senior citizen lower-berth requests and update vacant berths in HHT after first major halt for current quota allotment.',
      timestamp: train.stops[0]?.departureTime || '06:00',
      requiresAck: false,
      acknowledged: true,
    },
  ];
}
