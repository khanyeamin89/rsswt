import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  FileText, 
  Sparkles, 
  Search, 
  BookOpen, 
  Settings, 
  Code2, 
  ShieldCheck, 
  Clock, 
  Radio, 
  Cpu
} from 'lucide-react';
import { Unit } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedUnit: Unit | 'ALL';
  setSelectedUnit: (unit: Unit | 'ALL') => void;
  reportCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedUnit,
  setSelectedUnit,
  reportCount,
}) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      // Format to Bangladesh Standard Time (UTC+6)
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Dhaka',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        year: 'numeric',
        month: 'short',
        day: '2-digit',
      };
      setTimeStr(new Intl.DateTimeFormat('en-GB', options).format(now));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'daily', label: 'Daily Operations Hub', icon: FileText, badge: reportCount > 0 ? reportCount : undefined },
    { id: 'new', label: 'AI Shift Parser & Intake', icon: Sparkles, highlight: true },
    { id: 'search', label: 'Surveillance Search', icon: Search },
    { id: 'kks', label: 'KKS Dictionary', icon: BookOpen },
    { id: 'admin', label: 'Supervisor Admin', icon: Settings },
    { id: 'code', label: 'Python Engine / Code', icon: Code2 },
  ];

  return (
    <header className="bg-[#141414] text-white border-b-4 border-[#ea580c] sticky top-0 z-40 shadow-md">
      {/* Top SCADA Engineering Telemetry Bar */}
      <div className="bg-[#0a0a0a] border-b border-neutral-800 px-4 py-1.5 flex flex-wrap items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-[#ea580c] font-bold tracking-wide">
            <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
            <span>RNPP MCR / RS PRIMARY CIRCUIT CONSOLE</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-neutral-400">
            <span className="text-neutral-500">REACTOR:</span>
            <span className="text-neutral-200 font-semibold">VVER-1200 / AES-2006 (3200 MWth)</span>
          </div>
          <div className="hidden md:flex items-center gap-1.5 text-neutral-400">
            <span className="text-neutral-500">DIVISION:</span>
            <span className="text-orange-400 font-semibold">Reactor Shop (РЦ / RS)</span>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Nuclear Safety Status Indicator */}
          <div className="flex items-center gap-1.5 bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 px-2 py-0.5 rounded text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-semibold">4 SAFETY TRAINS: 100% OPERABLE</span>
          </div>

          {/* Real-time Clock in SCADA styling */}
          <div className="flex items-center gap-1.5 bg-[#262626] text-neutral-200 px-2.5 py-0.5 rounded border border-neutral-700 font-mono text-xs">
            <Clock className="w-3 h-3 text-[#ea580c]" />
            <span className="tracking-wider">{timeStr ? `${timeStr} BST` : 'LIVE CLOCK'}</span>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
        {/* Plant Branding & Unit Toggles */}
        <div className="flex items-center gap-4">
          <div 
            id="nav-brand-btn"
            onClick={() => setActiveTab('daily')} 
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-9 h-9 bg-[#ea580c] text-white flex items-center justify-center font-black text-lg shadow-sm border border-orange-400 rounded-sm">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm tracking-wider text-white group-hover:text-orange-400 transition-colors uppercase">
                  ROOPPUR NPP REACTOR SHOP (RS)
                </span>
                <span className="bg-[#262626] text-[#ea580c] text-[10px] font-mono px-1.5 py-0.5 rounded border border-neutral-700 font-bold">
                  RS LOG-SYS
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 font-mono tracking-tight leading-none mt-0.5">
                Digital Shift Log & Surveillance System | Unit 1/2
              </p>
            </div>
          </div>

          {/* Unit Switcher */}
          <div className="hidden lg:flex items-center bg-[#262626] border border-neutral-700 rounded p-0.5 ml-2 font-mono">
            {(['ALL', 'Unit 1', 'Unit 2'] as const).map((unit) => (
              <button
                key={unit}
                id={`unit-toggle-${unit.toLowerCase().replace(' ', '-')}`}
                onClick={() => setSelectedUnit(unit)}
                className={`px-3 py-1 text-xs font-bold rounded-sm transition-all ${
                  selectedUnit === unit
                    ? 'bg-[#ea580c] text-white shadow-xs'
                    : 'text-neutral-300 hover:text-white hover:bg-neutral-800'
                }`}
              >
                {unit === 'ALL' ? 'Units 1 & 2' : unit}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Buttons */}
        <nav className="flex items-center gap-1.5 flex-wrap font-mono">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm transition-all relative ${
                  isActive
                    ? 'bg-[#ea580c] text-white font-bold shadow-xs'
                    : 'bg-[#262626] text-neutral-300 hover:bg-neutral-800 hover:text-white border border-neutral-700'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : item.highlight ? 'text-orange-400' : 'text-neutral-400'}`} />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`ml-1 px-1.5 py-0.2 text-[10px] rounded font-bold ${
                    isActive ? 'bg-black/40 text-white' : 'bg-neutral-700 text-neutral-200'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
