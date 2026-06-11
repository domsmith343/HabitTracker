import React, { useState, useEffect } from 'react';
import { X, Download, Upload, Shield, Check, Info } from 'lucide-react';
import { getHabitDate } from '../utils/storage';

const PRESET_COLORS = [
  { name: 'Teal', hex: '#14b8a6' },
  { name: 'Indigo', hex: '#6366f1' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Rose', hex: '#f43f5e' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Violet', hex: '#8b5cf6' },
  { name: 'Cyan', hex: '#06b6d4' }
];

export default function SettingsModal({ 
  settings, 
  state, 
  onSaveColor, 
  onImportBackup, 
  onClose 
}) {
  const [customColor, setCustomColor] = useState(settings.brandColor);
  const [storagePersisted, setStoragePersisted] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState(false);

  useEffect(() => {
    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then(isPersisted => {
        setStoragePersisted(isPersisted);
      });
    }
  }, []);

  const handleExport = () => {
    const todayStr = getHabitDate();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `gridstreak-backup-${todayStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    // Trigger update of lastBackupAt
    onImportBackup({
      ...state,
      settings: {
        ...state.settings,
        lastBackupAt: todayStr
      }
    });
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImportError('');
    setImportSuccess(false);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        
        // Validation
        if (!parsed.habits || !Array.isArray(parsed.habits)) {
          throw new Error("Missing or invalid 'habits' list.");
        }
        if (!parsed.dayLogs || typeof parsed.dayLogs !== 'object') {
          throw new Error("Missing or invalid 'dayLogs' map.");
        }
        if (!parsed.excuses || !Array.isArray(parsed.excuses)) {
          throw new Error("Missing or invalid 'excuses' list.");
        }

        onImportBackup(parsed);
        setImportSuccess(true);
      } catch (err) {
        setImportError(err.message || 'Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-md">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-850 rounded-3xl shadow-2xl p-6 flex flex-col gap-6 animate-scale-in">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-850 pb-3">
          <h2 className="text-base font-bold text-zinc-150 uppercase tracking-wider">Settings</h2>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors duration-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Theme Color Picker */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: settings.brandColor }} />
            Brand Theme Color
          </span>
          
          <div className="flex flex-wrap gap-2">
            {PRESET_COLORS.map(color => {
              const isSelected = settings.brandColor === color.hex;
              return (
                <button
                  key={color.name}
                  onClick={() => {
                    onSaveColor(color.hex);
                    setCustomColor(color.hex);
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-300 ${
                    isSelected 
                      ? 'bg-zinc-200 text-zinc-900 border-zinc-100'
                      : 'bg-zinc-950 hover:bg-zinc-850 text-zinc-450 border-zinc-850'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full border border-zinc-800/40" style={{ backgroundColor: color.hex }} />
                  <span>{color.name}</span>
                </button>
              );
            })}
          </div>

          {/* Custom Color Input */}
          <div className="flex items-center gap-3 bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-850 mt-1">
            <label htmlFor="customColor" className="text-xs text-zinc-400 font-medium">Custom Color:</label>
            <input
              id="customColor"
              type="color"
              value={customColor}
              onChange={(e) => {
                setCustomColor(e.target.value);
                onSaveColor(e.target.value);
              }}
              className="w-8 h-6 rounded border border-zinc-800 bg-transparent cursor-pointer"
            />
            <span className="text-xs text-zinc-500 font-mono select-all uppercase">{settings.brandColor}</span>
          </div>
        </div>

        {/* 2. Data Durability & Backup */}
        <div className="flex flex-col gap-4 border-t border-zinc-850 pt-5">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
            Data Durability
          </span>

          {/* Storage Persisted Status */}
          <div className="flex items-center gap-3 bg-zinc-950/40 border border-zinc-850/50 p-3.5 rounded-xl">
            <Shield className={`w-5 h-5 ${storagePersisted ? 'text-teal-400' : 'text-zinc-650'}`} />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-zinc-200">
                {storagePersisted ? 'Persistent Storage Active' : 'Standard Browser Cache'}
              </span>
              <span className="text-[10px] text-zinc-500 mt-0.5">
                {storagePersisted 
                  ? 'Exempt from automatic eviction by the browser.'
                  : 'Storage may be evicted if the device runs low on disk space.'}
              </span>
            </div>
          </div>

          {/* Import/Export buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleExport}
              className="bg-zinc-950 hover:bg-zinc-850 text-zinc-200 border border-zinc-850 px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors duration-300 font-semibold text-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            <label className="bg-zinc-950 hover:bg-zinc-850 text-zinc-200 border border-zinc-850 px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors duration-300 font-semibold text-xs cursor-pointer text-center">
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>

          {importError && (
            <div className="text-[11px] font-bold text-red-400 bg-red-950/20 border border-red-900/50 px-3.5 py-2 rounded-xl text-center">
              {importError}
            </div>
          )}
          {importSuccess && (
            <div className="text-[11px] font-bold text-teal-400 bg-teal-950/20 border border-teal-900/50 px-3.5 py-2 rounded-xl text-center flex items-center justify-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>Backup restored!</span>
            </div>
          )}
        </div>

        {/* Info Banner */}
        <div className="flex items-start gap-2 text-[10px] text-zinc-500 leading-normal bg-zinc-950/20 border border-dashed border-zinc-850 p-3 rounded-xl mt-1">
          <Info className="w-3.5 h-3.5 text-zinc-650 shrink-0 mt-0.5" />
          <span>
            GridStreak v2 runs entirely in your browser. All data resides on this device. Create backups regularily to prevent data loss.
          </span>
        </div>

      </div>
    </div>
  );
}
