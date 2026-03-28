import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import ApplianceCard from './components/ApplianceCard';
import LiveEnergyChart from './components/LiveEnergyChart';
import AnalyticsHeader from './components/AnalyticsHeader';
import HistoricalView from './components/HistoricalView';
import SettingsModal from './components/SettingsModal';
import { Plus, Zap, Cpu, Settings } from 'lucide-react';

function App() {
  const [appliances, setAppliances] = useState([]);
  const [newAppName, setNewAppName] = useState('');
  const [loading, setLoading] = useState(true);
  
  const [showSettings, setShowSettings] = useState(false);
  const [budgetSettings, setBudgetSettings] = useState({ costPerKwh: 6.5, monthlyBudget: 1500 }); // INR Default

  // 1. Load initial data & settings
  useEffect(() => {
    const saved = localStorage.getItem('budget_settings');
    if (saved) {
      setBudgetSettings(JSON.parse(saved));
    }

    fetchAppliances();
    
    // 2. Set up realtime subscription
    const channel = supabase
      .channel('public:appliances')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appliances' }, (payload) => {
        handleRealtimeEvent(payload);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchAppliances = async () => {
    try {
      const { data, error } = await supabase
        .from('appliances')
        .select('*')
        .order('id', { ascending: true });
        
      if (error) throw error;
      setAppliances(data || []);
    } catch (error) {
      console.error('Error fetching data:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRealtimeEvent = (payload) => {
    // Determine the type of change and update state
    if (payload.eventType === 'INSERT') {
      setAppliances(prev => [...prev, payload.new]);
    } else if (payload.eventType === 'UPDATE') {
      setAppliances(prev => prev.map(app => app.id === payload.new.id ? payload.new : app));
    } else if (payload.eventType === 'DELETE') {
      setAppliances(prev => prev.filter(app => app.id !== payload.old.id));
    }
  };

  // Toggle power ON/OFF
  const handleToggle = async (id, newStatus) => {
    // Optimistic UI update
    setAppliances(prev => prev.map(app => 
      app.id === id ? { ...app, status: newStatus } : app
    ));

    // Send to Supabase
    const { error } = await supabase
      .from('appliances')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      console.error('Failed to update appliance state', error);
      // Revert if error
      fetchAppliances();
    }
  };

  // Add new Appliance
  const handleAddAppliance = async (e) => {
    e.preventDefault();
    if (!newAppName.trim()) return;

    const newApp = {
      name: newAppName,
      status: false,
      voltage: 0,
      current: 0,
      power: 0,
    };

    const { error } = await supabase.from('appliances').insert(newApp);
    if (!error) {
      setNewAppName('');
    } else {
      console.error('Error adding new appliance', error);
    }
  };

  // Remove Appliance
  const handleRemoveAppliance = async (id) => {
    const { error } = await supabase.from('appliances').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete appliance', error);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400 bg-slate-950">Loading Dashboard...</div>;

  return (
    <div className="min-h-screen bg-slate-950 p-6 md:p-12 font-sans overflow-x-hidden relative">
      <div className="max-w-6xl mx-auto z-10 relative">
        
        {/* Header Section */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between border-b border-slate-800 pb-6 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Zap className="text-emerald-500" size={32} />
              <h1 className="text-4xl font-extrabold text-white tracking-tight">
                Energy <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-500">Node</span>
              </h1>
            </div>
            <p className="text-slate-400 text-lg">Real-time IoT Monitoring & Control Dashboard</p>
          </div>
          
          {/* Add Appliance Form & Settings */}
          <div className="flex items-center gap-3">
            <form onSubmit={handleAddAppliance} className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-2 rounded-xl focus-within:border-emerald-500/50 transition-colors">
              <Cpu className="text-slate-500 ml-2" size={20} />
              <input 
                type="text" 
                placeholder="e.g. Master Bedroom"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                className="bg-transparent border-none text-slate-200 focus:ring-0 focus:outline-none px-2 py-1 w-full sm:w-64"
              />
              <button 
                type="submit" 
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 p-2 rounded-lg font-bold transition-colors shadow-[0_0_10px_rgba(16,185,129,0.3)]"
              >
                <Plus size={20} />
              </button>
            </form>
            
            {/* Settings Gear */}
            <button 
              onClick={() => setShowSettings(true)}
              className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 text-slate-400 hover:text-emerald-400 p-3 rounded-xl transition-all"
            >
              <Settings size={22} className="opacity-80" />
            </button>
          </div>
        </header>

        {/* Global Settings Modal */}
        {showSettings && (
          <SettingsModal 
            currentSettings={budgetSettings} 
            onClose={() => setShowSettings(false)}
            onSave={(newSettings) => {
              setBudgetSettings(newSettings);
              localStorage.setItem('budget_settings', JSON.stringify(newSettings));
              setShowSettings(false);
            }} 
          />
        )}

        {/* Dynamic Appliances Grid */}
        {appliances.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/50 rounded-2xl border border-slate-800 border-dashed mb-12">
            <h3 className="text-xl text-slate-300 font-semibold">No active nodes connected</h3>
            <p className="text-slate-500 mt-2">Add an appliance to start monitoring energy usage in real-time.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {appliances.map(app => (
              <ApplianceCard 
                key={app.id} 
                appliance={app} 
                onToggle={handleToggle}
                onRemove={handleRemoveAppliance}
              />
            ))}
          </div>
        )}

        {/* --- Bottom Dashboard Widgets --- */}
        <AnalyticsHeader appliances={appliances} budgetSettings={budgetSettings} />
        
        <LiveEnergyChart appliances={appliances} />

        {/* --- Detailed Historical & Audit Logs --- */}
        <HistoricalView appliances={appliances} />

      </div>
      
      {/* Background Ambient Glows */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-600/20 blur-[150px] rounded-full pointer-events-none -z-10"></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-600/10 blur-[150px] rounded-full pointer-events-none -z-10"></div>
    </div>
  );
}

export default App;
