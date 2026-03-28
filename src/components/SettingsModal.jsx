import React, { useState } from 'react';
import { Settings, X, Save } from 'lucide-react';

export default function SettingsModal({ currentSettings, onClose, onSave }) {
  const [costPerKwh, setCostPerKwh] = useState(currentSettings.costPerKwh || 6.5);
  const [monthlyBudget, setMonthlyBudget] = useState(currentSettings.monthlyBudget || 1500);

  const handleSave = () => {
    onSave({ 
      costPerKwh: parseFloat(costPerKwh) || 0, 
      monthlyBudget: parseFloat(monthlyBudget) || 1 
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden relative animate-in fade-in zoom-in duration-200">
        
        <div className="flex justify-between items-center p-4 border-b border-slate-800 bg-slate-800/50">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Settings className="text-emerald-400" size={20}/>
            Dashboard Settings
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-sm text-slate-300">
            Configure your local electricity rates so we can translate raw Watt-hours into real-world cost metrics dynamically!
          </p>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Cost per kWh (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
              <input 
                type="number" 
                step="0.1"
                min="0"
                value={costPerKwh} 
                onChange={(e) => setCostPerKwh(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg pl-8 pr-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
            <p className="text-[10px] text-slate-500">Average Indian rate is ~ ₹ 6.5 per kWh</p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Maximum Monthly Budget (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
              <input 
                type="number" 
                step="50"
                min="1"
                value={monthlyBudget} 
                onChange={(e) => setMonthlyBudget(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg pl-8 pr-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          <button 
            onClick={handleSave}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg flex justify-center items-center gap-2"
          >
            <Save size={20} />
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}
