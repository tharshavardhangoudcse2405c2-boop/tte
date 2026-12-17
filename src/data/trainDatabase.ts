import type { CoachClass, CoachSpec, StationStop, TrainCategory, TrainDefinition } from '../types/railway';

function buildCoaches(composition: { cls: CoachClass; prefix: string; count: number }[]): CoachSpec[] {
  const coaches: CoachSpec[] = [];
  for (const item of composition) {
    for (let i = 1; i <= item.count; i++) {
      const coachId = item.cls === 'PC' ? 'PC' : `${item.prefix}${i}`;
      const berths =
        item.cls === '1A'
          ? 24
          : item.cls === '2A'
          ? 48
          : item.cls === '3A' || item.cls === '3E' || item.cls === 'SL'
          ? 72
          : item.cls === 'EC'
          ? 56
          : item.cls === 'CC'
          ? 78
          : item.cls === 'PC'
          ? 0
          : 90;
      const label =
        item.cls === '1A'
          ? 'AC First Class'
          : item.cls === '2A'
          ? 'AC 2-Tier'
          : item.cls === '3A'
          ? 'AC 3-Tier'
          : item.cls === '3E'
          ? 'AC 3-Tier Economy'
          : item.cls === 'SL'
          ? 'Sleeper Class'
          : item.cls === 'EC'
          ? 'Executive Chair Car'
          : item.cls === 'CC'
          ? 'AC Chair Car'
          : item.cls === '2S'
          ? 'Second Sitting'
          : item.cls === 'PC'
          ? 'Pantry Car'
          : 'General Unreserved';

      coaches.push({
        coachId,
        coachClass: item.cls,
        totalBerths: berths,
        label,
      });
    }
  }
  return coaches;
}

function makeStop(
  code: string,
  name: string,
  arr: string,
  dep: string,
  halt: number,
  km: number,
  platform: string,
  day = 1
): StationStop {
  return {
    code,
    name,
    arrivalTime: arr,
    departureTime: dep,
    haltMinutes: halt,
    distanceKm: km,
    platform,
    day,
  };
}

export const BUILTIN_INDIAN_TRAINS: TrainDefinition[] = [
  {
    trainNumber: '12301',
    trainName: 'Howrah - New Delhi Rajdhani Express',
    category: 'Rajdhani',
    zone: 'Eastern Railway (ER)',
    sourceCode: 'HWH',
    sourceName: 'Howrah Jn',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 1451,
    durationText: '17h 15m',
    availableClasses: ['1A', '2A', '3A'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 3 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: '3A', prefix: 'B', count: 6 },
    ]),
    stops: [
      makeStop('HWH', 'Howrah Jn', 'Origin', '16:50', 0, 0, '9', 1),
      makeStop('ASN', 'Asansol Jn', '19:03', '19:05', 2, 200, '2', 1),
      makeStop('DHN', 'Dhanbad Jn', '20:00', '20:05', 5, 259, '3', 1),
      makeStop('GAYA', 'Gaya Jn', '22:32', '22:35', 3, 458, '1', 1),
      makeStop('DDU', 'Pt. DD Upadhyaya Jn', '00:50', '01:00', 10, 661, '4', 2),
      makeStop('PRYJ', 'Prayagraj Jn', '02:45', '02:48', 3, 814, '1', 2),
      makeStop('CNB', 'Kanpur Central', '04:55', '05:00', 5, 1009, '1', 2),
      makeStop('NDLS', 'New Delhi', '10:05', 'Dest', 0, 1451, '16', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12951',
    trainName: 'Mumbai Central - New Delhi Tejas Rajdhani',
    category: 'Rajdhani',
    zone: 'Western Railway (WR)',
    sourceCode: 'MMCT',
    sourceName: 'Mumbai Central',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 1386,
    durationText: '15h 32m',
    availableClasses: ['1A', '2A', '3A'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 4 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: '3A', prefix: 'B', count: 6 },
    ]),
    stops: [
      makeStop('MMCT', 'Mumbai Central', 'Origin', '17:00', 0, 0, '1', 1),
      makeStop('BVI', 'Borivali', '17:22', '17:24', 2, 30, '6', 1),
      makeStop('ST', 'Surat', '19:43', '19:48', 5, 263, '1', 1),
      makeStop('BRC', 'Vadodara Jn', '21:05', '21:15', 10, 392, '2', 1),
      makeStop('RTM', 'Ratlam Jn', '00:25', '00:28', 3, 654, '4', 2),
      makeStop('KOTA', 'Kota Jn', '03:15', '03:25', 10, 920, '2', 2),
      makeStop('NDLS', 'New Delhi', '08:32', 'Dest', 0, 1386, '3', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12002',
    trainName: 'New Delhi - Rani Kamalapati Shatabdi Express',
    category: 'Shatabdi',
    zone: 'Northern Railway (NR)',
    sourceCode: 'NDLS',
    sourceName: 'New Delhi',
    destinationCode: 'RKMP',
    destinationName: 'Rani Kamalapati',
    distanceKm: 709,
    durationText: '08h 35m',
    availableClasses: ['EC', 'CC'],
    coaches: buildCoaches([
      { cls: 'EC', prefix: 'E', count: 2 },
      { cls: 'CC', prefix: 'C', count: 8 },
    ]),
    stops: [
      makeStop('NDLS', 'New Delhi', 'Origin', '06:00', 0, 0, '1', 1),
      makeStop('MTJ', 'Mathura Jn', '07:17', '07:19', 2, 141, '1', 1),
      makeStop('AGC', 'Agra Cantt', '07:50', '07:55', 5, 195, '1', 1),
      makeStop('GWL', 'Gwalior Jn', '09:05', '09:10', 5, 313, '1', 1),
      makeStop('VGLJ', 'Virangana Lakshmibai Jhansi', '10:20', '10:28', 8, 410, '2', 1),
      makeStop('BPL', 'Bhopal Jn', '14:10', '14:18', 8, 702, '1', 1),
      makeStop('RKMP', 'Rani Kamalapati', '14:35', 'Dest', 0, 709, '1', 1),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '22436',
    trainName: 'New Delhi - Varanasi Vande Bharat Express',
    category: 'Vande Bharat',
    zone: 'Northern Railway (NR)',
    sourceCode: 'NDLS',
    sourceName: 'New Delhi',
    destinationCode: 'BSB',
    destinationName: 'Varanasi Jn',
    distanceKm: 759,
    durationText: '08h 00m',
    availableClasses: ['EC', 'CC'],
    coaches: buildCoaches([
      { cls: 'EC', prefix: 'E', count: 2 },
      { cls: 'CC', prefix: 'C', count: 8 },
    ]),
    stops: [
      makeStop('NDLS', 'New Delhi', 'Origin', '06:00', 0, 0, '16', 1),
      makeStop('CNB', 'Kanpur Central', '10:08', '10:10', 2, 440, '1', 1),
      makeStop('PRYJ', 'Prayagraj Jn', '12:08', '12:10', 2, 634, '1', 1),
      makeStop('BSB', 'Varanasi Jn', '14:00', 'Dest', 0, 759, '1', 1),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '20901',
    trainName: 'Mumbai Central - Gandhinagar Vande Bharat',
    category: 'Vande Bharat',
    zone: 'Western Railway (WR)',
    sourceCode: 'MMCT',
    sourceName: 'Mumbai Central',
    destinationCode: 'GNC',
    destinationName: 'Gandhinagar Capital',
    distanceKm: 522,
    durationText: '06h 25m',
    availableClasses: ['EC', 'CC'],
    coaches: buildCoaches([
      { cls: 'EC', prefix: 'E', count: 2 },
      { cls: 'CC', prefix: 'C', count: 8 },
    ]),
    stops: [
      makeStop('MMCT', 'Mumbai Central', 'Origin', '06:00', 0, 0, '3', 1),
      makeStop('ST', 'Surat', '08:50', '08:53', 3, 263, '1', 1),
      makeStop('BRC', 'Vadodara Jn', '10:10', '10:13', 3, 392, '2', 1),
      makeStop('ADI', 'Ahmedabad Jn', '11:25', '11:30', 5, 492, '1', 1),
      makeStop('GNC', 'Gandhinagar Capital', '12:25', 'Dest', 0, 522, '1', 1),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12259',
    trainName: 'Sealdah - Bikaner Duronto Express',
    category: 'Duronto',
    zone: 'Eastern Railway (ER)',
    sourceCode: 'SDAH',
    sourceName: 'Sealdah',
    destinationCode: 'BKN',
    destinationName: 'Bikaner Jn',
    distanceKm: 1933,
    durationText: '25h 55m',
    availableClasses: ['1A', '2A', '3A'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: '3A', prefix: 'B', count: 6 },
    ]),
    stops: [
      makeStop('SDAH', 'Sealdah', 'Origin', '17:00', 0, 0, '9', 1),
      makeStop('DHN', 'Dhanbad Jn', '20:20', '20:25', 5, 259, '2', 1),
      makeStop('DDU', 'Pt. DD Upadhyaya Jn', '01:05', '01:15', 10, 661, '3', 2),
      makeStop('CNB', 'Kanpur Central', '05:10', '05:15', 5, 1009, '2', 2),
      makeStop('NDLS', 'New Delhi', '11:00', '11:25', 25, 1451, '7', 2),
      makeStop('BKN', 'Bikaner Jn', '18:55', 'Dest', 0, 1933, '1', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12909',
    trainName: 'Bandra Terminus - Hazrat Nizamuddin Garib Rath',
    category: 'Garib Rath',
    zone: 'Western Railway (WR)',
    sourceCode: 'BDTS',
    sourceName: 'Bandra Terminus',
    destinationCode: 'NZM',
    destinationName: 'Hazrat Nizamuddin',
    distanceKm: 1366,
    durationText: '16h 40m',
    availableClasses: ['3A'],
    coaches: buildCoaches([{ cls: '3A', prefix: 'G', count: 8 }]),
    stops: [
      makeStop('BDTS', 'Bandra Terminus', 'Origin', '17:30', 0, 0, '4', 1),
      makeStop('ST', 'Surat', '20:20', '20:25', 5, 252, '2', 1),
      makeStop('BRC', 'Vadodara Jn', '21:50', '21:58', 8, 381, '3', 1),
      makeStop('KOTA', 'Kota Jn', '04:10', '04:20', 10, 909, '1', 2),
      makeStop('NZM', 'Hazrat Nizamuddin', '10:10', 'Dest', 0, 1366, '5', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12595',
    trainName: 'Gorakhpur - Anand Vihar Humsafar Express',
    category: 'Humsafar',
    zone: 'North Eastern Railway (NER)',
    sourceCode: 'GKP',
    sourceName: 'Gorakhpur Jn',
    destinationCode: 'ANVT',
    destinationName: 'Anand Vihar Terminal',
    distanceKm: 763,
    durationText: '12h 25m',
    availableClasses: ['3A', 'SL'],
    coaches: buildCoaches([
      { cls: '3A', prefix: 'B', count: 6 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: 'SL', prefix: 'S', count: 2 },
    ]),
    stops: [
      makeStop('GKP', 'Gorakhpur Jn', 'Origin', '20:00', 0, 0, '2', 1),
      makeStop('BST', 'Basti', '20:58', '21:00', 2, 64, '1', 1),
      makeStop('GD', 'Gonda Jn', '22:15', '22:20', 5, 152, '2', 1),
      makeStop('LKO', 'Lucknow Charbagh', '00:45', '00:55', 10, 270, '3', 2),
      makeStop('CNB', 'Kanpur Central', '02:20', '02:25', 5, 344, '4', 2),
      makeStop('ANVT', 'Anand Vihar Terminal', '08:25', 'Dest', 0, 763, '2', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '15557',
    trainName: 'Darbhanga - Anand Vihar Amrit Bharat Express',
    category: 'Amrit Bharat',
    zone: 'East Central Railway (ECR)',
    sourceCode: 'DBG',
    sourceName: 'Darbhanga Jn',
    destinationCode: 'ANVT',
    destinationName: 'Anand Vihar Terminal',
    distanceKm: 1137,
    durationText: '21h 35m',
    availableClasses: ['SL', 'GS'],
    coaches: buildCoaches([
      { cls: 'GS', prefix: 'D', count: 3 },
      { cls: 'SL', prefix: 'S', count: 7 },
    ]),
    stops: [
      makeStop('DBG', 'Darbhanga Jn', 'Origin', '15:00', 0, 0, '1', 1),
      makeStop('SMI', 'Sitamarhi', '16:05', '16:10', 5, 67, '1', 1),
      makeStop('GKP', 'Gorakhpur Jn', '23:10', '23:20', 10, 385, '4', 1),
      makeStop('AY', 'Ayodhya Dham Jn', '02:25', '02:30', 5, 550, '1', 2),
      makeStop('LKO', 'Lucknow Charbagh', '05:00', '05:10', 10, 680, '6', 2),
      makeStop('CNB', 'Kanpur Central', '06:50', '06:55', 5, 754, '3', 2),
      makeStop('ANVT', 'Anand Vihar Terminal', '12:35', 'Dest', 0, 1137, '4', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12621',
    trainName: 'MGR Chennai Central - New Delhi Tamil Nadu Express',
    category: 'Superfast',
    zone: 'Southern Railway (SR)',
    sourceCode: 'MAS',
    sourceName: 'MGR Chennai Central',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 2182,
    durationText: '32h 35m',
    availableClasses: ['1A', '2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: 'SL', prefix: 'S', count: 4 },
      { cls: 'GS', prefix: 'D', count: 1 },
    ]),
    stops: [
      makeStop('MAS', 'MGR Chennai Central', 'Origin', '22:00', 0, 0, '4', 1),
      makeStop('BZA', 'Vijayawada Jn', '04:15', '04:25', 10, 431, '6', 2),
      makeStop('WL', 'Warangal', '07:20', '07:22', 2, 639, '1', 2),
      makeStop('BPQ', 'Balharshah', '11:15', '11:20', 5, 885, '2', 2),
      makeStop('NGP', 'Nagpur Jn', '14:15', '14:20', 5, 1094, '1', 2),
      makeStop('BPL', 'Bhopal Jn', '19:45', '19:55', 10, 1483, '2', 2),
      makeStop('VGLJ', 'Jhansi Jn', '23:25', '23:33', 8, 1774, '1', 2),
      makeStop('AGC', 'Agra Cantt', '02:55', '03:00', 5, 1988, '3', 3),
      makeStop('NDLS', 'New Delhi', '06:35', 'Dest', 0, 2182, '5', 3),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12417',
    trainName: 'Prayagraj - New Delhi Prayagraj Express',
    category: 'Superfast',
    zone: 'North Central Railway (NCR)',
    sourceCode: 'PRYJ',
    sourceName: 'Prayagraj Jn',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 634,
    durationText: '09h 10m',
    availableClasses: ['1A', '2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'SL', prefix: 'S', count: 4 },
    ]),
    stops: [
      makeStop('PRYJ', 'Prayagraj Jn', 'Origin', '22:10', 0, 0, '1', 1),
      makeStop('FTP', 'Fatehpur', '23:33', '23:35', 2, 117, '1', 1),
      makeStop('CNB', 'Kanpur Central', '00:55', '01:00', 5, 195, '3', 2),
      makeStop('ALJN', 'Aligarh Jn', '04:30', '04:32', 2, 508, '2', 2),
      makeStop('GZB', 'Ghaziabad', '06:15', '06:17', 2, 614, '1', 2),
      makeStop('NDLS', 'New Delhi', '07:00', 'Dest', 0, 634, '12', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12627',
    trainName: 'KSR Bengaluru - New Delhi Karnataka Express',
    category: 'Superfast',
    zone: 'South Western Railway (SWR)',
    sourceCode: 'SBC',
    sourceName: 'KSR Bengaluru',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 2368,
    durationText: '38h 50m',
    availableClasses: ['1A', '2A', '3A', 'SL'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: 'SL', prefix: 'S', count: 4 },
    ]),
    stops: [
      makeStop('SBC', 'KSR Bengaluru', 'Origin', '19:20', 0, 0, '1', 1),
      makeStop('DMM', 'Dharmavaram Jn', '22:55', '23:00', 5, 197, '1', 1),
      makeStop('GTL', 'Guntakal Jn', '00:40', '00:45', 5, 298, '2', 2),
      makeStop('MMR', 'Manmad Jn', '13:45', '13:50', 5, 1143, '3', 2),
      makeStop('BSL', 'Bhusaval Jn', '16:10', '16:15', 5, 1327, '4', 2),
      makeStop('ET', 'Itarsi Jn', '21:15', '21:25', 10, 1633, '2', 2),
      makeStop('BPL', 'Bhopal Jn', '22:55', '23:05', 10, 1725, '1', 2),
      makeStop('NDLS', 'New Delhi', '09:00', 'Dest', 0, 2368, '6', 3),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12137',
    trainName: 'Mumbai CSMT - Firozpur Punjab Mail',
    category: 'Mail',
    zone: 'Central Railway (CR)',
    sourceCode: 'CSMT',
    sourceName: 'Mumbai CSMT',
    destinationCode: 'FZR',
    destinationName: 'Firozpur Cantt',
    distanceKm: 1930,
    durationText: '33h 40m',
    availableClasses: ['1A', '2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: 'SL', prefix: 'S', count: 4 },
    ]),
    stops: [
      makeStop('CSMT', 'Mumbai CSMT', 'Origin', '19:35', 0, 0, '18', 1),
      makeStop('DR', 'Dadar', '19:48', '19:50', 2, 9, '5', 1),
      makeStop('NK', 'Nashik Road', '22:55', '23:00', 5, 187, '2', 1),
      makeStop('BSL', 'Bhusaval Jn', '02:35', '02:40', 5, 444, '3', 2),
      makeStop('BPL', 'Bhopal Jn', '09:20', '09:30', 10, 842, '2', 2),
      makeStop('AGC', 'Agra Cantt', '17:50', '17:55', 5, 1347, '1', 2),
      makeStop('NDLS', 'New Delhi', '21:25', '21:40', 15, 1542, '4', 2),
      makeStop('FZR', 'Firozpur Cantt', '05:15', 'Dest', 0, 1930, '1', 3),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '13005',
    trainName: 'Howrah - Amritsar Mail',
    category: 'Mail',
    zone: 'Eastern Railway (ER)',
    sourceCode: 'HWH',
    sourceName: 'Howrah Jn',
    destinationCode: 'ASR',
    destinationName: 'Amritsar Jn',
    distanceKm: 1911,
    durationText: '37h 25m',
    availableClasses: ['1A', '2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 3 },
      { cls: 'SL', prefix: 'S', count: 5 },
    ]),
    stops: [
      makeStop('HWH', 'Howrah Jn', 'Origin', '19:15', 0, 0, '8', 1),
      makeStop('PNBE', 'Patna Jn', '03:40', '03:50', 10, 532, '1', 2),
      makeStop('BSB', 'Varanasi Jn', '09:15', '09:25', 10, 761, '2', 2),
      makeStop('LKO', 'Lucknow Charbagh', '15:40', '15:50', 10, 1084, '3', 2),
      makeStop('SRE', 'Saharanpur', '00:50', '01:00', 10, 1603, '1', 3),
      makeStop('LDH', 'Ludhiana Jn', '05:45', '05:55', 10, 1775, '2', 3),
      makeStop('ASR', 'Amritsar Jn', '08:40', 'Dest', 0, 1911, '1', 3),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '11019',
    trainName: 'Mumbai CSMT - Bhubaneswar Konark Express',
    category: 'Express',
    zone: 'Central Railway (CR)',
    sourceCode: 'CSMT',
    sourceName: 'Mumbai CSMT',
    destinationCode: 'BBS',
    destinationName: 'Bhubaneswar',
    distanceKm: 1931,
    durationText: '37h 20m',
    availableClasses: ['2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: 'SL', prefix: 'S', count: 5 },
    ]),
    stops: [
      makeStop('CSMT', 'Mumbai CSMT', 'Origin', '14:00', 0, 0, '12', 1),
      makeStop('PUNE', 'Pune Jn', '17:50', '17:55', 5, 192, '2', 1),
      makeStop('SC', 'Secunderabad Jn', '04:05', '04:20', 15, 789, '1', 2),
      makeStop('BZA', 'Vijayawada Jn', '10:30', '10:40', 10, 1140, '3', 2),
      makeStop('VSKP', 'Visakhapatnam', '17:05', '17:25', 20, 1490, '4', 2),
      makeStop('BBS', 'Bhubaneswar', '03:20', 'Dest', 0, 1931, '1', 3),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '19019',
    trainName: 'Bandra Terminus - Haridwar Express',
    category: 'Express',
    zone: 'Western Railway (WR)',
    sourceCode: 'BDTS',
    sourceName: 'Bandra Terminus',
    destinationCode: 'HW',
    destinationName: 'Haridwar Jn',
    distanceKm: 1621,
    durationText: '32h 15m',
    availableClasses: ['2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '2A', prefix: 'A', count: 1 },
      { cls: '3A', prefix: 'B', count: 3 },
      { cls: 'SL', prefix: 'S', count: 6 },
      { cls: 'GS', prefix: 'D', count: 2 },
    ]),
    stops: [
      makeStop('BDTS', 'Bandra Terminus', 'Origin', '00:05', 0, 0, '3', 1),
      makeStop('ST', 'Surat', '04:15', '04:20', 5, 252, '1', 1),
      makeStop('RTM', 'Ratlam Jn', '10:45', '10:55', 10, 642, '2', 1),
      makeStop('KOTA', 'Kota Jn', '16:15', '16:25', 10, 908, '1', 1),
      makeStop('NZM', 'Hazrat Nizamuddin', '02:35', '02:50', 15, 1366, '2', 2),
      makeStop('HW', 'Haridwar Jn', '08:20', 'Dest', 0, 1621, '1', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12801',
    trainName: 'Puri - New Delhi Purushottam Express',
    category: 'Superfast',
    zone: 'East Coast Railway (ECoR)',
    sourceCode: 'PURI',
    sourceName: 'Puri',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 1858,
    durationText: '30h 15m',
    availableClasses: ['2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: 'SL', prefix: 'S', count: 5 },
    ]),
    stops: [
      makeStop('PURI', 'Puri', 'Origin', '21:55', 0, 0, '1', 1),
      makeStop('BBS', 'Bhubaneswar', '23:05', '23:10', 5, 63, '2', 1),
      makeStop('TATA', 'Tatanagar Jn', '06:25', '06:35', 10, 502, '1', 2),
      makeStop('GAYA', 'Gaya Jn', '13:45', '13:50', 5, 898, '2', 2),
      makeStop('PRYJ', 'Prayagraj Jn', '19:20', '19:30', 10, 1224, '4', 2),
      makeStop('NDLS', 'New Delhi', '04:00', 'Dest', 0, 1858, '8', 3),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12723',
    trainName: 'Hyderabad - New Delhi Telangana Express',
    category: 'Superfast',
    zone: 'South Central Railway (SCR)',
    sourceCode: 'HYB',
    sourceName: 'Hyderabad Deccan',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 1677,
    durationText: '25h 50m',
    availableClasses: ['1A', '2A', '3A', 'SL'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'SL', prefix: 'S', count: 4 },
    ]),
    stops: [
      makeStop('HYB', 'Hyderabad Deccan', 'Origin', '06:25', 0, 0, '2', 1),
      makeStop('SC', 'Secunderabad Jn', '06:45', '06:55', 10, 10, '1', 1),
      makeStop('NGP', 'Nagpur Jn', '15:25', '15:35', 10, 588, '2', 1),
      makeStop('BPL', 'Bhopal Jn', '21:15', '21:25', 10, 977, '3', 1),
      makeStop('NDLS', 'New Delhi', '08:15', 'Dest', 0, 1677, '2', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '16525',
    trainName: 'Kanyakumari - KSR Bengaluru Island Express',
    category: 'Express',
    zone: 'Southern Railway (SR)',
    sourceCode: 'CAPE',
    sourceName: 'Kanyakumari',
    destinationCode: 'SBC',
    destinationName: 'KSR Bengaluru',
    distanceKm: 944,
    durationText: '20h 25m',
    availableClasses: ['2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '2A', prefix: 'A', count: 1 },
      { cls: '3A', prefix: 'B', count: 3 },
      { cls: 'SL', prefix: 'S', count: 6 },
    ]),
    stops: [
      makeStop('CAPE', 'Kanyakumari', 'Origin', '10:10', 0, 0, '1', 1),
      makeStop('TVC', 'Thiruvananthapuram Central', '12:45', '12:55', 10, 87, '1', 1),
      makeStop('ERS', 'Ernakulam Jn', '17:50', '18:00', 10, 294, '3', 1),
      makeStop('CBE', 'Coimbatore Jn', '22:15', '22:20', 5, 488, '1', 1),
      makeStop('SBC', 'KSR Bengaluru', '06:35', 'Dest', 0, 944, '5', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '54471',
    trainName: 'Delhi - Rishikesh Passenger',
    category: 'Passenger',
    zone: 'Northern Railway (NR)',
    sourceCode: 'DLI',
    sourceName: 'Old Delhi Jn',
    destinationCode: 'RKSH',
    destinationName: 'Rishikesh',
    distanceKm: 271,
    durationText: '08h 15m',
    availableClasses: ['GS', '2S'],
    coaches: buildCoaches([
      { cls: '2S', prefix: 'D', count: 3 },
      { cls: 'GS', prefix: 'G', count: 4 },
    ]),
    stops: [
      makeStop('DLI', 'Old Delhi Jn', 'Origin', '07:45', 0, 0, '10', 1),
      makeStop('GZB', 'Ghaziabad', '08:30', '08:32', 2, 20, '2', 1),
      makeStop('MTC', 'Meerut City', '09:45', '09:50', 5, 67, '1', 1),
      makeStop('MOZ', 'Muzaffarnagar', '11:05', '11:08', 3, 123, '1', 1),
      makeStop('HW', 'Haridwar Jn', '14:40', '14:55', 15, 247, '4', 1),
      makeStop('RKSH', 'Rishikesh', '16:00', 'Dest', 0, 271, '1', 1),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '64101',
    trainName: 'Ghaziabad - New Delhi MEMU',
    category: 'MEMU',
    zone: 'Northern Railway (NR)',
    sourceCode: 'GZB',
    sourceName: 'Ghaziabad',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 26,
    durationText: '00h 55m',
    availableClasses: ['GS'],
    coaches: buildCoaches([{ cls: 'GS', prefix: 'M', count: 6 }]),
    stops: [
      makeStop('GZB', 'Ghaziabad', 'Origin', '07:10', 0, 0, '4', 1),
      makeStop('SBB', 'Sahibabad', '07:20', '07:21', 1, 7, '2', 1),
      makeStop('CSB', 'Shivaji Bridge', '07:52', '07:53', 1, 24, '1', 1),
      makeStop('NDLS', 'New Delhi', '08:05', 'Dest', 0, 26, '11', 1),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Local Service)',
  },
  {
    trainNumber: '74021',
    trainName: 'Delhi - Shamli DEMU',
    category: 'DEMU',
    zone: 'Northern Railway (NR)',
    sourceCode: 'DLI',
    sourceName: 'Old Delhi Jn',
    destinationCode: 'SMQL',
    destinationName: 'Shamli',
    distanceKm: 95,
    durationText: '02h 55m',
    availableClasses: ['GS'],
    coaches: buildCoaches([{ cls: 'GS', prefix: 'DM', count: 6 }]),
    stops: [
      makeStop('DLI', 'Old Delhi Jn', 'Origin', '08:15', 0, 0, '6', 1),
      makeStop('DSA', 'Delhi Shahdara', '08:30', '08:32', 2, 7, '3', 1),
      makeStop('BPM', 'Bagpat Road', '09:30', '09:32', 2, 42, '1', 1),
      makeStop('BTU', 'Baraut', '10:05', '10:07', 2, 57, '1', 1),
      makeStop('SMQL', 'Shamli', '11:10', 'Dest', 0, 95, '1', 1),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Regional Service)',
  },
  {
    trainNumber: '12423',
    trainName: 'Dibrugarh - New Delhi Rajdhani Express',
    category: 'Rajdhani',
    zone: 'Northeast Frontier Railway (NFR)',
    sourceCode: 'DBRG',
    sourceName: 'Dibrugarh',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 2438,
    durationText: '38h 00m',
    availableClasses: ['1A', '2A', '3A'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 3 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: '3A', prefix: 'B', count: 6 },
    ]),
    stops: [
      makeStop('DBRG', 'Dibrugarh', 'Origin', '20:35', 0, 0, '1', 1),
      makeStop('GHY', 'Guwahati', '06:30', '06:45', 15, 558, '1', 2),
      makeStop('NJP', 'New Jalpaiguri', '13:15', '13:25', 10, 964, '2', 2),
      makeStop('PPTA', 'Patliputra', '21:50', '22:00', 10, 1439, '1', 2),
      makeStop('NDLS', 'New Delhi', '10:30', 'Dest', 0, 2438, '14', 3),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12859',
    trainName: 'Mumbai CSMT - Howrah Gitanjali Express',
    category: 'Superfast',
    zone: 'South Eastern Railway (SER)',
    sourceCode: 'CSMT',
    sourceName: 'Mumbai CSMT',
    destinationCode: 'HWH',
    destinationName: 'Howrah Jn',
    distanceKm: 1968,
    durationText: '30h 50m',
    availableClasses: ['2A', '3A', 'SL', 'GS'],
    coaches: buildCoaches([
      { cls: '2A', prefix: 'A', count: 2 },
      { cls: '3A', prefix: 'B', count: 4 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: 'SL', prefix: 'S', count: 5 },
    ]),
    stops: [
      makeStop('CSMT', 'Mumbai CSMT', 'Origin', '06:00', 0, 0, '14', 1),
      makeStop('BSL', 'Bhusaval Jn', '12:55', '13:00', 5, 444, '2', 1),
      makeStop('NGP', 'Nagpur Jn', '18:55', '19:00', 5, 837, '3', 1),
      makeStop('R', 'Raipur Jn', '23:35', '23:40', 5, 1138, '1', 1),
      makeStop('TATA', 'Tatanagar Jn', '08:15', '08:25', 10, 1719, '2', 2),
      makeStop('HWH', 'Howrah Jn', '12:50', 'Dest', 0, 1968, '17', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
  {
    trainNumber: '12957',
    trainName: 'Ahmedabad - New Delhi Swarna Jayanti Rajdhani',
    category: 'Rajdhani',
    zone: 'Western Railway (WR)',
    sourceCode: 'ADI',
    sourceName: 'Ahmedabad Jn',
    destinationCode: 'NDLS',
    destinationName: 'New Delhi',
    distanceKm: 934,
    durationText: '13h 45m',
    availableClasses: ['1A', '2A', '3A'],
    coaches: buildCoaches([
      { cls: '1A', prefix: 'H', count: 1 },
      { cls: '2A', prefix: 'A', count: 3 },
      { cls: 'PC', prefix: 'PC', count: 1 },
      { cls: '3A', prefix: 'B', count: 6 },
    ]),
    stops: [
      makeStop('ADI', 'Ahmedabad Jn', 'Origin', '17:45', 0, 0, '1', 1),
      makeStop('ABR', 'Abu Road', '20:40', '20:45', 5, 186, '1', 1),
      makeStop('AII', 'Ajmer Jn', '00:50', '01:00', 10, 491, '2', 2),
      makeStop('JP', 'Jaipur Jn', '02:55', '03:05', 10, 626, '1', 2),
      makeStop('GGN', 'Gurgaon', '06:45', '06:47', 2, 902, '1', 2),
      makeStop('NDLS', 'New Delhi', '07:30', 'Dest', 0, 934, '2', 2),
    ],
    isSimulatedSchedule: true,
    dataSourceLabel: 'Simulated Timetable & Coach Roster (Reference Trunk Route)',
  },
];

export const ALL_TRAIN_CATEGORIES: TrainCategory[] = [
  'Rajdhani',
  'Shatabdi',
  'Vande Bharat',
  'Duronto',
  'Garib Rath',
  'Humsafar',
  'Amrit Bharat',
  'Superfast',
  'Express',
  'Mail',
  'Passenger',
  'MEMU',
  'DEMU',
];

export const INDIAN_RAILWAY_ZONES = [
  'Northern Railway (NR)',
  'Western Railway (WR)',
  'Central Railway (CR)',
  'Southern Railway (SR)',
  'Eastern Railway (ER)',
  'East Central Railway (ECR)',
  'East Coast Railway (ECoR)',
  'North Central Railway (NCR)',
  'North Eastern Railway (NER)',
  'Northeast Frontier Railway (NFR)',
  'North Western Railway (NWR)',
  'South Central Railway (SCR)',
  'South Eastern Railway (SER)',
  'South East Central Railway (SECR)',
  'South Western Railway (SWR)',
  'West Central Railway (WCR)',
];

/**
 * Scalable parser for importing external Indian Railways JSON or CSV datasets.
 */
export function parseImportedTrains(rawText: string): TrainDefinition[] {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Input is empty.');
  }

  // Try JSON first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    return arr.map((item: Partial<TrainDefinition>, idx: number) => {
      if (!item.trainNumber || !item.trainName) {
        throw new Error(`Row ${idx + 1} is missing trainNumber or trainName.`);
      }
      const classes: CoachClass[] =
        Array.isArray(item.availableClasses) && item.availableClasses.length > 0
          ? item.availableClasses
          : ['3A', 'SL'];
      const coaches =
        Array.isArray(item.coaches) && item.coaches.length > 0
          ? item.coaches
          : buildCoaches(
              classes.map((cls, cIdx) => ({
                cls,
                prefix: cls === 'SL' ? 'S' : cls === '3A' ? 'B' : cls === '2A' ? 'A' : `C${cIdx}`,
                count: 2,
              }))
            );

      const srcCode = item.sourceCode || 'SRC';
      const dstCode = item.destinationCode || 'DST';
      const stops =
        Array.isArray(item.stops) && item.stops.length >= 2
          ? item.stops
          : [
              makeStop(srcCode, item.sourceName || srcCode, 'Origin', '08:00', 0, 0, '1', 1),
              makeStop(
                dstCode,
                item.destinationName || dstCode,
                '20:00',
                'Dest',
                0,
                item.distanceKm || 600,
                '1',
                1
              ),
            ];

      return {
        trainNumber: String(item.trainNumber),
        trainName: String(item.trainName),
        category: item.category || 'Express',
        zone: item.zone || 'Northern Railway (NR)',
        sourceCode: srcCode,
        sourceName: item.sourceName || srcCode,
        destinationCode: dstCode,
        destinationName: item.destinationName || dstCode,
        distanceKm: Number(item.distanceKm) || 600,
        durationText: item.durationText || '12h 00m',
        availableClasses: classes,
        coaches,
        stops,
        isSimulatedSchedule: item.isSimulatedSchedule ?? true,
        dataSourceLabel: item.dataSourceLabel || 'Imported Custom Train Dataset',
      };
    });
  }

  // Fallback CSV: trainNumber,trainName,category,zone,sourceCode,sourceName,destinationCode,destinationName,distanceKm
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one train row.');
  }
  const results: TrainDefinition[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (cols.length < 8) continue;
    const [trainNumber, trainName, category, zone, sourceCode, sourceName, destinationCode, destinationName, dist] = cols;
    const classes: CoachClass[] = category === 'Rajdhani' ? ['1A', '2A', '3A'] : category === 'Shatabdi' ? ['EC', 'CC'] : ['2A', '3A', 'SL'];
    results.push({
      trainNumber,
      trainName,
      category: (category as TrainCategory) || 'Express',
      zone: zone || 'Northern Railway (NR)',
      sourceCode,
      sourceName,
      destinationCode,
      destinationName,
      distanceKm: Number(dist) || 500,
      durationText: '10h 00m',
      availableClasses: classes,
      coaches: buildCoaches(
        classes.map((cls) => ({
          cls,
          prefix: cls === 'SL' ? 'S' : cls === '3A' ? 'B' : cls === '2A' ? 'A' : cls === '1A' ? 'H' : 'C',
          count: 3,
        }))
      ),
      stops: [
        makeStop(sourceCode, sourceName, 'Origin', '07:00', 0, 0, '1', 1),
        makeStop(destinationCode, destinationName, '17:00', 'Dest', 0, Number(dist) || 500, '1', 1),
      ],
      isSimulatedSchedule: true,
      dataSourceLabel: 'Imported CSV Train Dataset',
    });
  }
  if (results.length === 0) {
    throw new Error('No valid CSV rows parsed.');
  }
  return results;
}
