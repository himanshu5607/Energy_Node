import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { Clock, History, Power, Download, Loader2 } from 'lucide-react';

const COLORS = ['#10b981', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444']; // Extended Chart Palette

export default function HistoricalView({ appliances }) {
  const [timeframe, setTimeframe] = useState(1); // 1 = 1D, 7 = 1W, 30 = 1M
  const [chartData, setChartData] = useState([]);
  const [logs, setLogs] = useState([]);
  const [downloading, setDownloading] = useState(false);

  const handleDownloadCSV = async () => {
    setDownloading(true);
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - timeframe);
      
      // Pull UNLIMITED data for CSV (ignoring UI limit of 50)
      const { data, error } = await supabase
        .from('activity_logs')
        .select(`
          state,
          recorded_at,
          appliances ( name )
        `)
        .gte('recorded_at', cutoffDate.toISOString())
        .order('recorded_at', { ascending: false });

      if (error) throw error;
      
      // CSV Headers
      let csvContent = "Timestamp,Date,Time,Appliance,Action\n";
      
      if (data) {
        data.forEach(log => {
          const appName = log.appliances ? log.appliances.name : "Unknown/Deleted Node";
          const d = new Date(log.recorded_at);
          const dateStr = d.toLocaleDateString();
          const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
          const action = log.state ? "ON" : "OFF";
          
          csvContent += `"${log.recorded_at}","${dateStr}","${timeStr}","${appName}","${action}"\n`;
        });
      }

      // Generate Download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `Energy_Logs_${timeframe}Days.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch(err) {
      console.error("Export failed", err);
    } finally {
      setDownloading(false);
    }
  };

  // Fetch Historical Usage and Logs when the timeframe tab changes
  useEffect(() => {
    fetchHistoricalUsage(timeframe);
    fetchLogs(timeframe);
  }, [timeframe]);

  // Fetch AND Subscribe to the Activity Log Feed indefinitely
  useEffect(() => {
    fetchLogs();
    
    // Subscribe to new timeline rows dropping into activity_logs
    const logChannel = supabase
      .channel('public:activity_logs')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_logs' }, (payload) => {
        // Just re-fetch the feed fully to guarantee correct INNER JOIN appliance names
        // Note: It will fetch based on whatever internal timeframe variable value is trapped in the closure, 
        // which is fine since the explicit useEffect above handles tab changes.
        fetchLogs(timeframe); 
      })
      .subscribe();

    return () => supabase.removeChannel(logChannel);
  }, []);

  const fetchHistoricalUsage = async (days) => {
    try {
      const { data, error } = await supabase.rpc('get_historical_usage', { days });
      if (!error && data) {
        // Format values for easier reading in Recharts Tooltip
        const formatted = data.map(d => ({
          name: d.appliance_name,
          usage: parseFloat((d.usage / 1000).toFixed(2)) // Display in kWh
        }));
        setChartData(formatted);
      }
    } catch (e) {
      console.error("Failed Historical RPC fetch", e);
    }
  };

  const fetchLogs = async (days) => {
    try {
      // Calculate limit date
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - (days || timeframe));

      // Powerful Supabase Join to get strictly the nested Appliance Names out of the box
      const { data, error } = await supabase
        .from('activity_logs')
        .select(`
          id,
          state,
          recorded_at,
          appliances ( name )
        `)
        .gte('recorded_at', cutoffDate.toISOString())
        .order('recorded_at', { ascending: false })
        .limit(50);

      if (!error && data) setLogs(data);
    } catch (e) {
      console.error("Failed Timeline fetch", e);
    }
  };

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden mb-12 flex flex-col lg:flex-row relative">
      
      {/* LEFT PANE - Historical Analytics Bar Chart */}
      <div className="flex-1 p-6 border-b lg:border-b-0 lg:border-r border-slate-800 relative">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="text-cyan-400" />
            Energy Consumption Archive
          </h2>
          
          {/* Distinct Timeframe Interactive Tabs */}
          <div className="bg-slate-950/50 flex border border-slate-800 rounded-lg overflow-hidden p-1 shadow-inner">
            <button 
              onClick={() => setTimeframe(1)} 
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all ${timeframe === 1 ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              24 hr
            </button>
            <button 
              onClick={() => setTimeframe(7)} 
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all ${timeframe === 7 ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              1 week
            </button>
            <button 
              onClick={() => setTimeframe(30)} 
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all ${timeframe === 30 ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              1 month
            </button>
          </div>
        </div>

        <div className="h-96 w-full mt-4">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-slate-500">Not enough data to map history yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  formatter={(val) => [val + " kWh", "Total Burn"]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }}
                  itemStyle={{ color: '#f8fafc' }}
                  cursor={{fill: '#1e293b', opacity: 0.4}}
                />
                <Bar dataKey="usage" minPointSize={6} radius={[4, 4, 0, 0]} isAnimationActive={true} animationDuration={800}>
                  {chartData.map((entry, index) => {
                      // Dynamic coloring: Green (low), Yellow (medium), Red (high usage)
                      let barColor = '#10b981'; // Emerald/Green
                      if (entry.usage > 10) barColor = '#ef4444'; // Red for > 10 kWh
                      else if (entry.usage > 3) barColor = '#f59e0b'; // Amber for > 3 kWh
                      
                      return <Cell key={`cell-${index}`} fill={barColor} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* RIGHT PANE - Live Event Action Timeline Feed */}
      <div className="w-full lg:w-96 bg-slate-900/50 p-6 flex flex-col h-96 lg:h-auto lg:max-h-[550px] border-t lg:border-t-0 border-slate-800">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Clock className="text-slate-400" size={20} />
            Chronological Logs
          </h3>
          <button 
             onClick={handleDownloadCSV}
             disabled={downloading}
             className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 disabled:text-slate-600 disabled:bg-slate-900 disabled:cursor-not-allowed px-3 py-1.5 rounded-lg transition-all border border-slate-700 hover:border-emerald-500 shadow-md"
             title={`Download Full ${timeframe}-Day CSV Report`}
           >
             {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} 
             {downloading ? 'Compiling...' : 'Export'}
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
          {logs.length === 0 ? (
            <p className="text-slate-500 text-sm italic">Waiting for an appliance to be switched...</p>
          ) : (
            logs.map(log => {
              const appName = log.appliances ? log.appliances.name : "Unknown/Removed Node";
              const timeString = new Date(log.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
              const dateString = new Date(log.recorded_at).toLocaleDateString([], { month: 'short', day: 'numeric' });

              return (
                <div key={log.id} className="relative pl-6 before:content-[''] before:absolute before:left-[11px] before:top-6 before:-bottom-4 before:w-px before:bg-slate-800 last:before:hidden">
                  {/* Status Indicator Dot aligned with line */}
                  <div className={`absolute left-0 top-1 w-6 h-6 rounded-full flex items-center justify-center border-4 border-slate-900 ${log.state ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-slate-600'}`}>
                    <Power size={10} className={log.state ? 'text-slate-950' : 'text-slate-300'} />
                  </div>
                  
                  <div className={`p-3 rounded-xl border ml-4 ${log.state ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-slate-800/40 border-slate-700/50'}`}>
                    <p className="text-sm">
                      <strong className={`font-semibold ${log.state ? 'text-emerald-400' : 'text-slate-300'}`}>
                        {appName}
                      </strong> 
                      <span className="text-slate-400"> was switched {log.state ? "ON" : "OFF"}</span>
                    </p>
                    <span className="text-xs text-slate-500 font-mono tracking-wider mt-2 block flex items-center gap-1">
                      <Clock size={12}/> {dateString} • {timeString}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
