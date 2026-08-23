import React, { useState } from 'react';
import { X, Plus, Edit3, AlertCircle } from 'lucide-react';
import { ActionCategory, LogEntry, ParameterItem, SurveillanceType, EntryStatus } from '../types';
import { lookupKksSystem } from '../data/kksDictionary';

interface EditEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: LogEntry) => void;
  entry: LogEntry | null;
}

export const EditEntryModal: React.FC<EditEntryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  entry,
}) => {
  if (!isOpen || !entry) return null;

  const [timestamp, setTimestamp] = useState<string>(entry.timestamp);
  const [kksCode, setKksCode] = useState<string>(entry.kksCode);
  const [systemName, setSystemName] = useState<string>(entry.systemName);
  const [category, setCategory] = useState<ActionCategory>(entry.category);
  const [surveillanceType, setSurveillanceType] = useState<SurveillanceType>(entry.surveillanceType);
  const [procedureRef, setProcedureRef] = useState<string>(entry.procedureRef || '');
  const [description, setDescription] = useState<string>(entry.description);
  const [operatorName, setOperatorName] = useState<string>(entry.operatorName);
  const [anomalyFlag, setAnomalyFlag] = useState<boolean>(entry.anomalyFlag);
  const [status, setStatus] = useState<EntryStatus>(entry.status);
  const [parameters, setParameters] = useState<ParameterItem[]>(entry.parameters || []);

  const handleKksChange = (code: string) => {
    setKksCode(code);
    setSystemName(lookupKksSystem(code));
  };

  const handleAddParam = () => {
    setParameters([...parameters, { label: '', value: '', unit: '' }]);
  };

  const handleUpdateParam = (index: number, field: keyof ParameterItem, val: string) => {
    const updated = [...parameters];
    updated[index][field] = val;
    setParameters(updated);
  };

  const handleRemoveParam = (index: number) => {
    setParameters(parameters.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedEntry: LogEntry = {
      ...entry,
      timestamp,
      kksCode: kksCode.trim().toUpperCase(),
      systemName,
      category,
      surveillanceType,
      procedureRef: procedureRef.trim().toUpperCase(),
      parameters: parameters.filter(p => p.label.trim() && p.value.trim()),
      description,
      operatorName,
      anomalyFlag,
      status,
    };
    onSave(updatedEntry);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white border-2 border-slate-400 rounded-sm shadow-2xl w-full max-w-2xl text-slate-900 overflow-hidden my-8">
        <div className="bg-[#141414] px-5 py-3 border-b-2 border-slate-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-[#ea580c]" />
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
              Edit Operational Log Entry ({entry.id})
            </h2>
          </div>
          <button 
            id="close-edit-modal-btn"
            onClick={onClose} 
            className="text-slate-400 hover:text-white p-1 rounded-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs font-sans">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Time (HH:MM)</label>
              <input
                type="text"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-bold"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">KKS Identifier</label>
              <input
                type="text"
                value={kksCode}
                onChange={(e) => handleKksChange(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-[#ea580c] font-black focus:border-[#ea580c] focus:outline-hidden uppercase"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Procedure / Program</label>
              <input
                type="text"
                value={procedureRef}
                onChange={(e) => setProcedureRef(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-800 font-bold focus:border-[#ea580c] focus:outline-hidden uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">Subsystem Name</label>
            <input
              type="text"
              value={systemName}
              onChange={(e) => setSystemName(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 focus:border-[#ea580c] focus:outline-hidden"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Action Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ActionCategory)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 focus:border-[#ea580c] focus:outline-hidden font-mono font-semibold"
              >
                <option value="Surveillance Testing">Surveillance Testing</option>
                <option value="Switching">Switching</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Sampling">Sampling</option>
                <option value="Readings">Readings</option>
                <option value="Anomalies">Anomalies</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Surveillance Type</label>
              <select
                value={surveillanceType}
                onChange={(e) => setSurveillanceType(e.target.value as SurveillanceType)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-blue-800 font-bold focus:border-[#ea580c] focus:outline-hidden font-mono"
              >
                <option value="None">None (Routine)</option>
                <option value="HT">HT (Hydrostatic Test)</option>
                <option value="PT">PT (Pneumatic Test)</option>
                <option value="PIC">PIC (Instrumentation Calibration)</option>
                <option value="PPIA">PPIA (Integrated Actuation)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EntryStatus)}
                className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-emerald-700 font-bold focus:border-[#ea580c] focus:outline-hidden font-mono"
              >
                <option value="COMPLETED">COMPLETED</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="HOLD_POINT">HOLD_POINT</option>
                <option value="ACCEPTED">ACCEPTED</option>
              </select>
            </div>
          </div>

          {/* Measured Parameters */}
          <div className="bg-[#f8fafc] p-3 rounded-sm border border-slate-300 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-800 font-bold text-xs font-mono uppercase">Measured Parameters</span>
              <button
                type="button"
                onClick={handleAddParam}
                className="flex items-center gap-1 text-[11px] text-[#ea580c] hover:text-orange-700 bg-white border border-slate-300 px-2 py-0.5 rounded-sm font-bold font-mono"
              >
                <Plus className="w-3 h-3" /> Add Parameter
              </button>
            </div>
            {parameters.map((param, i) => (
              <div key={i} className="flex items-center gap-2 font-mono">
                <input
                  type="text"
                  placeholder="Label"
                  value={param.label}
                  onChange={(e) => handleUpdateParam(i, 'label', e.target.value)}
                  className="flex-1 bg-white border border-slate-300 rounded-sm px-2 py-1 text-slate-900 text-xs"
                />
                <input
                  type="text"
                  placeholder="Value"
                  value={param.value}
                  onChange={(e) => handleUpdateParam(i, 'value', e.target.value)}
                  className="w-24 bg-white border border-slate-300 rounded-sm px-2 py-1 text-slate-900 text-xs font-bold"
                />
                <input
                  type="text"
                  placeholder="Unit"
                  value={param.unit}
                  onChange={(e) => handleUpdateParam(i, 'unit', e.target.value)}
                  className="w-20 bg-white border border-slate-300 rounded-sm px-2 py-1 text-slate-700 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveParam(i)}
                  className="text-slate-400 hover:text-red-600 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">Operational Action & Remarks</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-sm px-2.5 py-1.5 text-slate-900 focus:border-[#ea580c] focus:outline-hidden"
              required
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <label className="flex items-center gap-2 cursor-pointer text-slate-800">
              <input
                type="checkbox"
                checked={anomalyFlag}
                onChange={(e) => setAnomalyFlag(e.target.checked)}
                className="w-4 h-4 text-[#ea580c] rounded-xs border-slate-300"
              />
              <span className="flex items-center gap-1 text-red-700 font-bold">
                <AlertCircle className="w-3.5 h-3.5" /> Flag as Technical Anomaly / Defect
              </span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-sm text-xs font-bold font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="save-edit-entry-btn"
                className="px-4 py-1.5 bg-[#ea580c] hover:bg-orange-700 text-white rounded-sm text-xs font-bold font-mono shadow-xs"
              >
                Update Entry
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
