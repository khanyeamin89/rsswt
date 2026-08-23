import React, { useState } from 'react';
import { Code2, Copy, Check, Terminal, FileCode, Server } from 'lucide-react';

const PYTHON_EXTRACTOR_SCRIPT = `"""
Rooppur NPP (RNPP) Reactor Shop (RS) - Shift Log Parser & KKS Extraction Engine
VVER-1200 / AES-2006 Standard DIN 6779 / IEC 81346
Author: Primary Circuit Operations Division, RNPP
"""

import re
import json
from datetime import datetime
from typing import List, Dict, Any, Optional

# KKS System Reference Table for VVER-1200 Reactor Shop
KKS_SYSTEM_MAP = {
    "10JAA": "Reactor Pressure Vessel & Internals (ВВЭР-1200 Реактор)",
    "10JEF": "Reactor Coolant Pumps / Main Circulation Loop (ГЦНА-1391)",
    "10JEB": "Steam Generators (Парогенераторы ПГВ-1000МКП)",
    "10JEC": "Pressurizer System & Pilot Valves (Компенсатор давления)",
    "10JNA": "Emergency Core Cooling System - High Pressure (САОЗ ВД)",
    "10JNG": "Emergency Core Cooling System - Low Pressure (САОЗ НД)",
    "10KBA": "Volume Control & Chemical Treatment (Система подпитки-продувки)",
    "10KBD": "Boron Water Storage & Make-up (Химобессоленная вода)",
    "10KTH": "Main Steam Piping & Isolation (Главные паропроводы)",
    "10LCA": "Essential Service Water Primary (Техническая вода 1 контура)"
}

SURVEILLANCE_PATTERNS = {
    "HT": r"\\b(HT|HT-\\d+|hydrostatic|гидроиспытан\\w*)\\b",
    "PT": r"\\b(PT|PT-\\d+|pneumatic|пневмоиспытан\\w*)\\b",
    "PIC": r"\\b(PIC|PIC-\\w+|calibration|калибровк\\w*|кпиа)\\b",
    "PPIA": r"\\b(PPIA|PPIA-\\w+|integrated actuation|комплексн\\w* опробован\\w*)\\b"
}

KKS_REGEX = re.compile(r"\\b([12]0[A-Z]{3}\\d{2}(?:[A-Z]{2}\\d{3})?)\\b", re.IGNORECASE)
TIMESTAMP_REGEX = re.compile(r"^\\s*(\\d{1,2}:\\d{2})\\b")
PROCEDURE_REGEX = re.compile(r"\\b(PRG-[A-Z0-9-]+|REG-OP-[A-Z0-9-]+|WO-[A-Z0-9-]+|ПРОГ-[А-Я0-9-]+)\\b", re.IGNORECASE)

class RNPPOperationalParser:
    def __init__(self, default_unit: str = "Unit 1"):
        self.default_unit = default_unit

    def parse_shift_log(self, raw_text: str) -> Dict[str, Any]:
        """
        Parses unstructured shift log notes into structured JSON schema.
        """
        entries = []
        lines = [line.strip() for line in raw_text.strip().split("\\n") if line.strip()]
        
        current_time = "08:00"
        
        for idx, line in enumerate(lines):
            # Extract timestamp
            time_match = TIMESTAMP_REGEX.search(line)
            if time_match:
                current_time = time_match.group(1).zfill(5)
                line_content = line[time_match.end():].strip(" :-–")
            else:
                line_content = line

            # Extract KKS Codes
            kks_matches = KKS_REGEX.findall(line_content)
            kks_code = kks_matches[0].upper() if kks_matches else f"{self.default_unit[:2]}JAA10"

            # Resolve Subsystem Name
            kks_prefix = kks_code[:5]
            system_name = KKS_SYSTEM_MAP.get(kks_prefix, "Primary Circuit General System")

            # Determine Surveillance Type
            surv_type = "None"
            for s_type, pattern in SURVEILLANCE_PATTERNS.items():
                if re.search(pattern, line_content, re.IGNORECASE):
                    surv_type = s_type
                    break

            # Determine Action Category
            category = "Readings"
            line_lower = line_content.lower()
            if surv_type != "None" or "test" in line_lower or "испытан" in line_lower:
                category = "Surveillance Testing"
            elif any(w in line_lower for w in ["switch", "opened", "closed", "переключ", "открыт", "закрыт"]):
                category = "Switching"
            elif any(w in line_lower for w in ["repack", "repair", "overhaul", "ремонт", "замен"]):
                category = "Maintenance"
            elif any(w in line_lower for w in ["sampling", "boron", "ph", "проба", "бор", "анализ"]):
                category = "Sampling"
            elif any(w in line_lower for w in ["anomaly", "defect", "leak", "weeping", "дефект", "течь", "сбой"]):
                category = "Anomalies"

            # Extract Procedure Reference
            proc_match = PROCEDURE_REGEX.search(line_content)
            procedure_ref = proc_match.group(1).upper() if proc_match else ("PRG-" + surv_type + "-01" if surv_type != "None" else "RO-SOP-01")

            # Extract Parameters
            parameters = self._extract_parameters(line_content)

            # Anomaly Flag
            anomaly_flag = category == "Anomalies" or "anomaly" in line_lower or "leak" in line_lower

            entry = {
                "id": f"ENT-PY-{idx+1:03d}",
                "timestamp": current_time,
                "kksCode": kks_code,
                "systemName": system_name,
                "category": category,
                "surveillanceType": surv_type,
                "procedureRef": procedure_ref,
                "parameters": parameters,
                "description": line_content,
                "operatorName": "RS Shift RO",
                "anomalyFlag": anomaly_flag,
                "status": "COMPLETED"
            }
            entries.append(entry)

        return {
            "unit": self.default_unit,
            "generatedAt": datetime.now().isoformat(),
            "totalEntries": len(entries),
            "entries": entries
        }

    def _extract_parameters(self, text: str) -> List[Dict[str, str]]:
        params = []
        # Pressure: e.g. 17.6 MPa or 15.68 MPa
        p_match = re.search(r"(\\d+(?:\\.\\d+)?)\\s*(MPa|bar)", text, re.IGNORECASE)
        if p_match:
            params.append({"label": "Pressure", "value": p_match.group(1), "unit": p_match.group(2).upper()})

        # Temperature: e.g. 320.4 °C
        t_match = re.search(r"(\\d+(?:\\.\\d+)?)\\s*(°C|C|degC)", text, re.IGNORECASE)
        if t_match:
            params.append({"label": "Temperature", "value": t_match.group(1), "unit": "°C"})

        # Boron concentration: e.g. 4.82 g/kg
        b_match = re.search(r"(\\d+(?:\\.\\d+)?)\\s*(g/kg|ppm)", text, re.IGNORECASE)
        if b_match:
            params.append({"label": "Boron Conc.", "value": b_match.group(1), "unit": b_match.group(2)})

        return params


if __name__ == "__main__":
    sample_notes = """
    08:30 Briefing on VVER-1200 primary circuit cold hydrostatic testing.
    09:15 Hydrostatic pressure holding test HT-01 on letdown heat exchanger 10KBA20AT001 per PRG-HT-01. Pressure 18.2 MPa.
    12:00 Periodic Instrumentation Calibration (PIC) on pilot safety valve 10JEC40CP001. Set point 17.65 MPa.
    """
    parser = RNPPOperationalParser(default_unit="Unit 1")
    structured_data = parser.parse_shift_log(sample_notes)
    print(json.dumps(structured_data, indent=2, ensure_ascii=False))
`;

export const CodeRepoView: React.FC = () => {
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(PYTHON_EXTRACTOR_SCRIPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-[#ffedd5] text-[#ea580c] border border-orange-300 flex items-center justify-center">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-mono text-slate-900 tracking-wide uppercase">
                Offline Python Extraction Engine & Architecture Repository
              </h2>
              <p className="text-xs text-slate-600 font-mono">
                Standalone Python parsing script for batch CLI ingestion and edge SCADA gateway synchronization
              </p>
            </div>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm text-xs font-mono font-bold shadow-xs uppercase tracking-wider"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Python Script!' : 'Copy Script'}</span>
          </button>
        </div>
      </div>

      {/* Code Viewer Panel */}
      <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden font-mono shadow-sm">
        <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 text-xs">
            <FileCode className="w-4 h-4 text-[#ea580c]" />
            <span className="font-bold">rnpp_shift_extractor.py</span>
            <span className="text-slate-400">| Python 3.9+</span>
          </div>
          <span className="text-[11px] text-slate-300 font-bold">DIN 6779 / IEC 81346 Compliant</span>
        </div>

        <pre className="p-4 text-xs text-slate-800 bg-[#f8fafc] overflow-x-auto leading-relaxed max-h-[500px] font-mono">
          <code>{PYTHON_EXTRACTOR_SCRIPT}</code>
        </pre>
      </div>

      {/* Terminal Usage Instructions */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-3 font-mono text-xs shadow-sm">
        <div className="flex items-center gap-2 text-[#ea580c] font-black">
          <Terminal className="w-4 h-4" />
          <h3 className="text-xs uppercase">CLI Execution & Batch Extraction</h3>
        </div>

        <div className="bg-[#141414] p-3 rounded-sm border border-slate-800 text-slate-200 space-y-2">
          <div className="text-slate-400 font-bold"># Run extraction in isolated environment:</div>
          <div className="text-amber-400">python3 rnpp_shift_extractor.py --input raw_shift_log.txt --unit "Unit 1" --out parsed_shift.json</div>
          <div className="text-slate-400 font-bold mt-2"># POST directly to RNPP Reactor Shop Express REST API:</div>
          <div className="text-emerald-400">curl -X POST http://localhost:3000/api/reports -H "Content-Type: application/json" -d @parsed_shift.json</div>
        </div>
      </div>
    </div>
  );
};
