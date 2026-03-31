import React, { useState, useEffect } from 'react';
import { getDashboardAnalytics } from './api';
import { Activity, Server, Users, ArrowRightLeft, ShieldAlert, TrendingDown, TrendingUp, Clock } from 'lucide-react';

const AdminDashboard = () => {
  const [data, setData] = useState({
    crowd_status: { count: 0, category: 'Loading...' },
    counters: [],
    routing_logs: [],
    total_waiting: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await getDashboardAnalytics();
        setData(response.data);
      } catch (err) {
        console.error("Dashboard offline", err);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 3000);
    return () => clearInterval(interval);
  }, []);

  const { crowd_status, counters, routing_logs, total_waiting } = data;

  const getTheme = (cat) => {
    switch(cat) {
      case 'Easy': return { color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30', label: '✓ Optimal' };
      case 'Medium': return { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', label: '⚠ Moderate' };
      case 'Hard': return { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', label: '⚡ High' };
      case 'Critical': return { color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/50', label: '🔴 Critical' };
      default: return { color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/30', label: '? Unknown' };
    }
  };

  const theme = getTheme(crowd_status.category);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white p-6 md:p-8 font-sans overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl"></div>
      </div>

      {/* Header */}
      <div className="relative mb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur border border-yellow-500/20 p-8 rounded-2xl shadow-lg">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600 tracking-tight mb-2">
              Operations Center
            </h1>
            <p className="text-slate-400 font-medium flex items-center gap-2">
              <Clock size={16} />
              Real-time Intelligent Load Balancing
            </p>
          </div>
          <div className="flex items-center gap-3 px-6 py-3 bg-green-500/10 border border-green-500/30 rounded-xl">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-green-400 font-bold">Live</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 relative z-10">
        {/* Crowd Density Card */}
        <div className={`col-span-1 md:col-span-2 rounded-2xl p-8 border-2 shadow-xl transition-all duration-300 transform hover:scale-105 ${theme.bg} ${theme.border}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <ShieldAlert className={`${theme.color}`} size={28} />
              <h2 className="text-lg font-bold uppercase tracking-widest text-slate-200">Crowd Status</h2>
            </div>
            <div className={`px-4 py-2 bg-slate-900/50 border ${theme.border} rounded-lg text-sm font-bold ${theme.color}`}>
              {theme.label}
            </div>
          </div>
          <div className="space-y-6">
            <div className="flex items-baseline gap-4">
              <div className={`text-6xl font-black ${theme.color}`}>{crowd_status.count}</div>
              <span className="text-slate-400 uppercase tracking-wider">Detected Faces</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Activity size={16} />
              System updates every 3 seconds
            </div>
          </div>
        </div>

        {/* Total Waiting Card */}
        <div className="col-span-1 md:col-span-2 bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all">
          <div className="flex items-center gap-3 mb-6">
            <Users className="text-blue-400" size={28} />
            <h2 className="text-lg font-bold uppercase tracking-widest text-slate-200">Global Queue</h2>
          </div>
          <div className="flex items-baseline gap-4 mb-6">
            <div className="text-6xl font-black text-blue-400">{total_waiting}</div>
            <span className="text-slate-400 uppercase tracking-wider">Total Waiting</span>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm text-slate-400">
              {total_waiting > 10 ? (
                <>
                  <TrendingUp size={16} className="text-red-400" />
                  <span>High load detected</span>
                </>
              ) : (
                <>
                  <TrendingDown size={16} className="text-green-400" />
                  <span>Normal load level</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Counter Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 relative z-10">
        {counters.map((counter) => {
          const loadPercent = total_waiting > 0 ? Math.min((counter.queue_size / total_waiting) * 100, 100) : 0;
          const loadLevel = counter.queue_size > 5 ? 'high' : counter.queue_size > 2 ? 'medium' : 'low';
          const colors = {
            high: 'from-red-500 to-orange-500',
            medium: 'from-yellow-500 to-orange-400',
            low: 'from-green-500 to-emerald-400'
          };

          return (
            <div
              key={counter.number}
              className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-2xl p-6 hover:border-yellow-500/30 transition-all duration-300 transform hover:scale-105 shadow-lg group"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 group-hover:text-yellow-400 transition">
                  Counter {counter.number}
                </h3>
                <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${colors[loadLevel]} animate-pulse`}></div>
              </div>

              <div className="mb-6">
                <div className="text-5xl font-black text-white mb-2">{counter.queue_size}</div>
                <div className="text-xs text-slate-500 uppercase tracking-wider">Assigned Tickets</div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-slate-400">Load</span>
                    <span className="text-xs font-bold text-slate-300">{loadPercent.toFixed(0)}%</span>
                  </div>
                  <div className="h-3 bg-slate-700/50 rounded-full overflow-hidden border border-slate-600">
                    <div
                      className={`h-full bg-gradient-to-r ${colors[loadLevel]} transition-all duration-500 shadow-lg shadow-${loadLevel === 'high' ? 'red' : loadLevel === 'medium' ? 'yellow' : 'green'}-500/50`}
                      style={{ width: `${loadPercent}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Server size={14} />
                  {counter.is_active ? 'Active' : 'Inactive'}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Routing Logs */}
      <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-2xl overflow-hidden shadow-xl relative z-10">
        <div className="p-8 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <ArrowRightLeft className="text-yellow-400" size={28} />
            <h2 className="text-2xl font-bold uppercase tracking-widest text-white">Routing History</h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-700/50 bg-slate-900/30">
                <th className="px-6 py-4">Time</th>
                <th className="px-6 py-4">Ticket</th>
                <th className="px-6 py-4">Counter</th>
                <th className="px-6 py-4">Routing Logic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {routing_logs.map((log, i) => (
                <tr key={i} className="hover:bg-slate-700/20 transition-colors duration-200">
                  <td className="px-6 py-4 text-slate-400 font-mono text-xs">
                    {new Date(log.time).toLocaleTimeString()}
                  </td>
                  <td className="px-6 py-4 font-bold text-yellow-400">{log.ticket}</td>
                  <td className="px-6 py-4 font-bold text-blue-400">{log.assigned_to.split(' ')[1]}</td>
                  <td className="px-6 py-4 text-slate-300 font-mono text-xs bg-slate-900/50 rounded px-3 py-1 inline-block border-l-2 border-yellow-500">
                    {log.reason}
                  </td>
                </tr>
              ))}
              {routing_logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-slate-500">
                    Waiting for routing events...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 text-center text-slate-500 text-sm relative z-10">
        <p>© 2026 QueueFlow | AI-Powered Queue Management System</p>
      </div>
    </div>
  );
};

export default AdminDashboard;
