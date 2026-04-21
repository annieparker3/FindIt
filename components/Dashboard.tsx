import React, { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { DashboardStats } from '../types';
import { fetchDashboardStats } from '../services/realtimeApi';

const EMPTY_STATS: DashboardStats = {
  activeAlerts: 0,
  returnRate: 0,
  avgRecoveryMinutes: 0,
  weeklyVolume: [],
  hotspots: [],
};

const StatCard: React.FC<{ label: string; value: string; trend?: string; highlight?: boolean }> = ({ label, value, trend, highlight }) => (
    <div className={`p-6 rounded-2xl border flex flex-col justify-between transition-all group hover:bg-surface-raised ${highlight ? 'bg-surface-raised border-white/10' : 'bg-transparent border-white/5'}`}>
        <div>
            <p className="text-text-muted text-[10px] font-bold uppercase tracking-wider mb-2">{label}</p>
            <h3 className={`text-3xl font-bold tracking-tight ${highlight ? 'bg-gradient-to-r from-brand-cyan to-brand-purple bg-clip-text text-transparent' : 'text-white'}`}>{value}</h3>
        </div>
        {trend && (
            <div className="mt-4 flex items-center gap-2">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${trend.includes('up') || trend.includes('high') || trend.includes('Faster') ? 'bg-emerald-500/10 text-emerald-400' : 'bg-white/5 text-text-secondary'}`}>
                    {trend}
                </span>
            </div>
        )}
    </div>
);

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);

  const loadStats = async () => {
    try {
      const next = await fetchDashboardStats();
      setStats(next);
    } catch (error) {
      console.error('Failed to load dashboard stats', error);
    }
  };

  useEffect(() => {
    loadStats();
    const intervalId = window.setInterval(loadStats, 5000);
    return () => window.clearInterval(intervalId);
  }, []);

  const avgRecoveryDisplay = useMemo(() => {
    const hours = Math.floor(stats.avgRecoveryMinutes / 60);
    const mins = stats.avgRecoveryMinutes % 60;
    if (stats.avgRecoveryMinutes <= 0) return "N/A";
    if (hours === 0) return `${mins}m`;
    return `${hours}h ${mins}m`;
  }, [stats.avgRecoveryMinutes]);

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      <div className="flex flex-col gap-2 mb-8">
          <h2 className="text-3xl font-bold text-white tracking-tight">Campus Pulse</h2>
          <p className="text-text-secondary">Live insights from the community network.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-2">
        <div className="md:col-span-1">
            <StatCard label="Active Alerts" value={String(stats.activeAlerts)} trend="Live" highlight />
        </div>
        <div className="md:col-span-1">
            <StatCard label="Return Rate" value={`${stats.returnRate}%`} trend="Resolved ratio" />
        </div>
        <div className="md:col-span-2">
            <StatCard label="Avg. Recovery Time" value={avgRecoveryDisplay} trend="Based on completed recoveries" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-surface-raised border border-white/5 p-8 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
               <div className="w-32 h-32 bg-brand-cyan blur-[100px] rounded-full"></div>
          </div>
          
          <div className="flex justify-between items-center mb-8 relative z-10">
            <h3 className="font-bold text-white text-lg">Weekly Volume</h3>
            <div className="flex gap-4 text-xs font-medium">
                <span className="flex items-center gap-2 text-text-secondary">
                    <div className="w-2.5 h-2.5 rounded-sm bg-brand-cyan shadow-[0_0_8px_rgba(34,211,238,0.5)]"></div> 
                    Found
                </span>
                <span className="flex items-center gap-2 text-text-secondary">
                    <div className="w-2.5 h-2.5 rounded-sm border-2 border-brand-purple"></div> 
                    Lost
                </span>
            </div>
          </div>
          
          <div className="h-[300px] w-full relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyVolume} barGap={6}>
                <XAxis 
                    dataKey="name" 
                    stroke="#52525b" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    dy={10}
                />
                <Tooltip 
                    cursor={{fill: '#ffffff05'}}
                    contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px', fontSize: '13px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }}
                    itemStyle={{ padding: 2 }}
                    labelStyle={{ color: '#a1a1aa', marginBottom: '4px' }}
                />
                {/* Lost: Purple Ghost Bars */}
                <Bar 
                    dataKey="Lost" 
                    fill="transparent" 
                    stroke="#c084fc" 
                    strokeWidth={2} 
                    radius={[6, 6, 6, 6]} 
                    animationDuration={1500}
                />
                {/* Found: Cyan Solid Bars */}
                <Bar 
                    dataKey="Found" 
                    fill="#22d3ee" 
                    radius={[6, 6, 6, 6]} 
                    animationDuration={1500}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hotspots */}
        <div className="bg-surface-raised border border-white/5 p-8 rounded-2xl flex flex-col">
          <h3 className="font-bold text-white text-lg mb-6">Hotspots</h3>
          <div className="space-y-1 flex-1">
            {stats.hotspots.map((loc, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors cursor-default group">
                    <div className="flex items-center gap-4">
                        <span className="text-xs font-mono text-brand-purple/50 font-bold group-hover:text-brand-purple transition-colors">0{i + 1}</span>
                        <span className="text-sm font-medium text-text-primary group-hover:text-white">{loc.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-text-secondary font-mono">{loc.count}</span>
                        <div className={`w-1.5 h-1.5 rounded-full ${loc.trend === 'up' ? 'bg-brand-cyan shadow-[0_0_5px_rgba(34,211,238,0.5)]' : 'bg-brand-purple'}`}></div>
                    </div>
                </div>
            ))}
          </div>
          <button className="mt-6 w-full py-3 rounded-xl border border-white/10 text-xs font-bold text-text-secondary hover:text-white hover:bg-white/5 transition-all">
              View Detailed Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;