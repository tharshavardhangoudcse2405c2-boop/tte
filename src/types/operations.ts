import type { CoachClass, PassengerRecord, TrainCategory, TrainDefinition, WeatherCondition } from './railway';

export type OpsScreen =
  | 'DASHBOARD'
  | 'AI_CENTRE'
  | 'TRAIN_MANAGEMENT'
  | 'PRIORITY_MANAGEMENT'
  | 'CREW_ALLOCATION'
  | 'TICKET_CONFIRMATION'
  | 'RESERVATION_MANAGEMENT'
  | 'SEAT_MAP'
  | 'PLATFORM_ALLOCATION'
  | 'LOCOMOTIVE_ALLOCATION'
  | 'COACH_RAKE'
  | 'SCHEDULING'
  | 'NETWORK_MAP'
  | 'EMERGENCY_MANAGEMENT'
  | 'EMPLOYEE_MANAGEMENT'
  | 'PASSENGER_MANAGEMENT'
  | 'REPORTS_ANALYTICS'
  | 'FINANCIAL_MANAGEMENT'
  | 'ENVIRONMENTS'
  | 'SIGN_ON_OFF'
  | 'SETTINGS';

export type PriorityTier =
  | 'Critical Priority'
  | 'Highest Priority'
  | 'High Priority'
  | 'Normal Priority'
  | 'Low Priority'
  | 'Custom Priority';

export type DepartmentName =
  | 'Scheduling & Routing'
  | 'Crew Management'
  | 'Reservations & Ticketing'
  | 'Platform Control'
  | 'Locomotive Power'
  | 'Coaching & Rakes'
  | 'Emergency & Safety'
  | 'Finance & Commercial';

export type RecommendationStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Modified'
  | 'Executed'
  | 'Failed'
  | 'Requires Attention';

export type AutomationLevel = 1 | 2 | 3 | 4;

export interface AutomationConfig {
  level: AutomationLevel;
  paused: boolean;
  departmentAutoExecute: Record<DepartmentName, boolean>;
  simSpeed: 1 | 2 | 4;
}

export interface AIRecommendation {
  id: string;
  createdAt: string;
  department: DepartmentName;
  operationCategory: string;
  trainNumber: string;
  trainName: string;
  stationCode?: string;
  proposedAction: string;
  reason: string;
  resourcesInvolved: string[];
  expectedBenefits: string;
  possibleRisks: string;
  estimatedTimeImpact: string;
  priorityLevel: 'Critical' | 'High' | 'Normal' | 'Low';
  status: RecommendationStatus;
  transparency: {
    whatAiWantsToDo: string;
    whyGenerated: string;
    ifAccepted: string;
    ifRejected: string;
    alternatives: string[];
  };
  reversible: boolean;
  safetyCritical?: boolean;
  modifiedActionNote?: string;
  payload: {
    type:
      | 'PRIORITY_SCHEDULE'
      | 'CREW_ASSIGN'
      | 'TICKET_CONFIRM'
      | 'PLATFORM_ASSIGN'
      | 'LOCO_ASSIGN'
      | 'RAKE_ASSIGN'
      | 'SCHEDULE_RECOVERY'
      | 'EMERGENCY_ACTION'
      | 'FINANCE_OPTIMIZE';
    targetId?: string;
    newValue?: string | number;
    secondaryValue?: string;
  };
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface ActiveTrainRun {
  trainNumber: string;
  trainName: string;
  category: TrainCategory;
  zone: string;
  priorityTier: PriorityTier;
  priorityNumber: 1 | 2 | 3 | 4 | 5;
  defaultPriorityNumber: 1 | 2 | 3 | 4 | 5;
  status: 'ON_TIME' | 'DELAYED' | 'HOLDING' | 'CANCELLED' | 'COMPLETED';
  delayMinutes: number;
  currentStopIndex: number;
  segmentProgress: number; // 0..1 between currentStopIndex and next
  speedKmph: number;
  assignedLocomotiveId: string;
  assignedRakeId: string;
  assignedPlatform: string;
  assignedCrewIds: string[];
  conflictingTrains: string[];
  confirmedPaxCount: number;
  racCount: number;
  waitlistCount: number;
  vacantBerthCount: number;
  chartApproved: boolean;
  latOffset: number; // Network map coordinates 0..1000
  lngOffset: number;
}

export type CrewRole =
  | 'Loco Pilot'
  | 'Assistant Loco Pilot'
  | 'Train Manager (Guard)'
  | 'TTE'
  | 'Station Controller';

export interface CrewMember {
  id: string;
  employeeCode: string;
  name: string;
  role: CrewRole;
  homeStation: string;
  currentStation: string;
  qualifications: string[]; // e.g., ['WAP-7', 'Vande Bharat', 'Ghat Section']
  status: 'AVAILABLE' | 'ON_DUTY' | 'RESTING' | 'LEAVE';
  restHoursCompleted: number;
  requiredRestHours: number;
  assignedTrainNumber: string | null;
  lastDutyEndTime: string;
  suitabilityRoutes: string[];
  signOnTime?: string;
  signOffTime?: string;
  diaryNote?: string;
}

export interface StationPlatform {
  stationCode: string;
  stationName: string;
  platformNumber: string;
  lengthMeters: number; // e.g. 650m for 24-coach LHB
  electrified: boolean;
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'MAINTENANCE';
  occupiedByTrain: string | null;
  nextScheduledTrain: string | null;
  nextArrivalTime: string;
}

export type LocomotiveSeries = 'WAP-7' | 'WAP-5' | 'WAG-9' | 'WAG-12B' | 'WDM-3D' | 'WDP-4D' | 'VB-SET';

export interface LocomotiveUnit {
  id: string;
  roadNumber: string; // e.g. '30460'
  series: LocomotiveSeries;
  traction: 'Electric 25kV AC' | 'Diesel' | 'EMU Trainset';
  homeShed: string;
  currentLocation: string;
  status: 'AVAILABLE' | 'HAULING' | 'MAINTENANCE' | 'FAILED';
  assignedTrainNumber: string | null;
  healthPercent: number;
  energyOrFuelPercent: number;
  maxSpeedKmph: number;
  compatibleCategories: TrainCategory[];
}

export interface CoachRake {
  id: string;
  rakeCode: string;
  type: 'LHB' | 'ICF' | 'Vande Bharat' | 'MEMU' | 'DEMU';
  coachCount: number;
  lengthMeters: number;
  classes: CoachClass[];
  baseYard: string;
  fitnessStatus: 'FIT' | 'PM_DUE' | 'SICK_LINE';
  assignedTrainNumber: string | null;
}

export type EmergencySeverity = 'CRITICAL' | 'HIGH' | 'MODERATE';

export interface OperationalEmergency {
  id: string;
  title: string;
  type:
    | 'Locomotive Failure'
    | 'Crew Shortage'
    | 'Track Blockage'
    | 'Signal Failure'
    | 'Platform Congestion'
    | 'Heavy Rainfall & Flooding'
    | 'Coach Failure'
    | 'Sudden Passenger Demand'
    | 'Maintenance Block';
  severity: EmergencySeverity;
  affectedTrainNumber?: string;
  affectedStationCode: string;
  description: string;
  safetyMeasureEnforced: string;
  status: 'ACTIVE' | 'MITIGATING' | 'RESOLVED';
  detectedAt: string;
  proposedSolutions: {
    id: string;
    label: string;
    consequence: string;
    risk: string;
    etaImpact: string;
  }[];
}

export interface FinancialSummary {
  simulatedTicketRevenueInr: number;
  simulatedOperatingCostInr: number;
  simulatedStaffCostInr: number;
  simulatedMaintenanceCostInr: number;
  punctualityPercent: number;
  passengerSatisfactionPercent: number;
  crewUtilizationPercent: number;
  platformUtilizationPercent: number;
  locoUtilizationPercent: number;
  dailyRevenueHistory: { day: string; revenue: number; cost: number; punctuality: number }[];
}

export interface OperationsSaveState {
  id: 'ops_master_state';
  controllerName: string;
  controllerId: string;
  divisionName: string;
  zoneName: string;
  simClockMinutes: number;
  weather: WeatherCondition;
  automation: AutomationConfig;
  activeRuns: ActiveTrainRun[];
  recommendations: AIRecommendation[];
  crewRoster: CrewMember[];
  platforms: StationPlatform[];
  locomotives: LocomotiveUnit[];
  rakes: CoachRake[];
  emergencies: OperationalEmergency[];
  financials: FinancialSummary;
  chartPassengersByTrain: Record<string, { passengers: PassengerRecord[]; waitlist: PassengerRecord[] }>;
  reservationPriorityRule: 'RAC_FIRST' | 'SENIOR_CITIZEN_LB' | 'LONGEST_DISTANCE';
  lastSavedAt: string;
}

export type EnvironmentSceneId =
  | 'CONTROL_ROOM'
  | 'STATION_MASTER'
  | 'DIVISIONAL_OFFICE'
  | 'CREW_LOBBY'
  | 'LOCO_SHED'
  | 'PLATFORM'
  | 'SLEEPER_COACH'
  | 'AC_COACH'
  | 'CHAIR_CAR';

export type { TrainDefinition };
