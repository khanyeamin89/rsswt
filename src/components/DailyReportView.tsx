import React, { useState } from 'react';
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  FileText, 
  Plus, 
  Printer, 
  CheckCircle2, 
  Clock, 
  Layers, 
  AlertTriangle, 
  Edit3, 
  Trash2, 
  ShieldCheck, 
  FileSpreadsheet, 
  Database,
  ArrowRight,
  Filter
} from 'lucide-react';
import { ShiftReport, Unit, ActionCategory, SurveillanceType, LogEntry } from '../types';
import { DailyStatsVisualization } from './DailyStatsVisualization';
import { QuickEntryModal } from './QuickEntryModal';
import { EditEntryModal } from './EditEntryModal';
import { PdfReportModal } from './PdfReportModal';

interface DailyReportViewProps {
  reports: ShiftReport[];
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  selectedUnit: Unit | 'ALL';
  setSelectedUnit: (unit: Unit | 'ALL') => void;
  onUpdateReport: (report: ShiftReport) => void;
  onDeleteReport: (id: string) => void;
  onNavigateToIntake: () => void;
}

export const DailyReportView: React.FC<DailyReportViewProps> = ({
  reports,
  selectedDate,
  setSelectedDate,
  selectedUnit,
  setSelectedUnit,
  onUpdateReport,
  onDeleteReport,
  onNavigateToIntake,
}) => {
  const [activePerspective, setActivePerspective] = useState<'shift' | 'surveillance' | 'category' | 'register'>('shift');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState<boolean>(false);
  const [targetReportIdForAdd, setTargetReportIdForAdd] = useState<string>('');
  const [editingEntry, setEditingEntry] = useState<{ entry: LogEntry; reportId: string } | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);

  // Filter reports for selected date and unit
  const filteredReports = reports.filter(r => {
    if (r.date !== selectedDate) return false;
    if (selectedUnit !== 'ALL' && r.unit !== selectedUnit) return false;
    return true;
  });

  // Date jump helpers
  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  // Add entry handler
  const handleSaveNewEntry = (entry: LogEntry) => {
    const report = reports.find(r => r.id === entry.reportId);
    if (report) {
      const updatedReport: ShiftReport = {
        ...report,
        entries: [...report.entries, entry],
        updatedAt: new Date().toISOString(),
      };
      onUpdateReport(updatedReport);
    }
  };

  // Edit entry handler
  const handleSaveEditedEntry = (updatedEntry: LogEntry) => {
    if (!editingEntry) return;
    const report = reports.find(r => r.id === editingEntry.reportId);
    if (report) {
      const updatedEntries = report.entries.map(e => (e.id === updatedEntry.id ? updatedEntry : e));
      const updatedReport: ShiftReport = {
        ...report,
        entries: updatedEntries,
        updatedAt: new Date().toISOString(),
      };
      onUpdateReport(updatedReport);
    }
  };

  // Delete entry handler
  const handleDeleteEntry = (reportId: string, entryId: string) => {
    const report = reports.find(r => r.id === reportId);
    if (report) {
      const updatedReport: ShiftReport = {
        ...report,
        entries: report.entries.filter(e => e.id !== entryId),
        updatedAt: new Date().toISOString(),
      };
      onUpdateReport(updatedReport);
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const rows: string[] = [
      'ReportID,Unit,Date,Shift,Timestamp,KKS_Code,System_Name,Category,Surveillance_Type,Procedure_Ref,Parameters,Description,Operator,Status,Anomaly',
    ];

    filteredReports.forEach(r => {
      r.entries.forEach(e => {
        const paramStr = e.parameters.map(p => `${p.label}:${p.value}${p.unit}`).join(';');
        const safeDesc = `"${e.description.replace(/"/g, '""')}"`;
        rows.push(
          `${r.id},${r.unit},${r.date},${r.shiftCode},${e.timestamp},${e.kksCode},"${e.systemName}",${e.category},${e.surveillanceType},${e.procedureRef},"${paramStr}",${safeDesc},"${e.operatorName}",${e.status},${e.anomalyFlag}`
        );
      });
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RNPP_RS_Log_${selectedDate}_${selectedUnit}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export JSON
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredReports, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RNPP_RS_Log_${selectedDate}_${selectedUnit}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Sign off shift report
  const handleSignOff = (reportId: string, role: 'outgoing' | 'incoming' | 'chief') => {
    const report = reports.find(r => r.id === reportId);
    if (!report) return;

    const nowStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' BST';
    const updatedStatus = { ...report.signOffStatus };

    if (role === 'outgoing') {
      updatedStatus.outgoingSigned = true;
      updatedStatus.outgoingSignedAt = `${report.date} ${nowStr}`;
    } else if (role === 'incoming') {
      updatedStatus.incomingSigned = true;
      updatedStatus.incomingSignedAt = `${report.date} ${nowStr}`;
    } else if (role === 'chief') {
      updatedStatus.chiefApproved = true;
      updatedStatus.chiefApprovedAt = `${report.date} ${nowStr}`;
    }

    onUpdateReport({
      ...report,
      signOffStatus: updatedStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  // All entries combined for Register and Grouped views
  const allEntriesWithReport: { entry: LogEntry; report: ShiftReport }[] = [];
  filteredReports.forEach(r => {
    r.entries.forEach(e => {
      allEntriesWithReport.push({ entry: e, report: r });
    });
  });

  return (
    <div className="space-y-6">
      {/* Top Operations Control Strip */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        {/* Date Selector & Jump Buttons */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center bg-[#f8fafc] border border-slate-300 rounded-sm overflow-hidden font-mono">
            <button
              id="prev-date-btn"
              onClick={handlePrevDay}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 border-x border-slate-300 text-xs">
              <Calendar className="w-3.5 h-3.5 text-[#ea580c]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-slate-900 font-bold focus:outline-hidden cursor-pointer"
              />
            </div>
            <button
              id="next-date-btn"
              onClick={handleNextDay}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            id="today-date-btn"
            onClick={handleToday}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-sm text-xs font-mono font-bold border border-slate-300"
          >
            Today
          </button>

          {/* Quick Date Presets */}
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px]">
            {['2026-08-23', '2026-08-22'].map((d) => (
              <button
                key={d}
                onClick={() => setSelectedDate(d)}
                className={`px-2.5 py-1 rounded-sm border ${
                  selectedDate === d
                    ? 'bg-[#ffedd5] text-[#9a3412] border-[#ea580c] font-bold'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {d === '2026-08-23' ? '23 Aug (Live)' : '22 Aug'}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons: Intake, Export PDF, Export CSV */}
        <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
          <button
            id="open-pdf-studio-btn"
            onClick={() => setIsPdfModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#141414] hover:bg-neutral-800 text-white rounded-sm font-bold border border-neutral-700 shadow-xs"
          >
            <Printer className="w-3.5 h-3.5 text-[#ea580c]" />
            <span>PDF Studio</span>
          </button>

          <button
            id="export-csv-btn"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 rounded-sm font-bold border border-slate-300"
            title="Export CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden md:inline">CSV</span>
          </button>

          <button
            id="export-json-btn"
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 rounded-sm font-bold border border-slate-300"
            title="Export JSON"
          >
            <Database className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden md:inline">JSON</span>
          </button>

          <button
            id="new-intake-shortcut-btn"
            onClick={onNavigateToIntake}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm font-bold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>AI Log Intake</span>
          </button>
        </div>
      </div>

      {/* Embedded Collapsible Analytics Visualization Ribbon & Charts */}
      <DailyStatsVisualization reports={filteredReports} selectedDate={selectedDate} />

      {/* Perspective Tabs Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b-2 border-slate-300 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-xs font-mono text-slate-700 uppercase font-bold mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-[#ea580c]" />
            <span>Perspective:</span>
          </div>
          {[
            { id: 'shift', label: '1. By Shift Timeline', icon: Clock },
            { id: 'surveillance', label: '2. By Surveillance Test', icon: ShieldCheck },
            { id: 'category', label: '3. By Action Category', icon: Layers },
            { id: 'register', label: '4. Full Log Register', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activePerspective === tab.id;
            return (
              <button
                key={tab.id}
                id={`perspective-tab-${tab.id}`}
                onClick={() => setActivePerspective(tab.id as typeof activePerspective)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-sm transition-all ${
                  isActive
                    ? 'bg-[#ea580c] text-white font-bold shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs font-mono text-slate-600">
          Showing <span className="text-[#ea580c] font-bold">{filteredReports.length}</span> reports &{' '}
          <span className="text-[#ea580c] font-bold">{allEntriesWithReport.length}</span> logged actions
        </div>
      </div>

      {/* Empty State */}
      {filteredReports.length === 0 && (
        <div className="bg-white border-2 border-dashed border-slate-300 rounded-sm p-12 text-center text-slate-500 space-y-4">
          <FileText className="w-12 h-12 text-slate-400 mx-auto" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-mono uppercase">
              No Reactor Shop Shift Reports Logged for {selectedDate}
            </h3>
            <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
              There are no recorded shift reports for {selectedUnit === 'ALL' ? 'Units 1 & 2' : selectedUnit} on this date.
              Use the AI Shift Parser to ingest operator notes or quick-seed sample shift logs.
            </p>
          </div>
          <button
            onClick={onNavigateToIntake}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm text-xs font-bold font-mono shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Launch AI Shift Parser & Intake</span>
          </button>
        </div>
      )}

      {/* PERSPECTIVE 1: BY SHIFT (Sequential Timeline) */}
      {activePerspective === 'shift' && filteredReports.length > 0 && (
        <div className="space-y-6">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm"
            >
              {/* Shift Header Ribbon */}
              <div className="bg-[#141414] text-white px-4 py-3 border-b-2 border-slate-300 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 bg-[#ea580c] text-white font-mono font-bold text-xs rounded-sm">
                    {report.unit}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                      <span>{report.shiftName}</span>
                    </h3>
                    <div className="text-[11px] text-neutral-300 font-mono mt-0.5">
                      State: <span className="text-orange-400 font-semibold">{report.reactorPowerState}</span>
                    </div>
                  </div>
                </div>

                {/* Primary Circuit Critical Parameters Badge Strip */}
                <div className="flex items-center gap-2.5 font-mono text-xs flex-wrap">
                  <div className="bg-[#262626] px-2.5 py-1 rounded-sm border border-neutral-700">
                    <span className="text-neutral-400 text-[10px]">P_RC:</span>{' '}
                    <span className="text-[#ea580c] font-bold">{report.primaryPressureMpa.toFixed(2)} MPa</span>
                  </div>
                  <div className="bg-[#262626] px-2.5 py-1 rounded-sm border border-neutral-700">
                    <span className="text-neutral-400 text-[10px]">T_AVG:</span>{' '}
                    <span className="text-[#ea580c] font-bold">{report.primaryTempAvgC.toFixed(1)} °C</span>
                  </div>
                  <div className="bg-[#262626] px-2.5 py-1 rounded-sm border border-neutral-700">
                    <span className="text-neutral-400 text-[10px]">C_BORON:</span>{' '}
                    <span className="text-emerald-400 font-bold">{report.boronConcGKg.toFixed(2)} g/kg</span>
                  </div>
                  <div className="bg-[#262626] px-2.5 py-1 rounded-sm border border-neutral-700">
                    <span className="text-neutral-400 text-[10px]">PZ_LEV:</span>{' '}
                    <span className="text-blue-400 font-bold">{report.pressurizerLevelM.toFixed(2)} m</span>
                  </div>

                  <button
                    id={`add-entry-btn-${report.id}`}
                    onClick={() => {
                      setTargetReportIdForAdd(report.id);
                      setIsQuickAddOpen(true);
                    }}
                    className="flex items-center gap-1 px-3 py-1 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm text-xs font-bold border border-orange-500 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Action
                  </button>
                </div>
              </div>

              {/* Handover Remarks */}
              <div className="px-4 py-2.5 bg-[#fef3c7] border-b border-amber-200 text-xs font-sans flex items-start gap-2">
                <span className="font-mono font-bold text-[#92400e] text-[11px] uppercase shrink-0">
                  Handover Remarks:
                </span>
                <p className="text-[#78350f] leading-relaxed font-medium">
                  {report.handoverRemarks || 'Shift handover executed normally. All primary circuit trains operational.'}
                </p>
              </div>

              {/* Shift Entries Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-sans border-collapse">
                  <thead>
                    <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                      <th className="py-2.5 px-3 w-16 text-center">Time</th>
                      <th className="py-2.5 px-3 w-36">KKS Code</th>
                      <th className="py-2.5 px-3 w-48">Subsystem / Description</th>
                      <th className="py-2.5 px-3 w-28">Category</th>
                      <th className="py-2.5 px-3 w-20 text-center">Surv.</th>
                      <th className="py-2.5 px-3 w-32">Procedure</th>
                      <th className="py-2.5 px-3">Measured Parameters</th>
                      <th className="py-2.5 px-3 w-24 text-center">Status</th>
                      <th className="py-2.5 px-3 w-16 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-sans">
                    {report.entries.map((entry) => (
                      <tr
                        key={entry.id}
                        className={`data-grid-row transition-colors ${
                          entry.anomalyFlag 
                            ? 'status-anomaly' 
                            : entry.category === 'Surveillance Testing'
                            ? 'status-surveillance'
                            : entry.category === 'Switching'
                            ? 'status-switching'
                            : entry.category === 'Maintenance'
                            ? 'status-maintenance'
                            : entry.category === 'Sampling'
                            ? 'status-sampling'
                            : 'status-readings'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800 text-center">
                          {entry.timestamp}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#ea580c]">
                          {entry.kksCode}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900 text-xs">{entry.systemName}</div>
                          <div className="text-slate-700 text-[11px] mt-0.5">{entry.description}</div>
                          {entry.notesRussian && (
                            <div className="text-slate-500 text-[10px] italic font-mono mt-0.5">
                              RU: {entry.notesRussian}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-sm text-[10px] font-mono font-bold inline-block ${
                              entry.category === 'Surveillance Testing'
                                ? 'bg-[#dbeafe] text-[#1e40af] border border-blue-300'
                                : entry.category === 'Switching'
                                ? 'bg-[#fef3c7] text-[#92400e] border border-amber-300'
                                : entry.category === 'Maintenance'
                                ? 'bg-[#ffedd5] text-[#9a3412] border border-orange-300'
                                : entry.category === 'Sampling'
                                ? 'bg-[#d1fae5] text-[#065f46] border border-emerald-300'
                                : entry.category === 'Anomalies'
                                ? 'bg-[#fee2e2] text-[#991b1b] border border-red-300'
                                : 'bg-slate-100 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {entry.category}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {entry.surveillanceType !== 'None' ? (
                            <span className="px-1.5 py-0.5 bg-[#dbeafe] text-[#1e40af] font-mono font-bold rounded-sm text-[10px] border border-blue-400">
                              {entry.surveillanceType}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-800">
                          {entry.procedureRef || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">
                          {entry.parameters && entry.parameters.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {entry.parameters.map((p, pIdx) => (
                                <span
                                  key={pIdx}
                                  className="bg-white px-2 py-0.5 rounded-sm border border-slate-300 text-slate-800 text-[10px] shadow-2xs"
                                >
                                  <span className="text-slate-500 font-semibold">{p.label}:</span>{' '}
                                  <span className="text-[#ea580c] font-bold">{p.value}</span> {p.unit}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-sm text-[9px] font-mono font-bold uppercase ${
                              entry.status === 'ACCEPTED' || entry.status === 'COMPLETED'
                                ? 'bg-[#d1fae5] text-[#065f46] border border-emerald-300'
                                : entry.status === 'IN_PROGRESS'
                                ? 'bg-[#fef3c7] text-[#92400e] border border-amber-300'
                                : 'bg-[#fee2e2] text-[#991b1b] border border-red-300'
                            }`}
                          >
                            {entry.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setEditingEntry({ entry, reportId: report.id })}
                              className="p-1 text-slate-500 hover:text-[#ea580c] rounded hover:bg-slate-100"
                              title="Edit Entry"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteEntry(report.id, entry.id)}
                              className="p-1 text-slate-500 hover:text-red-600 rounded hover:bg-slate-100"
                              title="Delete Entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Handover Sign-Off & Verification Block */}
              <div className="bg-[#f8fafc] px-4 py-3 border-t-2 border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
                {/* Outgoing Supervisor */}
                <div className="flex items-center gap-2">
                  <div className="text-slate-700">
                    <span className="text-slate-500 font-bold">OUTGOING RO:</span> {report.outgoingSupervisor}
                  </div>
                  {report.signOffStatus.outgoingSigned ? (
                    <span className="flex items-center gap-1 text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-sm border border-emerald-300 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Signed ({report.signOffStatus.outgoingSignedAt?.split(' ')[1] || 'OK'})
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSignOff(report.id, 'outgoing')}
                      className="px-2.5 py-0.5 bg-[#ea580c] text-white hover:bg-orange-700 rounded-sm text-[10px] font-bold shadow-xs"
                    >
                      Sign Shift
                    </button>
                  )}
                </div>

                {/* Relieving Supervisor */}
                <div className="flex items-center gap-2">
                  <div className="text-slate-700">
                    <span className="text-slate-500 font-bold">INCOMING RO:</span> {report.incomingSupervisor}
                  </div>
                  {report.signOffStatus.incomingSigned ? (
                    <span className="flex items-center gap-1 text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-sm border border-emerald-300 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Accepted ({report.signOffStatus.incomingSignedAt?.split(' ')[1] || 'OK'})
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSignOff(report.id, 'incoming')}
                      className="px-2.5 py-0.5 bg-blue-600 text-white hover:bg-blue-700 rounded-sm text-[10px] font-bold shadow-xs"
                    >
                      Accept Handover
                    </button>
                  )}
                </div>

                {/* Chief Engineer Seal */}
                <div className="flex items-center gap-2">
                  <div className="text-slate-700">
                    <span className="text-slate-500 font-bold">CHIEF RS:</span> {report.chiefEngineer}
                  </div>
                  {report.signOffStatus.chiefApproved ? (
                    <span className="flex items-center gap-1 text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-sm border border-emerald-300 text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" /> Approved
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSignOff(report.id, 'chief')}
                      className="px-2.5 py-0.5 bg-slate-800 text-white hover:bg-black rounded-sm text-[10px] font-bold shadow-xs"
                    >
                      Chief Approval
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PERSPECTIVE 2: BY SURVEILLANCE TEST (HT, PT, PIC, PPIA Matrices) */}
      {activePerspective === 'surveillance' && (
        <div className="space-y-6">
          {(['HT', 'PT', 'PIC', 'PPIA'] as SurveillanceType[]).map((type) => {
            const matchedEntries = allEntriesWithReport.filter(
              item => item.entry.surveillanceType === type
            );
            const typeLabels: Record<string, string> = {
              'HT': 'Hydrostatic Testing (Гидравлические испытания 1/2 контура)',
              'PT': 'Pneumatic Testing (Пневматические испытания плотности арматуры)',
              'PIC': 'Periodic Instrumentation Calibration (Калибровка каналов КИПиА)',
              'PPIA': 'Pre-Operational Integrated Actuation (Комплексное опробование систем безопасности)',
            };

            return (
              <div key={type} className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
                <div className="bg-[#141414] text-white px-4 py-2.5 border-b-2 border-slate-300 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-blue-600 text-white font-mono font-bold text-xs rounded-sm">
                      {type}
                    </span>
                    <h3 className="text-xs font-bold font-mono text-white">
                      {typeLabels[type]}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-neutral-300">
                    {matchedEntries.length} Tests Recorded
                  </span>
                </div>

                {matchedEntries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 font-mono">
                    No {type} surveillance tests conducted on this date.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-sans">
                      <thead>
                        <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                          <th className="py-2.5 px-3 w-20">Unit/Shift</th>
                          <th className="py-2.5 px-3 w-32">KKS Identifier</th>
                          <th className="py-2.5 px-3 w-48">System / Component</th>
                          <th className="py-2.5 px-3 w-28">Procedure</th>
                          <th className="py-2.5 px-3">Parameters & Acceptance Results</th>
                          <th className="py-2.5 px-3 w-24 text-center">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {matchedEntries.map(({ entry, report }) => (
                          <tr key={entry.id} className="data-grid-row status-surveillance">
                            <td className="py-2.5 px-3 font-mono text-slate-800">
                              <span className="text-[#ea580c] font-bold">{report.unit}</span>{' '}
                              <span className="text-[10px] text-slate-500">({report.shiftCode})</span>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#ea580c]">
                              {entry.kksCode}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">{entry.systemName}</div>
                              <div className="text-[11px] text-slate-600 mt-0.5">{entry.description}</div>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{entry.procedureRef}</td>
                            <td className="py-2.5 px-3 font-mono">
                              <div className="flex flex-wrap gap-1.5">
                                {entry.parameters.map((p, i) => (
                                  <span key={i} className="bg-white px-2 py-0.5 rounded-sm border border-slate-300 text-[10px] text-slate-800 shadow-2xs">
                                    <span className="text-slate-500 font-semibold">{p.label}:</span>{' '}
                                    <span className="text-blue-700 font-bold">{p.value}</span> {p.unit}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="px-2 py-0.5 bg-[#d1fae5] text-[#065f46] border border-emerald-300 rounded-sm text-[10px] font-mono font-bold">
                                {entry.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PERSPECTIVE 3: BY ACTION CATEGORY */}
      {activePerspective === 'category' && (
        <div className="space-y-6">
          {(['Switching', 'Maintenance', 'Surveillance Testing', 'Sampling', 'Readings', 'Anomalies'] as ActionCategory[]).map((cat) => {
            const matchedEntries = allEntriesWithReport.filter(
              item => item.entry.category === cat
            );
            return (
              <div key={cat} className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
                <div className="bg-[#141414] text-white px-4 py-2.5 border-b-2 border-slate-300 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 text-white font-mono font-bold text-xs rounded-sm ${
                        cat === 'Surveillance Testing'
                          ? 'bg-blue-600'
                          : cat === 'Switching'
                          ? 'bg-amber-600'
                          : cat === 'Maintenance'
                          ? 'bg-[#ea580c]'
                          : cat === 'Sampling'
                          ? 'bg-emerald-600'
                          : cat === 'Anomalies'
                          ? 'bg-red-600'
                          : 'bg-slate-700'
                      }`}
                    >
                      {cat}
                    </span>
                    <h3 className="text-xs font-bold font-mono text-white">
                      Category Register: {cat}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-neutral-300">
                    {matchedEntries.length} Items
                  </span>
                </div>

                {matchedEntries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 font-mono">
                    No actions logged under {cat} category for this date.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-sans">
                      <thead>
                        <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                          <th className="py-2.5 px-3 w-20">Unit/Shift</th>
                          <th className="py-2.5 px-3 w-28">KKS Code</th>
                          <th className="py-2.5 px-3 w-48">Subsystem / Action</th>
                          <th className="py-2.5 px-3 w-28">Procedure</th>
                          <th className="py-2.5 px-3">Parameters</th>
                          <th className="py-2.5 px-3 w-20 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {matchedEntries.map(({ entry, report }) => (
                          <tr key={entry.id} className="data-grid-row">
                            <td className="py-2.5 px-3 font-mono text-slate-800">
                              <span className="text-[#ea580c] font-bold">{report.unit}</span>{' '}
                              <span className="text-[10px] text-slate-500">({report.shiftCode})</span>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#ea580c]">
                              {entry.kksCode}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">{entry.systemName}</div>
                              <div className="text-[11px] text-slate-600 mt-0.5">{entry.description}</div>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{entry.procedureRef || '—'}</td>
                            <td className="py-2.5 px-3 font-mono">
                              <div className="flex flex-wrap gap-1.5">
                                {entry.parameters.map((p, i) => (
                                  <span key={i} className="bg-white px-2 py-0.5 rounded-sm border border-slate-300 text-[10px] text-slate-800 shadow-2xs">
                                    <span className="text-slate-500 font-semibold">{p.label}:</span>{' '}
                                    <span className="text-[#ea580c] font-bold">{p.value}</span> {p.unit}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-800 border border-slate-300 rounded-sm text-[10px] font-mono font-bold">
                                {entry.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PERSPECTIVE 4: FULL LOG REGISTER (Dense Tabular Grid) */}
      {activePerspective === 'register' && (
        <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
          <div className="bg-[#141414] text-white px-4 py-3 border-b-2 border-slate-300 flex items-center justify-between">
            <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-white">
              Consolidated 24-Hour Nuclear Log Register ({selectedDate})
            </h3>
            <span className="text-xs font-mono text-neutral-300">
              Total: {allEntriesWithReport.length} Logged Action Items
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead>
                <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3 w-16">Unit</th>
                  <th className="py-2.5 px-3 w-20">Shift</th>
                  <th className="py-2.5 px-3 w-16 text-center">Time</th>
                  <th className="py-2.5 px-3 w-32">KKS Identifier</th>
                  <th className="py-2.5 px-3 w-28">Category</th>
                  <th className="py-2.5 px-3 w-20 text-center">Surv.</th>
                  <th className="py-2.5 px-3 w-28">Procedure</th>
                  <th className="py-2.5 px-3">Parameters</th>
                  <th className="py-2.5 px-3 w-48">Description & Findings</th>
                  <th className="py-2.5 px-3 w-20 text-center">Status</th>
                  <th className="py-2.5 px-3 w-14 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-sans">
                {allEntriesWithReport.map(({ entry, report }, idx) => (
                  <tr key={entry.id} className="data-grid-row">
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500 text-[10px]">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#ea580c]">{report.unit}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">{report.shiftCode}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-center text-slate-900">{entry.timestamp}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#ea580c]">{entry.kksCode}</td>
                    <td className="py-2.5 px-3 font-mono text-[10px]">
                      <span className="font-semibold text-slate-800">{entry.category}</span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-[10px]">
                      {entry.surveillanceType !== 'None' ? (
                        <span className="px-1.5 py-0.5 bg-[#dbeafe] text-[#1e40af] border border-blue-300 rounded-sm font-bold">{entry.surveillanceType}</span>
                      ) : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-700">{entry.procedureRef || '—'}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {entry.parameters.map((p, i) => (
                        <span key={i} className="inline-block mr-1 text-[10px] bg-white border border-slate-300 px-1.5 py-0.5 rounded-sm shadow-2xs">
                          <span className="text-slate-500">{p.label}:</span> <strong className="text-[#ea580c]">{p.value}</strong> {p.unit}
                        </span>
                      ))}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 text-xs">{entry.description}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="text-[10px] font-mono bg-[#d1fae5] text-[#065f46] px-1.5 py-0.5 rounded-sm border border-emerald-300 font-bold">{entry.status}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => setEditingEntry({ entry, reportId: report.id })}
                        className="p-1 text-slate-500 hover:text-[#ea580c] rounded hover:bg-slate-100"
                        title="Edit Entry"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <QuickEntryModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onSave={handleSaveNewEntry}
        reportId={targetReportIdForAdd}
      />

      <EditEntryModal
        isOpen={editingEntry !== null}
        onClose={() => setEditingEntry(null)}
        onSave={handleSaveEditedEntry}
        entry={editingEntry?.entry || null}
      />

      <PdfReportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        reports={filteredReports}
        selectedDate={selectedDate}
        defaultUnit={selectedUnit}
      />
    </div>
  );
};
