export type Unit = 'Unit 1' | 'Unit 2';

export type ShiftCode = 'Shift 1' | 'Shift 2' | 'Shift 3';

export type ShiftName = 
  | 'Shift 1 [Night 00:00-08:00 - Crew E]' 
  | 'Shift 2 [Day 08:00-16:00 - Crew A]' 
  | 'Shift 3 [Evening 16:00-24:00 - Crew B]';

export type ActionCategory = 
  | 'Switching' 
  | 'Maintenance' 
  | 'Surveillance Testing' 
  | 'Sampling' 
  | 'Readings' 
  | 'Anomalies';

export type SurveillanceType = 'HT' | 'PT' | 'PIC' | 'PPIA' | 'None';

export type EntryStatus = 'COMPLETED' | 'IN_PROGRESS' | 'HOLD_POINT' | 'ACCEPTED';

export interface ParameterItem {
  label: string;
  value: string;
  unit: string;
}

export interface LogEntry {
  id: string;
  reportId?: string;
  timestamp: string; // e.g. "01:30" or "09:45"
  kksCode: string; // e.g. "10JEF10AP001"
  systemName: string; // e.g. "Main Coolant Pump Loop 1"
  category: ActionCategory;
  surveillanceType: SurveillanceType;
  procedureRef: string; // e.g. "PRG-HT-01", "REG-OP-VVER-401"
  parameters: ParameterItem[];
  description: string;
  operatorName: string;
  anomalyFlag: boolean;
  status: EntryStatus;
  notesRussian?: string;
}

export interface ShiftReport {
  id: string;
  unit: Unit;
  date: string; // YYYY-MM-DD
  shiftCode: ShiftCode;
  shiftName: ShiftName;
  outgoingSupervisor: string;
  incomingSupervisor: string;
  chiefEngineer: string;
  reactorPowerState: string; // e.g., "100% Nnom (Power Operation)", "Hot Standby (Mode 3)"
  primaryPressureMpa: number; // Nominal ~15.7 MPa (160 kgf/cm2)
  primaryTempAvgC: number; // Nominal ~320°C
  boronConcGKg: number; // g/kg H3BO3
  pressurizerLevelM: number; // Nominal ~8.8 m
  handoverRemarks: string;
  signOffStatus: {
    outgoingSigned: boolean;
    outgoingSignedAt?: string;
    incomingSigned: boolean;
    incomingSignedAt?: string;
    chiefApproved: boolean;
    chiefApprovedAt?: string;
  };
  rawNotes?: string;
  entries: LogEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface KksDefinition {
  code: string; // e.g. "JAA", "JEF", "JEC"
  titleEnglish: string;
  titleRussian?: string;
  systemGroup: string;
  safetyClass?: string; // e.g. "Safety Class 1 (IEEE 1E)", "Safety Class 2"
  description?: string;
  subsystems?: { code: string; name: string }[];
}

export interface KksSystemCode {
  code: string;
  name: string;
  mainGroup: string;
  mainGroupName: string;
  subGroup?: string;
  subGroupName?: string;
}

export interface KksEquipmentGroup {
  groupCode: string;
  groupName: string;
  items: {
    code: string;
    name: string;
    description?: string;
  }[];
}

export interface KksComponentCodeItem {
  category: 'Electrical' | 'Mechanical' | 'I&C' | 'Signal Sources (X)' | 'Signal Receivers (Y)' | 'Interrelated Signals (Z)';
  code: string;
  name: string;
  details?: string;
}

export interface KksNumberingRange {
  equipmentType: string;
  codePrefix: string;
  range: string;
  kindOfUnit: string;
}

export interface KksElevationItem {
  code: string;
  heightElevations: string;
  pitch?: string;
}

export interface KksAbbreviationItem {
  abbr: string;
  meaning: string;
}

export interface RooppurKksDocInfo {
  docNumber: string;
  revision: string;
  date: string;
  title: string;
  packageNo: string;
  contractNo: string;
  parties: string[];
}

export interface KksComponentType {
  code: string;
  meaning: string;
  russianMeaning: string;
  examples: string[];
}

export interface DailySummaryStats {
  totalReports: number;
  totalEntries: number;
  byCategory: Record<ActionCategory, number>;
  bySurveillance: Record<SurveillanceType, number>;
  byShift: Record<ShiftCode, number>;
  topKks: { kks: string; count: number; name: string }[];
  anomaliesCount: number;
}
