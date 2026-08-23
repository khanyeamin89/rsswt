import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Calendar, 
  Layers, 
  ShieldCheck, 
  Tag, 
  RefreshCw, 
  ArrowUpDown,
  FileSpreadsheet,
  AlertTriangle
} from 'lucide-react';
import { ShiftReport, ActionCategory, SurveillanceType, Unit, LogEntry } from '../types';

interface SearchViewProps {
  reports: ShiftReport[];
  selectedUnit: Unit | 'ALL';
  setSelectedUnit: (unit: Unit | 'ALL') => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  reports,
  selectedUnit,
  setSelectedUnit,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedSurveillance, setSelectedSurveillance] = useState<string>('ALL');
  const [selectedKksPrefix, setSelectedKksPrefix] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('2026-08-01');
  const [endDate, setEndDate] = useState<string>('2026-08-31');
  const [anomaliesOnly, setAnomaliesOnly] = useState<boolean>(false);

  // Flatten all entries with report parent info
  const allFlattenedEntries = useMemo(() => {
    const list: { entry: LogEntry; report: ShiftReport }[] = [];
    reports.forEach(r => {
      r.entries.forEach(e => {
        list.push({ entry: e, report: r });
      });
    });
    return list;
  }, [reports]);

  // Unique KKS prefixes (e.g. 10JAA, 10JEF, 10KBA)
  const availableKksPrefixes = useMemo(() => {
    const set = new Set<string>();
    allFlattenedEntries.forEach(item => {
      const p = item.entry.kksCode.substring(0, 5);
      if (p) set.add(p);
    });
    return Array.from(set).sort();
  }, [allFlattenedEntries]);

  // Filter logic
  const filteredResults = useMemo(() => {
    return allFlattenedEntries.filter(({ entry, report }) => {
      // Unit filter
      if (selectedUnit !== 'ALL' && report.unit !== selectedUnit) return false;

      // Date range filter
      if (report.date < startDate || report.date > endDate) return false;

      // Category filter
      if (selectedCategory !== 'ALL' && entry.category !== selectedCategory) return false;

      // Surveillance filter
      if (selectedSurveillance !== 'ALL' && entry.surveillanceType !== selectedSurveillance) return false;

      // KKS prefix
      if (selectedKksPrefix !== 'ALL' && !entry.kksCode.startsWith(selectedKksPrefix)) return false;

      // Anomalies only
      if (anomaliesOnly && !entry.anomalyFlag && entry.category !== 'Anomalies') return false;

      // Search term (across KKS, description, procedure, operator, parameters)
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const kksMatch = entry.kksCode.toLowerCase().includes(query);
        const sysMatch = entry.systemName.toLowerCase().includes(query);
        const descMatch = entry.description.toLowerCase().includes(query);
        const procMatch = (entry.procedureRef || '').toLowerCase().includes(query);
        const opMatch = entry.operatorName.toLowerCase().includes(query);
        const paramMatch = entry.parameters.some(p => 
          p.label.toLowerCase().includes(query) || p.value.toLowerCase().includes(query)
        );
        const notesRuMatch = (entry.notesRussian || '').toLowerCase().includes(query);

        if (!kksMatch && !sysMatch && !descMatch && !procMatch && !opMatch && !paramMatch && !notesRuMatch) {
          return false;
        }
      }

      return true;
    });
  }, [allFlattenedEntries, selectedUnit, startDate, endDate, selectedCategory, selectedSurveillance, selectedKksPrefix, anomaliesOnly, searchTerm]);

  // Export filtered results as CSV
  const handleExportFilteredCsv = () => {
    const rows: string[] = [
      'ReportID,Unit,Date,Shift,Timestamp,KKS_Code,System_Name,Category,Surveillance_Type,Procedure_Ref,Parameters,Description,Operator,Status,Anomaly',
    ];

    filteredResults.forEach(({ entry, report }) => {
      const paramStr = entry.parameters.map(p => `${p.label}:${p.value}${p.unit}`).join(';');
      const safeDesc = `"${entry.description.replace(/"/g, '""')}"`;
      rows.push(
        `${report.id},${report.unit},${report.date},${report.shiftCode},${entry.timestamp},${entry.kksCode},"${entry.systemName}",${entry.category},${entry.surveillanceType},${entry.procedureRef},"${paramStr}",${safeDesc},"${entry.operatorName}",${entry.status},${entry.anomalyFlag}`
      );
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RNPP_Search_Results_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('ALL');
    setSelectedSurveillance('ALL');
    setSelectedKksPrefix('ALL');
    setSelectedUnit('ALL');
    setStartDate('2026-08-01');
    setEndDate('2026-08-31');
    setAnomaliesOnly(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-[#ffedd5] text-[#ea580c] border border-orange-300 flex items-center justify-center">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-mono text-slate-900 tracking-wide uppercase">
                Surveillance Test Query & Plant-Wide Search
              </h2>
              <p className="text-xs text-slate-600 font-mono">
                Multi-parameter query across all VVER-1200 primary circuit historical shift registers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="export-search-csv-btn"
              onClick={handleExportFilteredCsv}
              disabled={filteredResults.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f8fafc] hover:bg-slate-200 text-slate-800 rounded-sm text-xs font-mono font-bold border border-slate-300 disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export Filtered CSV</span>
            </button>
            <button
              id="reset-search-filters-btn"
              onClick={handleResetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f8fafc] hover:bg-slate-200 text-slate-700 rounded-sm text-xs font-mono font-bold border border-slate-300"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Matrix */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
          {/* Search Term */}
          <div className="sm:col-span-2">
            <label className="block text-slate-700 font-bold mb-1">
              Search Keyword (KKS, Description, Procedure, Operator, Ru/En)
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="e.g. 10JEF10, Hydrostatic, 18.2 MPa, KBA, Voronov..."
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm pl-8 pr-3 py-2 text-slate-900 placeholder-slate-400 focus:border-[#ea580c] focus:outline-hidden font-bold"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
          </div>

          {/* Date Range Start */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-2 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-bold"
            />
          </div>

          {/* Date Range End */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-2 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-bold"
            />
          </div>

          {/* Unit */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">Unit Filter</label>
            <select
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value as Unit | 'ALL')}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-2 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-bold"
            >
              <option value="ALL">All Units (1 & 2)</option>
              <option value="Unit 1">Unit 1 (VVER-1200)</option>
              <option value="Unit 2">Unit 2 (VVER-1200)</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">Action Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-2 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-bold"
            >
              <option value="ALL">All Categories</option>
              <option value="Surveillance Testing">Surveillance Testing</option>
              <option value="Switching">Switching</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Sampling">Sampling</option>
              <option value="Readings">Readings</option>
              <option value="Anomalies">Anomalies</option>
            </select>
          </div>

          {/* Surveillance Type */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">Surveillance Type</label>
            <select
              value={selectedSurveillance}
              onChange={(e) => setSelectedSurveillance(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-2 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-bold"
            >
              <option value="ALL">All Surveillance Types</option>
              <option value="HT">HT (Hydrostatic Test)</option>
              <option value="PT">PT (Pneumatic Test)</option>
              <option value="PIC">PIC (Calibration)</option>
              <option value="PPIA">PPIA (Integrated Actuation)</option>
              <option value="None">Routine / Non-Surveillance</option>
            </select>
          </div>

          {/* KKS Prefix Filter */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">KKS Subsystem</label>
            <select
              value={selectedKksPrefix}
              onChange={(e) => setSelectedKksPrefix(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-2 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-bold"
            >
              <option value="ALL">All KKS Subsystems</option>
              {availableKksPrefixes.map((p) => (
                <option key={p} value={p}>{p} Subsystem</option>
              ))}
            </select>
          </div>
        </div>

        {/* Anomalies Toggle */}
        <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
          <label className="flex items-center gap-2 cursor-pointer text-slate-800">
            <input
              type="checkbox"
              checked={anomaliesOnly}
              onChange={(e) => setAnomaliesOnly(e.target.checked)}
              className="w-4 h-4 text-red-600 rounded-xs border-slate-300"
            />
            <span className="flex items-center gap-1 text-red-700 font-bold">
              <AlertTriangle className="w-3.5 h-3.5" /> Show Only Flagged Technical Anomalies & Defects
            </span>
          </label>

          <span className="text-slate-600 font-semibold">
            Found <strong className="text-[#ea580c] font-black">{filteredResults.length}</strong> matching log events
          </span>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
        <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 flex items-center justify-between">
          <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-white">
            Search Results Query Output ({filteredResults.length} Records)
          </h3>
        </div>

        {filteredResults.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2 bg-[#f8fafc]">
            <Search className="w-10 h-10 text-slate-400 mx-auto" />
            <p className="text-xs font-mono text-slate-700 font-bold">No records found matching your filter criteria.</p>
            <p className="text-[11px] text-slate-500 font-mono">Try clearing keyword search or widening the date range.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans border-collapse">
              <thead>
                <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                  <th className="py-2.5 px-3 w-12 text-center">#</th>
                  <th className="py-2.5 px-3 w-24">Date</th>
                  <th className="py-2.5 px-3 w-20">Unit</th>
                  <th className="py-2.5 px-3 w-20">Shift</th>
                  <th className="py-2.5 px-3 w-16 text-center">Time</th>
                  <th className="py-2.5 px-3 w-32">KKS Identifier</th>
                  <th className="py-2.5 px-3 w-28">Category</th>
                  <th className="py-2.5 px-3 w-16 text-center">Surv.</th>
                  <th className="py-2.5 px-3 w-28">Procedure</th>
                  <th className="py-2.5 px-3">Parameters & Findings</th>
                  <th className="py-2.5 px-3 w-28">Operator</th>
                  <th className="py-2.5 px-3 w-20 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono text-xs">
                {filteredResults.map(({ entry, report }, idx) => (
                  <tr
                    key={entry.id}
                    className={`hover:bg-slate-50 ${
                      entry.anomalyFlag ? 'bg-red-50 border-l-4 border-red-600' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center text-slate-500 text-[10px]">{idx + 1}</td>
                    <td className="py-2.5 px-3 text-slate-700 font-bold">{report.date}</td>
                    <td className="py-2.5 px-3 font-black text-[#ea580c]">{report.unit}</td>
                    <td className="py-2.5 px-3 text-slate-700 text-[11px] font-bold">{report.shiftCode}</td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-900">{entry.timestamp}</td>
                    <td className="py-2.5 px-3 font-black text-[#ea580c]">{entry.kksCode}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-1.5 py-0.5 rounded-xs text-[10px] font-bold ${
                          entry.category === 'Surveillance Testing'
                            ? 'text-blue-800 bg-blue-100 border border-blue-300'
                            : entry.category === 'Switching'
                            ? 'text-amber-800 bg-amber-100 border border-amber-300'
                            : entry.category === 'Maintenance'
                            ? 'text-orange-800 bg-orange-100 border border-orange-300'
                            : entry.category === 'Sampling'
                            ? 'text-emerald-800 bg-emerald-100 border border-emerald-300'
                            : entry.category === 'Anomalies'
                            ? 'text-red-800 bg-red-100 border border-red-300'
                            : 'text-slate-700 bg-slate-100 border border-slate-300'
                        }`}
                      >
                        {entry.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {entry.surveillanceType !== 'None' ? (
                        <span className="px-1.5 py-0.5 bg-blue-800 text-white rounded-xs text-[10px] font-bold">
                          {entry.surveillanceType}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 text-[11px] font-bold uppercase">{entry.procedureRef || '—'}</td>
                    <td className="py-2.5 px-3 font-sans">
                      <div className="text-slate-900 font-bold">{entry.systemName}</div>
                      <div className="text-slate-600 text-[11px]">{entry.description}</div>
                      {entry.parameters.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1 font-mono">
                          {entry.parameters.map((p, i) => (
                            <span key={i} className="text-[10px] bg-white px-1.5 py-0.5 rounded-xs border border-slate-300 text-slate-800">
                              {p.label}: <strong className="text-[#ea580c] font-black">{p.value}</strong> {p.unit}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 text-[11px] font-medium truncate max-w-[120px]">
                      {entry.operatorName}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="text-[10px] font-black text-emerald-700 uppercase">{entry.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
