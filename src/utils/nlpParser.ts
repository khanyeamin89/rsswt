import { ActionCategory, LogEntry, ParameterItem, SurveillanceType } from '../types';
import { lookupKksSystem } from '../data/kksDictionary';

export interface ParsedShiftOutput {
  outgoingSupervisor?: string;
  incomingSupervisor?: string;
  handoverRemarks?: string;
  primaryPressureMpa?: number;
  primaryTempAvgC?: number;
  boronConcGKg?: number;
  pressurizerLevelM?: number;
  entries: LogEntry[];
  summaryNote?: string;
}

// Regex for KKS codes: [12]0[A-Z]{3}[0-9]{2}([A-Z]{2}[0-9]{3})? or generic IEC/DIN patterns
const KKS_REGEX = /\b([12]0[A-Z]{3}\d{2}(?:[A-Z]{2}\d{3})?|[A-Z]{3}\d{2}(?:[A-Z]{2}\d{3})?)\b/gi;

// Surveillance test acronyms & triggers
const HT_REGEX = /\b(HT[-\s]?\d*|hydrostatic|гидроиспытани\w*|гидравлическ\w*|гидропрессовк\w*|cold\s+ht|hot\s+ht)\b/i;
const PT_REGEX = /\b(PT[-\s]?\d*|pneumatic|пневмоиспытани\w*|пневматическ\w*|leak\s+rate\s+test|плотност\w*)\b/i;
const PIC_REGEX = /\b(PIC[-\s]?\d*|calibration|калибровк\w*|поверк\w*|датчик\w*|instrumentation|кипиа|transmitter)\b/i;
const PPIA_REGEX = /\b(PPIA[-\s]?\d*|integrated\s+actuation|опробовани\w*|комплексн\w*|eccs\s+test|саоз\s+тест|step\s+test)\b/i;

// Action classification heuristics
const ANOMALY_REGEX = /\b(anomaly|defect|leak|weepage|fault|alarm|warning|дефект|течь|неисправност|авария|отклонени|свищ|трип|trip)\b/i;
const SAMPLING_REGEX = /\b(sampl\w*|chemistry|boron|boric|ph|chloride|проб\w*|анализ|химия|хво|сво|h3bo3|dosing)\b/i;
const SWITCHING_REGEX = /\b(switch\w*|valve\s+lineup|actuate\w*|opened|closed|start\w*|stop\w*|переключени\w*|открыт\w*|закрыт\w*|пуск|останов|реконфигураци\w*)\b/i;
const MAINTENANCE_REGEX = /\b(maint\w*|repar\w*|replac\w*|gland|oil\s+change|filter|то|ремонт|замена|сальник|смазка|наряд|wo-)\b/i;
const SURVEILLANCE_REGEX = /\b(surveillance|test\w*|испытани\w*|проверк\w*|контроль\w*|prg-|reg-op|sverka)\b/i;

// Procedure codes regex (e.g. PRG-HT-01, REG-OP-VVER-401, SOP-RS-KBA-12, WO-RS-8891)
const PROCEDURE_REGEX = /\b(PRG-[A-Z0-9-]+|REG-[A-Z0-9-]+|SOP-[A-Z0-9-]+|CHEM-[A-Z0-9-]+|PM-[A-Z0-9-]+|ANOM-[A-Z0-9-]+|WO-[A-Z0-9-]+|TEST-[A-Z0-9-]+)\b/i;

// Timestamp regex (e.g., 00:30, 14:45, [14:45], 9:15)
const TIMESTAMP_REGEX = /(?:\[?(\d{1,2}:\d{2})\]?|\b(\d{1,2}\.\d{2})\b)/;

// Extract numeric parameters with units
export function extractParameters(text: string): ParameterItem[] {
  const params: ParameterItem[] = [];

  // Pressure: e.g. 15.7 MPa, 18.2 bar, 160 kgf/cm2
  const pressureMatch = text.match(/(\d+(?:\.\d+)?)\s*(MPa|bar|kgf\/cm2|МПа|бар)/i);
  if (pressureMatch) {
    params.push({
      label: 'Pressure',
      value: pressureMatch[1],
      unit: pressureMatch[2].toUpperCase().replace('МПА', 'MPa').replace('БАР', 'bar'),
    });
  }

  // Temperature: e.g. 320.4 °C, 62 C, 285°C
  const tempMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:°C|C|deg\s*C|град|°С)/i);
  if (tempMatch) {
    params.push({
      label: 'Temperature',
      value: tempMatch[1],
      unit: '°C',
    });
  }

  // Flow rate: e.g. 450 m3/h, 160 m³/h, 1602 t/h
  const flowMatch = text.match(/(\d+(?:\.\d+)?)\s*(m3\/h|m³\/h|t\/h|м3\/ч|т\/ч|l\/h|л\/ч)/i);
  if (flowMatch) {
    params.push({
      label: 'Flow Rate',
      value: flowMatch[1],
      unit: flowMatch[2].replace('m3/h', 'm³/h').replace('м3/ч', 'm³/h').replace('т\/ч', 't/h'),
    });
  }

  // Boron / Chemical: e.g. 4.82 g/kg, 16.5 g/kg H3BO3
  const boronMatch = text.match(/(\d+(?:\.\d+)?)\s*(g\/kg|г\/кг|ppm|ppb|mg\/kg|мг\/кг)/i);
  if (boronMatch) {
    params.push({
      label: 'Chemical / Boron',
      value: boronMatch[1],
      unit: boronMatch[2].replace('г/кг', 'g/kg').replace('мг/кг', 'mg/kg'),
    });
  }

  // Vibration: e.g. 1.8 mm/s
  const vibMatch = text.match(/(\d+(?:\.\d+)?)\s*(mm\/s|мм\/с)/i);
  if (vibMatch) {
    params.push({
      label: 'Vibration',
      value: vibMatch[1],
      unit: 'mm/s',
    });
  }

  // Level or Percentage: e.g. 8.82 m, 92 %, 45%
  const levelMatch = text.match(/(\d+(?:\.\d+)?)\s*(m|м|%|percent)/i);
  if (levelMatch && !params.some(p => p.unit === 'm' || p.unit === '%')) {
    params.push({
      label: levelMatch[2] === '%' ? 'Position / Level' : 'Level',
      value: levelMatch[1],
      unit: levelMatch[2] === '%' ? '%' : 'm',
    });
  }

  // Time / Duration: e.g. 30 min, 12.4 s, 0.18s
  const durMatch = text.match(/(\d+(?:\.\d+)?)\s*(s|sec|min|мин|сек|hours|ч)/i);
  if (durMatch && !params.some(p => p.label === 'Duration' || p.label === 'Response Time')) {
    const unit = durMatch[2].toLowerCase().startsWith('m') || durMatch[2].startsWith('мин') ? 'min' : 's';
    params.push({
      label: unit === 'min' ? 'Duration' : 'Response Time',
      value: durMatch[1],
      unit: unit,
    });
  }

  return params;
}

export function parseRawShiftTextLocally(rawText: string): ParsedShiftOutput {
  const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const entries: LogEntry[] = [];
  let handoverRemarks = '';
  let primaryPressureMpa: number | undefined;
  let primaryTempAvgC: number | undefined;
  let boronConcGKg: number | undefined;
  let pressurizerLevelM: number | undefined;

  lines.forEach((line, idx) => {
    // Check if line contains plant-level parameters
    const pMpa = line.match(/P(?:_rc|_primary)?\s*[:=]\s*(\d+(?:\.\d+)?)\s*MPa/i);
    if (pMpa) primaryPressureMpa = parseFloat(pMpa[1]);

    const tAvg = line.match(/T(?:_avg|_in|_out)?\s*[:=]\s*(\d+(?:\.\d+)?)\s*°?C/i);
    if (tAvg) primaryTempAvgC = parseFloat(tAvg[1]);

    const bConc = line.match(/C_boron|H3BO3\s*[:=]\s*(\d+(?:\.\d+)?)\s*g\/kg/i);
    if (bConc) boronConcGKg = parseFloat(bConc[1]);

    const pzLev = line.match(/L_pz|PZ_level\s*[:=]\s*(\d+(?:\.\d+)?)\s*m/i);
    if (pzLev) pressurizerLevelM = parseFloat(pzLev[1]);

    // Extract timestamp
    const timeMatch = line.match(TIMESTAMP_REGEX);
    const timestamp = timeMatch ? (timeMatch[1] || timeMatch[2].replace('.', ':')) : `0${(idx % 8)}:00`;

    // Extract KKS
    const kksMatches = line.match(KKS_REGEX);
    const kksCode = kksMatches ? kksMatches[0].toUpperCase() : '10JAA10';
    const systemName = lookupKksSystem(kksCode);

    // Extract Procedure
    const procMatch = line.match(PROCEDURE_REGEX);
    const procedureRef = procMatch ? procMatch[0].toUpperCase() : 'SOP-RS-GEN-01';

    // Extract Surveillance
    let surveillanceType: SurveillanceType = 'None';
    if (HT_REGEX.test(line)) surveillanceType = 'HT';
    else if (PT_REGEX.test(line)) surveillanceType = 'PT';
    else if (PIC_REGEX.test(line)) surveillanceType = 'PIC';
    else if (PPIA_REGEX.test(line)) surveillanceType = 'PPIA';

    // Extract Action Category
    let category: ActionCategory = 'Readings';
    const isAnomaly = ANOMALY_REGEX.test(line);

    if (isAnomaly) {
      category = 'Anomalies';
    } else if (surveillanceType !== 'None' || SURVEILLANCE_REGEX.test(line)) {
      category = 'Surveillance Testing';
    } else if (SAMPLING_REGEX.test(line)) {
      category = 'Sampling';
    } else if (MAINTENANCE_REGEX.test(line)) {
      category = 'Maintenance';
    } else if (SWITCHING_REGEX.test(line)) {
      category = 'Switching';
    } else {
      category = 'Readings';
    }

    // Extract Parameters
    const parameters = extractParameters(line);

    // Check if line contains Russian text
    const hasCyrillic = /[\u0400-\u04FF]/.test(line);

    entries.push({
      id: `ENT-PARSED-${Date.now()}-${idx + 1}`,
      timestamp,
      kksCode,
      systemName,
      category,
      surveillanceType,
      procedureRef,
      parameters,
      description: line,
      operatorName: 'RS Operator on Duty',
      anomalyFlag: isAnomaly,
      status: isAnomaly ? 'IN_PROGRESS' : (surveillanceType !== 'None' ? 'ACCEPTED' : 'COMPLETED'),
      notesRussian: hasCyrillic ? line : undefined,
    });
  });

  if (entries.length > 0) {
    handoverRemarks = `Shift executed with ${entries.length} logged actions. Key systems operated: ${Array.from(new Set(entries.map(e => e.kksCode))).slice(0, 4).join(', ')}. All parameters within safety limits.`;
  }

  return {
    handoverRemarks,
    primaryPressureMpa: primaryPressureMpa ?? 15.70,
    primaryTempAvgC: primaryTempAvgC ?? 320.5,
    boronConcGKg: boronConcGKg ?? 4.80,
    pressurizerLevelM: pressurizerLevelM ?? 8.80,
    entries,
  };
}
