import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LogOut, CheckCircle2, Megaphone, Ticket, Users, Zap, Clock, Award } from 'lucide-react';
import { callNextTicket, completeTicket, getDashboardAnalytics } from './api';

const Counter = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [currentTicket, setCurrentTicket] = useState(null); 
  const [queueCount, setQueueCount] = useState(0);
  const [servedCount, setServedCount] = useState(0);
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await getDashboardAnalytics();
        const myCounter = response.data.counters.find(c => c.number.toString() === id);
        if (myCounter) {
            setQueueCount(myCounter.queue_size);
        }
      } catch (e) {
        console.error("Backend offline", e);
      }
    };
    fetchStats();
    const int = setInterval(fetchStats, 2000);
    return () => clearInterval(int);
  }, [id]);

  const handleCallNext = async () => {
    setCalling(true);
    try {
      const response = await callNextTicket(id);
      if (response.data.status === 'success') {
         setCurrentTicket(response.data);
         setServedCount(prev => prev + 1);
      } else {
         alert("Nobody is assigned to your queue!");
      }
    } catch (err) {
      alert("Failed to call next. Is backend running?");
    } finally {
      setCalling(false);
    }
  };

  const handleComplete = async () => {
    if (!currentTicket) return;
    try {
      await completeTicket(currentTicket.ticket);
      setCurrentTicket(null);
    } catch (e) {
      alert("Error completing ticket.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-black flex overflow-hidden">
      {/* Left Sidebar */}
      <div className="w-full md:w-96 bg-gradient-to-b from-slate-800/80 to-slate-900/80 backdrop-blur border-r border-yellow-500/20 flex flex-col shadow-2xl p-8 md:p-10">
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-xl flex items-center justify-center font-black text-slate-900 text-xl">
              {id}
            </div>
            <div>
              <h2 className="text-3xl font-black text-white">Counter {id}</h2>
              <p className="text-slate-400 text-sm font-medium">Service Terminal</p>
            </div>
          </div>
        </div>

        {/* Queue Stats */}
        <div className="space-y-4 mb-10">
          <div className="bg-gradient-to-br from-slate-700/50 to-slate-800/50 border border-slate-700/50 p-6 rounded-2xl hover:border-yellow-500/30 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <Users className="text-blue-400" size={20} />
              <span className="text-xs uppercase tracking-widest font-bold text-slate-400">Queue Length</span>
            </div>
            <div className="text-5xl font-black text-white mb-2">{queueCount}</div>
            <div className="text-xs text-slate-500">Tickets Waiting</div>
          </div>

          <div className="bg-gradient-to-br from-slate-700/50 to-slate-800/50 border border-slate-700/50 p-6 rounded-2xl hover:border-yellow-500/30 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <Award className="text-green-400" size={20} />
              <span className="text-xs uppercase tracking-widest font-bold text-slate-400">Served Today</span>
            </div>
            <div className="text-5xl font-black text-white mb-2">{servedCount}</div>
            <div className="text-xs text-slate-500">Completed</div>
          </div>
        </div>

        {/* Queue Status Visual */}
        <div className="bg-gradient-to-br from-slate-700/30 to-slate-800/30 border border-slate-700/30 rounded-2xl p-6 mb-auto">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4">Load Status</h3>
          <div className="space-y-3">
            {[1, 2, 3].map(counter => (
              <div key={counter}>
                <div className="flex justify-between items-center mb-1">
                  <span className={`text-xs font-bold tracking-widest ${counter.toString() === id ? 'text-yellow-400' : 'text-slate-400'}`}>
                    Counter {counter} {counter.toString() === id && '(You)'}
                  </span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${counter.toString() === id ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' : 'bg-slate-600'} transition-all duration-500`} 
                    style={{ width: counter.toString() === id ? `${Math.min((queueCount / 10) * 100, 100)}%` : '30%' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Exit Button */}
        <button 
          onClick={() => navigate('/')}
          className="w-full flex justify-center items-center gap-3 text-slate-300 hover:text-white bg-slate-700/50 hover:bg-slate-700 transition-all p-4 rounded-xl border border-slate-600/50 font-bold tracking-widest uppercase text-sm mt-10 group hover:shadow-lg"
        >
          <LogOut size={18} className="group-hover:scale-110 transition-transform" /> 
          <span>Exit Terminal</span>
        </button>
      </div>

      {/* Right Main Area */}
      <div className="flex-1 p-8 md:p-16 flex flex-col items-center justify-center bg-gradient-to-br from-slate-900/50 to-black/50 overflow-auto">
        <div className="w-full max-w-3xl">
          {currentTicket ? (
            <div className="animate-zoom-in">
              <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur p-12 md:p-16 rounded-3xl shadow-2xl border border-yellow-500/20 relative overflow-hidden">
                {/* Decorative elements */}
                <div className="absolute top-0 right-0 w-40 h-40 bg-yellow-500/5 rounded-full blur-3xl"></div>
                
                <div className="relative z-10">
                  <div className="flex items-center justify-center gap-4 mb-8">
                    <Zap className="text-yellow-400" size={32} />
                    <h2 className="text-2xl md:text-3xl font-black uppercase tracking-widest text-yellow-400">Now Serving</h2>
                  </div>

                  <div className="bg-gradient-to-b from-slate-900/80 to-slate-950/80 p-16 rounded-2xl border-4 border-yellow-500/30 text-center mb-12 shadow-[inset_0_10px_30px_rgba(0,0,0,0.5)]">
                    <div className="text-sm uppercase tracking-[0.3em] text-slate-400 font-bold mb-6">Ticket Number</div>
                    <div className="text-9xl md:text-[12rem] font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600 leading-none tracking-tighter drop-shadow-lg">
                      {currentTicket.ticket}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mb-12">
                    <div className="bg-slate-700/50 border border-slate-600/50 p-6 rounded-2xl text-center">
                      <div className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-3">Counter</div>
                      <div className="text-5xl font-black text-white">{currentTicket.id % 3 === 0 ? 3 : currentTicket.id % 3}</div>
                    </div>
                    <div className="bg-slate-700/50 border border-slate-600/50 p-6 rounded-2xl text-center">
                      <div className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-3">Queue Ahead</div>
                      <div className="text-5xl font-black text-white">{Math.max(0, queueCount - 1)}</div>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row gap-6">
                    <button 
                      onClick={handleCallNext}
                      className="flex-1 py-6 bg-slate-700/50 hover:bg-slate-700 text-slate-300 hover:text-white font-black tracking-widest uppercase rounded-2xl transition-all duration-300 flex items-center justify-center gap-3 text-lg border border-slate-600/50 group hover:border-yellow-500/50 hover:shadow-lg"
                    >
                      <Megaphone size={24} className="group-hover:scale-110 transition-transform" /> Recall
                    </button>
                    <button 
                      onClick={handleComplete}
                      className="flex-1 py-6 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-black tracking-widest uppercase rounded-2xl transition-all duration-300 shadow-[0_15px_30px_rgba(34,197,94,0.3)] hover:shadow-[0_20px_40px_rgba(34,197,94,0.4)] flex items-center justify-center gap-3 text-lg group transform hover:scale-105 active:scale-95"
                    >
                      <CheckCircle2 size={24} className="group-hover:scale-110 transition-transform" /> Complete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center animate-fade-in">
              <div className="mb-12 relative">
                <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-3xl"></div>
                <div className="relative w-40 h-40 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto border-4 border-slate-600/50 shadow-2xl">
                  <Megaphone className="w-20 h-20 text-blue-400 animate-pulse" />
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur p-12 md:p-16 rounded-3xl border border-yellow-500/20 shadow-2xl">
                <h2 className="text-5xl md:text-6xl font-black text-white tracking-tight mb-4">You are Idle</h2>
                <p className="text-slate-400 text-xl font-medium mb-12">Waiting for your next customer assignment...</p>
                
                <button 
                  onClick={handleCallNext}
                  disabled={calling || queueCount === 0}
                  className="w-full py-8 text-2xl md:text-3xl bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-slate-900 font-black uppercase tracking-[0.2em] rounded-2xl transition-all duration-300 shadow-[0_20px_40px_rgba(251,191,36,0.3)] hover:shadow-[0_25px_50px_rgba(251,191,36,0.5)] disabled:opacity-50 disabled:shadow-none transform hover:scale-105 active:scale-95 group"
                >
                  {calling ? (
                    <span className="flex items-center justify-center gap-3">
                      <Clock className="animate-spin" size={28} />
                      Processing...
                    </span>
                  ) : queueCount === 0 ? (
                    'No Tickets Available'
                  ) : (
                    <span className="flex items-center justify-center gap-3">
                      <Users size={28} />
                      Call Next ({queueCount})
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Counter;
