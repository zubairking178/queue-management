import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Ticket, Clock, Zap, ArrowRight, CheckCircle2 } from 'lucide-react';
import { getActiveSystem } from './api';

const Display = () => {
  const [history, setHistory] = useState([]); 
  const [currentlyCalling, setCurrentlyCalling] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [waitCount, setWaitCount] = useState(0);

  useEffect(() => {
    let lastTicketCalledId = null;

    const fetchSystemData = async () => {
      try {
        const response = await getActiveSystem();
        const activeTickets = response.data.calling || [];
        const totalWaiting = response.data.waiting || 0;
        setWaitCount(totalWaiting);
        
        if (activeTickets.length > 0) {
          const latestTicket = activeTickets[0];
          setHistory(activeTickets.slice(1));

          if (latestTicket.id !== lastTicketCalledId) {
            setCurrentlyCalling(latestTicket);
            lastTicketCalledId = latestTicket.id;
            playAudio(latestTicket.number, latestTicket.counter);
          } else if (!currentlyCalling) {
             setCurrentlyCalling(latestTicket);
             lastTicketCalledId = latestTicket.id;
          }
        } else {
           setCurrentlyCalling(null);
           setHistory([]);
        }
      } catch (err) {
        console.error("Django Backend offline", err);
      }
    };
    
    fetchSystemData();
    const interval = setInterval(fetchSystemData, 1500);
    return () => clearInterval(interval);
  }, [audioEnabled]);

  const playAudio = (number, counter) => {
    if (!audioEnabled || !('speechSynthesis' in window)) return;
    const cleanNumber = number.replace('-', ' ');
    const text = `Attention. Ticket ${cleanNumber}, please proceed to counter ${counter}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-black text-white flex flex-col p-6 md:p-8 font-sans overflow-hidden relative">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 flex flex-col h-full">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10 bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur border border-yellow-500/20 p-8 rounded-2xl shadow-lg">
          <div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white mb-2">
              Customer <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">Service Queue</span>
            </h1>
            <p className="text-slate-400 font-medium flex items-center gap-2">
              <Zap size={18} />
              Autonomous Delta Ticket Routing
            </p>
          </div>
          <button 
            onClick={() => setAudioEnabled(!audioEnabled)}
            className={`px-6 md:px-8 py-3 md:py-4 rounded-xl flex items-center gap-3 font-bold transition-all duration-300 transform hover:scale-105 shadow-lg ${
              audioEnabled 
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-blue-500/30' 
                : 'bg-slate-700/50 text-slate-300 border border-slate-600/50 hover:border-yellow-500/50'
            }`}
          >
            {audioEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
            <span className="hidden md:inline">{audioEnabled ? 'AUDIO ON' : 'AUDIO OFF'}</span>
          </button>
        </header>
        
        {/* Main Content Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Now Serving - Main Display */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center p-8 md:p-12 bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-3xl border border-slate-700/50 shadow-2xl hover:border-yellow-500/30 transition-all duration-300 group">
            <h2 className="text-3xl md:text-4xl font-black text-slate-400 mb-12 uppercase tracking-[0.3em] group-hover:text-yellow-400 transition-colors">🎯 Now Serving</h2>
            
            {currentlyCalling ? (
              <div className="flex flex-col items-center w-full animate-zoom-in">
                {/* Ticket Animation */}
                <div className="relative mb-12 w-full flex justify-center">
                  <div className="absolute -inset-20 bg-gradient-to-r from-blue-500/20 via-cyan-500/20 to-transparent rounded-full blur-3xl animate-pulse"></div>
                  <div className="relative bg-gradient-to-br from-slate-700/50 to-slate-800/50 p-6 rounded-full border-4 border-cyan-500/30 flex items-center justify-center">
                    <Ticket size={64} className="text-cyan-400" />
                  </div>
                </div>

                {/* Ticket Number - HUGE */}
                <div className="text-center mb-12 w-full px-4">
                  <div className="text-lg md:text-2xl text-slate-400 font-bold uppercase tracking-[0.3em] mb-6">Ticket Number</div>
                  <div className="text-[8rem] md:text-[12rem] font-black leading-none tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-yellow-500 to-orange-400 drop-shadow-[0_0_30px_rgba(251,191,36,0.4)] animate-pulse">
                    {currentlyCalling.number}
                  </div>
                </div>

                {/* Counter Instruction - Prominent */}
                <div className="bg-gradient-to-r from-slate-900/80 to-slate-950/80 px-8 md:px-12 py-8 md:py-10 rounded-2xl flex items-center justify-between gap-8 w-full border-2 border-yellow-500/30 shadow-[0_10px_40px_rgba(251,191,36,0.2)]">
                  <span className="text-2xl md:text-3xl uppercase tracking-widest font-black text-slate-300">Proceed To</span>
                  <div className="flex items-center gap-6">
                    <span className="text-slate-400 font-medium uppercase tracking-wider hidden md:inline">Counter</span>
                    <div className="w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center text-6xl md:text-7xl font-black text-white shadow-[0_0_40px_rgba(34,211,238,0.5)] animate-glow">
                      {currentlyCalling.counter}
                    </div>
                  </div>
                </div>

                {/* Additional Info */}
                <div className="mt-12 text-center text-slate-300 font-medium">
                  <p>✓ Ticket Assigned • Ready to Serve</p>
                </div>
              </div>
            ) : (
              <div className="text-slate-500 flex flex-col items-center gap-8 py-16">
                <div className="relative">
                  <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-2xl"></div>
                  <Clock className="relative w-24 h-24 opacity-50 animate-spin" />
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold tracking-wide mb-2">Waiting for assignments...</div>
                  <div className="text-sm text-slate-600">System will display tickets as they are called</div>
                </div>
              </div>
            )}
          </div>

          {/* Recently Called - Right Sidebar */}
          <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-3xl border border-slate-700/50 p-8 flex flex-col shadow-xl hover:border-yellow-500/30 transition-all duration-300">
            <div className="mb-8">
              <h3 className="text-2xl font-black text-slate-200 uppercase tracking-widest mb-2">📋 Recent</h3>
              <div className="w-12 h-1 bg-gradient-to-r from-cyan-400 to-transparent rounded-full"></div>
            </div>

            <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar">
              {history.map((t, i) => (
                <div 
                  key={t.id + i} 
                  className="flex gap-4 items-center p-5 bg-slate-800/30 hover:bg-slate-800/60 rounded-2xl border border-slate-700/30 hover:border-cyan-500/30 transition-all duration-300 group cursor-pointer transform hover:translate-x-1"
                >
                  <div className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-cyan-500/30 to-blue-500/30 border border-cyan-500/30 flex items-center justify-center">
                    <Ticket size={24} className="text-cyan-400 group-hover:animate-bounce" />
                  </div>
                  <div className="flex-1">
                    <div className="text-lg font-black text-slate-200 group-hover:text-cyan-400 transition-colors">
                      {t.number}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-right">
                    <ArrowRight size={18} className="text-slate-600 group-hover:text-cyan-400 transition-colors" />
                    <div className="text-2xl font-black text-cyan-400 group-hover:scale-110 transition-transform">
                      {t.counter}
                    </div>
                  </div>
                </div>
              ))}
              
              {history.length === 0 && (
                <div className="flex-1 flex items-center justify-center text-slate-600 text-center py-12">
                  <div>
                    <CheckCircle2 size={40} className="mx-auto mb-4 opacity-50" />
                    <p className="text-sm">No history yet</p>
                  </div>
                </div>
              )}
            </div>

            {/* Queue Stats Footer */}
            <div className="mt-8 pt-6 border-t border-slate-700/30">
              <div className="bg-slate-900/50 rounded-lg p-4 text-center">
                <div className="text-xs uppercase tracking-widest text-slate-500 font-bold mb-2">Still Waiting</div>
                <div className="text-4xl font-black text-cyan-400">{waitCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Status Bar */}
        <div className="bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur border-t border-slate-700/50 px-8 py-4 rounded-2xl flex items-center justify-between text-sm">
          <div className="flex items-center gap-3 text-slate-400">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="font-medium">System Live • Auto-Updates Every 1.5s</span>
          </div>
          <div className="flex items-center gap-3 text-slate-500">
            <Zap size={16} />
            <span className="font-medium">Autonomous Routing Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Display;
