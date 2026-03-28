import React, { useState, useEffect } from 'react';
import { Power, Trash2, Zap, Activity, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import AutomationModal from './AutomationModal';

export default function ApplianceCard({ 
  appliance, 
  onToggle, 
  onRemove 
}) {
  const isOn = appliance.status;
  
  const [showAutomation, setShowAutomation] = useState(false);
  const [activeTimerDate, setActiveTimerDate] = useState(null);
  const [pendingAuto, setPendingAuto] = useState(null);
  const [timeLeftStr, setTimeLeftStr] = useState('');

  const checkTimer = async () => {
    const { data } = await supabase
      .from('automations')
      .select('id, execute_at, target_state')
      .eq('appliance_id', appliance.id)
      .eq('is_active', true)
      .order('execute_at', { ascending: true })
      .limit(1);
      
    if (data && data.length > 0) {
      setActiveTimerDate(data[0].execute_at);
      setPendingAuto(data[0]);
    } else {
      setActiveTimerDate(null);
      setPendingAuto(null);
      setTimeLeftStr('');
    }
  };

  // Check if there is an active automation on mount, and subscribe to any remote changes
  useEffect(() => {
    checkTimer();

    const sub = supabase.channel(`timer-${appliance.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'automations', filter: `appliance_id=eq.${appliance.id}` }, () => {
         checkTimer();
      }).subscribe();

    return () => supabase.removeChannel(sub);
  }, [appliance.id]);

  // Live countdown ticker effect + Hybrid Software-Cron Fallback!
  useEffect(() => {
    if (!activeTimerDate || !pendingAuto) return;

    let executedFallback = false;

    const updateCountdown = async () => {
      const diff = new Date(activeTimerDate) - new Date();
      if (diff <= 0) {
        setTimeLeftStr('NOW');
        
        // Software Fallback: If the ESP32 isn't physically running to trigger the database, 
        // the Dashboard gracefully catches the 0-mark and completes the automation natively!
        if (!executedFallback) {
          executedFallback = true;
          console.log("Executing software-cron fallback!");
          // 1. Flip Appliance
          await supabase.from('appliances').update({ status: pendingAuto.target_state }).eq('id', appliance.id);
          // 2. Clear Automation
          await supabase.from('automations').update({ is_active: false }).eq('id', pendingAuto.id);
          
          checkTimer(); // Clean up state safely
        }

      } else {
        const ms = diff;
        const mins = Math.floor(ms / 60000);
        const secs = Math.floor((ms % 60000) / 1000);
        if (mins > 60) {
           const hours = Math.floor(mins / 60);
           setTimeLeftStr(`${hours}h ${mins % 60}m`);
        } else {
           setTimeLeftStr(`${mins}m ${secs}s`);
        }
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [activeTimerDate, pendingAuto]);

  const handleTimerClick = async () => {
    if (activeTimerDate) {
      // Disarm all active timers instantly
      await supabase.from('automations')
        .update({ is_active: false })
        .eq('appliance_id', appliance.id)
        .eq('is_active', true);
    } else {
      setShowAutomation(true);
    }
  };

  return (
    <div className={`relative p-6 rounded-2xl border bg-slate-900 flex flex-col gap-4 ${isOn ? 'glow-box-on' : 'glow-box-off'}`}>
      
      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          {appliance.name}
          {activeTimerDate && (
            <span title="An automation countdown is currently ticking!" className="flex items-center gap-1 text-[10px] font-bold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full animate-pulse border border-violet-500/20 ml-2">
              <Clock size={12} /> {timeLeftStr || 'ARMED'}
            </span>
          )}
        </h3>
        <div className="flex gap-2 items-center">
          <button
            onClick={() => onRemove(appliance.id)}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
            title="Remove Appliance"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Main metrics */}
      <div className="grid grid-cols-3 gap-4 mt-2">
        <div className="bg-slate-800/50 p-3 rounded-xl flex flex-col items-center justify-center">
          <div className="text-sm text-slate-400 flex items-center gap-1 mb-1">
            <Activity size={14}/> Volts
          </div>
          <div className="text-lg font-mono font-semibold text-slate-200">
            {appliance.voltage?.toFixed(1) || '0.0'} V
          </div>
        </div>
        
        <div className="bg-slate-800/50 p-3 rounded-xl flex flex-col items-center justify-center">
          <div className="text-sm text-slate-400 flex items-center gap-1 mb-1">
            <Zap size={14}/> Amps
          </div>
          <div className="text-lg font-mono font-semibold text-slate-200">
            {appliance.current?.toFixed(2) || '0.00'} A
          </div>
        </div>

        <div className="bg-slate-800/50 p-3 rounded-xl flex flex-col items-center justify-center border border-slate-700/50">
          <div className="text-sm text-slate-400 mb-1">Power</div>
          <div className={`text-lg whitespace-nowrap font-mono font-bold ${isOn ? 'text-emerald-400' : 'text-slate-300'}`}>
            {appliance.power?.toFixed(1) || '0.0'} W
          </div>
        </div>
      </div>

      {/* Toggle Button */}
      <div className="mt-4 flex flex-col justify-center gap-3">
        <button
          onClick={() => onToggle(appliance.id, !isOn)}
          className={`mx-auto flex items-center justify-center gap-2 px-8 py-3 w-48 rounded-xl font-bold transition-all duration-300 ${
            isOn 
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)]' 
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
          }`}
        >
          <Power size={20} className={isOn ? 'text-slate-950' : 'text-slate-400'} />
          {isOn ? 'TURN OFF' : 'TURN ON'}
        </button>

        <button 
          onClick={handleTimerClick}
          className={`text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 mx-auto py-1 px-3 ${activeTimerDate ? 'text-red-400 hover:text-red-300' : 'text-slate-500 hover:text-violet-400'}`}
        >
          <Clock size={12}/> {activeTimerDate ? 'Cancel Timer' : 'Set Timer'}
        </button>
      </div>

      {/* Modal Injection securely mounted over all other blocks when active */}
      {showAutomation && (
        <AutomationModal 
          appliance={appliance} 
          onClose={() => setShowAutomation(false)} 
          onScheduled={checkTimer} 
        />
      )}
    </div>
  );
}
