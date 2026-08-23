import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';
import { 
  Activity, 
  AlertTriangle, 
  Wrench, 
  Zap, 
  CheckCircle2, 
  Layers, 
  ChevronDown, 
  ChevronUp, 
  BarChart2 
} from 'lucide-react';
import { ShiftReport, ActionCategory } from '../types';

interface DailyStatsProps {
  reports: ShiftReport[];
  selectedDate: string;
}

const CATEGORY_COLORS: Record<ActionCategory, string> = {
  'Switching': '#f59e0b', // Amber
  'Maintenance': '#ea580c', // Safety Orange
  'Surveillance Testing': '#2563eb', // Blue
  'Sampling': '#10b981', // Emerald
  'Readings': '#64748b', // Slate
  'Anomalies': '#ef4444', // Red
};

export const DailyStatsVisualization: React.FC<DailyStatsProps> = ({ reports, selectedDate }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [activeSubTab, setActiveSubTab] = useState<'categories' | 'kks' | 'shifts'>('categories');

  // Compute metrics for the selected reports
  let totalEntries = 0;
  let maintenanceCount = 0;
  let switchingCount = 0;
  let surveillanceCount = 0;
  let samplingCount = 0;
  let anomaliesCount = 0;

  const categoryMap: Record<ActionCategory, number> = {
    'Switching': 0,
    'Maintenance': 0,
    'Surveillance Testing': 0,
    'Sampling': 0,
    'Readings': 0,
    'Anomalies': 0,
  };

  const kksMap: Record<string, { count: number; name: string }> = {};
  const shiftMap: Record<string, Record<ActionCategory, number>> = {
    'Shift 1': { 'Switching': 0, 'Maintenance': 0, 'Surveillance Testing': 0, 'Sampling': 0, 'Readings': 0, 'Anomalies': 0 },
    'Shift 2': { 'Switching': 0, 'Maintenance': 0, 'Surveillance Testing': 0, 'Sampling': 0, 'Readings': 0, 'Anomalies': 0 },
    'Shift 3': { 'Switching': 0, 'Maintenance': 0, 'Surveillance Testing': 0, 'Sampling': 0, 'Readings': 0, 'Anomalies': 0 },
  };

  reports.forEach(report => {
    report.entries.forEach(entry => {
      totalEntries++;
      if (entry.category === 'Maintenance') maintenanceCount++;
      if (entry.category === 'Switching') switchingCount++;
      if (entry.category === 'Surveillance Testing') surveillanceCount++;
      if (entry.category === 'Sampling') samplingCount++;
      if (entry.anomalyFlag || entry.category === 'Anomalies') anomaliesCount++;

      if (entry.category in categoryMap) {
        categoryMap[entry.category]++;
      }

      const kksPrefix = entry.kksCode.substring(0, 5) || entry.kksCode;
      if (!kksMap[kksPrefix]) {
        kksMap[kksPrefix] = { count: 0, name: entry.systemName };
      }
      kksMap[kksPrefix].count++;

      if (shiftMap[report.shiftCode] && shiftMap[report.shiftCode][entry.category] !== undefined) {
        shiftMap[report.shiftCode][entry.category]++;
      }
    });
  });

  // Prepare chart data
  const categoryChartData = Object.entries(categoryMap).map(([name, value]) => ({
    name,
    value,
    color: CATEGORY_COLORS[name as ActionCategory],
  }));

  const kksChartData = Object.entries(kksMap)
    .map(([kks, data]) => ({
      kks,
      name: `${kks} (${data.name.split(' ')[0]})`,
      fullName: data.name,
      count: data.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  const shiftChartData = [
    { shift: 'Shift 1 (Night)', ...shiftMap['Shift 1'] },
    { shift: 'Shift 2 (Day)', ...shiftMap['Shift 2'] },
    { shift: 'Shift 3 (Evening)', ...shiftMap['Shift 3'] },
  ];

  return (
    <section className="bg-white border-2 border-slate-300 rounded-sm shadow-sm mb-6 overflow-hidden">
      {/* Header Bar with Toggle */}
      <div className="bg-[#141414] text-white px-4 py-2.5 flex items-center justify-between border-b-2 border-slate-300">
        <div className="flex items-center gap-2.5">
          <BarChart2 className="w-4 h-4 text-[#ea580c]" />
          <h2 className="text-xs font-bold font-mono uppercase tracking-wider text-white">
            Operational Analytics & Shift Performance Matrix ({selectedDate})
          </h2>
          <span className="text-[11px] text-neutral-400 font-mono hidden sm:inline">
            [{reports.length} Reports | {totalEntries} Logged Actions]
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isExpanded && (
            <div className="flex items-center bg-[#262626] rounded-sm p-0.5 border border-neutral-700 text-xs font-mono">
              <button
                id="analytics-tab-categories"
                onClick={() => setActiveSubTab('categories')}
                className={`px-2.5 py-0.5 rounded-xs transition-colors ${
                  activeSubTab === 'categories' ? 'bg-[#ea580c] text-white font-bold' : 'text-neutral-300 hover:text-white'
                }`}
              >
                Action Breakdown
              </button>
              <button
                id="analytics-tab-kks"
                onClick={() => setActiveSubTab('kks')}
                className={`px-2.5 py-0.5 rounded-xs transition-colors ${
                  activeSubTab === 'kks' ? 'bg-[#ea580c] text-white font-bold' : 'text-neutral-300 hover:text-white'
                }`}
              >
                KKS Systems
              </button>
              <button
                id="analytics-tab-shifts"
                onClick={() => setActiveSubTab('shifts')}
                className={`px-2.5 py-0.5 rounded-xs transition-colors ${
                  activeSubTab === 'shifts' ? 'bg-[#ea580c] text-white font-bold' : 'text-neutral-300 hover:text-white'
                }`}
              >
                Shift 24h Matrix
              </button>
            </div>
          )}
          <button
            id="analytics-toggle-btn"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-sm transition-colors"
            title={isExpanded ? 'Collapse Analytics' : 'Expand Analytics'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* KPI Quick-Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 p-3 bg-[#f8fafc] border-b-2 border-slate-200 text-xs font-mono">
        <div className="bg-white p-3 rounded-sm border border-slate-300 shadow-xs">
          <div className="text-slate-500 text-[10px] uppercase font-bold tracking-tight">Total Events</div>
          <div className="text-xl font-black text-slate-900 flex items-center justify-between mt-1">
            <span>{totalEntries}</span>
            <Activity className="w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div className="bg-white p-3 rounded-sm border border-blue-200 border-l-4 border-l-blue-600 shadow-xs">
          <div className="text-blue-800 text-[10px] uppercase font-bold tracking-tight">Surveillance</div>
          <div className="text-xl font-black text-blue-700 flex items-center justify-between mt-1">
            <span>{surveillanceCount}</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-3 rounded-sm border border-amber-200 border-l-4 border-l-amber-500 shadow-xs">
          <div className="text-amber-800 text-[10px] uppercase font-bold tracking-tight">Switchings</div>
          <div className="text-xl font-black text-amber-700 flex items-center justify-between mt-1">
            <span>{switchingCount}</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
        </div>

        <div className="bg-white p-3 rounded-sm border border-orange-200 border-l-4 border-l-[#ea580c] shadow-xs">
          <div className="text-orange-900 text-[10px] uppercase font-bold tracking-tight">Maintenance</div>
          <div className="text-xl font-black text-[#ea580c] flex items-center justify-between mt-1">
            <span>{maintenanceCount}</span>
            <Wrench className="w-4 h-4 text-[#ea580c]" />
          </div>
        </div>

        <div className="bg-white p-3 rounded-sm border border-emerald-200 border-l-4 border-l-emerald-600 shadow-xs">
          <div className="text-emerald-900 text-[10px] uppercase font-bold tracking-tight">Sampling</div>
          <div className="text-xl font-black text-emerald-700 flex items-center justify-between mt-1">
            <span>{samplingCount}</span>
            <Layers className="w-4 h-4 text-emerald-600" />
          </div>
        </div>

        <div className={`bg-white p-3 rounded-sm border shadow-xs border-l-4 ${
          anomaliesCount > 0 
            ? 'border-red-300 border-l-red-600 bg-red-50/50' 
            : 'border-slate-300 border-l-slate-400'
        }`}>
          <div className="text-red-700 text-[10px] uppercase font-bold tracking-tight">Anomalies</div>
          <div className="text-xl font-black text-red-600 flex items-center justify-between mt-1">
            <span>{anomaliesCount}</span>
            <AlertTriangle className={`w-4 h-4 ${anomaliesCount > 0 ? 'text-red-600 animate-pulse' : 'text-slate-400'}`} />
          </div>
        </div>
      </div>

      {/* Expanded Chart Panels */}
      {isExpanded && (
        <div className="p-4 bg-white">
          {activeSubTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div>
                <h3 className="text-xs font-mono text-slate-800 mb-2 font-bold uppercase tracking-wide">
                  Action Category Distribution
                </h3>
                <div className="h-56 w-full bg-[#f8fafc] p-2 rounded-sm border border-slate-200">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                      <XAxis 
                        dataKey="name" 
                        tick={{ fill: '#475569', fontSize: 10, fontFamily: 'monospace' }} 
                        angle={-20} 
                        textAnchor="end" 
                      />
                      <YAxis tick={{ fill: '#475569', fontSize: 10, fontFamily: 'monospace' }} allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#141414', borderColor: '#334155', borderRadius: 2, color: '#fff', fontSize: 11, fontFamily: 'monospace' }} 
                      />
                      <Bar dataKey="value" name="Logged Actions" radius={[2, 2, 0, 0]}>
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-mono text-slate-800 mb-2 font-bold uppercase tracking-wide">
                  Operational Proportions
                </h3>
                <div className="h-56 w-full bg-[#f8fafc] p-2 rounded-sm border border-slate-200">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData.filter(d => d.value > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-pie-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#141414', borderColor: '#334155', borderRadius: 2, color: '#fff', fontSize: 11, fontFamily: 'monospace' }} 
                      />
                      <Legend 
                        wrapperStyle={{ fontSize: 10, color: '#334155', fontFamily: 'monospace' }} 
                        formatter={(val) => <span className="text-slate-800 font-semibold">{val}</span>} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'kks' && (
            <div>
              <h3 className="text-xs font-mono text-slate-800 mb-2 font-bold uppercase tracking-wide">
                Most Active Primary Circuit (KKS) Subsystems
              </h3>
              <div className="h-60 w-full bg-[#f8fafc] p-2 rounded-sm border border-slate-200">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kksChartData} layout="vertical" margin={{ top: 10, right: 30, left: 50, bottom: 5 }}>
                    <XAxis type="number" tick={{ fill: '#475569', fontSize: 10, fontFamily: 'monospace' }} allowDecimals={false} />
                    <YAxis type="category" dataKey="kks" tick={{ fill: '#ea580c', fontSize: 11, fontFamily: 'monospace', fontWeight: 'bold' }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#141414', borderColor: '#334155', borderRadius: 2, color: '#fff', fontSize: 11, fontFamily: 'monospace' }}
                      formatter={(val, name, item) => [`${val} actions`, item.payload.fullName]}
                    />
                    <Bar dataKey="count" name="Action Count" fill="#ea580c" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeSubTab === 'shifts' && (
            <div>
              <h3 className="text-xs font-mono text-slate-800 mb-2 font-bold uppercase tracking-wide">
                24-Hour Shift Activity Matrix (Stacked by Action Category)
              </h3>
              <div className="h-60 w-full bg-[#f8fafc] p-2 rounded-sm border border-slate-200">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={shiftChartData} margin={{ top: 10, right: 20, left: -20, bottom: 10 }}>
                    <XAxis dataKey="shift" tick={{ fill: '#475569', fontSize: 11, fontFamily: 'monospace' }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10, fontFamily: 'monospace' }} allowDecimals={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#141414', borderColor: '#334155', borderRadius: 2, color: '#fff', fontSize: 11, fontFamily: 'monospace' }} 
                    />
                    <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10, fontFamily: 'monospace' }} />
                    <Bar dataKey="Surveillance Testing" stackId="a" fill="#2563eb" />
                    <Bar dataKey="Switching" stackId="a" fill="#f59e0b" />
                    <Bar dataKey="Maintenance" stackId="a" fill="#ea580c" />
                    <Bar dataKey="Sampling" stackId="a" fill="#10b981" />
                    <Bar dataKey="Readings" stackId="a" fill="#64748b" />
                    <Bar dataKey="Anomalies" stackId="a" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
