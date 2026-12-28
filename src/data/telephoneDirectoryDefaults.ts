import type { TelephoneDepartment, TelephoneDirectory } from '../types/dashboard.ts';

interface SeedEntry {
  name: string;
  extension: string;
  secondary?: string;
}

interface SeedDepartment {
  id: string;
  name: string;
  entries: SeedEntry[];
}

const SEED_DEPARTMENTS: SeedDepartment[] = [
  {
    id: 'dept-nursing-admin',
    name: 'Nursing Administration',
    entries: [
      { name: 'CNS', extension: '4917' },
      { name: 'DCNS', extension: '' },
      { name: 'Secretary', extension: '4900' },
      { name: 'Shift Supervisor', extension: '7797', secondary: '32224201 - 32224199' },
    ],
  },
  {
    id: 'dept-ward-208-ccu',
    name: 'Ward 208 CCU',
    entries: [
      { name: 'Supervisor Office', extension: '4365' },
      { name: 'CCU', extension: '4208 - 5208', secondary: 'Other 4388' },
      { name: 'SD', extension: '4360' },
      { name: 'ECHO Room', extension: '4329' },
      { name: 'Overnight Stay Room', extension: '' },
      { name: 'Consultant Room', extension: '' },
    ],
  },
  {
    id: 'dept-ward-207-ccu',
    name: 'Ward 207 CCU',
    entries: [
      { name: 'Supervisor Office', extension: '4366' },
      { name: 'CCU', extension: '4207 - 5207', secondary: 'Other 4400' },
      { name: 'SD', extension: '4367' },
      { name: 'Fluoroscopy', extension: '4391' },
    ],
  },
  {
    id: 'dept-icu',
    name: 'ICU',
    entries: [
      { name: 'Head Nurse', extension: '7900' },
      { name: 'Supervisor Office', extension: '7929' },
      { name: 'Nurses Station', extension: '7901-7902-7903' },
    ],
  },
  {
    id: 'dept-sehati',
    name: 'Sehati',
    entries: [
      { name: 'SEH1', extension: '4732' },
      { name: 'SEH2', extension: '4727' },
      { name: 'SEH3', extension: '' },
    ],
  },
  {
    id: 'dept-hereditary-building',
    name: 'Hereditary Building',
    entries: [
      { name: 'H1', extension: '5912' },
      { name: 'H2', extension: '5957' },
      { name: 'H3', extension: '5945' },
      { name: 'H4', extension: '5969' },
    ],
  },
  {
    id: 'dept-helipad',
    name: 'Helipad',
    entries: [
      { name: '101', extension: '5373' },
      { name: '102', extension: '7971' },
    ],
  },
  {
    id: 'dept-bed-utilization',
    name: 'Bed Utilization',
    entries: [
      { name: 'Abdulla Sabt', extension: '39010987' },
      { name: 'Hamed', extension: '39322241' },
      { name: 'Zainab Jawad', extension: '36680411' },
      { name: 'Zainab Naser', extension: '39911796' },
    ],
  },
  {
    id: 'dept-admission-bureau',
    name: 'Admission Bureau',
    entries: [
      { name: 'Bed Utilization', extension: '4161' },
      { name: 'Clerk', extension: '4155 - 4156 - 4157 - 4158 - 4159' },
      { name: 'Cashier', extension: '4172 - 4173 - 4996' },
    ],
  },
  {
    id: 'dept-accident-emergency',
    name: 'Accident and Emergency',
    entries: [
      { name: 'Head Nurse', extension: '4098' },
      { name: 'Morning Supervisor', extension: '4086' },
      { name: 'Shift Supervisor', extension: '4093' },
      { name: 'RR', extension: '4080 - 4081' },
      { name: 'A Room', extension: '4118' },
      { name: 'B Room', extension: '4100 - 4924' },
      { name: 'C Room', extension: '4119' },
      { name: 'D Room', extension: '4085 - 4114' },
      { name: 'Pediatric Room', extension: '4584 - 4583' },
      { name: 'Minor OT', extension: '4091' },
      { name: 'Isolation Room', extension: '4060' },
      { name: 'Casting Room', extension: '4117' },
    ],
  },
  {
    id: 'dept-ambulance',
    name: 'Ambulance',
    entries: [
      { name: 'Supervisor', extension: '4073' },
      { name: 'Operator', extension: '4090' },
    ],
  },
  {
    id: 'dept-transport',
    name: 'Transport',
    entries: [{ name: 'Transport Desk', extension: '2215' }],
  },
  {
    id: 'dept-secretary-offices',
    name: 'Secretary Offices',
    entries: [
      { name: 'Medical', extension: '7750', secondary: '7508/7509' },
      { name: 'Neurosciences', extension: '4383' },
      { name: 'Surgical', extension: '7728', secondary: '7401' },
      { name: 'Orthopedic', extension: '7740', secondary: '7211' },
      { name: 'Nephrology', extension: '4946' },
      { name: 'Oncology', extension: '4186', secondary: '4187' },
      { name: 'Ophthalmology', extension: '7770' },
      { name: 'Radiology', extension: '4004', secondary: '4008' },
      { name: 'Dentist', extension: '5468' },
      { name: 'Psychiatric', extension: '3319', secondary: '3125/3399' },
      { name: 'Anesthetic', extension: '4288' },
      { name: 'Obst. & Gyne.', extension: '4511', secondary: '4509' },
      { name: 'Pediatric', extension: '7307', secondary: '7717' },
      { name: 'ENT', extension: '7768' },
    ],
  },
  {
    id: 'dept-medical-equipment',
    name: 'Medical Equipment',
    entries: [],
  },
  {
    id: 'dept-endoscopy',
    name: 'Endoscopy',
    entries: [
      { name: 'Recovery Room', extension: '4677' },
      { name: 'Reception', extension: '4675' },
      { name: 'EEG', extension: '4695' },
    ],
  },
  {
    id: 'dept-laboratory',
    name: 'Laboratory',
    entries: [
      { name: 'Blood Bank', extension: '4455' },
      { name: 'Genetic Lab', extension: '5603' },
      { name: 'Emergency Lab', extension: '4049' },
      { name: 'Overseas Lab', extension: '5068', secondary: '5010' },
      { name: 'Candida Lab', extension: '5017' },
      { name: 'Covid Lab', extension: '5925', secondary: '2240' },
      { name: 'Therapy Lab', extension: '5019' },
      { name: 'Hit Screening', extension: '5066-5016' },
      { name: 'Serology Lab', extension: '5019' },
      { name: 'Respiratory Pathogen Lab', extension: '2273', secondary: '2405' },
      { name: 'PFT', extension: '4293' },
    ],
  },
  {
    id: 'dept-pharmacy',
    name: 'Pharmacy',
    entries: [
      { name: 'Reception', extension: '5034' },
      { name: 'Narcotic', extension: '7889' },
      { name: 'Team Leader', extension: '' },
      { name: 'Pharmacy Lab', extension: '5087' },
      { name: 'Inpatient Refill', extension: '7820-7877-7880-7881-7863' },
      { name: 'CHEMO', extension: '4217' },
    ],
  },
  {
    id: 'dept-radiology',
    name: 'Radiology',
    entries: [
      { name: 'Reception', extension: '' },
      { name: 'Appointment', extension: '' },
      { name: 'Portable X-Ray', extension: '' },
      { name: 'AE', extension: '' },
      { name: 'CT', extension: '' },
      { name: 'MRI', extension: '' },
      { name: 'US', extension: '' },
      { name: 'Nuclear', extension: '' },
      { name: 'Angiography Room', extension: '' },
    ],
  },
  {
    id: 'dept-physiotherapy',
    name: 'Physiotherapy',
    entries: [],
  },
  {
    id: 'dept-cssd',
    name: 'CSSD',
    entries: [
      { name: 'Supervisor', extension: '4272' },
      { name: 'Main', extension: '5146' },
    ],
  },
  {
    id: 'dept-respiratory-therapy',
    name: 'Respiratory Therapy',
    entries: [],
  },
  {
    id: 'dept-operation-theater',
    name: 'Operation Theater',
    entries: [],
  },
  {
    id: 'dept-laundry',
    name: 'Laundry',
    entries: [{ name: 'Supervisor', extension: '' }],
  },
  {
    id: 'dept-mortuary',
    name: 'Mortuary',
    entries: [],
  },
  {
    id: 'dept-catering',
    name: 'Catering',
    entries: [],
  },
  {
    id: 'dept-dietetic',
    name: 'Dietetic Department',
    entries: [],
  },
  {
    id: 'dept-training',
    name: 'Training Department',
    entries: [],
  },
  {
    id: 'dept-infection-control',
    name: 'Infection Control',
    entries: [],
  },
  {
    id: 'dept-quality',
    name: 'Quality Department',
    entries: [],
  },
  {
    id: 'dept-hid',
    name: 'HID',
    entries: [],
  },
  {
    id: 'dept-maintenance',
    name: 'Maintenance',
    entries: [],
  },
  {
    id: 'dept-filing',
    name: 'Filing',
    entries: [],
  },
  {
    id: 'dept-general-services',
    name: 'General Services',
    entries: [],
  },
  {
    id: 'dept-social-worker',
    name: 'Social Worker',
    entries: [],
  },
  {
    id: 'dept-opd-cardiology',
    name: 'Outpatient Department — Cardiology',
    entries: [
      { name: 'ECG', extension: '' },
      { name: 'Treadmill', extension: '' },
      { name: 'ECHO', extension: '' },
      { name: 'Holter', extension: '' },
    ],
  },
  {
    id: 'dept-day-case-unit',
    name: 'Day Case Unit',
    entries: [],
  },
  {
    id: 'dept-alfateh-building',
    name: 'Alfateh Building',
    entries: [
      { name: 'Reception', extension: '' },
      { name: 'Ophthalmology', extension: '' },
      { name: 'ENT', extension: '5713 - 5278' },
      { name: 'Dental', extension: '' },
      { name: 'Gyne', extension: '' },
    ],
  },
];

export function createDefaultTelephoneDirectory(): TelephoneDirectory {
  const departments: TelephoneDepartment[] = SEED_DEPARTMENTS.map((dept, deptIdx) => ({
    id: dept.id,
    name: dept.name,
    order: deptIdx,
    entries: dept.entries.map((entry, entryIdx) => ({
      id: `${dept.id}-entry-${entryIdx + 1}`,
      name: entry.name,
      extension: entry.extension,
      secondary: entry.secondary || '',
      order: entryIdx,
    })),
  }));

  return {
    operatorLabel: 'SMC Operator: 0',
    doctorsOperatorLabel: 'For Drs Contacts Operator: 7799',
    departments,
  };
}
