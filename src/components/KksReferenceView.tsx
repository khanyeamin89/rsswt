import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  Code, 
  Check, 
  Copy, 
  Tag, 
  Cpu, 
  ShieldAlert, 
  Layers, 
  FileText, 
  Building2, 
  Maximize2, 
  HelpCircle,
  Hash,
  Sliders
} from 'lucide-react';
import { 
  ROOPPUR_DOC_INFO, 
  ROOPPUR_MAIN_GROUPS, 
  ROOPPUR_FUNCTIONAL_SYSTEMS, 
  ROOPPUR_EQUIPMENT_UNITS, 
  ROOPPUR_COMPONENT_CODES, 
  ROOPPUR_NUMBERING_RULES, 
  ROOPPUR_ELEVATION_CODES, 
  ROOPPUR_ABBREVIATIONS, 
  ROOPPUR_AGREED_PROVISIONS 
} from '../data/rooppurKksData';
import { SURVEILLANCE_PROCEDURES } from '../data/kksDictionary';

type ReferenceTab = 
  | 'systems' 
  | 'equipment' 
  | 'components' 
  | 'numbering' 
  | 'elevations' 
  | 'provisions' 
  | 'abbreviations';

export const KksReferenceView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReferenceTab>('systems');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [testKksInput, setTestKksInput] = useState<string>('10JEF10AP001');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  // Filter systems in Section 3
  const filteredSystems = ROOPPUR_FUNCTIONAL_SYSTEMS.filter((sys) => {
    const q = searchTerm.toLowerCase();
    const matchesQuery = 
      sys.code.toLowerCase().includes(q) ||
      sys.name.toLowerCase().includes(q) ||
      sys.mainGroupName.toLowerCase().includes(q);
    const matchesGroup = selectedGroup === 'ALL' || sys.mainGroup === selectedGroup;
    return matchesQuery && matchesGroup;
  });

  // Filter numbering rules in Appendix B
  const filteredNumbering = ROOPPUR_NUMBERING_RULES.filter((num) => {
    const q = searchTerm.toLowerCase();
    return (
      num.equipmentType.toLowerCase().includes(q) ||
      num.codePrefix.toLowerCase().includes(q) ||
      num.range.toLowerCase().includes(q) ||
      num.kindOfUnit.toLowerCase().includes(q)
    );
  });

  // Filter component codes in Section 5
  const filteredComponents = ROOPPUR_COMPONENT_CODES.filter((c) => {
    const q = searchTerm.toLowerCase();
    return (
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  // Filter elevations in Appendix C
  const filteredElevations = ROOPPUR_ELEVATION_CODES.filter((el) => {
    const q = searchTerm.toLowerCase();
    return (
      el.code.toLowerCase().includes(q) ||
      el.heightElevations.toLowerCase().includes(q)
    );
  });

  // Filter abbreviations
  const filteredAbbreviations = ROOPPUR_ABBREVIATIONS.filter((abbr) => {
    const q = searchTerm.toLowerCase();
    return (
      abbr.abbr.toLowerCase().includes(q) ||
      abbr.meaning.toLowerCase().includes(q)
    );
  });

  // Live Decoder Parser
  const cleanKks = testKksInput.trim().toUpperCase();
  const unitPrefix = cleanKks.startsWith('10') ? 'Unit 1 (10)' : cleanKks.startsWith('20') ? 'Unit 2 (20)' : cleanKks.startsWith('00') ? 'Common (00)' : 'Unit 1 (10)';
  
  // Extract Sector 1 system code (e.g. JEF, KBA, 10UJA)
  const systemMatch = ROOPPUR_FUNCTIONAL_SYSTEMS.find(s => {
    const raw = s.code.replace('.', '');
    return cleanKks.includes(raw) && raw.length >= 2;
  });

  // Extract Sector 2 equipment code
  const eqGroupMatch = ROOPPUR_EQUIPMENT_UNITS.flatMap(g => g.items).find(i => {
    const code = i.code.replace('..', '');
    return cleanKks.includes(code) && code.length === 2;
  });

  // Extract Numbering range
  const numRangeMatch = ROOPPUR_NUMBERING_RULES.find(r => {
    if (!cleanKks.includes(r.codePrefix)) return false;
    const matchDigits = cleanKks.match(/\d{3}$/);
    if (!matchDigits) return false;
    const num = parseInt(matchDigits[0], 10);
    const [start, end] = r.range.split('-').map(n => parseInt(n, 10));
    return num >= start && num <= end;
  });

  return (
    <div className="space-y-6">
      {/* Official Rooppur NPP Document Header Banner */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-sm bg-[#ffedd5] text-[#ea580c] border-2 border-orange-300 flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold font-mono text-slate-900 tracking-wide uppercase">
                  Rooppur NPP KKS Reference & Coding Standard
                </h2>
                <span className="px-2 py-0.5 bg-[#ea580c] text-white font-mono text-[10px] font-black rounded-xs uppercase tracking-wider">
                  Doc: {ROOPPUR_DOC_INFO.docNumber} / Rev {ROOPPUR_DOC_INFO.revision}
                </span>
              </div>
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                {ROOPPUR_DOC_INFO.title} • {ROOPPUR_DOC_INFO.packageNo} • Contract {ROOPPUR_DOC_INFO.contractNo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs flex-wrap">
            <div className="text-slate-700 bg-[#f8fafc] px-3 py-1.5 rounded-sm border border-slate-300">
              Standard: <span className="text-[#ea580c] font-black">VVER-1200 (AES-2006)</span>
            </div>
            <div className="text-slate-700 bg-[#f8fafc] px-3 py-1.5 rounded-sm border border-slate-300">
              Authority: <span className="text-slate-900 font-bold">ROSATOM / ASE / BAEC</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive KKS Decoder Tool */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#ea580c]" />
            <h3 className="text-xs font-bold font-mono uppercase text-slate-900">
              Live Rooppur KKS Code Anatomy & Syntax Decoder (Appendix A & B)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500 font-bold">
            Format: [Sector 0] [Sector 1] [Sector 2] [Sector 3]
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="block text-[11px] font-mono text-slate-700 font-bold mb-1 uppercase">
              Enter any VVER-1200 / Rooppur NPP KKS Tag:
            </label>
            <input
              type="text"
              value={testKksInput}
              onChange={(e) => setTestKksInput(e.target.value.toUpperCase())}
              placeholder="e.g. 10JEF10AP001, 10KBA10AA001, 10UJA, 10JNA10AP001, 10MAX10..."
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-3 py-2 text-[#ea580c] font-mono font-black text-sm tracking-wider focus:border-[#ea580c] focus:outline-hidden uppercase"
            />
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="bg-[#f8fafc] p-4 rounded-sm border border-slate-300 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
          <div className="p-3 bg-white rounded-sm border border-slate-300 shadow-xs">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">1. Sector 0 (Power Unit)</span>
            <div className="text-[#ea580c] font-black mt-1 text-sm">
              {unitPrefix}
            </div>
            <p className="text-[11px] text-slate-600 mt-1 font-sans">
              1=Unit 1 (10), 2=Unit 2 (20), 0=Common Station (00)
            </p>
          </div>

          <div className="p-3 bg-white rounded-sm border border-slate-300 shadow-xs">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">2. Sector 1 (Functional System)</span>
            <div className="text-[#ea580c] font-black mt-1 text-sm">
              {systemMatch ? systemMatch.code : 'System Code'}
            </div>
            <p className="text-[11px] text-slate-900 font-bold mt-1 font-sans">
              {systemMatch ? systemMatch.name : 'VVER-1200 Process / Structure System'}
            </p>
          </div>

          <div className="p-3 bg-white rounded-sm border border-slate-300 shadow-xs">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">3. Sector 2 (Equipment Unit)</span>
            <div className="text-blue-800 font-black mt-1 text-sm">
              {eqGroupMatch ? eqGroupMatch.code : 'Equipment Key'}
            </div>
            <p className="text-[11px] text-slate-900 font-bold mt-1 font-sans">
              {eqGroupMatch ? eqGroupMatch.name : 'Apparatus / Pump / Valve / Instrument'}
            </p>
          </div>

          <div className="p-3 bg-white rounded-sm border border-slate-300 shadow-xs">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">4. Numbering Range (Appx B)</span>
            <div className="text-emerald-700 font-black mt-1 text-sm">
              {numRangeMatch ? numRangeMatch.range : cleanKks.match(/\d{3}$/)?.[0] || '001'}
            </div>
            <p className="text-[11px] text-slate-600 mt-1 font-sans">
              {numRangeMatch ? numRangeMatch.kindOfUnit : 'Sequential equipment index within loop/train'}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1.5 border-b-2 border-slate-300 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('systems')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-bold rounded-t-sm uppercase tracking-wider transition-colors shrink-0 ${
            activeTab === 'systems'
              ? 'bg-[#141414] text-white border-t-2 border-x-2 border-slate-400'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>§3 Functional Systems ({ROOPPUR_FUNCTIONAL_SYSTEMS.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('equipment')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-bold rounded-t-sm uppercase tracking-wider transition-colors shrink-0 ${
            activeTab === 'equipment'
              ? 'bg-[#141414] text-white border-t-2 border-x-2 border-slate-400'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>§4 Equipment Units (A-J)</span>
        </button>

        <button
          onClick={() => setActiveTab('components')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-bold rounded-t-sm uppercase tracking-wider transition-colors shrink-0 ${
            activeTab === 'components'
              ? 'bg-[#141414] text-white border-t-2 border-x-2 border-slate-400'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
          }`}
        >
          <Code className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>§5 Component Codes</span>
        </button>

        <button
          onClick={() => setActiveTab('numbering')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-bold rounded-t-sm uppercase tracking-wider transition-colors shrink-0 ${
            activeTab === 'numbering'
              ? 'bg-[#141414] text-white border-t-2 border-x-2 border-slate-400'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
          }`}
        >
          <Hash className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>Appx B: Numbering Ranges</span>
        </button>

        <button
          onClick={() => setActiveTab('elevations')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-bold rounded-t-sm uppercase tracking-wider transition-colors shrink-0 ${
            activeTab === 'elevations'
              ? 'bg-[#141414] text-white border-t-2 border-x-2 border-slate-400'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
          }`}
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>Appx C: Elevations</span>
        </button>

        <button
          onClick={() => setActiveTab('provisions')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-bold rounded-t-sm uppercase tracking-wider transition-colors shrink-0 ${
            activeTab === 'provisions'
              ? 'bg-[#141414] text-white border-t-2 border-x-2 border-slate-400'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>Agreed Provisions (§2)</span>
        </button>

        <button
          onClick={() => setActiveTab('abbreviations')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-bold rounded-t-sm uppercase tracking-wider transition-colors shrink-0 ${
            activeTab === 'abbreviations'
              ? 'bg-[#141414] text-white border-t-2 border-x-2 border-slate-400'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>Acronyms & Terms</span>
        </button>
      </div>

      {/* TAB 1: FUNCTIONAL SYSTEMS & BUILDINGS (SECTION 3) */}
      {activeTab === 'systems' && (
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-300 rounded-sm p-4 flex items-center justify-between flex-wrap gap-3 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-bold text-slate-700 uppercase">Filter Main Group:</span>
              <button
                onClick={() => setSelectedGroup('ALL')}
                className={`px-2 py-1 text-xs font-mono font-bold rounded-xs border ${
                  selectedGroup === 'ALL'
                    ? 'bg-[#ea580c] text-white border-[#ea580c]'
                    : 'bg-[#f8fafc] text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                ALL ({ROOPPUR_FUNCTIONAL_SYSTEMS.length})
              </button>
              {ROOPPUR_MAIN_GROUPS.map((g) => (
                <button
                  key={g.code}
                  onClick={() => setSelectedGroup(g.code)}
                  className={`px-2 py-1 text-xs font-mono font-bold rounded-xs border ${
                    selectedGroup === g.code
                      ? 'bg-[#ea580c] text-white border-[#ea580c]'
                      : 'bg-[#f8fafc] text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                  title={g.name}
                >
                  {g.code}
                </button>
              ))}
            </div>

            <div className="w-64 relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search systems (e.g. JEF, KBA, UJA)..."
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-500 focus:border-[#ea580c] focus:outline-hidden font-mono"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            </div>
          </div>

          <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
            <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#ea580c]" />
                <h3 className="text-xs font-bold font-mono uppercase text-white">
                  Rooppur NPP Section 3: List of Functional Systems, Buildings and Structures ({filteredSystems.length} Codes)
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400 font-bold">RPR-QM-AEB0001 §3</span>
            </div>

            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full text-left text-xs font-sans border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                    <th className="py-2.5 px-3 w-28">KKS Code</th>
                    <th className="py-2.5 px-3 w-40">Group</th>
                    <th className="py-2.5 px-3">System / Building Name in Rooppur NPP Documentation</th>
                    <th className="py-2.5 px-3 w-16 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {filteredSystems.map((sys) => (
                    <tr key={sys.code} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-black text-[#ea580c] text-sm">
                        {sys.code}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 text-xs font-bold">
                        {sys.mainGroupName} ({sys.mainGroup})
                      </td>
                      <td className="py-2.5 px-3 font-sans font-bold text-slate-900 text-xs">
                        {sys.name}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleCopy(sys.code)}
                          className="p-1 text-slate-500 hover:text-[#ea580c] rounded-xs hover:bg-slate-100"
                          title="Copy KKS Code"
                        >
                          {copiedCode === sys.code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EQUIPMENT UNITS (SECTION 4) */}
      {activeTab === 'equipment' && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-300 rounded-sm p-4 shadow-xs">
            <h3 className="text-xs font-bold font-mono text-slate-900 uppercase">
              Section 4: List of Equipment Unit Codes (Main Groups A through J)
            </h3>
            <p className="text-xs text-slate-600 font-mono mt-1">
              Classifies mechanical equipment units, apparatuses, electrical devices, instrumentation, and nuclear components.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ROOPPUR_EQUIPMENT_UNITS.map((group) => (
              <div key={group.groupCode} className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
                <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 flex items-center justify-between text-white">
                  <span className="font-bold font-mono text-xs uppercase">{group.groupName}</span>
                  <span className="text-[10px] font-mono text-[#ea580c] font-black">{group.items.length} items</span>
                </div>
                <div className="p-3 divide-y divide-slate-100 font-mono text-xs">
                  {group.items.map((item) => (
                    <div key={item.code} className="py-2 flex items-start gap-2.5 justify-between">
                      <div>
                        <span className="font-black text-[#ea580c] mr-2 text-xs">{item.code}</span>
                        <span className="text-slate-900 font-sans font-bold text-xs">{item.name}</span>
                      </div>
                      <button
                        onClick={() => handleCopy(item.code)}
                        className="p-1 text-slate-400 hover:text-[#ea580c] rounded-xs shrink-0"
                        title="Copy Code"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: COMPONENT CODES (SECTION 5) */}
      {activeTab === 'components' && (
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-300 rounded-sm p-4 flex items-center justify-between flex-wrap gap-3 shadow-xs">
            <div>
              <h3 className="text-xs font-bold font-mono text-slate-900 uppercase">
                Section 5: Component Codes (Electrical, Mechanical, I&C, Signals)
              </h3>
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                Component level breakdown for electrical parts (-A..-Z), mechanical items (K, M), I&C (Q), and signals (X, Y, Z).
              </p>
            </div>
            <div className="w-64 relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search component codes..."
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-500 focus:border-[#ea580c] focus:outline-hidden font-mono"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            </div>
          </div>

          <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
            <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 text-white font-mono text-xs font-bold uppercase flex items-center justify-between">
              <span>Section 5 Component Catalog ({filteredComponents.length} Codes)</span>
              <span className="text-slate-400 text-[11px]">RPR-QM-AEB0001 §5</span>
            </div>

            <div className="overflow-x-auto max-h-[550px] overflow-y-auto">
              <table className="w-full text-left text-xs font-sans border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                    <th className="py-2.5 px-3 w-24">Code</th>
                    <th className="py-2.5 px-3 w-44">Discipline</th>
                    <th className="py-2.5 px-3">Designation / Component Description</th>
                    <th className="py-2.5 px-3 w-16 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {filteredComponents.map((c, i) => (
                    <tr key={`${c.code}-${i}`} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-black text-[#ea580c] text-sm">
                        {c.code}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 text-xs font-bold">
                        {c.category}
                      </td>
                      <td className="py-2.5 px-3 font-sans font-bold text-slate-900 text-xs">
                        {c.name}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleCopy(c.code)}
                          className="p-1 text-slate-500 hover:text-[#ea580c] rounded-xs hover:bg-slate-100"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NUMBERING RANGES (APPENDIX B) */}
      {activeTab === 'numbering' && (
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-300 rounded-sm p-4 shadow-xs">
            <h3 className="text-xs font-bold font-mono text-slate-900 uppercase">
              Appendix B (Mandatory): Numbering in an Equipment Unit Code
            </h3>
            <p className="text-xs text-slate-600 font-mono mt-0.5">
              Defines mandatory numerical allocations (001 to 999) for valves (AA), doors (AB), cranes (AE), fastening (BQ), pipelines (BR), and radiation circuits (CR).
            </p>
          </div>

          <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
            <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 text-white font-mono text-xs font-bold uppercase flex items-center justify-between">
              <span>Appendix B Equipment Unit Numbering Rules ({filteredNumbering.length} Ranges)</span>
              <span className="text-slate-400 text-[11px]">RPR-QM-AEB0001 Appx B</span>
            </div>

            <div className="overflow-x-auto max-h-[550px] overflow-y-auto">
              <table className="w-full text-left text-xs font-sans border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                    <th className="py-2.5 px-3 w-36">Equipment Type</th>
                    <th className="py-2.5 px-3 w-28">Prefix</th>
                    <th className="py-2.5 px-3 w-32">Number Range</th>
                    <th className="py-2.5 px-3">Mandatory Designation / Sub-Kind of Unit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {filteredNumbering.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-800 text-xs">
                        {r.equipmentType}
                      </td>
                      <td className="py-2.5 px-3 font-black text-[#ea580c] text-xs">
                        {r.codePrefix}
                      </td>
                      <td className="py-2.5 px-3 font-black text-blue-800 text-xs">
                        {r.range}
                      </td>
                      <td className="py-2.5 px-3 font-sans font-bold text-slate-900 text-xs">
                        {r.kindOfUnit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ELEVATION MAPPING (APPENDIX C) */}
      {activeTab === 'elevations' && (
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-300 rounded-sm p-4 shadow-xs">
            <h3 className="text-xs font-bold font-mono text-slate-900 uppercase">
              Appendix C (Mandatory): Correspondence Between Maintenance Elevations and Height Elevations
            </h3>
            <p className="text-xs text-slate-600 font-mono mt-0.5">
              Standardized elevation code lookup for Rooppur NPP reactor building (10UJA), auxiliary buildings, and plant levels from -100.000m to +184.990m.
            </p>
          </div>

          <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
            <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 text-white font-mono text-xs font-bold uppercase flex items-center justify-between">
              <span>Appendix C Elevation Codes (01 through 99)</span>
              <span className="text-slate-400 text-[11px]">RPR-QM-AEB0001 Appx C</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 p-4 max-h-[550px] overflow-y-auto bg-[#f8fafc] font-mono text-xs">
              {filteredElevations.map((el) => (
                <div key={el.code} className="p-2.5 bg-white rounded-sm border border-slate-300 flex items-center justify-between shadow-2xs">
                  <div>
                    <span className="text-[#ea580c] font-black text-sm mr-2">{el.code}</span>
                    <span className="text-slate-900 font-bold">{el.heightElevations}</span>
                  </div>
                  {el.pitch && (
                    <span className="text-[10px] bg-slate-100 text-slate-700 px-1 py-0.5 rounded-xs font-bold">
                      {el.pitch}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: AGREED PROVISIONS & STRUCTURE (§2 & APPX A) */}
      {activeTab === 'provisions' && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-slate-300 rounded-sm p-4 shadow-xs">
            <h3 className="text-xs font-bold font-mono text-slate-900 uppercase">
              Section 2: Agreed Provisions for the Rooppur NPP Project
            </h3>
            <p className="text-xs text-slate-600 font-mono mt-0.5">
              Specific project conventions, safety train designations, line formats, room/shaft numbering, and attachment rules.
            </p>
          </div>

          {/* Structure Breakdown Box */}
          <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#ea580c]" />
              <h4 className="text-xs font-bold font-mono text-slate-900 uppercase">
                Appendix A: Structure of a Functional and Process-Related Code
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 bg-[#f8fafc] border border-slate-300 rounded-sm">
                <span className="text-slate-500 font-bold block text-[10px] uppercase">Sector 0 (G)</span>
                <span className="text-[#ea580c] font-black text-sm block mt-1">10 / 20 / 00</span>
                <p className="text-[11px] text-slate-700 mt-1 font-sans">
                  Power installation unit number (1=Unit 1, 2=Unit 2, 0=Common station).
                </p>
              </div>

              <div className="p-3 bg-[#f8fafc] border border-slate-300 rounded-sm">
                <span className="text-slate-500 font-bold block text-[10px] uppercase">Sector 1 (F0 F1F2F3 FN)</span>
                <span className="text-[#ea580c] font-black text-sm block mt-1">F0: 0/1/2 | FN: 00-99</span>
                <p className="text-[11px] text-slate-700 mt-1 font-sans">
                  System classification & numbering. F0=0 (Normal Op), 1-2 (Safety Trains), 5 (Emergency Diesel HVAC).
                </p>
              </div>

              <div className="p-3 bg-[#f8fafc] border border-slate-300 rounded-sm">
                <span className="text-slate-500 font-bold block text-[10px] uppercase">Sector 2 (A1A2 AN A3)</span>
                <span className="text-blue-800 font-black text-sm block mt-1">AA/AP/CL AN: 001-999</span>
                <p className="text-[11px] text-slate-700 mt-1 font-sans">
                  Equipment unit type & numbering. Cluster A3 for impulse valves, double drives, phases (A/B/C), lighting.
                </p>
              </div>

              <div className="p-3 bg-[#f8fafc] border border-slate-300 rounded-sm">
                <span className="text-slate-500 font-bold block text-[10px] uppercase">Sector 3 (B1B2 BN)</span>
                <span className="text-emerald-700 font-black text-sm block mt-1">KA/KP/QB BN: 01-99</span>
                <p className="text-[11px] text-slate-700 mt-1 font-sans">
                  Component type and sequential component index inside the equipment unit.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 font-mono text-xs">
            {ROOPPUR_AGREED_PROVISIONS.map((item, idx) => (
              <div key={idx} className="bg-white border-2 border-slate-300 rounded-sm p-4 shadow-2xs">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[#ea580c] font-black uppercase text-xs">{item.topic}</span>
                  <span className="px-2 py-0.5 bg-[#f8fafc] border border-slate-300 text-slate-700 text-[10px] font-bold rounded-xs">
                    {item.reference}
                  </span>
                </div>
                <p className="text-xs text-slate-800 font-sans font-medium mt-1.5 leading-relaxed">
                  {item.rule}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: ACRONYMS & ABBREVIATIONS */}
      {activeTab === 'abbreviations' && (
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-300 rounded-sm p-4 flex items-center justify-between flex-wrap gap-3 shadow-xs">
            <div>
              <h3 className="text-xs font-bold font-mono text-slate-900 uppercase">
                List of Adopted Abbreviations in Rooppur NPP Project
              </h3>
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                Standard technical acronyms used in VVER-1200 Reactor Shop logs and documents.
              </p>
            </div>
            <div className="w-64 relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search acronyms (e.g. APCS, PHRS, PRZ)..."
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-500 focus:border-[#ea580c] focus:outline-hidden font-mono"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
            {filteredAbbreviations.map((a) => (
              <div key={a.abbr} className="bg-white border-2 border-slate-300 rounded-sm p-3 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-[#ea580c] font-black text-sm block">{a.abbr}</span>
                  <p className="text-xs text-slate-900 font-sans font-bold mt-1">{a.meaning}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Surveillance Procedures Reference Standard Footer */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-3 shadow-sm">
        <h3 className="text-xs font-bold font-mono uppercase text-blue-800 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4" /> Standard VVER-1200 Surveillance Test Regimens (RS Primary Shop)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
          {SURVEILLANCE_PROCEDURES.map((proc) => (
            <div key={proc.code} className="bg-[#f8fafc] p-2.5 rounded-sm border border-slate-300 flex items-center justify-between">
              <div>
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 border border-blue-300 rounded-xs font-bold mr-2 text-[10px]">
                  {proc.code}
                </span>
                <span className="text-slate-900 font-bold">{proc.title}</span>
              </div>
              <span className="text-slate-600 text-[11px] font-bold">{proc.regimen}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
