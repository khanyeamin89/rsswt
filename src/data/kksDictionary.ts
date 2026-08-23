import { KksDefinition, KksComponentType } from '../types';
import { ROOPPUR_FUNCTIONAL_SYSTEMS } from './rooppurKksData';

export const KKS_SYSTEM_DICTIONARY: KksDefinition[] = [
  {
    code: 'JAA',
    titleEnglish: 'Reactor Pressure Vessel & Internals',
    titleRussian: 'Реактор ВВЭР-1200 и внутрикорпусные устройства (ВКУ)',
    systemGroup: 'Primary Circuit / NSSS Core',
    safetyClass: 'Safety Class 1 (OPB-88/97, 1N)',
    description: 'Reactor vessel body, core barrel, upper internals structure, fuel assembly core support grid, and surveillance specimen sets.',
    subsystems: [
      { code: '10JAA10', name: 'RPV Shell & Lower Head' },
      { code: '10JAA20', name: 'Reactor Upper Unit Cover & Penetrations' },
      { code: '10JAA30', name: 'Core Barrel & Core Baffle (Шахта & Выгородка)' },
      { code: '10JAA40', name: 'Protective Tube Unit (Блок защитных труб - БЗТ)' },
    ],
  },
  {
    code: 'JEF',
    titleEnglish: 'Main Coolant Pump Sets (RCP / ГЦНА-1391)',
    titleRussian: 'Главный циркуляционный насосный агрегат (ГЦНА-1391)',
    systemGroup: 'Primary Coolant Circulation (4 Loops)',
    safetyClass: 'Safety Class 2 / 1E',
    description: 'Hydraulic casing, shaft seals (3-stage mechanical hydrodynamic seal), motor electric drive (6 kV, 8 MW), and oil lubrication system.',
    subsystems: [
      { code: '10JEF10', name: 'Main Coolant Pump Loop 1 (ГЦНА Loop 1)' },
      { code: '10JEF20', name: 'Main Coolant Pump Loop 2 (ГЦНА Loop 2)' },
      { code: '10JEF30', name: 'Main Coolant Pump Loop 3 (ГЦНА Loop 3)' },
      { code: '10JEF40', name: 'Main Coolant Pump Loop 4 (ГЦНА Loop 4)' },
    ],
  },
  {
    code: 'JEC',
    titleEnglish: 'Pressurizer System & Safety Relief Valves',
    titleRussian: 'Система компенсации давления (КД, ТЭН, ИПУ КД)',
    systemGroup: 'Primary Pressure & Inventory Control',
    safetyClass: 'Safety Class 1 & 2',
    description: 'Pressurizer vessel (79 m³), electric immersion heaters (2520 kW grouped in 4 banks), spray line valves, and pulse safety relief valves (ИПУ КД).',
    subsystems: [
      { code: '10JEC10', name: 'Pressurizer Vessel & Water/Steam Space' },
      { code: '10JEC20', name: 'Pressurizer Electric Heaters (ТЭН Группы 1-4)' },
      { code: '10JEC30', name: 'Pressurizer Spray Lines & In-line Throttle Valves' },
      { code: '10JEC40', name: 'Pulse Safety Devices (ИПУ КД Line 1-3)' },
    ],
  },
  {
    code: 'JEB',
    titleEnglish: 'Steam Generators (PGV-1000MKP Horizontal SGs)',
    titleRussian: 'Парогенераторы горизонтальные (ПГВ-1000МКП)',
    systemGroup: 'Primary/Secondary Heat Exchange (4 Loops)',
    safetyClass: 'Safety Class 1 (Primary) / Class 2 (Secondary)',
    description: 'Horizontal steam generators transferring 3200 MWth to generate 6400 t/h dry saturated steam at 7.0 MPa.',
    subsystems: [
      { code: '10JEB10', name: 'Steam Generator SG-1 (ПГ-1)' },
      { code: '10JEB20', name: 'Steam Generator SG-2 (ПГ-2)' },
      { code: '10JEB30', name: 'Steam Generator SG-3 (ПГ-3)' },
      { code: '10JEB40', name: 'Steam Generator SG-4 (ПГ-4)' },
    ],
  },
  {
    code: 'KBA',
    titleEnglish: 'Volume Control & Chemical Water Treatment',
    titleRussian: 'Система подпитки-продувки 1-го контура и водоочистки (СВО-1)',
    systemGroup: 'Water Chemistry & Make-up',
    safetyClass: 'Safety Class 2',
    description: 'Primary coolant make-up pumps, letdown regenerative heat exchangers, mixed bed demineralizers, and boric acid dosing controls.',
    subsystems: [
      { code: '10KBA10', name: 'Make-up / High Pressure Charging Pumps' },
      { code: '10KBA20', name: 'Letdown Line & Regenerative Coolers' },
      { code: '10KBA30', name: 'Special Water Purification Demineralizer Filters (СВО-1)' },
      { code: '10KBA40', name: 'Boron Thermal Regeneration / Concentrate Tank' },
    ],
  },
  {
    code: 'JNA',
    titleEnglish: 'Emergency Core Cooling System - High Pressure (HP-ECCS)',
    titleRussian: 'Система аварийного охлаждения активной зоны высокого давления (САОЗ ВД)',
    systemGroup: 'Active Safety Systems (4 Channels)',
    safetyClass: 'Safety Class 2 / Train 1-4',
    description: 'High-pressure safety injection pumps delivering 160 m³/h borated water (16 g/kg) directly into reactor downcomer & hot legs.',
    subsystems: [
      { code: '10JNA10', name: 'HP-ECCS Train 1 (Канал 1 САОЗ ВД)' },
      { code: '10JNA20', name: 'HP-ECCS Train 2 (Канал 2 САОЗ ВД)' },
      { code: '10JNA30', name: 'HP-ECCS Train 3 (Канал 3 САОЗ ВД)' },
      { code: '10JNA40', name: 'HP-ECCS Train 4 (Канал 4 САОЗ ВД)' },
    ],
  },
  {
    code: 'JNG',
    titleEnglish: 'Emergency & Residual Heat Removal System (RHR / LP-ECCS)',
    titleRussian: 'Система аварийного и планового расхолаживания (САПР / САОЗ НД)',
    systemGroup: 'Active Safety & Outage Cooling',
    safetyClass: 'Safety Class 2 / Train 1-4',
    description: 'Low-pressure safety injection and primary circuit residual heat removal during cold shutdown, refueling, and LOCA events.',
    subsystems: [
      { code: '10JNG10', name: 'LP-ECCS / RHR Train 1 Pump & Heat Exchanger' },
      { code: '10JNG20', name: 'LP-ECCS / RHR Train 2 Pump & Heat Exchanger' },
      { code: '10JNG30', name: 'LP-ECCS / RHR Train 3 Pump & Heat Exchanger' },
      { code: '10JNG40', name: 'LP-ECCS / RHR Train 4 Pump & Heat Exchanger' },
    ],
  },
  {
    code: 'KTH',
    titleEnglish: 'Secondary Main Steam System (MSS)',
    titleRussian: 'Система свежего пара (Паропроводы 2-го контура)',
    systemGroup: 'Secondary Circuit Interfaces',
    safetyClass: 'Safety Class 2 & 3',
    description: 'Main steam lines from steam generators to containment isolation fast-closing valves (БЗОК) and BRU-A / BRU-K relief stations.',
    subsystems: [
      { code: '10KTH10', name: 'Main Steam Line Loop 1 & Isolation Valve' },
      { code: '10KTH20', name: 'Main Steam Line Loop 2 & Isolation Valve' },
      { code: '10KTH30', name: 'Main Steam Line Loop 3 & Isolation Valve' },
      { code: '10KTH40', name: 'Main Steam Line Loop 4 & Isolation Valve' },
    ],
  },
  {
    code: 'MAX',
    titleEnglish: 'Control Rod Drive Mechanisms (CRDM / СУЗ ШЭМ-3)',
    titleRussian: 'Приводы системы управления и защиты реактора (СУЗ ШЭМ-3)',
    systemGroup: 'Reactivity Control & Scram System',
    safetyClass: 'Safety Class 1 / 1E',
    description: '121 control rod drive mechanisms type ShEM-3 electromagnetic step drives for reactivity regulation and reactor emergency scram.',
    subsystems: [
      { code: '10MAX10', name: 'Automatic Power Regulating Rod Bank (АР)' },
      { code: '10MAX20', name: 'Manual Regulation Rod Banks (РР)' },
      { code: '10MAX30', name: 'Emergency Scram Rod Banks (АЗ)' },
    ],
  },
  {
    code: 'LCA',
    titleEnglish: 'Main Feedwater System to Steam Generators',
    titleRussian: 'Система основной питательной воды ПГ',
    systemGroup: 'Secondary Balance of Plant / NSSS',
    safetyClass: 'Safety Class 2 & 3',
    description: 'High pressure feedwater piping, control valves, check valves, and isolation dampers entering SG secondary headers.',
    subsystems: [
      { code: '10LCA10', name: 'Main Feedwater Line SG-1' },
      { code: '10LCA20', name: 'Main Feedwater Line SG-2' },
      { code: '10LCA30', name: 'Main Feedwater Line SG-3' },
      { code: '10LCA40', name: 'Main Feedwater Line SG-4' },
    ],
  },
];

export const KKS_COMPONENT_TYPES: KksComponentType[] = [
  { code: 'AP', meaning: 'Pump Unit (Main/Auxiliary)', russianMeaning: 'Насосный агрегат', examples: ['10JEF10AP001', '10KBA10AP001', '10JNA10AP001'] },
  { code: 'AA', meaning: 'Valve / Gate / Damper (Actuated/Manual)', russianMeaning: 'Запорно-регулирующая арматура / Задвижка', examples: ['10JEC30AA001', '10KTH10AA101', '10KBA20AA005'] },
  { code: 'CL', meaning: 'Temperature Sensor / Thermocouple', russianMeaning: 'Датчик температуры (Термопара)', examples: ['10JAA10CL001', '10JEB10CL010', '10JEF10CL002'] },
  { code: 'CP', meaning: 'Pressure Transmitter / Sensor', russianMeaning: 'Датчик давления / Перепада давления', examples: ['10JEC10CP001', '10JAA10CP002', '10KTH10CP001'] },
  { code: 'CF', meaning: 'Flow Rate Transmitter / Orifice', russianMeaning: 'Датчик расхода (Расходомер)', examples: ['10JEF10CF001', '10KBA10CF002', '10JNA10CF001'] },
  { code: 'CQ', meaning: 'Chemical & Boron Concentration Analyzer', russianMeaning: 'Анализатор химического состава и бора', examples: ['10KBA30CQ001', '10KBA40CQ002'] },
  { code: 'AT', meaning: 'Heat Exchanger / Cooler', russianMeaning: 'Теплообменник / Охладитель', examples: ['10KBA20AT001', '10JNG10AT001'] },
  { code: 'EY', meaning: 'Electric Heater Element Bank', russianMeaning: 'Группа трубчатых электронагревателей (ТЭН)', examples: ['10JEC20EY001', '10JEC20EY002'] },
  { code: 'BB', meaning: 'Vessel / Tank / Pressurizer', russianMeaning: 'Сосуд под давлением / Бак / Корпус', examples: ['10JEC10BB001', '10KBA40BB001'] },
];

export const SURVEILLANCE_PROCEDURES = [
  { code: 'PRG-HT-01', title: 'Primary Circuit Cold Hydrostatic Test (HT)', regimen: 'Monthly / Post-Maintenance / Cold Outage' },
  { code: 'PRG-HT-02', title: 'Secondary Side Hydrostatic Pressure Test', regimen: 'Bi-Annual / SG Outage' },
  { code: 'PRG-PT-01', title: 'Containment Isolation Valve Pneumatic Leak Test (PT)', regimen: 'Quarterly Surveillance (10CFR50 App J)' },
  { code: 'PRG-PIC-01', title: 'Reactor Protection Channel Transmitter Calibration (PIC)', regimen: 'Monthly Tech Specs Surveillance' },
  { code: 'PRG-PPIA-04', title: 'HP-ECCS & LP-ECCS Pre-Op Integrated Actuation (PPIA)', regimen: 'Quarterly Safety Train Rotation' },
  { code: 'REG-OP-VVER-401', title: 'Pressurizer Safety Relief Valve Setpoint Verification', regimen: 'Monthly Calibration Check' },
  { code: 'REG-CHEM-12', title: 'Primary Coolant Water Chemistry & Boron Dosing Analysis', regimen: 'Every Shift (8-hour cycle)' },
];

export function lookupKksSystem(kksCode: string): string {
  if (!kksCode) return 'General RS Subsystem';
  const clean = kksCode.toUpperCase().trim();
  
  for (const sys of KKS_SYSTEM_DICTIONARY) {
    if (clean.includes(sys.code)) {
      if (sys.subsystems) {
        for (const sub of sys.subsystems) {
          if (clean.includes(sub.code.substring(2))) {
            return `${sys.code}: ${sub.name}`;
          }
        }
      }
      return `${sys.code}: ${sys.titleEnglish}`;
    }
  }

  // Check full Rooppur functional systems
  for (const rSys of ROOPPUR_FUNCTIONAL_SYSTEMS) {
    if (rSys.code.length >= 3 && clean.includes(rSys.code.replace('.', ''))) {
      return `${rSys.code}: ${rSys.name}`;
    }
  }

  return 'Primary Circuit Aux / RS Component';
}
