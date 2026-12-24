import React from 'react';
import {
  Activity,
  BedDouble,
  BellRing,
  BookOpen,
  Brain,
  Calculator,
  CalendarClock,
  ClipboardList,
  Database,
  Droplets,
  FileText,
  FlaskConical,
  FolderKanban,
  Gauge,
  Globe,
  HeartPulse,
  Microscope,
  Monitor,
  PhoneCall,
  Pill,
  Radio,
  ScanLine,
  ShieldAlert,
  Stethoscope,
  Syringe,
  Thermometer,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { AppIconName } from '../types/dashboard';

export interface IconOption {
  name: AppIconName;
  label: string;
  Icon: LucideIcon;
}

export const APP_ICON_OPTIONS: IconOption[] = [
  { name: 'heart-pulse', label: 'Cardiac / ECG', Icon: HeartPulse },
  { name: 'activity', label: 'Telemetry', Icon: Activity },
  { name: 'stethoscope', label: 'Clinical', Icon: Stethoscope },
  { name: 'monitor', label: 'Monitor', Icon: Monitor },
  { name: 'syringe', label: 'IV / Infusion', Icon: Syringe },
  { name: 'pill', label: 'Pharmacy / MAR', Icon: Pill },
  { name: 'flask', label: 'Labs / Assays', Icon: FlaskConical },
  { name: 'scan', label: 'PACS / Imaging', Icon: ScanLine },
  { name: 'file-text', label: 'EHR / Charts', Icon: FileText },
  { name: 'clipboard', label: 'Orders / Notes', Icon: ClipboardList },
  { name: 'bed', label: 'Bed Board', Icon: BedDouble },
  { name: 'shield-alert', label: 'Code / Emergency', Icon: ShieldAlert },
  { name: 'phone-call', label: 'On-Call / Paging', Icon: PhoneCall },
  { name: 'calendar', label: 'Rota / Shift', Icon: CalendarClock },
  { name: 'calculator', label: 'Dosing Calc', Icon: Calculator },
  { name: 'microscope', label: 'Pathology', Icon: Microscope },
  { name: 'users', label: 'Staff / Team', Icon: Users },
  { name: 'book-open', label: 'Guidelines', Icon: BookOpen },
  { name: 'droplets', label: 'Blood Bank', Icon: Droplets },
  { name: 'thermometer', label: 'Vitals / Temp', Icon: Thermometer },
  { name: 'gauge', label: 'Hemodynamics', Icon: Gauge },
  { name: 'radio', label: 'Bleep / Comms', Icon: Radio },
  { name: 'database', label: 'Registry', Icon: Database },
  { name: 'folder', label: 'Protocols', Icon: FolderKanban },
  { name: 'bell', label: 'Alerts', Icon: BellRing },
  { name: 'brain', label: 'Neuro / Sedation', Icon: Brain },
  { name: 'wrench', label: 'Biomed / IT', Icon: Wrench },
  { name: 'globe', label: 'Web Portal', Icon: Globe },
];

const ICON_MAP: Record<AppIconName, LucideIcon> = APP_ICON_OPTIONS.reduce(
  (acc, item) => {
    acc[item.name] = item.Icon;
    return acc;
  },
  {} as Record<AppIconName, LucideIcon>
);

interface AppIconProps {
  name: AppIconName;
  className?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({ name, className = 'w-5 h-5' }) => {
  const Component = ICON_MAP[name] || Globe;
  return <Component className={className} aria-hidden="true" />;
};
