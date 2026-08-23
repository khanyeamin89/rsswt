import React, { useState } from 'react';
import { X, FileDown, Printer, CheckCircle, Eye } from 'lucide-react';
import { ShiftReport, Unit } from '../types';
import { generateShiftLogPdf } from '../utils/pdfExport';

interface PdfReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reports: ShiftReport[];
  selectedDate: string;
  defaultUnit: Unit | 'ALL';
}

export const PdfReportModal: React.FC<PdfReportModalProps> = ({
  isOpen,
  onClose,
  reports,
  selectedDate,
  defaultUnit,
}) => {
  if (!isOpen) return null;

  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [includeSignatures, setIncludeSignatures] = useState<boolean>(true);
  const [selectedShift, setSelectedShift] = useState<string>('ALL');
  const [selectedUnit, setSelectedUnit] = useState<string>(defaultUnit);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const filteredReports = reports.filter(r => {
    if (selectedShift !== 'ALL' && r.shiftCode !== selectedShift) return false;
    if (selectedUnit !== 'ALL' && r.unit !== selectedUnit) return false;
    return true;
  });

  const totalEntriesToExport = filteredReports.reduce((acc, r) => acc + r.entries.length, 0);

  const handleExport = () => {
    setIsGenerating(true);
    try {
      generateShiftLogPdf(filteredReports, selectedDate, {
        orientation,
        includeSignatures,
        selectedShift,
        unitFilter: selectedUnit,
      });
    } catch (err) {
      console.error('PDF generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white border-2 border-slate-400 rounded-sm shadow-2xl w-full max-w-3xl text-slate-900 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-[#141414] px-5 py-3.5 border-b-2 border-slate-300 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm bg-[#ffedd5] text-[#ea580c] border border-orange-300 flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                Official Nuclear Shift Log PDF Studio
              </h2>
              <p className="text-[11px] text-slate-400 font-mono">
                NPCBL / RNPP RS Division — IAEA GS-G-3.1 Compliant Format
              </p>
            </div>
          </div>
          <button 
            id="close-pdf-modal-btn"
            onClick={onClose} 
            className="text-slate-400 hover:text-white p-1 rounded-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 text-xs font-sans">
          {/* Export Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
            {/* Unit Filter */}
            <div className="bg-[#f8fafc] p-3 rounded-sm border border-slate-300">
              <label className="block text-slate-700 font-bold mb-1.5 text-[11px] uppercase">Target Unit</label>
              <select
                value={selectedUnit}
                onChange={(e) => setSelectedUnit(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 text-xs font-bold focus:border-[#ea580c] focus:outline-hidden"
              >
                <option value="ALL">All Units (1 & 2)</option>
                <option value="Unit 1">Unit 1 (VVER-1200)</option>
                <option value="Unit 2">Unit 2 (VVER-1200)</option>
              </select>
            </div>

            {/* Shift Filter */}
            <div className="bg-[#f8fafc] p-3 rounded-sm border border-slate-300">
              <label className="block text-slate-700 font-bold mb-1.5 text-[11px] uppercase">Shift Selection</label>
              <select
                value={selectedShift}
                onChange={(e) => setSelectedShift(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 text-xs font-bold focus:border-[#ea580c] focus:outline-hidden"
              >
                <option value="ALL">All 24h Shifts (1, 2 & 3)</option>
                <option value="Shift 1">Shift 1 (Night 00:00-08:00)</option>
                <option value="Shift 2">Shift 2 (Day 08:00-16:00)</option>
                <option value="Shift 3">Shift 3 (Evening 16:00-24:00)</option>
              </select>
            </div>

            {/* Layout Orientation */}
            <div className="bg-[#f8fafc] p-3 rounded-sm border border-slate-300">
              <label className="block text-slate-700 font-bold mb-1.5 text-[11px] uppercase">Orientation</label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
                className="w-full bg-white border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 text-xs font-bold focus:border-[#ea580c] focus:outline-hidden"
              >
                <option value="landscape">Landscape (Recommended)</option>
                <option value="portrait">Portrait</option>
              </select>
            </div>

            {/* Signatures Toggle */}
            <div className="bg-[#f8fafc] p-3 rounded-sm border border-slate-300 flex flex-col justify-center">
              <label className="block text-slate-700 font-bold mb-1 text-[11px] uppercase">Signatures & Seals</label>
              <label className="flex items-center gap-2 cursor-pointer mt-1">
                <input
                  type="checkbox"
                  checked={includeSignatures}
                  onChange={(e) => setIncludeSignatures(e.target.checked)}
                  className="w-4 h-4 text-[#ea580c] rounded-xs border-slate-300"
                />
                <span className="text-slate-900 text-xs font-bold">Include Handover Box</span>
              </label>
            </div>
          </div>

          {/* Document Summary & Preflight Check */}
          <div className="bg-[#f8fafc] p-4 rounded-sm border border-slate-300 space-y-3 font-mono">
            <div className="flex items-center justify-between text-xs border-b border-slate-200 pb-2">
              <span className="text-slate-600 font-bold">Target Date:</span>
              <span className="text-[#ea580c] font-black">{selectedDate}</span>
            </div>
            <div className="flex items-center justify-between text-xs border-b border-slate-200 pb-2">
              <span className="text-slate-600 font-bold">Included Shift Reports:</span>
              <span className="text-slate-900 font-black">{filteredReports.length} Shift Reports</span>
            </div>
            <div className="flex items-center justify-between text-xs border-b border-slate-200 pb-2">
              <span className="text-slate-600 font-bold">Total Log Entries:</span>
              <span className="text-slate-900 font-black">{totalEntriesToExport} Nuclear Actions</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-bold">Compliance Standard:</span>
              <span className="text-emerald-700 font-black flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> IAEA GS-G-3.1 / BAERA NSR-2019
              </span>
            </div>
          </div>

          {/* Preview Shift Card List */}
          <div className="space-y-2">
            <span className="text-slate-700 font-mono text-[11px] uppercase font-bold">Reports to be printed:</span>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {filteredReports.map((rep) => (
                <div key={rep.id} className="bg-[#f8fafc] px-3 py-2 rounded-sm border border-slate-300 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-[#ea580c] font-black mr-2">{rep.unit}</span>
                    <span className="text-slate-900 font-bold">{rep.shiftName}</span>
                  </div>
                  <div className="text-slate-600">
                    <span className="font-bold text-slate-800">{rep.entries.length} actions</span> | <span>P_rc: <b className="text-slate-900">{rep.primaryPressureMpa} MPa</b></span>
                  </div>
                </div>
              ))}
              {filteredReports.length === 0 && (
                <div className="text-center py-4 text-slate-500 font-mono">
                  No shift reports match current filters for {selectedDate}.
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <div className="text-[11px] text-slate-600 font-mono">
              Ready to generate nuclear grade PDF file with official typography & table styling.
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-sm text-xs font-bold font-mono"
              >
                Close
              </button>
              <button
                type="button"
                id="generate-pdf-submit-btn"
                onClick={handleExport}
                disabled={isGenerating || filteredReports.length === 0}
                className="flex items-center gap-2 px-5 py-2 bg-[#ea580c] hover:bg-orange-700 disabled:opacity-50 text-white rounded-sm text-xs font-bold font-mono shadow-xs"
              >
                <FileDown className="w-4 h-4" />
                <span>{isGenerating ? 'Generating PDF...' : 'Download Official PDF Report'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
