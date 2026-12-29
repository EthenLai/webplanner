export interface DefaultHoliday {
  date: string;
  name: string;
  region: string;
}

export const DEFAULT_TAGS = [
  { name: 'School', color: '#007AFF', emoji: '🎓', sort_order: 0 },
  { name: 'Personal', color: '#34C759', emoji: '🌿', sort_order: 1 },
  { name: 'Work', color: '#FF9500', emoji: '💼', sort_order: 2 },
  { name: 'Others', color: '#8E8E93', emoji: '📌', sort_order: 3 },
];

export const DEFAULT_SETTINGS = {
  appearance: 'auto',
  morningHour: 6,
  nightHour: 18,
  timezone: 'Asia/Kuala_Lumpur',
  timeRangeStart: 6,
  timeRangeEnd: 23,
  dateFormat: 'YYYY-MM-DD',
  timeFormat: '24h',
  weekStart: 1,
  showDetails: true,
  hideWeekend: false,
  multiWeekCount: 3,
  showAlternativeCalendar: true,
  showPublicHolidays: true,
  activeSemesterId: null,
};

export const MALAYSIA_PUBLIC_HOLIDAYS: DefaultHoliday[] = [
  // 2025
  { date: '2025-01-01', name: "New Year's Day", region: 'MY' },
  { date: '2025-01-29', name: 'Chinese New Year', region: 'MY' },
  { date: '2025-01-30', name: 'Chinese New Year (Day 2)', region: 'MY' },
  { date: '2025-02-01', name: 'Federal Territory Day', region: 'MY' },
  { date: '2025-02-11', name: 'Thaipusam', region: 'MY' },
  { date: '2025-03-18', name: 'Nuzul Al-Quran', region: 'MY' },
  { date: '2025-03-31', name: 'Hari Raya Aidilfitri', region: 'MY' },
  { date: '2025-04-01', name: 'Hari Raya Aidilfitri (Day 2)', region: 'MY' },
  { date: '2025-05-01', name: 'Labour Day', region: 'MY' },
  { date: '2025-05-12', name: 'Wesak Day', region: 'MY' },
  { date: '2025-06-02', name: "Yang di-Pertuan Agong's Birthday", region: 'MY' },
  { date: '2025-06-07', name: 'Hari Raya Haji', region: 'MY' },
  { date: '2025-06-27', name: 'Awal Muharram', region: 'MY' },
  { date: '2025-08-31', name: 'Merdeka Day', region: 'MY' },
  { date: '2025-09-05', name: "Prophet Muhammad's Birthday", region: 'MY' },
  { date: '2025-09-16', name: 'Malaysia Day', region: 'MY' },
  { date: '2025-10-20', name: 'Deepavali', region: 'MY' },
  { date: '2025-12-25', name: 'Christmas Day', region: 'MY' },

  // 2026
  { date: '2026-01-01', name: "New Year's Day", region: 'MY' },
  { date: '2026-02-01', name: 'Federal Territory Day / Thaipusam', region: 'MY' },
  { date: '2026-02-17', name: 'Chinese New Year', region: 'MY' },
  { date: '2026-02-18', name: 'Chinese New Year (Day 2)', region: 'MY' },
  { date: '2026-03-07', name: 'Nuzul Al-Quran', region: 'MY' },
  { date: '2026-03-21', name: 'Hari Raya Aidilfitri', region: 'MY' },
  { date: '2026-03-22', name: 'Hari Raya Aidilfitri (Day 2)', region: 'MY' },
  { date: '2026-05-01', name: 'Labour Day', region: 'MY' },
  { date: '2026-05-27', name: 'Hari Raya Haji', region: 'MY' },
  { date: '2026-05-31', name: 'Wesak Day', region: 'MY' },
  { date: '2026-06-01', name: "Yang di-Pertuan Agong's Birthday", region: 'MY' },
  { date: '2026-06-17', name: 'Awal Muharram', region: 'MY' },
  { date: '2026-08-25', name: "Prophet Muhammad's Birthday", region: 'MY' },
  { date: '2026-08-31', name: 'Merdeka Day', region: 'MY' },
  { date: '2026-09-16', name: 'Malaysia Day', region: 'MY' },
  { date: '2026-11-08', name: 'Deepavali', region: 'MY' },
  { date: '2026-12-25', name: 'Christmas Day', region: 'MY' },

  // 2027
  { date: '2027-01-01', name: "New Year's Day", region: 'MY' },
  { date: '2027-01-22', name: 'Thaipusam', region: 'MY' },
  { date: '2027-02-01', name: 'Federal Territory Day', region: 'MY' },
  { date: '2027-02-06', name: 'Chinese New Year', region: 'MY' },
  { date: '2027-02-07', name: 'Chinese New Year (Day 2)', region: 'MY' },
  { date: '2027-02-24', name: 'Nuzul Al-Quran', region: 'MY' },
  { date: '2027-03-10', name: 'Hari Raya Aidilfitri', region: 'MY' },
  { date: '2027-03-11', name: 'Hari Raya Aidilfitri (Day 2)', region: 'MY' },
  { date: '2027-05-01', name: 'Labour Day', region: 'MY' },
  { date: '2027-05-17', name: 'Hari Raya Haji', region: 'MY' },
  { date: '2027-05-20', name: 'Wesak Day', region: 'MY' },
  { date: '2027-06-06', name: 'Awal Muharram', region: 'MY' },
  { date: '2027-06-07', name: "Yang di-Pertuan Agong's Birthday", region: 'MY' },
  { date: '2027-08-15', name: "Prophet Muhammad's Birthday", region: 'MY' },
  { date: '2027-08-31', name: 'Merdeka Day', region: 'MY' },
  { date: '2027-09-16', name: 'Malaysia Day', region: 'MY' },
  { date: '2027-10-29', name: 'Deepavali', region: 'MY' },
  { date: '2027-12-25', name: 'Christmas Day', region: 'MY' },
];
