import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Trash2, 
  RefreshCw, 
  ShieldAlert, 
  Database, 
  Lock, 
  Unlock, 
  Check, 
  AlertTriangle, 
  CheckCircle,
  Archive,
  Server,
  Cloud,
  Layers
} from 'lucide-react';
import { ShiftReport } from '../types';
import { SEED_REPORTS } from '../data/seedData';

interface AdminSettingsProps {
  reports: ShiftReport[];
  onUpdateAllReports: (reports: ShiftReport[]) => void;
  onRefreshData: () => void;
}

export const AdminSettingsView: React.FC<AdminSettingsProps> = ({
  reports,
  onUpdateAllReports,
  onRefreshData,
}) => {
  const [password, setPassword] = useState<string>('');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([]);
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [actionStatusMsg, setActionStatusMsg] = useState<string>('');
  const [dbTelemetry, setDbTelemetry] = useState<{
    isPostgresConnected: boolean;
    storageType: string;
    reportCount: number;
    endpoint?: string;
  } | null>(null);

  useEffect(() => {
    const fetchDbStatus = async () => {
      try {
        const res = await fetch('/api/db-status');
        if (res.ok) {
          const data = await res.json();
          setDbTelemetry(data);
        }
      } catch (err) {
        console.warn('Could not fetch DB telemetry:', err);
      }
    };
    fetchDbStatus();
  }, [reports.length]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'admin' || password === 'reactor1200' || password === 'rnpp') {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('Invalid Supervisor Authorization Key. Try "reactor1200" or "admin".');
    }
  };

  const handleBypassAuth = () => {
    setIsAuthenticated(true);
    setAuthError('');
  };

  // Toggle selection
  const handleToggleSelect = (id: string) => {
    if (selectedReportIds.includes(id)) {
      setSelectedReportIds(selectedReportIds.filter(item => item !== id));
    } else {
      setSelectedReportIds([...selectedReportIds, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedReportIds.length === reports.length) {
      setSelectedReportIds([]);
    } else {
      setSelectedReportIds(reports.map(r => r.id));
    }
  };

  // Batch delete selected
  const handleDeleteSelected = async () => {
    if (selectedReportIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to permanently delete ${selectedReportIds.length} shift reports?`)) {
      return;
    }

    try {
      const res = await fetch('/api/reports/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedReportIds }),
      });
      if (res.ok) {
        const remaining = reports.filter(r => !selectedReportIds.includes(r.id));
        onUpdateAllReports(remaining);
        setSelectedReportIds([]);
        setActionStatusMsg(`Successfully purged ${selectedReportIds.length} shift reports.`);
      }
    } catch (err) {
      // Local fallback
      const remaining = reports.filter(r => !selectedReportIds.includes(r.id));
      onUpdateAllReports(remaining);
      setSelectedReportIds([]);
      setActionStatusMsg(`Local delete: Removed ${selectedReportIds.length} shift reports.`);
    }
  };

  // Purge by retention days
  const handlePurgeOld = async () => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    const cutoffStr = cutoffDate.toISOString().split('T')[0];

    try {
      const res = await fetch('/api/maintenance/purge-old', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: retentionDays }),
      });
      if (res.ok) {
        const data = await res.json();
        const kept = reports.filter(r => r.date >= cutoffStr);
        onUpdateAllReports(kept);
        setActionStatusMsg(data.message || `Purged logs older than ${retentionDays} days.`);
      }
    } catch (err) {
      const kept = reports.filter(r => r.date >= cutoffStr);
      onUpdateAllReports(kept);
      setActionStatusMsg(`Purged logs older than ${retentionDays} days (${cutoffStr}).`);
    }
  };

  // Selective truncation: keep surveillance & anomalies, remove routine
  const handleSelectiveTruncation = async () => {
    if (!window.confirm('Selective Truncation will purge routine readings & routine switchings older than 7 days while preserving all surveillance tests (HT, PT, PIC, PPIA) and flagged anomalies. Proceed?')) {
      return;
    }

    try {
      const res = await fetch('/api/maintenance/truncate-routine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preserveSurveillance: true }),
      });
      if (res.ok) {
        const data = await res.json();
        setActionStatusMsg(data.message || 'Selective truncation complete. All nuclear safety surveillance records preserved.');
        onRefreshData();
      }
    } catch (err) {
      // local selective clean
      const cleaned = reports.map(r => ({
        ...r,
        entries: r.entries.filter(e => 
          e.surveillanceType !== 'None' || 
          e.anomalyFlag || 
          e.category === 'Surveillance Testing' || 
          e.category === 'Anomalies'
        ),
      }));
      onUpdateAllReports(cleaned);
      setActionStatusMsg('Local selective truncation applied: Preserved all surveillance tests and anomalies.');
    }
  };

  // Restore factory seed data
  const handleRestoreFactorySeeds = async () => {
    if (!window.confirm('Reset database to default VVER-1200 Reactor Shop shift log dataset?')) {
      return;
    }
    onUpdateAllReports(SEED_REPORTS);
    setActionStatusMsg('Restored default VVER-1200 Reactor Shop factory datasets.');
  };

  const totalEntries = reports.reduce((sum, r) => sum + r.entries.length, 0);
  const estimatedStorageKb = (JSON.stringify(reports).length / 1024).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border-2 border-slate-300 rounded-sm p-5 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-red-100 text-red-700 border border-red-300 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-mono text-slate-900 tracking-wide uppercase">
                Supervisor Maintenance & Database Storage Center
              </h2>
              <p className="text-xs text-slate-600 font-mono">
                Controlled data retention, audit trail purging, and nuclear record preservation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className={`px-2.5 py-1 rounded-sm border flex items-center gap-1.5 font-bold ${
              isAuthenticated 
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
                : 'bg-amber-100 text-amber-800 border-amber-300'
            }`}>
              {isAuthenticated ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{isAuthenticated ? 'SUPERVISOR AUTHENTICATED' : 'ACCESS RESTRICTED'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Security Login Screen if not authenticated */}
      {!isAuthenticated && (
        <div className="bg-white border-2 border-slate-300 rounded-sm p-8 max-w-md mx-auto space-y-4 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#ffedd5] border border-orange-300 flex items-center justify-center mx-auto text-[#ea580c]">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono text-slate-900 uppercase">Supervisor Authorization Required</h3>
            <p className="text-xs text-slate-600 font-mono mt-1">
              Enter Chief Reactor Engineer password to manage retention rules and batch purging.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 font-mono text-xs">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Authorization Key (e.g. reactor1200)"
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-3 py-2 text-slate-900 text-center font-bold focus:border-[#ea580c] focus:outline-hidden"
              autoFocus
            />

            {authError && (
              <div className="text-[11px] text-red-600 font-sans font-bold">{authError}</div>
            )}

            <button
              type="submit"
              id="admin-auth-submit-btn"
              className="w-full py-2 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm font-bold shadow-xs uppercase tracking-wider"
            >
              Verify Supervisor Access
            </button>
          </form>

          <div className="pt-2 border-t border-slate-200">
            <button
              type="button"
              id="admin-bypass-btn"
              onClick={handleBypassAuth}
              className="text-[11px] text-slate-600 hover:text-slate-900 font-mono underline font-semibold"
            >
              [Simulator Quick Access: Bypass Key Check]
            </button>
          </div>
        </div>
      )}

      {/* Authenticated Admin Dashboard */}
      {isAuthenticated && (
        <div className="space-y-6">
          {/* Status Alert if any */}
          {actionStatusMsg && (
            <div className="bg-emerald-100 border border-emerald-300 text-emerald-800 px-4 py-2.5 rounded-sm text-xs font-mono flex items-center justify-between font-bold">
              <span className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>{actionStatusMsg}</span>
              </span>
              <button onClick={() => setActionStatusMsg('')} className="text-slate-500 hover:text-slate-800">
                ✕
              </button>
            </div>
          )}

          {/* Telemetry Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-mono text-xs">
            <div className="bg-white p-4 rounded-sm border-2 border-slate-300 shadow-xs">
              <span className="text-slate-500 text-[10px] uppercase font-bold">Total Shift Reports</span>
              <div className="text-xl font-black text-slate-900 mt-1">{reports.length}</div>
            </div>
            <div className="bg-white p-4 rounded-sm border-2 border-slate-300 shadow-xs">
              <span className="text-slate-500 text-[10px] uppercase font-bold">Total Action Items</span>
              <div className="text-xl font-black text-[#ea580c] mt-1">{totalEntries}</div>
            </div>
            <div className="bg-white p-4 rounded-sm border-2 border-slate-300 shadow-xs">
              <span className="text-slate-500 text-[10px] uppercase font-bold">Storage Footprint</span>
              <div className="text-xl font-black text-slate-800 mt-1">{estimatedStorageKb} KB</div>
            </div>
            <div className="bg-white p-4 rounded-sm border-2 border-slate-300 shadow-xs">
              <span className="text-slate-500 text-[10px] uppercase font-bold">Database Engine</span>
              <div className="text-xs font-black text-emerald-700 mt-1 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">{dbTelemetry?.storageType || 'Neon PostgreSQL'}</span>
              </div>
            </div>
          </div>

          {/* PostgreSQL Cluster Telemetry Banner */}
          <div className="bg-[#f8fafc] border-2 border-slate-300 rounded-sm p-4 flex items-center justify-between flex-wrap gap-3 font-mono text-xs shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-sm bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-900 font-bold uppercase">Primary Storage: PostgreSQL Database</span>
                  <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xs text-[10px] font-black uppercase">
                    {dbTelemetry?.isPostgresConnected !== false ? 'ONLINE / POOLED' : 'FALLBACK MODE'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Host: <span className="text-slate-800 font-bold">{dbTelemetry?.endpoint || 'Neon PostgreSQL Cluster (AWS us-east-2)'}</span> • SSL Mode: <span className="text-emerald-700 font-bold">require</span>
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Active Table</span>
              <span className="text-slate-800 font-bold font-mono">public.shift_reports</span>
            </div>
          </div>

          {/* Automated Retention & Truncation Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono text-xs">
            {/* Rolling Retention Clean */}
            <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 text-[#ea580c] font-black">
                <Archive className="w-4 h-4" />
                <h3 className="text-xs uppercase">Rolling Retention Policy Purge</h3>
              </div>
              <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                Remove archived shift reports older than the designated retention window while keeping active operational logs intact.
              </p>

              <div className="flex items-center gap-3 pt-2">
                <select
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(parseInt(e.target.value))}
                  className="bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 text-xs font-bold focus:border-[#ea580c] focus:outline-hidden"
                >
                  <option value={7}>Older than 7 Days</option>
                  <option value={14}>Older than 14 Days</option>
                  <option value={30}>Older than 30 Days (Standard)</option>
                  <option value={90}>Older than 90 Days</option>
                  <option value={180}>Older than 180 Days</option>
                </select>

                <button
                  type="button"
                  id="purge-retention-btn"
                  onClick={handlePurgeOld}
                  className="px-4 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-sm border border-amber-400 font-bold"
                >
                  Execute Retention Purge
                </button>
              </div>
            </div>

            {/* Selective Truncation & Factory Reset */}
            <div className="bg-white border-2 border-slate-300 rounded-sm p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 text-blue-800 font-black">
                <ShieldAlert className="w-4 h-4" />
                <h3 className="text-xs uppercase">Selective Truncation & Safety Reset</h3>
              </div>
              <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                Purge routine valve alignments and readings while preserving safety surveillance tests (HT, PT, PIC, PPIA) and technical defects.
              </p>

              <div className="flex items-center gap-2 pt-2 flex-wrap">
                <button
                  type="button"
                  id="selective-truncation-btn"
                  onClick={handleSelectiveTruncation}
                  className="px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-900 rounded-sm border border-blue-400 font-bold"
                >
                  Selective Truncation
                </button>

                <button
                  type="button"
                  id="restore-factory-btn"
                  onClick={handleRestoreFactorySeeds}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-sm border border-slate-300 font-bold"
                >
                  Restore Factory Datasets
                </button>
              </div>
            </div>
          </div>

          {/* Batch Report Management Table */}
          <div className="bg-white border-2 border-slate-300 rounded-sm overflow-hidden shadow-sm">
            <div className="bg-[#141414] px-4 py-2.5 border-b-2 border-slate-300 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-400" />
                <h3 className="text-xs font-bold font-mono uppercase text-white">
                  Batch Shift Report Management ({reports.length} Registered Reports)
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {selectedReportIds.length > 0 && (
                  <button
                    type="button"
                    id="delete-selected-batch-btn"
                    onClick={handleDeleteSelected}
                    className="flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-sm text-xs font-mono font-bold shadow-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected ({selectedReportIds.length})</span>
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans border-collapse">
                <thead>
                  <tr className="bg-[#f1f5f9] border-b-2 border-slate-300 text-[11px] font-mono text-slate-700 uppercase">
                    <th className="py-2.5 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedReportIds.length === reports.length && reports.length > 0}
                        onChange={handleSelectAll}
                        className="w-4 h-4 text-[#ea580c] rounded-xs border-slate-300"
                      />
                    </th>
                    <th className="py-2.5 px-3 w-28">Date</th>
                    <th className="py-2.5 px-3 w-20">Unit</th>
                    <th className="py-2.5 px-3 w-48">Shift Name</th>
                    <th className="py-2.5 px-3 w-20 text-center">Actions</th>
                    <th className="py-2.5 px-3">Outgoing Supervisor</th>
                    <th className="py-2.5 px-3">Relieving Supervisor</th>
                    <th className="py-2.5 px-3 w-24 text-center">Sign-off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {reports.map((report) => (
                    <tr key={report.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={selectedReportIds.includes(report.id)}
                          onChange={() => handleToggleSelect(report.id)}
                          className="w-4 h-4 text-[#ea580c] rounded-xs border-slate-300"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 font-bold">{report.date}</td>
                      <td className="py-2.5 px-3 text-[#ea580c] font-black">{report.unit}</td>
                      <td className="py-2.5 px-3 text-slate-800 font-bold">{report.shiftName}</td>
                      <td className="py-2.5 px-3 text-center font-black text-slate-900">
                        {report.entries.length}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 font-sans text-xs">{report.outgoingSupervisor}</td>
                      <td className="py-2.5 px-3 text-slate-700 font-sans text-xs">{report.incomingSupervisor}</td>
                      <td className="py-2.5 px-3 text-center">
                        {report.signOffStatus.incomingSigned ? (
                          <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xs text-[10px] font-black">
                            Signed
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded-xs text-[10px] font-black">
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
