import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

// Distinct colors for up to 6 appliances
const COLORS = ['#10b981', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];

export default function LiveEnergyChart({ appliances }) {
  const [dataPoints, setDataPoints] = useState([]);

  useEffect(() => {
    // Every 2 seconds, grab the current power of all appliances and append to the chart history
    const interval = setInterval(() => {
      const now = new Date();
      const timeLabel = now.toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });

      // Build a fresh data point dictionary
      const newPoint = { time: timeLabel };
      
      let totalPower = 0;
      appliances.forEach((app) => {
        // Explicitly track ALL appliances. If OFF, lock power to 0 so the chart draws a clean baseline line
        const currentPower = app.status ? (parseFloat(app.power) || 0) : 0;
        newPoint[app.name] = currentPower;
        totalPower += currentPower;
      });

      // Also add total house line
      newPoint['Total Power'] = parseFloat(totalPower.toFixed(2));

      setDataPoints(prev => {
        const next = [...prev, newPoint];
        // Keep only the last 20 ticks (a 40-second window)
        if (next.length > 20) {
          next.shift();
        }
        return next;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [appliances]);

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 relative">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> 
        Live House Load (Watts)
      </h2>
      
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dataPoints} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="totalColor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
            
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }}
              itemStyle={{ color: '#e2e8f0' }}
              itemSorter={(item) => (item.dataKey === 'Total Power' ? 1 : -1)}
            />
            
            {/* Draw a subtle area chart for the Total House Power */}
            <Area 
              type="monotone" 
              dataKey="Total Power" 
              stroke="#10b981" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#totalColor)" 
              dot={false}
              isAnimationActive={false} // Disable animation for pure realtime rendering speed
            />

            {/* Draw separate lines for ALL individual appliances dynamically */}
            {appliances.map((app, index) => (
              <Area
                key={app.id}
                type="monotone"
                dataKey={app.name}
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={app.status ? 2 : 1} // Thinner stroke (1px) when they are resting at 0
                fill="none"
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
