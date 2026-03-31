import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from '@vladmandic/face-api';
import { useNavigate } from 'react-router-dom';
import { logCrowdData } from './api';
import { Users, Activity, Loader2, Video, AlertTriangle, TrendingUp, ChevronRight } from 'lucide-react';

const CrowdCamera = () => {
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [faceCount, setFaceCount] = useState(0);
  const [category, setCategory] = useState('Analyzing...');
  const [maxCount, setMaxCount] = useState(0);

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = 'https://raw.githubusercontent.com/vladmandic/face-api/master/model/';
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      setModelsLoaded(true);
    };
    loadModels();
  }, []);

  useEffect(() => {
    if (!modelsLoaded) return;
    
    const analyzeCrowd = async () => {
      if (webcamRef.current && webcamRef.current.video.readyState === 4) {
        const video = webcamRef.current.video;
        const detections = await faceapi.detectAllFaces(
          video, 
          new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.3 })
        );
        
        const count = detections.length;
        setFaceCount(count);
        if (count > maxCount) setMaxCount(count);
        
        try {
          const res = await logCrowdData(count);
          setCategory(res.data.category);
        } catch (e) {
          console.error("Failed to sync crowd data", e);
        }
      }
    };

    const interval = setInterval(analyzeCrowd, 3000);
    return () => clearInterval(interval);
  }, [modelsLoaded, maxCount]);

  const getTheme = (cat) => {
    switch(cat) {
      case 'Easy': return { bg: 'from-green-500/20 to-green-600/20', border: 'border-green-500/50', text: 'text-green-400', label: '✓ Easy', icon: '🟢' };
      case 'Medium': return { bg: 'from-yellow-500/20 to-yellow-600/20', border: 'border-yellow-500/50', text: 'text-yellow-400', label: '⚠ Moderate', icon: '🟡' };
      case 'Hard': return { bg: 'from-orange-500/20 to-orange-600/20', border: 'border-orange-500/50', text: 'text-orange-400', label: '⚡ Critical', icon: '🟠' };
      case 'Critical': return { bg: 'from-red-500/20 to-red-600/20', border: 'border-red-500', text: 'text-red-400', label: '🔴 Extreme', icon: '🔴' };
      default: return { bg: 'from-slate-500/20 to-slate-600/20', border: 'border-slate-700', text: 'text-slate-400', label: '? Unknown', icon: '◯' };
    }
  };

  const theme = getTheme(category);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white p-6 md:p-8 font-sans overflow-hidden relative">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-red-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur border border-yellow-500/20 p-8 rounded-2xl shadow-lg mb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-black text-white mb-2">Crowd Density Monitor</h1>
              <p className="text-slate-400 font-medium flex items-center gap-2">
                <Video size={18} />
                Real-Time AI Face Detection & Analytics
              </p>
            </div>
            <div className={`px-6 py-4 bg-gradient-to-br ${theme.bg} border-2 ${theme.border} rounded-xl shadow-lg transition-all duration-300 group hover:scale-105 transform`}>
              <div className={`text-xs uppercase font-bold tracking-widest mb-2 text-slate-300`}>Current Status</div>
              <div className={`text-3xl font-black tracking-wider ${theme.text}`}>{theme.label}</div>
            </div>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-xl p-6 hover:border-yellow-500/30 transition-all">
              <div className="flex items-center gap-3 mb-4">
                <Users className="text-blue-400" size={24} />
                <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Currently Detected</span>
              </div>
              <div className="text-5xl font-black text-white">{faceCount}</div>
              <div className="text-xs text-slate-500 mt-2">Active Faces</div>
            </div>

            <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-xl p-6 hover:border-yellow-500/30 transition-all">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp className="text-green-400" size={24} />
                <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Peak Count</span>
              </div>
              <div className="text-5xl font-black text-white">{maxCount}</div>
              <div className="text-xs text-slate-500 mt-2">Today's Maximum</div>
            </div>

            <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 rounded-xl p-6 hover:border-yellow-500/30 transition-all">
              <div className="flex items-center gap-3 mb-4">
                <Activity className="text-red-400 animate-pulse" size={24} />
                <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">System Status</span>
              </div>
              <div className="text-2xl font-black text-green-400">● LIVE</div>
              <div className="text-xs text-slate-500 mt-2">Recording & Analyzing</div>
            </div>
          </div>
        </div>

        {/* Action Button - Visible when crowd detected */}
        {faceCount > 0 && modelsLoaded && (
          <div className="mb-8 animate-fade-in">
            <button
              onClick={() => navigate('/kiosk')}
              className="w-full md:w-auto px-12 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black font-bold text-lg rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3 mx-auto md:ml-0"
            >
              <span>Start Ticket Issuing</span>
              <ChevronRight size={24} />
            </button>
            <p className="text-center md:text-left text-sm text-slate-400 mt-3">
              ✓ Crowd detected ({faceCount} people) • Ready to issue tickets
            </p>
          </div>
        )}

        {/* Camera Feed */}
        <div className="relative rounded-2xl overflow-hidden bg-black border-4 border-slate-700/50 shadow-2xl hover:border-yellow-500/30 transition-all duration-300 group">
          {!modelsLoaded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/95 backdrop-blur z-20">
              <Loader2 className="w-16 h-16 text-yellow-500 animate-spin mb-6" />
              <p className="text-xl font-bold text-slate-300">Loading AI Neural Networks...</p>
              <p className="text-sm text-slate-500 mt-2">Initializing face detection models</p>
            </div>
          )}
          <Webcam
            ref={webcamRef}
            audio={false}
            videoConstraints={{
              facingMode: "user",
              width: { ideal: 1280 },
              height: { ideal: 720 }
            }}
            onUserMediaError={(err) => {
              console.error("Camera error:", err);
              alert("Camera access denied. Please allow camera permissions and refresh the page.");
            }}
            className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
          />
          
          {/* Top Recording Indicator */}
          <div className="absolute top-0 inset-x-0 bg-gradient-to-b from-black/60 to-transparent p-6 flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,1)]"></div>
              <span className="font-mono text-sm tracking-widest text-red-400 font-bold">● REC / SCANNING</span>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-300 tracking-widest">AI DETECTION ACTIVE</div>
            </div>
          </div>

          {/* Bottom HUD */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/80 to-transparent p-8">
            <div className="flex justify-between items-end">
              <div className="space-y-2">
                <div className="text-xs uppercase tracking-widest text-slate-400 font-bold">Unique Faces Detected</div>
                <div className="flex items-baseline gap-4">
                  <Users className="text-yellow-400" size={32} />
                  <div className="text-7xl font-black text-white drop-shadow-lg leading-none">{faceCount}</div>
                </div>
              </div>
              <div className={`px-6 py-4 bg-gradient-to-br ${theme.bg} border border-yellow-500/50 rounded-xl backdrop-blur`}>
                <div className="text-right">
                  <div className="text-xs uppercase tracking-widest text-slate-300 font-bold mb-2">Zone Classification</div>
                  <div className={`text-3xl font-black ${theme.text}`}>{theme.icon} {category}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Critical Alert Overlay */}
          {category === 'Critical' && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 bg-red-500/10 animate-pulse"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex items-center gap-3 text-red-400 font-bold text-lg animate-bounce">
                <AlertTriangle size={28} />
                <span>CRITICAL DENSITY</span>
              </div>
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-gradient-to-r from-slate-800/30 to-slate-900/30 border border-slate-700/50 rounded-xl p-6 backdrop-blur">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-bold text-lg mb-3 text-yellow-400">📊 Density Levels</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-green-400">🟢 Easy:</span><span className="text-slate-400">0-3 people</span></div>
                <div className="flex justify-between"><span className="text-yellow-400">🟡 Moderate:</span><span className="text-slate-400">4-5 people</span></div>
                <div className="flex justify-between"><span className="text-orange-400">🟠 Hard:</span><span className="text-slate-400">6-7 people</span></div>
                <div className="flex justify-between"><span className="text-red-400">🔴 Critical:</span><span className="text-slate-400">8+ people</span></div>
              </div>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-3 text-yellow-400">📍 Placement Tips</h3>
              <ul className="space-y-2 text-sm text-slate-400 list-disc list-inside">
                <li>Mount device pointing at queue entrance</li>
                <li>Ensure adequate ambient lighting</li>
                <li>Keep camera lens clean</li>
                <li>Updates every 3 seconds</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CrowdCamera;
