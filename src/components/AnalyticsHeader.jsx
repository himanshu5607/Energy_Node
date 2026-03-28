import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BarChart2, Calendar, TrendingUp, AlertTriangle } from 'lucide-react';

export default function AnalyticsHeader({ appliances, budgetSettings }) {
  const [dailyUsage, setDailyUsage] = useState(0);
  const [monthlyUsage, setMonthlyUsage] = useState(0);

  useEffect(() => {
    // Re-fetch analytics whenever the appliances array changes (which happens via Supabase REALTIME instantly)
    fetchAnalytics();
  }, [appliances]);

  const fetchAnalytics = async () => {
    try {
      // Call our custom RPC functions to get the total Wh
      const { data: dailyData, error: dailyErr } = await supabase.rpc('get_today_usage');
      if (!dailyErr && dailyData !== null) setDailyUsage(dailyData);

      const { data: monthlyData, error: monthlyErr } = await supabase.rpc('get_month_usage');
      if (!monthlyErr && monthlyData !== null) setMonthlyUsage(monthlyData);
    } catch (err) {
      console.error("Failed fetching analytics RPC", err);
    }
  };

  // --- Financial Mathematics ---
  // kWh * Rate
  const dailyCost = (dailyUsage / 1000) * budgetSettings.costPerKwh;
  const monthlyCost = (monthlyUsage / 1000) * budgetSettings.costPerKwh;
  const budgetPercent = (monthlyCost / budgetSettings.monthlyBudget) * 100;
  
  // Decide explicit Budget Warning Colors
  let monthlyCardStyles = "from-slate-900 to-slate-800 border-slate-700 hover:border-cyan-500/50 group";
  let monthlyIconStyles = "bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500/20";
  let monthlyGlowStyles = "bg-cyan-500/5";
  let progressBarColor = "bg-cyan-500";
  let showWarning = false;

  if (budgetPercent >= 100) {
    // Overload Red!
    monthlyCardStyles = "from-red-950/40 to-slate-900 border-red-500/50 animate-pulse";
    monthlyIconStyles = "bg-red-500/20 text-red-400";
    monthlyGlowStyles = "bg-red-500/10";
    progressBarColor = "bg-red-500";
    showWarning = true;
  } else if (budgetPercent >= 80) {
    // Warning Amber!
    monthlyCardStyles = "from-amber-950/40 to-slate-900 border-amber-500/50";
    monthlyIconStyles = "bg-amber-500/20 text-amber-400";
    monthlyGlowStyles = "bg-amber-500/10";
    progressBarColor = "bg-amber-500";
  }

  return (
    <div className="flex flex-col md:flex-row gap-4 mb-8">
      
      {/* Active Load Card (Live Watts) */}
      <div className="flex-1 bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 p-6 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-violet-500/50 transition-colors">
        <div className="p-4 bg-violet-500/10 rounded-xl text-violet-400 group-hover:bg-violet-500/20 transition-colors">
          <BarChart2 size={28} />
        </div>
        <div>
          <p className="text-slate-400 text-sm font-semibold uppercase tracking-wider">Active Load</p>
          <div className="text-3xl font-bold font-mono text-white mt-1">
            {Number(appliances.reduce((sum, app) => sum + (app.status ? parseFloat(app.power || 0) : 0), 0)).toFixed(1)} W
          </div>
        </div>
        <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-violet-500/5 rounded-full blur-2xl"></div>
      </div>

      {/* Daily Usage & Cost Card */}
      <div className="flex-1 bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 p-6 rounded-2xl flex flex-col justify-center relative overflow-hidden group hover:border-emerald-500/50 transition-colors">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-emerald-500/10 rounded-xl text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
            <TrendingUp size={28} />
          </div>
          <div>
            <p className="text-slate-400 text-sm font-semibold uppercase tracking-wider flex items-center gap-2">
              Today's Cost
            </p>
            <div className="text-3xl font-bold font-mono text-white mt-1">
              ₹ {dailyCost.toFixed(2)}
            </div>
          </div>
        </div>
        <div className="mt-3 text-sm text-slate-500 ml-16">
          Aggregated Usage: <strong className="text-emerald-400">{(dailyUsage/1000).toFixed(2)} kWh</strong>
        </div>
        <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl"></div>
      </div>

      {/* Dynamic Monthly Budget Tracking Card */}
      <div className={`flex-1 bg-gradient-to-br border p-6 rounded-2xl flex flex-col justify-center relative overflow-hidden transition-colors ${monthlyCardStyles}`}>
        <div className="flex items-center justify-between gap-4 w-full">
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-xl transition-colors ${monthlyIconStyles}`}>
              {showWarning ? <AlertTriangle size={28} /> : <Calendar size={28} />}
            </div>
            <div>
              <p className="text-slate-400 text-sm font-semibold uppercase tracking-wider">Monthly Budget</p>
              <div className="text-3xl font-bold font-mono text-white mt-1">
                ₹ {monthlyCost.toFixed(0)} <span className="text-lg text-slate-500">/ ₹ {budgetSettings.monthlyBudget}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Progress Bar */}
        <div className="mt-4 w-full bg-slate-950 rounded-full h-2.5 border border-slate-800 overflow-hidden">
          <div 
            className={`h-2.5 rounded-full ${progressBarColor} transition-all duration-1000`} 
            style={{ width: `${Math.min(budgetPercent, 100)}%` }}
          ></div>
        </div>
        
        <div className="mt-2 text-[10px] text-slate-500 font-bold uppercase tracking-wider text-right pr-1">
          {budgetPercent.toFixed(1)}% Used ({(monthlyUsage/1000).toFixed(0)} kWh)
        </div>

        <div className={`absolute -right-8 -bottom-8 w-32 h-32 rounded-full blur-2xl ${monthlyGlowStyles}`}></div>
      </div>

    </div>
  );
}
