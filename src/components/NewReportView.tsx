import React, { useState } from 'react';
import { 
  Sparkles, 
  Cpu, 
  CheckCircle, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Layers, 
  Save, 
  FileText, 
  RefreshCw, 
  Check, 
  Edit3,
  Bot
} from 'lucide-react';
import { 
  ShiftReport, 
  Unit, 
  ShiftName, 
  ShiftCode, 
  LogEntry, 
  ActionCategory, 
  SurveillanceType, 
  ParameterItem,
  EntryStatus
} from '../types';
import { parseRawShiftTextLocally } from '../utils/nlpParser';
import { lookupKksSystem } from '../data/kksDictionary';

interface NewReportViewProps {
  onSaveReport: (report: ShiftReport) => void;
  onNavigateToDaily: () => void;
}

const PRESET_SAMPLES = [
  {
    title: 'Preset 1: Primary Circuit Hydrostatic Test (HT-01)',
    unit: 'Unit 1' as Unit,
    shift: 'Shift 2 [Day 08:00-16:00 - Crew A]' as ShiftName,
    rawText: `08:30 Shift briefing on VVER-1200 primary circuit cold hydrostatic testing (HT). Primary circuit isolated.
09:15 Hydrostatic pressure holding test HT-01 on letdown heat exchanger 10KBA20AT001 per PRG-HT-01. Test pressure 18.2 MPa held for 30 min with zero drop.
10:45 Switching: Actuated auxiliary make-up line valve 10KBA10AA002 to maintain steady primary inventory. Flow rate 24.5 m3/h.
12:00 Periodic Instrumentation Calibration (PIC) on Pressurizer pilot safety valve transmitter 10JEC40CP001 per REG-OP-VVER-401. Set point 17.65 MPa verified within 0.04% error.
14:15 Chemistry sampling 10KBA30CQ001: Boron concentration 4.82 g/kg H3BO3, pH 7.12, dissolved H2 32.0 Nml/kg.
15:00 Anomaly: slight gland weeping noticed on drain valve 10KBA20AA015 (<0.05 l/h). Work order WO-RS-8891 issued for repack.`,
  },
  {
    title: 'Preset 2: Multilingual Russian/English Shift Log (ГЦНА & САОЗ)',
    unit: 'Unit 1' as Unit,
    shift: 'Shift 1 [Night 00:00-08:00 - Crew E]' as ShiftName,
    rawText: `00:30 Routine inspection of RCP sets 10JEF10AP001, 10JEF20AP001, 10JEF30AP001, 10JEF40AP001. Bearing oil vibration within limit at 1.8 mm/s, temperature 64.2 °C.
02:15 Контроль параметров 1 контура: P_rc = 15.68 MPa, T_avg = 320.4 °C, L_pz = 8.82 m. Все параметры в норме.
03:40 Pre-Operational Integrated Actuation PPIA test on Emergency Core Cooling System Train 2 pump 10JNA20AP001 per PRG-PPIA-04. Flow rate 162.0 m3/h, start time 12.4 s.
05:30 Pneumatic leak rate test PT-01 on Main Steam Isolation Valve 10KTH10AA101 (БЗОК). Measured leakage 1.20 Nl/h against 10 Nl/h limit.
06:45 Chemical water analysis 10KBA30CQ001: Boron 4.84 g/kg, Lithium 2.80 mg/kg.`,
  },
  {
    title: 'Preset 3: Unit 2 Commissioning Pre-Operational Log',
    unit: 'Unit 2' as Unit,
    shift: 'Shift 3 [Evening 16:00-24:00 - Crew B]' as ShiftName,
    rawText: `16:30 Unit 2 RPV 20JAA10 flange seal monitoring sensor calibration PIC per PRG-PIC-U2-01. Sensor span 0-25 MPa calibrated.
18:00 Switching: Switched on LP Safety Injection Pump 20JNG10AP001 for loop circulation. Flow rate 450 m3/h, head 1.15 MPa.
20:15 Inspection of Pressurizer immersion heater elements 20JEC20EY001. Total bank power 2520 kW, insulation resistance >100 MOhm.
22:30 Borated water concentration check 20KBD10AA001: 16.50 g/kg H3BO3. Primary circuit cold circulation steady.`,
  },
];

export const NewReportView: React.FC<NewReportViewProps> = ({
  onSaveReport,
  onNavigateToDaily,
}) => {
  const [unit, setUnit] = useState<Unit>('Unit 1');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [shiftName, setShiftName] = useState<ShiftName>('Shift 1 [Night 00:00-08:00 - Crew E]');
  const [outgoingSupervisor, setOutgoingSupervisor] = useState<string>('Engr. Tariqul Islam (RS Senior RO)');
  const [incomingSupervisor, setIncomingSupervisor] = useState<string>('Engr. Dmitry Voronov (RS Shift Supervisor)');
  const [chiefEngineer, setChiefEngineer] = useState<string>('Dr. Md. Kabir Hossain (Chief Reactor Engineer)');
  const [reactorPowerState, setReactorPowerState] = useState<string>('100% Nnom (Power Operation - 3200 MWth)');
  
  const [primaryPressureMpa, setPrimaryPressureMpa] = useState<number>(15.68);
  const [primaryTempAvgC, setPrimaryTempAvgC] = useState<number>(320.4);
  const [boronConcGKg, setBoronConcGKg] = useState<number>(4.82);
  const [pressurizerLevelM, setPressurizerLevelM] = useState<number>(8.82);
  const [handoverRemarks, setHandoverRemarks] = useState<string>('Shift handover executed normally. Primary circuit water chemistry in nominal limits.');

  const [rawText, setRawText] = useState<string>(PRESET_SAMPLES[0].rawText);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseEngineUsed, setParseEngineUsed] = useState<string>('');
  const [parsedEntries, setParsedEntries] = useState<LogEntry[]>([]);
  const [hasParsed, setHasParsed] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Derive shiftCode
  const shiftCode: ShiftCode = shiftName.startsWith('Shift 1')
    ? 'Shift 1'
    : shiftName.startsWith('Shift 2')
    ? 'Shift 2'
    : 'Shift 3';

  // Apply sample preset
  const handleApplyPreset = (preset: typeof PRESET_SAMPLES[0]) => {
    setUnit(preset.unit);
    setShiftName(preset.shift);
    setRawText(preset.rawText);
    setHasParsed(false);
    setParsedEntries([]);
  };

  // Trigger Parsing via API (Gemini or Local Fallback)
  const handleParse = async (preferEngine: 'ai' | 'local' = 'ai') => {
    if (!rawText.trim()) return;
    setIsParsing(true);
    setParseEngineUsed('');

    if (preferEngine === 'local') {
      // Local regex engine
      const localResult = parseRawShiftTextLocally(rawText);
      setParsedEntries(localResult.entries);
      if (localResult.handoverRemarks) setHandoverRemarks(localResult.handoverRemarks);
      if (localResult.primaryPressureMpa) setPrimaryPressureMpa(localResult.primaryPressureMpa);
      if (localResult.primaryTempAvgC) setPrimaryTempAvgC(localResult.primaryTempAvgC);
      if (localResult.boronConcGKg) setBoronConcGKg(localResult.boronConcGKg);
      if (localResult.pressurizerLevelM) setPressurizerLevelM(localResult.pressurizerLevelM);
      setParseEngineUsed('Local Deterministic Regex/KKS Parser');
      setHasParsed(true);
      setIsParsing(false);
      return;
    }

    try {
      const res = await fetch('/api/parse-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText,
          unit,
          shiftName,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setParsedEntries(data.entries || []);
        if (data.handoverRemarks) setHandoverRemarks(data.handoverRemarks);
        if (data.primaryPressureMpa) setPrimaryPressureMpa(data.primaryPressureMpa);
        if (data.primaryTempAvgC) setPrimaryTempAvgC(data.primaryTempAvgC);
        if (data.boronConcGKg) setBoronConcGKg(data.boronConcGKg);
        if (data.pressurizerLevelM) setPressurizerLevelM(data.pressurizerLevelM);
        setParseEngineUsed(data.source === 'gemini-ai' ? 'Gemini 3.7 Flash AI Engine' : 'Local NLP Regex Engine');
        setHasParsed(true);
      } else {
        // Fallback local
        const localResult = parseRawShiftTextLocally(rawText);
        setParsedEntries(localResult.entries);
        setParseEngineUsed('Local Deterministic Regex/KKS Parser (Fallback)');
        setHasParsed(true);
      }
    } catch (err) {
      console.warn('API error, using local parser:', err);
      const localResult = parseRawShiftTextLocally(rawText);
      setParsedEntries(localResult.entries);
      setParseEngineUsed('Local Deterministic Regex/KKS Parser (Offline)');
      setHasParsed(true);
    } finally {
      setIsParsing(false);
    }
  };

  // Modify individual parsed entry in interactive grid
  const handleUpdateEntry = (index: number, field: keyof LogEntry, value: any) => {
    const updated = [...parsedEntries];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'kksCode') {
      updated[index].systemName = lookupKksSystem(value);
    }
    setParsedEntries(updated);
  };

  const handleAddManualEntry = () => {
    const newEntry: LogEntry = {
      id: `ENT-MANUAL-${Date.now()}`,
      timestamp: '12:00',
      kksCode: '10JEF10AP001',
      systemName: lookupKksSystem('10JEF10AP001'),
      category: 'Surveillance Testing',
      surveillanceType: 'HT',
      procedureRef: 'PRG-HT-01',
      parameters: [{ label: 'Pressure', value: '17.6', unit: 'MPa' }],
      description: 'Manual verified entry',
      operatorName: 'RS RO Operator',
      anomalyFlag: false,
      status: 'COMPLETED',
    };
    setParsedEntries([...parsedEntries, newEntry]);
  };

  const handleRemoveEntry = (index: number) => {
    setParsedEntries(parsedEntries.filter((_, i) => i !== index));
  };

  // Commit verified report to database
  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReport: ShiftReport = {
      id: `RNPP-RS-${date}-${unit.replace(' ', '')}-${shiftCode.replace(' ', '')}-${Date.now().toString(36)}`,
      unit,
      date,
      shiftCode,
      shiftName,
      outgoingSupervisor,
      incomingSupervisor,
      chiefEngineer,
      reactorPowerState,
      primaryPressureMpa,
      primaryTempAvgC,
      boronConcGKg,
      pressurizerLevelM,
      handoverRemarks,
      signOffStatus: {
        outgoingSigned: true,
        outgoingSignedAt: `${date} 08:00 BST`,
        incomingSigned: false,
        chiefApproved: false,
      },
      rawNotes: rawText,
      entries: parsedEntries,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveReport(finalReport);
    setSaveSuccess(true);
    setTimeout(() => {
      onNavigateToDaily();
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-[#ffedd5] text-[#ea580c] border border-orange-300 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-mono text-slate-900 tracking-wide uppercase">
                AI-Powered Shift Log Parser & Nuclear Intake Engine
              </h2>
              <p className="text-xs text-slate-600 font-mono">
                Multilingual text extraction for VVER-1200 Reactor Shop (Primary Circuit / NSSS)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2.5 py-1 rounded-sm border border-slate-300 font-bold">
              DIN 6779 / IEC 81346 Compliant
            </span>
          </div>
        </div>

        {/* Quick Preset Buttons */}
        <div className="mt-4 pt-3 border-t border-slate-200 flex items-center gap-2 flex-wrap text-xs font-mono">
          <span className="text-slate-600 font-bold">Load Sample Presets:</span>
          {PRESET_SAMPLES.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="px-2.5 py-1 bg-[#f8fafc] hover:bg-slate-200 text-[#ea580c] hover:text-orange-800 rounded-sm border border-slate-300 font-bold transition-colors"
            >
              {preset.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main Intake Form & Parser */}
      <form onSubmit={handleFinalSubmit} className="space-y-6">
        {/* Step 1: Shift Header & Plant Parameters Metadata */}
        <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-4 shadow-sm">
          <h3 className="text-xs font-bold font-mono uppercase text-slate-900 flex items-center gap-2">
            <span className="w-5 h-5 rounded-xs bg-[#ea580c] text-white flex items-center justify-center text-[10px] font-bold">1</span>
            Shift Handover Metadata & Operational Conditions
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
            {/* Unit */}
            <div>
              <label className="block text-slate-700 font-bold mb-1">Target Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as Unit)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 font-bold focus:border-[#ea580c] focus:outline-hidden"
              >
                <option value="Unit 1">Unit 1 (VVER-1200)</option>
                <option value="Unit 2">Unit 2 (VVER-1200)</option>
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-slate-700 font-bold mb-1">Shift Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 font-bold focus:border-[#ea580c] focus:outline-hidden"
                required
              />
            </div>

            {/* Shift Name */}
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Shift Designation</label>
              <select
                value={shiftName}
                onChange={(e) => setShiftName(e.target.value as ShiftName)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 font-bold focus:border-[#ea580c] focus:outline-hidden"
              >
                <option value="Shift 1 [Night 00:00-08:00 - Crew E]">Shift 1 [Night 00:00-08:00 - Crew E]</option>
                <option value="Shift 2 [Day 08:00-16:00 - Crew A]">Shift 2 [Day 08:00-16:00 - Crew A]</option>
                <option value="Shift 3 [Evening 16:00-24:00 - Crew B]">Shift 3 [Evening 16:00-24:00 - Crew B]</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Outgoing Shift RO</label>
              <input
                type="text"
                value={outgoingSupervisor}
                onChange={(e) => setOutgoingSupervisor(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-sans"
                required
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Incoming Relieving RO</label>
              <input
                type="text"
                value={incomingSupervisor}
                onChange={(e) => setIncomingSupervisor(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-sans"
                required
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Chief Reactor Engineer</label>
              <input
                type="text"
                value={chiefEngineer}
                onChange={(e) => setChiefEngineer(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-sans"
                required
              />
            </div>
          </div>

          {/* Plant Parameters Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f8fafc] p-3 rounded-sm border border-slate-300 font-mono text-xs">
            <div>
              <label className="block text-slate-600 text-[10px] uppercase font-bold mb-1">
                P_Primary (MPa)
              </label>
              <input
                type="number"
                step="0.01"
                value={primaryPressureMpa}
                onChange={(e) => setPrimaryPressureMpa(parseFloat(e.target.value) || 0)}
                className="w-full bg-white border border-slate-300 rounded-sm px-2 py-1 text-[#ea580c] font-black"
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[10px] uppercase font-bold mb-1">
                T_Avg (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={primaryTempAvgC}
                onChange={(e) => setPrimaryTempAvgC(parseFloat(e.target.value) || 0)}
                className="w-full bg-white border border-slate-300 rounded-sm px-2 py-1 text-[#ea580c] font-black"
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[10px] uppercase font-bold mb-1">
                Boron H3BO3 (g/kg)
              </label>
              <input
                type="number"
                step="0.01"
                value={boronConcGKg}
                onChange={(e) => setBoronConcGKg(parseFloat(e.target.value) || 0)}
                className="w-full bg-white border border-slate-300 rounded-sm px-2 py-1 text-emerald-700 font-black"
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[10px] uppercase font-bold mb-1">
                Pressurizer Level (m)
              </label>
              <input
                type="number"
                step="0.01"
                value={pressurizerLevelM}
                onChange={(e) => setPressurizerLevelM(parseFloat(e.target.value) || 0)}
                className="w-full bg-white border border-slate-300 rounded-sm px-2 py-1 text-blue-700 font-black"
              />
            </div>
          </div>
        </div>

        {/* Step 2: Unstructured Operator Shift Notes & Parser Control */}
        <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-bold font-mono uppercase text-slate-900 flex items-center gap-2">
              <span className="w-5 h-5 rounded-xs bg-[#ea580c] text-white flex items-center justify-center text-[10px] font-bold">2</span>
              Unstructured Operator Shift Log Notes (Mixed Russian/English/Bengali)
            </h3>
            <span className="text-[11px] font-mono text-slate-600">
              Paste raw control room logs or radio transcripts
            </span>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Enter raw shift notes, e.g. 09:15 Hydrostatic test HT-01 on 10KBA20AT001 test pressure 18.2 MPa..."
            className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm p-3 text-slate-900 font-mono text-xs leading-relaxed focus:border-[#ea580c] focus:outline-hidden"
          />

          {/* Trigger Action Buttons */}
          <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                id="trigger-ai-parse-btn"
                onClick={() => handleParse('ai')}
                disabled={isParsing || !rawText.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm text-xs font-bold font-mono shadow-xs disabled:opacity-50"
              >
                <Bot className="w-4 h-4" />
                <span>{isParsing ? 'Processing AI Log Parse...' : 'AI Smart Parse (Gemini 3.7)'}</span>
              </button>

              <button
                type="button"
                id="trigger-local-parse-btn"
                onClick={() => handleParse('local')}
                disabled={isParsing || !rawText.trim()}
                className="flex items-center gap-2 px-3 py-2 bg-[#141414] hover:bg-neutral-800 text-white rounded-sm text-xs font-bold font-mono border border-neutral-700 disabled:opacity-50 shadow-xs"
              >
                <Cpu className="w-3.5 h-3.5 text-[#ea580c]" />
                <span>Local Regex Engine</span>
              </button>
            </div>

            {parseEngineUsed && (
              <div className="text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-sm flex items-center gap-1.5 font-bold">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Extracted via {parseEngineUsed}</span>
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Interactive Side-by-Side Verification Grid */}
        {hasParsed && (
          <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="text-xs font-bold font-mono uppercase text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-xs bg-[#ea580c] text-white flex items-center justify-center text-[10px] font-bold">3</span>
                  Interactive Verification Grid ({parsedEntries.length} Actions Extracted)
                </h3>
                <p className="text-[11px] text-slate-600 font-mono mt-0.5">
                  Verify extracted KKS tags, action categories, parameters, and procedures before database write.
                </p>
              </div>

              <button
                type="button"
                id="add-verification-row-btn"
                onClick={handleAddManualEntry}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f8fafc] hover:bg-slate-200 text-[#ea580c] rounded-sm text-xs font-mono font-bold border border-slate-300"
              >
                <Plus className="w-3.5 h-3.5" /> Add Row
              </button>
            </div>

            {/* Handover Remarks Input */}
            <div>
              <label className="block text-slate-700 font-mono text-xs font-bold mb-1">
                Shift Handover Summary Remarks
              </label>
              <textarea
                rows={2}
                value={handoverRemarks}
                onChange={(e) => setHandoverRemarks(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 text-xs font-sans focus:border-[#ea580c] focus:outline-hidden"
                placeholder="Shift summary remarks..."
              />
            </div>

            {/* Table of Parsed Entries with In-Place Edit */}
            <div className="overflow-x-auto border-2 border-slate-300 rounded-sm">
              <table className="w-full text-left text-xs font-sans border-collapse">
                <thead>
                  <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                    <th className="py-2 px-2 w-16 text-center">Time</th>
                    <th className="py-2 px-2 w-32">KKS Identifier</th>
                    <th className="py-2 px-2 w-44">Subsystem</th>
                    <th className="py-2 px-2 w-32">Category</th>
                    <th className="py-2 px-2 w-20 text-center">Surv.</th>
                    <th className="py-2 px-2 w-28">Procedure</th>
                    <th className="py-2 px-2">Operational Action / Remarks</th>
                    <th className="py-2 px-2 w-24 text-center">Status</th>
                    <th className="py-2 px-2 w-10 text-center">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {parsedEntries.map((entry, index) => (
                    <tr key={entry.id || index} className="hover:bg-slate-50">
                      {/* Timestamp */}
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={entry.timestamp}
                          onChange={(e) => handleUpdateEntry(index, 'timestamp', e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1.5 py-1 text-center text-slate-900 text-xs font-bold"
                        />
                      </td>

                      {/* KKS Code */}
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={entry.kksCode}
                          onChange={(e) => handleUpdateEntry(index, 'kksCode', e.target.value.toUpperCase())}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1.5 py-1 font-black text-[#ea580c] text-xs uppercase"
                        />
                      </td>

                      {/* Subsystem Name */}
                      <td className="py-2 px-2 font-sans">
                        <input
                          type="text"
                          value={entry.systemName}
                          onChange={(e) => handleUpdateEntry(index, 'systemName', e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1.5 py-1 text-slate-900 text-xs truncate"
                        />
                      </td>

                      {/* Category */}
                      <td className="py-2 px-2">
                        <select
                          value={entry.category}
                          onChange={(e) => handleUpdateEntry(index, 'category', e.target.value as ActionCategory)}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1 py-1 text-slate-900 text-xs font-semibold"
                        >
                          <option value="Surveillance Testing">Surveillance Testing</option>
                          <option value="Switching">Switching</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="Sampling">Sampling</option>
                          <option value="Readings">Readings</option>
                          <option value="Anomalies">Anomalies</option>
                        </select>
                      </td>

                      {/* Surveillance Type */}
                      <td className="py-2 px-2 text-center">
                        <select
                          value={entry.surveillanceType}
                          onChange={(e) => handleUpdateEntry(index, 'surveillanceType', e.target.value as SurveillanceType)}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1 py-1 text-blue-800 font-bold text-xs"
                        >
                          <option value="None">None</option>
                          <option value="HT">HT</option>
                          <option value="PT">PT</option>
                          <option value="PIC">PIC</option>
                          <option value="PPIA">PPIA</option>
                        </select>
                      </td>

                      {/* Procedure Ref */}
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={entry.procedureRef}
                          onChange={(e) => handleUpdateEntry(index, 'procedureRef', e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1.5 py-1 text-slate-800 text-xs uppercase font-bold"
                        />
                      </td>

                      {/* Description */}
                      <td className="py-2 px-2 font-sans">
                        <input
                          type="text"
                          value={entry.description}
                          onChange={(e) => handleUpdateEntry(index, 'description', e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1.5 py-1 text-slate-900 text-xs"
                        />
                      </td>

                      {/* Status */}
                      <td className="py-2 px-2">
                        <select
                          value={entry.status}
                          onChange={(e) => handleUpdateEntry(index, 'status', e.target.value as EntryStatus)}
                          className="w-full bg-white border border-slate-300 rounded-sm px-1 py-1 text-emerald-700 font-bold text-[11px]"
                        >
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="ACCEPTED">ACCEPTED</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="HOLD_POINT">HOLD_POINT</option>
                        </select>
                      </td>

                      {/* Delete */}
                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveEntry(index)}
                          className="text-slate-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Final Submission Button */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <div className="text-xs font-mono text-slate-600">
                Ready to commit shift log for <span className="text-[#ea580c] font-bold">{unit}</span> ({date}).
              </div>

              <div className="flex items-center gap-3">
                {saveSuccess && (
                  <span className="text-xs font-mono text-emerald-800 flex items-center gap-1.5 bg-emerald-100 px-3 py-1.5 rounded-sm border border-emerald-300 font-bold">
                    <Check className="w-4 h-4 text-emerald-600" /> Shift Report Registered! Navigating to Daily Hub...
                  </span>
                )}
                <button
                  type="submit"
                  id="final-commit-shift-report-btn"
                  disabled={saveSuccess || parsedEntries.length === 0}
                  className="flex items-center gap-2 px-6 py-2.5 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm text-xs font-bold font-mono shadow-xs disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Verify & Commit Shift Log to Database</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
