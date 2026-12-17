export type AppScreen =
  | 'MAIN_MENU'
  | 'LOGIN'
  | 'DASHBOARD'
  | 'TRAIN_DATABASE'
  | 'SEAT_BOOKING'
  | 'DUTY_ROSTER'
  | 'CAREER'
  | 'PROFILE'
  | 'SETTINGS'
  | 'HELP'
  | 'SIGN_ON'
  | 'GAMEPLAY'
  | 'SIGN_OFF';

export type TrainCategory =
  | 'Rajdhani'
  | 'Shatabdi'
  | 'Vande Bharat'
  | 'Duronto'
  | 'Garib Rath'
  | 'Humsafar'
  | 'Amrit Bharat'
  | 'Superfast'
  | 'Express'
  | 'Mail'
  | 'Passenger'
  | 'MEMU'
  | 'DEMU';

export type CoachClass = '1A' | '2A' | '3A' | '3E' | 'SL' | 'CC' | 'EC' | '2S' | 'GS' | 'PC';

export type BerthType = 'LB' | 'MB' | 'UB' | 'SL' | 'SU' | 'WS' | 'MS' | 'AS' | 'CABIN' | 'GEN';

export type ReservationStatus =
  | 'Confirmed'
  | 'RAC'
  | 'Waiting List'
  | 'Cancelled'
  | 'Vacant'
  | 'Partially Confirmed';

export type PassengerScenario =
  | 'VALID'
  | 'RAC'
  | 'WAITLIST'
  | 'WRONG_COACH'
  | 'WRONG_BERTH'
  | 'NO_TICKET'
  | 'INVALID_TICKET'
  | 'BEYOND_DESTINATION'
  | 'BERTH_OCCUPIED'
  | 'REQUEST_BERTH_CHANGE'
  | 'COMPLAINT_ASSISTANCE';

export type WeatherCondition = 'Clear' | 'Light Rain' | 'Monsoon' | 'Morning Mist' | 'Haze';

export type EmployeeDesignation =
  | 'Probationary TTE'
  | 'Travelling Ticket Examiner'
  | 'Senior TTE'
  | 'Head TTE'
  | 'Chief Ticket Inspector';

export interface AttendanceRecord {
  id: string;
  date: string;
  trainNumber: string;
  trainName: string;
  reportingStation: string;
  signOnTime: string;
  signOffTime?: string;
  status: 'PRESENT' | 'ON_DUTY' | 'REST_DAY' | 'LEAVE';
  hoursWorked?: number;
}

export interface LeaveRecord {
  id: string;
  type: 'CL' | 'LAP' | 'LHAP' | 'REST';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Approved' | 'Pending';
}

export interface EmployeeNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  category: 'DUTY' | 'CAREER' | 'CONTROL' | 'SYSTEM';
}

export interface EmployeeProfile {
  employeeId: string;
  passwordHash: string;
  salt: string;
  name: string;
  designation: EmployeeDesignation;
  division: string;
  zone: string;
  photoUrl: string;
  experienceXp: number;
  level: number;
  completedDutiesCount: number;
  totalPassengersChecked: number;
  totalIrregularitiesHandled: number;
  totalPenaltiesCollected: number;
  totalVacanciesAllotted: number;
  averageRating: number;
  baseSalarySimulated: number;
  runningAllowanceSimulated: number;
  casualLeaveBalance: number;
  earnedLeaveBalance: number;
  restDaysEarned: number;
  achievements: string[];
  attendanceHistory: AttendanceRecord[];
  leaveHistory: LeaveRecord[];
  notifications: EmployeeNotification[];
  createdAt: string;
  lastLoginAt: string;
}

export interface StationStop {
  code: string;
  name: string;
  arrivalTime: string;
  departureTime: string;
  haltMinutes: number;
  distanceKm: number;
  platform: string;
  day: number;
}

export interface CoachSpec {
  coachId: string; // e.g., B1, S4, C2, H1
  coachClass: CoachClass;
  totalBerths: number;
  label: string;
}

export interface TrainDefinition {
  trainNumber: string;
  trainName: string;
  category: TrainCategory;
  zone: string;
  sourceCode: string;
  sourceName: string;
  destinationCode: string;
  destinationName: string;
  distanceKm: number;
  durationText: string;
  availableClasses: CoachClass[];
  coaches: CoachSpec[];
  stops: StationStop[];
  isSimulatedSchedule: boolean;
  dataSourceLabel: string;
}

export interface PassengerRecord {
  id: string;
  pnr: string;
  coachId: string;
  seatNumber: number;
  berthType: BerthType;
  name: string;
  age: number;
  gender: 'M' | 'F' | 'O';
  boardingCode: string;
  destinationCode: string;
  bookingStatus: string; // e.g. CNF/B2/24, RAC 4, WL 12
  reservationStatus: ReservationStatus;
  idDocumentNumber: string; // Masked simulated ID e.g. AADHAAR-XXXX-4912
  ticketFare: number;
  checked: boolean;
  checkedAt?: string;
  scenario: PassengerScenario;
  reportedIssue?: string;
  irregularityResolved?: boolean;
  penaltyCharged?: number;
  dialoguePrompt: string;
  attireStyle: 'formal' | 'saree' | 'kurta' | 'casual' | 'student' | 'elderly';
  skinTone: string;
  garmentColor: string;
  isSeated: boolean;
  xPos: number; // Position along coach corridor (0..1800px)
  yLane: 'top' | 'aisle' | 'bottom';
  patience: number;
}

export interface VacantBerthSlot {
  coachId: string;
  seatNumber: number;
  berthType: BerthType;
  fromStation: string;
  toStation: string;
  status: 'Vacant' | 'Cancelled' | 'Allotted';
  passengerId?: string;
}

export interface StaffMessage {
  id: string;
  sender: 'Station Master' | 'Train Manager (Guard)' | 'Locomotive Pilot' | 'Control Office' | 'Co-TTE';
  senderName: string;
  channel: string;
  message: string;
  timestamp: string;
  requiresAck?: boolean;
  acknowledged?: boolean;
}

export interface DutyAssignment {
  id: string;
  employeeId: string;
  trainNumber: string;
  trainName: string;
  category: TrainCategory;
  zone: string;
  reportingStationCode: string;
  reportingStationName: string;
  startingStationCode: string;
  startingStationName: string;
  endingStationCode: string;
  endingStationName: string;
  reportingTime: string;
  departureTime: string;
  coachesAssigned: string[];
  instructions: string;
  status: 'ASSIGNED' | 'ON_DUTY' | 'COMPLETED';
  signOnTime?: string;
  signOffTime?: string;
  passengersChecked: number;
  irregularitiesFound: number;
  penaltyCollected: number;
  vacantBerthsReported: number;
  complaintsResolved: number;
  dutyRating?: number;
  diaryNotes?: string;
  isSimulatedRoster: boolean;
}

export interface JourneySimulationState {
  dutyId: string;
  trainNumber: string;
  journeyDate: string;
  currentStopIndex: number;
  segmentProgress: number; // 0 to 1 between currentStopIndex and next
  isHaltedAtStation: boolean;
  haltTimerSeconds: number;
  speedKmph: number;
  simTimeMinutes: number; // Minutes since midnight (0..1440+)
  weather: WeatherCondition;
  activeCoachId: string;
  tteX: number;
  tteY: number;
  tteFacing: 'left' | 'right';
  passengers: PassengerRecord[];
  waitlistQueue: PassengerRecord[];
  staffMessages: StaffMessage[];
  announcementsLog: string[];
  lastSavedAt: string;
}

export interface GameSettings {
  id: 'user_settings';
  masterVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  announcementsEnabled: boolean;
  graphicsQuality: 'FHD_HIGH' | 'MEDIUM' | 'MOBILE_ECO';
  controlScheme: 'AUTO' | 'KEYBOARD' | 'TOUCH';
  showCoachLabels: boolean;
  timeScale: number; // 1x, 2x, 4x journey speed
}
