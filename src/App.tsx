import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { DailyReportView } from './components/DailyReportView';
import { NewReportView } from './components/NewReportView';
import { SearchView } from './components/SearchView';
import { KksReferenceView } from './components/KksReferenceView';
import { AdminSettingsView } from './components/AdminSettingsView';
import { CodeRepoView } from './components/CodeRepoView';
import { ShiftReport, Unit } from './types';
import { SEED_REPORTS } from './data/seedData';
import { ShieldCheck, Activity, Radio, Cpu, HardDrive } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('daily');
  const [selectedUnit, setSelectedUnit] = useState<Unit | 'ALL'>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('2026-08-23');
  const [reports, setReports] = useState<ShiftReport[]>(SEED_REPORTS);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Fetch reports from backend API on mount
  const fetchReports = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setReports(data);
        }
      }
    } catch (err) {
      console.warn('Backend API connection offline, using seed memory dataset:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Save new report
  const handleSaveReport = async (newReport: ShiftReport) => {
    // Optimistic state update
    setReports((prev) => [newReport, ...prev]);
    setSelectedDate(newReport.date);
    if (selectedUnit !== 'ALL' && selectedUnit !== newReport.unit) {
      setSelectedUnit(newReport.unit);
    }

    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReport),
      });
    } catch (err) {
      console.error('Error saving report to server:', err);
    }
  };

  // Update report
  const handleUpdateReport = async (updatedReport: ShiftReport) => {
    setReports((prev) => prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)));

    try {
      await fetch(`/api/reports/${updatedReport.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedReport),
      });
    } catch (err) {
      console.error('Error updating report on server:', err);
    }
  };

  // Delete report
  const handleDeleteReport = async (id: string) => {
    setReports((prev) => prev.filter((r) => r.id !== id));

    try {
      await fetch(`/api/reports/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error('Error deleting report on server:', err);
    }
  };

  // Update all reports (for admin bulk operations)
  const handleUpdateAllReports = (newReportsList: ShiftReport[]) => {
    setReports(newReportsList);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#141414] flex flex-col font-sans selection:bg-[#ea580c] selection:text-white">
      {/* Top SCADA Command Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedUnit={selectedUnit}
        setSelectedUnit={setSelectedUnit}
        reportCount={reports.length}
      />

      {/* Main Workstation Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'daily' && (
          <DailyReportView
            reports={reports}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            selectedUnit={selectedUnit}
            setSelectedUnit={setSelectedUnit}
            onUpdateReport={handleUpdateReport}
            onDeleteReport={handleDeleteReport}
            onNavigateToIntake={() => setActiveTab('new')}
          />
        )}

        {activeTab === 'new' && (
          <NewReportView
            onSaveReport={handleSaveReport}
            onNavigateToDaily={() => setActiveTab('daily')}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            reports={reports}
            selectedUnit={selectedUnit}
            setSelectedUnit={setSelectedUnit}
          />
        )}

        {activeTab === 'kks' && <KksReferenceView />}

        {activeTab === 'admin' && (
          <AdminSettingsView
            reports={reports}
            onUpdateAllReports={handleUpdateAllReports}
            onRefreshData={fetchReports}
          />
        )}

        {activeTab === 'code' && <CodeRepoView />}
      </main>

      {/* Industrial Workstation Bottom Telemetry Bar */}
      <footer className="bg-[#f1f5f9] border-t-2 border-slate-300 px-4 py-2.5 text-xs font-mono text-slate-700">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold">
              <HardDrive className="w-3.5 h-3.5 text-[#ea580c]" />
              <span>ROOPPUR NPP RS DIGITAL SHIFT LOG SYSTEM (RNPP-RS-SYS v2.4)</span>
            </div>
            <div className="hidden md:flex items-center gap-1 text-slate-500">
              <span>SECURITY:</span>
              <span className="text-slate-800 font-semibold">IAEA GS-G-3.1 / BAERA-NSR-2019</span>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>SCADA GATEWAY ONLINE (PORT 3000)</span>
            </div>
            <div className="text-slate-600 font-medium">
              REACTOR SHOP (РЦ) PRIMARY CIRCUIT DIVISION
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
