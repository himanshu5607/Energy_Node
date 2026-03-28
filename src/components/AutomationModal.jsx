import React, { useState } from 'react';
import { Clock, X, Loader2, Power } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function AutomationModal({ appliance, onClose, onScheduled }) {
  const [targetState, setTargetState] = useState(!appliance.status); // Default to opposite of current
  const [delayMinutes, setDelayMinutes] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleSchedule = async () => {
    setLoading(true);
    try {
      // Calculate specific execution timestamp (UTC for database)
      const executeAt = new Date(Date.now() + delayMinutes * 60000).toISOString();
      
      const { error } = await supabase.from('automations').insert({
        appliance_id: appliance.id,
        target_state: targetState,
        execute_at: executeAt,
        is_active: true
      });

      if (!error) {
        onScheduled(); // Refresh the visual indicator on the card
        onClose();
      } else {
        console.error("Failed executing schedule insertion", error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden relative animate-in fade-in zoom-in duration-200">
        
        <div className="flex justify-between items-center p-4 border-b border-slate-800 bg-slate-800/50">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Clock className="text-violet-400" size={20}/>
            Schedule Task
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-sm text-slate-300">
            Tell the system to automatically flip <strong>{appliance.name}</strong> to your target state after a countdown.
          </p>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Target State</label>
            <div className="flex bg-slate-950 rounded-lg p-1 border border-slate-800">
              <button
                onClick={() => setTargetState(true)}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all flex justify-center items-center gap-2 ${targetState ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
              >
                <Power size={14} /> Turn ON
              </button>
              <button
                onClick={() => setTargetState(false)}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all flex justify-center items-center gap-2 ${!targetState ? 'bg-slate-700 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
              >
                <Power size={14} /> Turn OFF
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Delay Time (Minutes)</label>
            <div className="flex items-center gap-4">
              <input 
                type="range" 
                min="1" 
                max="120" 
                step="1"
                value={delayMinutes} 
                onChange={(e) => setDelayMinutes(parseInt(e.target.value))}
                className="w-full accent-violet-500 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-xl font-bold text-white font-mono w-16 text-right">
                {delayMinutes}m
              </span>
            </div>
            <p className="text-xs text-slate-500 text-right">
               Executes at {new Date(Date.now() + delayMinutes * 60000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </p>
          </div>

          <button 
            disabled={loading}
            onClick={handleSchedule}
            className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg flex justify-center items-center gap-2 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <Clock size={20} />}
            Confirm Schedule
          </button>
        </div>
      </div>
    </div>
  );
}
