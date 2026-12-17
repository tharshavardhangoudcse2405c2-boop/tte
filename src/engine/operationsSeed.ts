import { BUILTIN_INDIAN_TRAINS } from '../data/trainDatabase';
import { generatePassengersForTrain } from '../engine/reservationGenerator';
import type {
  ActiveTrainRun,
  CoachRake,
  CrewMember,
  DepartmentName,
  LocomotiveUnit,
  OperationalEmergency,
  OperationsSaveState,
  PriorityTier,
  StationPlatform,
  TrainDefinition,
} from '../types/operations';

export const STATION_COORDS: Record<string, { x: number; y: number; name: string }> = {
  NDLS: { x: 405, y: 225, name: 'New Delhi' },
  DLI: { x: 412, y: 218, name: 'Old Delhi' },
  ANVT: { x: 424, y: 228, name: 'Anand Vihar' },
  NZM: { x: 412, y: 236, name: 'Hazrat Nizamuddin' },
  GZB: { x: 435, y: 225, name: 'Ghaziabad' },
  CNB: { x: 525, y: 315, name: 'Kanpur Central' },
  LKO: { x: 550, y: 295, name: 'Lucknow' },
  PRYJ: { x: 585, y: 350, name: 'Prayagraj Jn' },
  BSB: { x: 635, y: 345, name: 'Varanasi Jn' },
  DDU: { x: 650, y: 360, name: 'Pt. DD Upadhyaya' },
  GKP: { x: 635, y: 285, name: 'Gorakhpur Jn' },
  DBG: { x: 725, y: 300, name: 'Darbhanga' },
  PNBE: { x: 710, y: 345, name: 'Patna Jn' },
  GAYA: { x: 705, y: 380, name: 'Gaya Jn' },
  DHN: { x: 760, y: 415, name: 'Dhanbad' },
  ASN: { x: 790, y: 428, name: 'Asansol' },
  HWH: { x: 840, y: 465, name: 'Howrah Jn' },
  SDAH: { x: 846, y: 460, name: 'Sealdah' },
  DBRG: { x: 935, y: 255, name: 'Dibrugarh' },
  GHY: { x: 870, y: 290, name: 'Guwahati' },
  NJP: { x: 805, y: 295, name: 'New Jalpaiguri' },
  AGC: { x: 425, y: 280, name: 'Agra Cantt' },
  GWL: { x: 440, y: 325, name: 'Gwalior' },
  VGLJ: { x: 455, y: 365, name: 'Jhansi Jn' },
  BPL: { x: 430, y: 445, name: 'Bhopal Jn' },
  RKMP: { x: 432, y: 452, name: 'Rani Kamalapati' },
  KOTA: { x: 350, y: 365, name: 'Kota Jn' },
  RTM: { x: 315, y: 430, name: 'Ratlam Jn' },
  BRC: { x: 255, y: 465, name: 'Vadodara' },
  ST: { x: 245, y: 515, name: 'Surat' },
  ADI: { x: 215, y: 430, name: 'Ahmedabad' },
  GNC: { x: 218, y: 418, name: 'Gandhinagar' },
  BKN: { x: 255, y: 245, name: 'Bikaner' },
  MMCT: { x: 240, y: 575, name: 'Mumbai Central' },
  BDTS: { x: 242, y: 568, name: 'Bandra Terminus' },
  CSMT: { x: 244, y: 582, name: 'Mumbai CSMT' },
  PUNE: { x: 285, y: 615, name: 'Pune Jn' },
  NGP: { x: 525, y: 515, name: 'Nagpur Jn' },
  BBS: { x: 755, y: 545, name: 'Bhubaneswar' },
  PURI: { x: 762, y: 562, name: 'Puri' },
  SC: { x: 495, y: 635, name: 'Secunderabad' },
  HYB: { x: 488, y: 642, name: 'Hyderabad' },
  BZA: { x: 575, y: 665, name: 'Vijayawada' },
  MAS: { x: 565, y: 785, name: 'MGR Chennai Central' },
  SBC: { x: 445, y: 785, name: 'KSR Bengaluru' },
  CAPE: { x: 440, y: 925, name: 'Kanyakumari' },
  FZR: { x: 335, y: 150, name: 'Firozpur' },
  ASR: { x: 350, y: 130, name: 'Amritsar' },
  HW: { x: 455, y: 165, name: 'Haridwar' },
  RKSH: { x: 462, y: 155, name: 'Rishikesh' },
  SMQL: { x: 428, y: 185, name: 'Shamli' },
};

export function defaultPriorityForCategory(cat: TrainDefinition['category']): {
  tier: PriorityTier;
  num: 1 | 2 | 3 | 4 | 5;
} {
  if (cat === 'Rajdhani' || cat === 'Vande Bharat' || cat === 'Shatabdi') {
    return { tier: 'Highest Priority', num: 1 };
  }
  if (cat === 'Duronto' || cat === 'Humsafar' || cat === 'Garib Rath') {
    return { tier: 'High Priority', num: 2 };
  }
  if (cat === 'Superfast' || cat === 'Amrit Bharat') {
    return { tier: 'Normal Priority', num: 3 };
  }
  if (cat === 'Express' || cat === 'Mail') {
    return { tier: 'Normal Priority', num: 4 };
  }
  return { tier: 'Low Priority', num: 5 };
}

export function createInitialOperationsState(trains: TrainDefinition[] = BUILTIN_INDIAN_TRAINS): OperationsSaveState {
  const locomotives: LocomotiveUnit[] = [
    { id: 'loco-1', roadNumber: '30460', series: 'WAP-7', traction: 'Electric 25kV AC', homeShed: 'GZB', currentLocation: 'HWH', status: 'HAULING', assignedTrainNumber: '12301', healthPercent: 96, energyOrFuelPercent: 100, maxSpeedKmph: 140, compatibleCategories: ['Rajdhani', 'Duronto', 'Superfast', 'Express', 'Mail'] },
    { id: 'loco-2', roadNumber: '37214', series: 'WAP-7', traction: 'Electric 25kV AC', homeShed: 'BRC', currentLocation: 'MMCT', status: 'HAULING', assignedTrainNumber: '12951', healthPercent: 94, energyOrFuelPercent: 100, maxSpeedKmph: 140, compatibleCategories: ['Rajdhani', 'Duronto', 'Superfast', 'Express'] },
    { id: 'loco-3', roadNumber: '30118', series: 'WAP-5', traction: 'Electric 25kV AC', homeShed: 'GZB', currentLocation: 'NDLS', status: 'HAULING', assignedTrainNumber: '12002', healthPercent: 92, energyOrFuelPercent: 100, maxSpeedKmph: 160, compatibleCategories: ['Shatabdi', 'Rajdhani', 'Superfast'] },
    { id: 'loco-4', roadNumber: 'VB-224', series: 'VB-SET', traction: 'EMU Trainset', homeShed: 'NDLS', currentLocation: 'NDLS', status: 'HAULING', assignedTrainNumber: '22436', healthPercent: 99, energyOrFuelPercent: 100, maxSpeedKmph: 160, compatibleCategories: ['Vande Bharat'] },
    { id: 'loco-5', roadNumber: 'VB-209', series: 'VB-SET', traction: 'EMU Trainset', homeShed: 'MMCT', currentLocation: 'MMCT', status: 'HAULING', assignedTrainNumber: '20901', healthPercent: 97, energyOrFuelPercent: 100, maxSpeedKmph: 160, compatibleCategories: ['Vande Bharat'] },
    { id: 'loco-6', roadNumber: '30592', series: 'WAP-7', traction: 'Electric 25kV AC', homeShed: 'HWH', currentLocation: 'SDAH', status: 'HAULING', assignedTrainNumber: '12259', healthPercent: 89, energyOrFuelPercent: 100, maxSpeedKmph: 140, compatibleCategories: ['Duronto', 'Rajdhani', 'Superfast', 'Express'] },
    { id: 'loco-7', roadNumber: '37089', series: 'WAP-7', traction: 'Electric 25kV AC', homeShed: 'RPM', currentLocation: 'MAS', status: 'HAULING', assignedTrainNumber: '12621', healthPercent: 91, energyOrFuelPercent: 100, maxSpeedKmph: 140, compatibleCategories: ['Superfast', 'Express', 'Mail'] },
    { id: 'loco-8', roadNumber: '40215', series: 'WDP-4D', traction: 'Diesel', homeShed: 'SGUJ', currentLocation: 'DBRG', status: 'HAULING', assignedTrainNumber: '12423', healthPercent: 87, energyOrFuelPercent: 84, maxSpeedKmph: 130, compatibleCategories: ['Rajdhani', 'Express', 'Mail', 'Passenger'] },
    { id: 'loco-9', roadNumber: '30741', series: 'WAP-7', traction: 'Electric 25kV AC', homeShed: 'GZB', currentLocation: 'NDLS', status: 'AVAILABLE', assignedTrainNumber: null, healthPercent: 98, energyOrFuelPercent: 100, maxSpeedKmph: 140, compatibleCategories: ['Rajdhani', 'Shatabdi', 'Duronto', 'Superfast', 'Express', 'Mail'] },
    { id: 'loco-10', roadNumber: '30064', series: 'WAP-5', traction: 'Electric 25kV AC', homeShed: 'BRC', currentLocation: 'CNB', status: 'AVAILABLE', assignedTrainNumber: null, healthPercent: 95, energyOrFuelPercent: 100, maxSpeedKmph: 160, compatibleCategories: ['Shatabdi', 'Rajdhani', 'Superfast'] },
    { id: 'loco-11', roadNumber: '31490', series: 'WAG-9', traction: 'Electric 25kV AC', homeShed: 'ASN', currentLocation: 'HWH', status: 'AVAILABLE', assignedTrainNumber: null, healthPercent: 90, energyOrFuelPercent: 100, maxSpeedKmph: 100, compatibleCategories: ['Passenger', 'Express', 'Mail'] },
    { id: 'loco-12', roadNumber: '60048', series: 'WAG-12B', traction: 'Electric 25kV AC', homeShed: 'MFP', currentLocation: 'DDU', status: 'AVAILABLE', assignedTrainNumber: null, healthPercent: 97, energyOrFuelPercent: 100, maxSpeedKmph: 120, compatibleCategories: ['Express', 'Mail', 'Passenger'] },
    { id: 'loco-13', roadNumber: '16642', series: 'WDM-3D', traction: 'Diesel', homeShed: 'LKO', currentLocation: 'PRYJ', status: 'AVAILABLE', assignedTrainNumber: null, healthPercent: 84, energyOrFuelPercent: 78, maxSpeedKmph: 110, compatibleCategories: ['Express', 'Passenger', 'DEMU'] },
    { id: 'loco-14', roadNumber: '30211', series: 'WAP-7', traction: 'Electric 25kV AC', homeShed: 'AJJ', currentLocation: 'BPL', status: 'MAINTENANCE', assignedTrainNumber: null, healthPercent: 58, energyOrFuelPercent: 100, maxSpeedKmph: 140, compatibleCategories: ['Superfast', 'Express'] },
  ];

  const rakes: CoachRake[] = trains.slice(0, 14).map((t, i) => ({
    id: `rake-${t.trainNumber}`,
    rakeCode: `${t.trainNumber}-R${(i % 2) + 1}`,
    type:
      t.category === 'Vande Bharat'
        ? 'Vande Bharat'
        : t.category === 'MEMU'
        ? 'MEMU'
        : t.category === 'DEMU'
        ? 'DEMU'
        : t.category === 'Passenger'
        ? 'ICF'
        : 'LHB',
    coachCount: t.coaches.length,
    lengthMeters: t.coaches.length * 24,
    classes: t.availableClasses,
    baseYard: t.sourceCode,
    fitnessStatus: i === 6 ? 'PM_DUE' : 'FIT',
    assignedTrainNumber: t.trainNumber,
  }));

  // Add spare rakes in yard
  rakes.push(
    { id: 'rake-spare-1', rakeCode: 'NDLS-LHB-SP1', type: 'LHB', coachCount: 22, lengthMeters: 528, classes: ['1A', '2A', '3A', 'SL'], baseYard: 'NDLS', fitnessStatus: 'FIT', assignedTrainNumber: null },
    { id: 'rake-spare-2', rakeCode: 'HWH-LHB-SP2', type: 'LHB', coachCount: 20, lengthMeters: 480, classes: ['2A', '3A', 'SL'], baseYard: 'HWH', fitnessStatus: 'FIT', assignedTrainNumber: null },
    { id: 'rake-spare-3', rakeCode: 'CNB-ICF-SP3', type: 'ICF', coachCount: 16, lengthMeters: 368, classes: ['SL', 'GS'], baseYard: 'CNB', fitnessStatus: 'FIT', assignedTrainNumber: null }
  );

  const platforms: StationPlatform[] = [
    { stationCode: 'NDLS', stationName: 'New Delhi', platformNumber: 'PF-1', lengthMeters: 680, electrified: true, status: 'OCCUPIED', occupiedByTrain: '12002', nextScheduledTrain: '12417', nextArrivalTime: '07:00' },
    { stationCode: 'NDLS', stationName: 'New Delhi', platformNumber: 'PF-2', lengthMeters: 650, electrified: true, status: 'AVAILABLE', occupiedByTrain: null, nextScheduledTrain: '12957', nextArrivalTime: '07:30' },
    { stationCode: 'NDLS', stationName: 'New Delhi', platformNumber: 'PF-16', lengthMeters: 700, electrified: true, status: 'OCCUPIED', occupiedByTrain: '22436', nextScheduledTrain: '12301', nextArrivalTime: '10:05' },
    { stationCode: 'CNB', stationName: 'Kanpur Central', platformNumber: 'PF-1', lengthMeters: 660, electrified: true, status: 'RESERVED', occupiedByTrain: null, nextScheduledTrain: '12301', nextArrivalTime: '04:55' },
    { stationCode: 'CNB', stationName: 'Kanpur Central', platformNumber: 'PF-2', lengthMeters: 640, electrified: true, status: 'AVAILABLE', occupiedByTrain: null, nextScheduledTrain: '12259', nextArrivalTime: '05:10' },
    { stationCode: 'CNB', stationName: 'Kanpur Central', platformNumber: 'PF-3', lengthMeters: 620, electrified: true, status: 'AVAILABLE', occupiedByTrain: null, nextScheduledTrain: '15557', nextArrivalTime: '06:50' },
    { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', platformNumber: 'PF-1', lengthMeters: 680, electrified: true, status: 'OCCUPIED', occupiedByTrain: '12417', nextScheduledTrain: '22436', nextArrivalTime: '12:08' },
    { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', platformNumber: 'PF-4', lengthMeters: 600, electrified: true, status: 'AVAILABLE', occupiedByTrain: null, nextScheduledTrain: '12801', nextArrivalTime: '19:20' },
    { stationCode: 'HWH', stationName: 'Howrah Jn', platformNumber: 'PF-9', lengthMeters: 700, electrified: true, status: 'OCCUPIED', occupiedByTrain: '12301', nextScheduledTrain: '12859', nextArrivalTime: '12:50' },
    { stationCode: 'HWH', stationName: 'Howrah Jn', platformNumber: 'PF-17', lengthMeters: 680, electrified: true, status: 'AVAILABLE', occupiedByTrain: null, nextScheduledTrain: null, nextArrivalTime: '-' },
    { stationCode: 'MMCT', stationName: 'Mumbai Central', platformNumber: 'PF-1', lengthMeters: 680, electrified: true, status: 'OCCUPIED', occupiedByTrain: '12951', nextScheduledTrain: '20901', nextArrivalTime: '06:00' },
    { stationCode: 'BPL', stationName: 'Bhopal Jn', platformNumber: 'PF-1', lengthMeters: 660, electrified: true, status: 'AVAILABLE', occupiedByTrain: null, nextScheduledTrain: '12002', nextArrivalTime: '14:10' },
    { stationCode: 'BPL', stationName: 'Bhopal Jn', platformNumber: 'PF-2', lengthMeters: 640, electrified: true, status: 'MAINTENANCE', occupiedByTrain: null, nextScheduledTrain: '12621', nextArrivalTime: '19:45' },
  ];

  const crewRoster: CrewMember[] = [
    { id: 'cr-1', employeeCode: 'LP-NR-1042', name: 'R. K. Meena', role: 'Loco Pilot', homeStation: 'NDLS', currentStation: 'HWH', qualifications: ['WAP-7', 'WAP-5', 'Rajdhani Mail/Exp'], status: 'ON_DUTY', restHoursCompleted: 18, requiredRestHours: 16, assignedTrainNumber: '12301', lastDutyEndTime: 'Yesterday 18:00', suitabilityRoutes: ['HWH-NDLS', 'NDLS-PRYJ'], signOnTime: '16:15' },
    { id: 'cr-2', employeeCode: 'ALP-NR-2219', name: 'Sandeep Yadav', role: 'Assistant Loco Pilot', homeStation: 'NDLS', currentStation: 'HWH', qualifications: ['WAP-7', 'WAP-5', 'Automatic Signalling'], status: 'ON_DUTY', restHoursCompleted: 17, requiredRestHours: 16, assignedTrainNumber: '12301', lastDutyEndTime: 'Yesterday 18:30', suitabilityRoutes: ['HWH-NDLS'], signOnTime: '16:15' },
    { id: 'cr-3', employeeCode: 'GRD-ER-3304', name: 'A. K. Verma', role: 'Train Manager (Guard)', homeStation: 'HWH', currentStation: 'HWH', qualifications: ['LHB EOG', 'Rajdhani', 'Air Brake'], status: 'ON_DUTY', restHoursCompleted: 20, requiredRestHours: 16, assignedTrainNumber: '12301', lastDutyEndTime: 'Yesterday 14:00', suitabilityRoutes: ['HWH-DDU', 'HWH-NDLS'], signOnTime: '16:20' },
    { id: 'cr-4', employeeCode: 'TTE-NR-4021', name: 'Rajeshwar Sharma', role: 'TTE', homeStation: 'NDLS', currentStation: 'NDLS', qualifications: ['HHT Operations', 'AC & Sleeper Charts'], status: 'AVAILABLE', restHoursCompleted: 18, requiredRestHours: 16, assignedTrainNumber: null, lastDutyEndTime: 'Today 07:05', suitabilityRoutes: ['NDLS-PRYJ', 'NDLS-BPL', 'HWH-NDLS'] },
    { id: 'cr-5', employeeCode: 'LP-NR-1188', name: 'Harpreet Gill', role: 'Loco Pilot', homeStation: 'NDLS', currentStation: 'NDLS', qualifications: ['Vande Bharat', 'WAP-5', 'WAP-7'], status: 'AVAILABLE', restHoursCompleted: 22, requiredRestHours: 16, assignedTrainNumber: null, lastDutyEndTime: 'Yesterday 14:00', suitabilityRoutes: ['NDLS-BSB', 'NDLS-RKMP', 'NDLS-CNB'] },
    { id: 'cr-6', employeeCode: 'ALP-NCR-2408', name: 'Manish Tiwari', role: 'Assistant Loco Pilot', homeStation: 'CNB', currentStation: 'CNB', qualifications: ['WAP-7', 'WAG-9', 'Automatic Signalling'], status: 'AVAILABLE', restHoursCompleted: 19, requiredRestHours: 16, assignedTrainNumber: null, lastDutyEndTime: 'Yesterday 19:00', suitabilityRoutes: ['CNB-NDLS', 'CNB-PRYJ', 'CNB-LKO'] },
    { id: 'cr-7', employeeCode: 'GRD-WR-3511', name: 'D. N. Patel', role: 'Train Manager (Guard)', homeStation: 'MMCT', currentStation: 'MMCT', qualifications: ['LHB EOG', 'Vande Bharat', 'Shatabdi'], status: 'ON_DUTY', restHoursCompleted: 18, requiredRestHours: 16, assignedTrainNumber: '12951', lastDutyEndTime: 'Yesterday 16:00', suitabilityRoutes: ['MMCT-NDLS', 'MMCT-ADI'], signOnTime: '16:30' },
    { id: 'cr-8', employeeCode: 'TTE-NCR-4190', name: 'Kavita Deshmukh', role: 'TTE', homeStation: 'CNB', currentStation: 'CNB', qualifications: ['HHT Operations', 'Rajdhani/Shatabdi'], status: 'AVAILABLE', restHoursCompleted: 21, requiredRestHours: 16, assignedTrainNumber: null, lastDutyEndTime: 'Yesterday 15:00', suitabilityRoutes: ['CNB-NDLS', 'PRYJ-NDLS'] },
    { id: 'cr-9', employeeCode: 'LP-WR-1305', name: 'Prakash Solanki', role: 'Loco Pilot', homeStation: 'MMCT', currentStation: 'BPL', qualifications: ['WAP-7', 'WDP-4D'], status: 'RESTING', restHoursCompleted: 9, requiredRestHours: 16, assignedTrainNumber: null, lastDutyEndTime: 'Today 01:00', suitabilityRoutes: ['MMCT-BPL', 'BPL-NDLS'] },
    { id: 'cr-10', employeeCode: 'TTE-SR-4412', name: 'S. Balasubramanian', role: 'TTE', homeStation: 'MAS', currentStation: 'MAS', qualifications: ['HHT Operations', 'Long Distance SF'], status: 'ON_DUTY', restHoursCompleted: 17, requiredRestHours: 16, assignedTrainNumber: '12621', lastDutyEndTime: 'Yesterday 12:00', suitabilityRoutes: ['MAS-NDLS'], signOnTime: '21:15' },
  ];

  const chartPassengersByTrain: OperationsSaveState['chartPassengersByTrain'] = {};
  const activeRuns: ActiveTrainRun[] = trains.slice(0, 12).map((t, idx) => {
    const prio = defaultPriorityForCategory(t.category);
    const stopIdx = idx % Math.max(1, t.stops.length - 1);
    const segProg = ((idx * 37) % 85) / 100;
    const stopA = t.stops[stopIdx] || t.stops[0];
    const stopB = t.stops[Math.min(t.stops.length - 1, stopIdx + 1)] || stopA;
    const coordA = STATION_COORDS[stopA.code] || { x: 500, y: 450 };
    const coordB = STATION_COORDS[stopB.code] || coordA;

    const chart = generatePassengersForTrain(t, t.coaches.slice(0, 4).map((c) => c.coachId));
    chartPassengersByTrain[t.trainNumber] = {
      passengers: chart.passengers,
      waitlist: chart.waitlistQueue,
    };

    const confirmed = chart.passengers.filter((p) => p.reservationStatus === 'Confirmed').length;
    const rac = chart.passengers.filter((p) => p.reservationStatus === 'RAC').length;
    const wl = chart.waitlistQueue.length + chart.passengers.filter((p) => p.reservationStatus === 'Waiting List').length;
    const totalCap = t.coaches.slice(0, 4).reduce((acc, c) => acc + c.totalBerths, 0);
    const vacant = Math.max(4, totalCap - confirmed - rac);

    const delay = idx === 4 || idx === 7 || idx === 10 ? 18 + idx * 4 : idx === 2 ? 8 : 0;
    const matchedLoco = locomotives.find((l) => l.assignedTrainNumber === t.trainNumber);

    return {
      trainNumber: t.trainNumber,
      trainName: t.trainName,
      category: t.category,
      zone: t.zone,
      priorityTier: prio.tier,
      priorityNumber: prio.num,
      defaultPriorityNumber: prio.num,
      status: delay >= 15 ? 'DELAYED' : 'ON_TIME',
      delayMinutes: delay,
      currentStopIndex: stopIdx,
      segmentProgress: segProg,
      speedKmph: t.category === 'Vande Bharat' || t.category === 'Rajdhani' ? 128 : 96,
      assignedLocomotiveId: matchedLoco ? matchedLoco.id : 'loco-9',
      assignedRakeId: `rake-${t.trainNumber}`,
      assignedPlatform: stopB.platform || '1',
      assignedCrewIds: crewRoster.filter((c) => c.assignedTrainNumber === t.trainNumber).map((c) => c.id),
      conflictingTrains: idx === 1 ? ['12909'] : idx === 6 ? ['12951'] : [],
      confirmedPaxCount: confirmed,
      racCount: rac,
      waitlistCount: wl,
      vacantBerthCount: vacant,
      chartApproved: idx < 4,
      latOffset: coordA.y + (coordB.y - coordA.y) * segProg,
      lngOffset: coordA.x + (coordB.x - coordA.x) * segProg,
    };
  });

  const emergencies: OperationalEmergency[] = [
    {
      id: 'emg-1',
      title: 'Heavy Monsoon Waterlogging & Track Speed Restriction (CNB–PRYJ Section)',
      type: 'Heavy Rainfall & Flooding',
      severity: 'HIGH',
      affectedTrainNumber: '12417',
      affectedStationCode: 'PRYJ',
      description:
        'Gauge sensor at Fatehpur–Prayagraj block reports 75mm rainfall and mild ballast waterlogging on Down Main Line.',
      safetyMeasureEnforced:
        'AUTOMATIC SAFETY LOCK: 30 km/h Caution Order enforced immediately on affected block; automatic signalling switched to Absolute Block protocol.',
      status: 'ACTIVE',
      detectedAt: '07:42',
      proposedSolutions: [
        {
          id: 'sol-1a',
          label: 'Divert 12417 & 12801 via Up Loop Line + Deploy Engineering Patrol',
          consequence: 'Adds +12 min running time while preserving 100% track safety.',
          risk: 'Minor headway compression near Kanpur Outer.',
          etaImpact: '+12 min delay',
        },
        {
          id: 'sol-1b',
          label: 'Hold non-priority Passenger trains at CNB until water recedes',
          consequence: 'Keeps Rajdhani/Vande Bharat corridor clear; delays local shuttle.',
          risk: 'Local commuter dissatisfaction at Fatehpur.',
          etaImpact: '+25 min on local services',
        },
      ],
    },
    {
      id: 'emg-2',
      title: 'Platform Congestion Alert at Kanpur Central (CNB)',
      type: 'Platform Congestion',
      severity: 'MODERATE',
      affectedTrainNumber: '12259',
      affectedStationCode: 'CNB',
      description:
        '12301 Howrah Rajdhani and 12259 Sealdah Duronto approaching within 15-minute window while PF-1 maintenance clearance completes.',
      safetyMeasureEnforced:
        'Interlocking home signal held at Amber Caution until platform route verification completes.',
      status: 'ACTIVE',
      detectedAt: '07:50',
      proposedSolutions: [
        {
          id: 'sol-2a',
          label: 'Route 12259 Duronto to PF-2 (640m) and hold PF-1 exclusively for 12301 Rajdhani',
          consequence: 'Zero crossing conflict; both premium trains depart on schedule.',
          risk: 'Platform display announcement update required.',
          etaImpact: 'Saves 14 mins',
        },
      ],
    },
  ];

  return {
    id: 'ops_master_state',
    controllerName: 'Shri B. K. Sharma',
    controllerId: 'DOM-NR-0108',
    divisionName: 'Northern & Trunk Corridor Operations Control',
    zoneName: 'Northern Railway (NR)',
    simClockMinutes: 8 * 60 + 15,
    weather: 'Clear',
    automation: {
      level: 2,
      paused: false,
      simSpeed: 1,
      departmentAutoExecute: {
        'Scheduling & Routing': false,
        'Crew Management': false,
        'Reservations & Ticketing': true,
        'Platform Control': false,
        'Locomotive Power': false,
        'Coaching & Rakes': false,
        'Emergency & Safety': false,
        'Finance & Commercial': false,
      } as Record<DepartmentName, boolean>,
    },
    activeRuns,
    recommendations: [],
    crewRoster,
    platforms,
    locomotives,
    rakes,
    emergencies,
    financials: {
      simulatedTicketRevenueInr: 48650000,
      simulatedOperatingCostInr: 31200000,
      simulatedStaffCostInr: 8400000,
      simulatedMaintenanceCostInr: 5900000,
      punctualityPercent: 88.4,
      passengerSatisfactionPercent: 91.2,
      crewUtilizationPercent: 79.5,
      platformUtilizationPercent: 74.0,
      locoUtilizationPercent: 82.0,
      dailyRevenueHistory: [
        { day: 'Mon', revenue: 44.2, cost: 34.1, punctuality: 89 },
        { day: 'Tue', revenue: 45.8, cost: 34.5, punctuality: 91 },
        { day: 'Wed', revenue: 43.9, cost: 33.8, punctuality: 86 },
        { day: 'Thu', revenue: 47.1, cost: 35.0, punctuality: 90 },
        { day: 'Fri', revenue: 49.4, cost: 36.2, punctuality: 87 },
        { day: 'Sat', revenue: 52.0, cost: 37.1, punctuality: 88 },
        { day: 'Today', revenue: 48.6, cost: 35.5, punctuality: 88 },
      ],
    },
    chartPassengersByTrain,
    reservationPriorityRule: 'RAC_FIRST',
    lastSavedAt: new Date().toISOString(),
  };
}
