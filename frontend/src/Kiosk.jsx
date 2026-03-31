import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import * as faceapi from '@vladmandic/face-api';
import QRCode from 'react-qr-code';
import { batchTickets } from './api';
import {
  ShieldAlert, CheckCircle2, Clock, Zap, Mail, Phone, User, ArrowRight,
  Volume2, Star, MapPin, Timer, Hash
} from 'lucide-react';

// ─── Audio Engine ───────────────────────────────────────────────────────────
const speak = (text, rate = 0.88, pitch = 1.0) => {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = rate;
  u.pitch = pitch;
  u.volume = 1.0;

  // Try to pick a clear English voice
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find(v =>
    v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha'))
  ) || voices.find(v => v.lang.startsWith('en'));
  if (preferred) u.voice = preferred;

  window.speechSynthesis.speak(u);
};

// ─── Full-Screen Ticket Display ──────────────────────────────────────────────
const TicketDisplay = ({ ticket, cooldown, totalCooldown, onProceed }) => {
  const [pulse, setPulse] = useState(false);

  // Pulse the countdown every second
  useEffect(() => {
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 400);
    return () => clearTimeout(t);
  }, [cooldown]);

  const qrValue = JSON.stringify({
    ticket: ticket.number,
    counter: ticket.assigned_counter,
    wait: ticket.waiting,
  });

  const waitMins = ticket.waiting > 0 ? ticket.waiting * 5 : 5;
  const progress = ((totalCooldown - cooldown) / totalCooldown) * 100;

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-slate-950 via-slate-900 to-black flex flex-col items-center justify-center overflow-hidden">

      {/* ── Ambient glow rings ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-green-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-yellow-500/3 rounded-full blur-3xl" />
      </div>

      {/* ── Header Banner ── */}
      <div className="relative w-full max-w-3xl px-4 mb-6 text-center animate-fade-in-down">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="w-3 h-3 bg-green-400 rounded-full animate-ping" />
          <span className="text-green-400 font-black tracking-[0.3em] text-sm uppercase">Ticket Issued</span>
          <div className="w-3 h-3 bg-green-400 rounded-full animate-ping" />
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">
          ✅ Your Ticket is{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">Ready!</span>
        </h1>
      </div>

      {/* ── Main Ticket Card ── */}
      <div className="relative w-full max-w-2xl mx-4 animate-scale-in">

        {/* Outer glow */}
        <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 opacity-40 blur-2xl animate-pulse" />

        {/* Card */}
        <div className="relative bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-yellow-300">

          {/* Top stripe */}
          <div className="h-3 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-400" />

          <div className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row gap-6 items-center">

              {/* ── Left: Numbers ── */}
              <div className="flex-1 space-y-5">
                {/* Ticket Number */}
                <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-5 text-center shadow-xl border border-slate-700">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Hash size={14} className="text-slate-400" />
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Ticket Number</span>
                  </div>
                  <div className="text-7xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400 leading-none">
                    {ticket.number}
                  </div>
                </div>

                {/* Counter & Wait row */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Counter */}
                  <div className="bg-gradient-to-br from-red-600 to-red-700 rounded-2xl p-4 text-center shadow-lg text-white border-2 border-red-400">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <MapPin size={12} className="opacity-80" />
                      <span className="text-xs font-bold uppercase tracking-wider opacity-80">Counter</span>
                    </div>
                    <div className="text-5xl font-black drop-shadow-lg">{ticket.assigned_counter}</div>
                    <div className="text-xs opacity-70 mt-1 font-medium">Service Point</div>
                  </div>

                  {/* Wait time */}
                  <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-4 text-center shadow-lg text-white border-2 border-blue-400">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Timer size={12} className="opacity-80" />
                      <span className="text-xs font-bold uppercase tracking-wider opacity-80">Est. Wait</span>
                    </div>
                    <div className="text-5xl font-black drop-shadow-lg">{waitMins}</div>
                    <div className="text-xs opacity-70 mt-1 font-medium">minutes</div>
                  </div>
                </div>

                {/* People ahead */}
                <div className="bg-slate-100 rounded-2xl p-3 flex items-center justify-between border border-slate-200">
                  <div className="flex items-center gap-2 text-slate-600">
                    <div className="flex gap-1">
                      {Array.from({ length: Math.min(ticket.waiting, 5) }).map((_, i) => (
                        <div key={i} className="w-5 h-5 bg-slate-400 rounded-full border-2 border-white shadow" style={{ marginLeft: i ? '-6px' : 0 }} />
                      ))}
                    </div>
                    <span className="text-sm font-bold">
                      {ticket.waiting === 0 ? 'You are next!' : `${ticket.waiting} person${ticket.waiting > 1 ? 's' : ''} ahead`}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-green-600 bg-green-100 px-3 py-1 rounded-full">
                    {ticket.waiting === 0 ? '🟢 Ready Now' : '🟡 Waiting'}
                  </span>
                </div>
              </div>

              {/* ── Right: QR Code ── */}
              <div className="flex flex-col items-center gap-3">
                <div className="bg-white rounded-2xl p-4 shadow-xl border-4 border-slate-900">
                  <QRCode
                    value={qrValue}
                    size={160}
                    style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
                    viewBox="0 0 256 256"
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                  />
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Scan to Save</div>
                  <div className="text-xs text-slate-400 mt-1">Ticket details encoded</div>
                </div>
              </div>
            </div>

            {/* ── Proceed Button ── */}
            <button
              onClick={onProceed}
              className="w-full mt-6 px-6 py-4 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white font-black text-lg rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-95 shadow-xl flex items-center justify-center gap-3"
            >
              <MapPin size={22} />
              Proceed to Counter {ticket.assigned_counter}
              <ArrowRight size={22} />
            </button>
          </div>

          {/* Bottom stripe */}
          <div className="h-3 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500" />
        </div>
      </div>

      {/* ── Cooldown countdown ── */}
      <div className="relative w-full max-w-2xl mx-4 mt-5 animate-fade-in-up">
        <div className="bg-slate-900/80 backdrop-blur border border-slate-700/60 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-slate-400">
              <Clock size={16} className="text-yellow-400" />
              <span className="text-sm font-bold uppercase tracking-widest">System resets in</span>
            </div>
            <div className={`text-4xl font-black font-mono text-yellow-400 transition-transform duration-200 ${pulse ? 'scale-125' : 'scale-100'}`}>
              {cooldown}s
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-yellow-500 to-green-500 rounded-full transition-all duration-1000 ease-linear shadow-[0_0_12px_rgba(234,179,8,0.6)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 text-center mt-2 font-medium">
            Entry zone will re-activate automatically — please step aside
          </p>
        </div>
      </div>
    </div>
  );
};

// ─── Main Kiosk Component ────────────────────────────────────────────────────
const Kiosk = () => {
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [showPostScanForm, setShowPostScanForm] = useState(false);

  // Contact Details State
  const [contactDetails, setContactDetails] = useState({ name: '', phone: '', email: '' });
  const [formError, setFormError] = useState('');
  const [pendingDeltaCount, setPendingDeltaCount] = useState(0);

  // Delta Tracking State
  const [stableCount, setStableCount] = useState(0);
  const [liveCount, setLiveCount] = useState(0);
  const [activeTicket, setActiveTicket] = useState(null); // The ticket to show
  const [showTicket, setShowTicket] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const COOLDOWN_SECS = 20;

  const countHistoryRef = useRef([]);
  const stableCountRef = useRef(0);
  const processingRef = useRef(false);
  const cooldownRef = useRef(0);

  // ── Load face-api models ──
  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = 'https://raw.githubusercontent.com/vladmandic/face-api/master/model/';
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      setModelsLoaded(true);
    };
    loadModels();
  }, []);

  // ── Audio announcement for ticket ──
  const announceTicket = useCallback((ticket) => {
    const waitMins = ticket.waiting > 0 ? ticket.waiting * 5 : 5;
    const counterNum = String(ticket.assigned_counter).replace(/\D/g, '');
    const ticketSpelled = ticket.number.replace(/-/g, ' ');

    const text =
      `Attention please. Your ticket has been issued. ` +
      `Ticket number: ${ticketSpelled}. ` +
      `Please proceed to Counter ${counterNum}. ` +
      `Your estimated waiting time is ${waitMins} minutes. ` +
      `Thank you for your patience.`;

    // Small delay to let the UI settle first
    setTimeout(() => speak(text, 0.88, 1.05), 600);
  }, []);

  // ── Face detection loop ──
  useEffect(() => {
    if (!modelsLoaded || !isActive) return;

    const analyzeFrame = async () => {
      if (
        webcamRef.current &&
        webcamRef.current.video.readyState === 4 &&
        !processingRef.current &&
        cooldownRef.current <= 0
      ) {
        const video = webcamRef.current.video;
        const detections = await faceapi.detectAllFaces(
          video,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
        );

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        let validFaces = 0;
        detections.forEach(det => {
          const { x, y, width, height } = det.box;
          const cx = x + width / 2;
          const cy = y + height / 2;
          if (cx > vw * 0.2 && cx < vw * 0.8 && cy > vh * 0.1 && cy < vh * 0.9) validFaces++;
        });

        const history = countHistoryRef.current;
        history.push(validFaces);
        if (history.length > 5) history.shift();
        setLiveCount(validFaces);

        if (history.length >= 3 && !processingRef.current) {
          const freq = {};
          let maxF = 0, mode = history[0];
          history.forEach(v => {
            freq[v] = (freq[v] || 0) + 1;
            if (freq[v] > maxF) { maxF = freq[v]; mode = v; }
          });

          if (mode !== stableCountRef.current && maxF >= 3) {
            processDelta(mode);
          }
        }
      }
    };

    const interval = setInterval(analyzeFrame, 500);
    return () => clearInterval(interval);
  }, [modelsLoaded, isActive]);

  const processDelta = (currentCount) => {
    if (processingRef.current) return;
    const delta = currentCount - stableCountRef.current;

    if (delta > 0) {
      processingRef.current = true;
      setPendingDeltaCount(delta);
      setShowPostScanForm(true);
      speak('Person detected. Please provide your contact details, or press Skip to receive a ticket immediately.', 0.9);
    } else {
      stableCountRef.current = currentCount;
      setStableCount(currentCount);
    }
  };

  const generateTicketsWithDetails = async (count) => {
    try {
      const imageSrc = webcamRef.current?.getScreenshot() || '';
      const response = await batchTickets(count, {
        name: contactDetails.name || 'Guest',
        phone_number: contactDetails.phone,
        email: contactDetails.email,
        face_data: imageSrc,
      });

      const newTickets = response.data.tickets;
      const firstTicket = newTickets[0];

      stableCountRef.current = pendingDeltaCount;
      setStableCount(pendingDeltaCount);

      // Show ticket display
      setActiveTicket(firstTicket);
      setShowTicket(true);

      // Announce via audio
      announceTicket(firstTicket);

      // Start cooldown
      let timeLeft = COOLDOWN_SECS;
      setCooldown(timeLeft);
      cooldownRef.current = timeLeft;

      const timer = setInterval(() => {
        timeLeft--;
        setCooldown(timeLeft);
        cooldownRef.current = timeLeft;

        if (timeLeft <= 0) {
          clearInterval(timer);
          setShowTicket(false);
          setActiveTicket(null);
          processingRef.current = false;
          stableCountRef.current = 0;
          setStableCount(0);
          countHistoryRef.current = [];
          setTimeout(() => navigate('/'), 1000);
        }
      }, 1000);
    } catch (err) {
      console.error('Failed to generate batch:', err);
      processingRef.current = false;
    }
  };

  const handleActivate = () => {
    setIsActive(true);
    // Unlock browser audio immediately on user gesture
    if ('speechSynthesis' in window) {
      const unlock = new SpeechSynthesisUtterance('System activated.');
      unlock.volume = 0.01;
      window.speechSynthesis.speak(unlock);
    }
  };

  const handlePostScanSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    await generateTicketsWithDetails(pendingDeltaCount);
    setShowPostScanForm(false);
    setContactDetails({ name: '', phone: '', email: '' });
  };

  const handleSkipForm = async () => {
    setShowPostScanForm(false);
    await generateTicketsWithDetails(pendingDeltaCount);
    setContactDetails({ name: '', phone: '', email: '' });
  };

  const handleProceedToCounter = (ticket) => {
    const counterId = String(ticket.assigned_counter).replace(/\D/g, '');
    navigate(`/counter/${counterId}`);
  };

  // ── Activation Landing Screen ──
  if (!isActive) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-black flex flex-col items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        </div>

        <div className="relative z-10 text-center max-w-2xl">
          <div className="mb-12 relative inline-block">
            <div className="absolute inset-0 bg-red-500/20 rounded-full blur-3xl animate-pulse" />
            <div className="relative w-28 h-28 bg-gradient-to-br from-red-500/40 to-purple-500/40 rounded-full flex items-center justify-center border-4 border-red-500/30 backdrop-blur mx-auto">
              <ShieldAlert size={70} className="text-red-400 animate-pulse" />
            </div>
          </div>

          <h1 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tight">
            Autonomous{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-purple-400">
              Ticket Node
            </span>
          </h1>

          <p className="text-slate-300 text-lg font-medium mb-4">AI-Powered Entry Zone Scanner</p>

          <div className="bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8 mb-12">
            <p className="text-slate-300 leading-relaxed mb-4">
              🎯 Continuously scans the physical entry zone using advanced face detection algorithms.
            </p>
            <p className="text-slate-300 leading-relaxed">
              🎟️ Automatically issues tickets with QR code, counter assignment, and voice announcement.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-12">
            {[
              { icon: '⚡', color: 'text-red-400', title: 'Real-Time Detection', sub: 'Instant face scanning' },
              { icon: '🎟️', color: 'text-yellow-400', title: 'QR Ticket', sub: 'Scan & save instantly' },
              { icon: '🔊', color: 'text-purple-400', title: 'Voice Announcement', sub: 'Full audio guidance' },
            ].map(f => (
              <div key={f.title} className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-4">
                <div className={`text-2xl font-black mb-2 ${f.color}`}>{f.icon}</div>
                <div className="text-sm font-bold text-slate-300">{f.title}</div>
                <div className="text-xs text-slate-500 mt-1">{f.sub}</div>
              </div>
            ))}
          </div>

          <button
            onClick={handleActivate}
            className="w-full px-12 py-6 bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-500 hover:to-purple-500 text-white font-black text-2xl rounded-2xl tracking-widest transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-[0_20px_40px_rgba(239,68,68,0.4)]"
          >
            🔴 ACTIVATE ZONE SCANNER
          </button>
          <p className="text-slate-500 text-sm mt-6">✓ Requires webcam access • ✓ Voice announcements enabled</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex flex-col font-sans overflow-hidden relative">

      {/* ── Full-Screen Ticket Display (after scan) ── */}
      {showTicket && activeTicket && (
        <TicketDisplay
          ticket={activeTicket}
          cooldown={cooldown}
          totalCooldown={COOLDOWN_SECS}
          onProceed={() => handleProceedToCounter(activeTicket)}
        />
      )}

      {/* ── Top Status Bar ── */}
      <div className="relative z-10 h-20 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-red-500/30 flex items-center px-8 gap-8 shadow-[0_10px_30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${cooldown > 0 ? 'bg-yellow-500 animate-pulse' : 'bg-green-500 animate-pulse'}`} />
          <span className={`font-bold tracking-widest text-sm uppercase ${cooldown > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
            {cooldown > 0 ? '⏸ STANDBY' : '● ACTIVE SCANNING'}
          </span>
        </div>
        <div className="flex-1" />
        <div className="text-right">
          <div className="text-xs text-slate-500 uppercase tracking-widest font-bold">Live count</div>
          <div className="text-2xl font-black text-white">{liveCount} <span className="text-red-400 text-lg">👤</span></div>
        </div>
      </div>

      {/* ── Camera / Scanner Area ── */}
      <div className="flex-1 relative flex items-center justify-center border border-red-500/20 overflow-hidden bg-black">

        {/* Contact Form Modal */}
        {showPostScanForm && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-lg z-40 flex items-center justify-center p-4">
            <div className="bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-yellow-500/50 rounded-3xl shadow-2xl max-w-md w-full p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                  <CheckCircle2 size={24} className="text-green-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white">Face Detected! ✓</h2>
                  <p className="text-slate-400 text-xs">Optional: provide contact for notifications</p>
                </div>
              </div>

              <form onSubmit={handlePostScanSubmit} className="space-y-4">
                {[
                  { key: 'name', label: 'Full Name', placeholder: 'John Doe', type: 'text', icon: <User size={16} className="text-yellow-400" />, optional: true },
                  { key: 'phone', label: 'Phone Number', placeholder: '+1 (555) 123-4567', type: 'tel', icon: <Phone size={16} className="text-green-400" />, optional: true },
                  { key: 'email', label: 'Email Address', placeholder: 'john@example.com', type: 'email', icon: <Mail size={16} className="text-blue-400" />, optional: true },
                ].map(f => (
                  <div key={f.key}>
                    <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                      {f.icon} {f.label} {f.optional && <span className="text-slate-500 font-normal">(optional)</span>}
                    </label>
                    <input
                      type={f.type}
                      placeholder={f.placeholder}
                      value={contactDetails[f.key]}
                      onChange={e => setContactDetails({ ...contactDetails, [f.key]: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-yellow-500 transition-all"
                    />
                  </div>
                ))}

                {formError && (
                  <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm font-medium">
                    ⚠️ {formError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-black font-black text-lg rounded-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3 mt-4"
                >
                  <CheckCircle2 size={22} />
                  Issue Ticket + Send Notifications
                </button>

                <button
                  type="button"
                  onClick={handleSkipForm}
                  className="w-full px-6 py-3 bg-slate-700/50 hover:bg-slate-600/60 border border-slate-600 hover:border-slate-400 text-slate-300 hover:text-white font-bold text-sm rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <ArrowRight size={18} />
                  Skip &amp; Get Ticket (No Notifications)
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Webcam */}
        {modelsLoaded ? (
          <>
            <Webcam
              ref={webcamRef}
              audio={false}
              videoConstraints={{ facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }}
              screenshotFormat="image/jpeg"
              onUserMediaError={() => alert('Camera access denied. Please allow camera permissions and refresh.')}
              className={`w-full h-full object-cover transition-all duration-1000 ${cooldown > 0 ? 'blur-3xl grayscale opacity-20' : 'opacity-75'}`}
            />
            <div className={`absolute inset-0 pointer-events-none border-4 transition-all duration-500 ${cooldown > 0 ? 'border-yellow-500/30' : 'border-green-500/30'}`} />
            {!cooldown && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="absolute inset-1/4 border-2 border-dashed border-green-500/50 rounded-2xl animate-pulse" />
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur z-20">
            <Clock className="w-16 h-16 text-red-400 animate-spin mb-4" />
            <p className="text-xl font-bold text-slate-300">Loading AI Face Detection Models...</p>
            <p className="text-sm text-slate-500 mt-2">This may take a moment on first load</p>
          </div>
        )}

        {/* Face count indicator */}
        <div className="absolute top-8 left-8 z-20 bg-black/80 backdrop-blur border border-green-500/50 rounded-2xl px-6 py-4 flex items-center gap-4">
          <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse" />
          <div>
            <div className="text-xs text-green-400 uppercase font-bold">Detected Faces</div>
            <div className="text-3xl font-black text-white">{liveCount}</div>
          </div>
        </div>

        {/* Cooldown overlay when not showing ticket */}
        {cooldown > 0 && !showTicket && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-gradient-to-b from-black/70 to-black/90">
            <div className="bg-black/80 backdrop-blur-xl p-12 rounded-3xl border-2 border-yellow-500/30 text-center max-w-2xl shadow-2xl">
              <Clock className="w-24 h-24 text-yellow-400 mx-auto animate-spin opacity-80 mb-6" />
              <h2 className="text-5xl font-black text-white mb-4 uppercase tracking-tighter">Scanner Standby</h2>
              <p className="text-yellow-300 text-lg mb-8">🛡️ Anti-fraud security timeout. Please clear the entry zone.</p>
              <div className="text-8xl font-black text-yellow-400 font-mono">{cooldown}</div>
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom Info Bar ── */}
      <div className="relative z-10 h-20 bg-gradient-to-r from-slate-950 to-black border-t border-slate-800 flex items-center px-8 gap-8">
        <div className="flex items-center gap-3 text-slate-500 font-mono">
          <Zap size={20} className="text-yellow-500" />
          <span className="tracking-widest uppercase text-sm">AI System</span>
        </div>
        <div className="flex-1 text-sm font-bold text-slate-400 tracking-wide">
          {modelsLoaded ? '✓ Models Ready • Delta Tracking Active • QR + Voice Enabled' : '⟳ Loading AI Models...'}
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500 uppercase tracking-widest font-bold">Stable baseline</div>
          <div className="text-2xl font-black text-slate-300">{stableCount} <span className="text-xs">people</span></div>
        </div>
      </div>
    </div>
  );
};

export default Kiosk;
