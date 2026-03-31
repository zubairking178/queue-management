import React, { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import * as faceapi from '@vladmandic/face-api';
import { batchTickets } from './api';
import { Camera, ShieldAlert, Users, Ticket as TicketIcon, CheckCircle2, Clock, Zap, Mail, Phone, User, ArrowRight } from 'lucide-react';

const Kiosk = () => {
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [showPostScanForm, setShowPostScanForm] = useState(false);
  
  // Contact Details State
  const [contactDetails, setContactDetails] = useState({
    name: '',
    phone: '',
    email: ''
  });
  const [formError, setFormError] = useState('');
  const [pendingDeltaCount, setPendingDeltaCount] = useState(0);
  
  // Delta Tracking State
  const [stableCount, setStableCount] = useState(0);
  const [liveCount, setLiveCount] = useState(0); 
  const [generatedBatch, setGeneratedBatch] = useState([]); 
  const [showFlash, setShowFlash] = useState(false);
  const [cooldown, setCooldown] = useState(0); // Cooldown countdown timer
  
  const countHistoryRef = useRef([]); 
  const stableCountRef = useRef(0);
  const processingRef = useRef(false);
  const cooldownRef = useRef(0); // Reference for the interval hook to check state accurately
  const faceImageRef = useRef(null);

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = 'https://raw.githubusercontent.com/vladmandic/face-api/master/model/';
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      setModelsLoaded(true);
    };
    loadModels();
  }, []);

  const announceTickets = (tickets) => {
    if (!('speechSynthesis' in window)) return;
    
    // Clear any existing speech
    window.speechSynthesis.cancel();
    
    // Build detailed announcement with ticket numbers and counter assignments
    const announcements = tickets.map(t => {
      const ticketNum = t.number.replace('-', ' ');
      return `Ticket ${ticketNum}. Proceed to Counter ${t.assigned_counter}.`;
    });
    
    const fullText = `Attention. ${announcements.join(' ')} Thank you.`;
    
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.rate = 0.85;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    window.speechSynthesis.speak(utterance);
  };

  const processDelta = async (currentDetectedCount) => {
    if (processingRef.current) return;
    const delta = currentDetectedCount - stableCountRef.current;
    
    // Only process if there is an INCREASE in people (positive delta)
    if (delta > 0) {
      processingRef.current = true;
      
      // Store the delta count and show contact form
      setPendingDeltaCount(delta);
      setShowPostScanForm(true);
      
      // Play alert sound
      if ('speechSynthesis' in window) {
        const alert = new SpeechSynthesisUtterance('Person detected. Please provide contact information.');
        alert.rate = 0.9;
        window.speechSynthesis.speak(alert);
      }
    } else {
      // People left the zone, update stable baseline without generating tickets
      stableCountRef.current = currentDetectedCount;
      setStableCount(currentDetectedCount);
    }
  };

  useEffect(() => {
    if (!modelsLoaded || !isActive) return;

    const analyzeFrame = async () => {
      if (webcamRef.current && webcamRef.current.video.readyState === 4 && !processingRef.current && cooldownRef.current <= 0) {
        const video = webcamRef.current.video;
        const detections = await faceapi.detectAllFaces(
          video, 
          new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
        );
        
        // Entry-Zone Logic: Only count faces that are within the middle 60% of the screen.
        const videoWidth = video.videoWidth;
        const videoHeight = video.videoHeight;
        
        let validFaces = 0;
        detections.forEach(det => {
          const { x, y, width, height } = det.box;
          const centerX = x + (width / 2);
          const centerY = y + (height / 2);
          
          // Zone: X between 20% and 80%, Y between 10% and 90%
          if (
            centerX > (videoWidth * 0.2) && centerX < (videoWidth * 0.8) &&
            centerY > (videoHeight * 0.1) && centerY < (videoHeight * 0.9)
          ) {
            validFaces++;
          }
        });

        // Temporal Stabilization using Statistical Mode (Most Frequent over 6 scans ~ 3 seconds)
        // This makes it INCREDIBLY tolerant to dropped frames completely fixing the 'never triggering' bug.
        const history = countHistoryRef.current;
        history.push(validFaces);
        if (history.length > 5) history.shift();

        setLiveCount(validFaces);

        if (history.length >= 3 && !processingRef.current) {
            // Find the most frequent face count in the recent history
            const frequency = {};
            let maxFreq = 0;
            let currentMode = history[0];
            
            history.forEach(val => {
               frequency[val] = (frequency[val] || 0) + 1;
               if (frequency[val] > maxFreq) {
                   maxFreq = frequency[val];
                   currentMode = val;
               }
            });

            // If the confirmed stable mode is different from our recorded baseline, process delta
            if (currentMode !== stableCountRef.current && maxFreq >= 3) {
                processDelta(currentMode);
            }
        }
      }
    };

    const interval = setInterval(analyzeFrame, 500); // Fast lightweight detection loop
    return () => clearInterval(interval);
  }, [modelsLoaded, isActive]);

  const handleActivate = () => {
    setIsActive(true);
    // Play silent utterance immediately on click to permanently unlock the browser's Audio engine
    if ('speechSynthesis' in window) {
      const unlock = new SpeechSynthesisUtterance('System Initialized.');
      unlock.volume = 0;
      window.speechSynthesis.speak(unlock);
    }
  };

  const handlePostScanSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    
    // Generate tickets — contact details are optional (used only for notifications)
    await generateTicketsWithDetails(pendingDeltaCount);
    setShowPostScanForm(false);
    setContactDetails({ name: '', phone: '', email: '' });
  };

  const handleSkipForm = async () => {
    setFormError('');
    setShowPostScanForm(false);
    // Generate ticket anonymously without contact details
    await generateTicketsWithDetails(pendingDeltaCount);
    setContactDetails({ name: '', phone: '', email: '' });
  };

  const generateTicketsWithDetails = async (count) => {
    try {
      // Capture face image from webcam
      const imageSrc = webcamRef.current?.getScreenshot() || '';
      
      const response = await batchTickets(count, {
        name: contactDetails.name || 'Guest',
        phone_number: contactDetails.phone,
        email: contactDetails.email,
        face_data: imageSrc
      });
      const newTickets = response.data.tickets;
      
      stableCountRef.current = pendingDeltaCount;
      setStableCount(pendingDeltaCount);
      setGeneratedBatch(newTickets);
      setShowFlash(true);
      
      // Announce
      announceTickets(newTickets);
      
      // Start 20-second security cooldown
      let timeLeft = 20;
      setCooldown(timeLeft);
      cooldownRef.current = timeLeft;
      
      const timer = setInterval(() => {
        timeLeft--;
        setCooldown(timeLeft);
        cooldownRef.current = timeLeft;
        if (timeLeft <= 0) {
          clearInterval(timer);
          setShowFlash(false);
          setGeneratedBatch([]);
          processingRef.current = false;
          stableCountRef.current = 0;
          setStableCount(0);
          countHistoryRef.current = [];
          
          // Navigate back to home page
          setTimeout(() => {
            navigate('/');
          }, 1000);
        }
      }, 1000);
    } catch (err) {
      console.error("Failed to generate batch", err);
      processingRef.current = false;
    }
  };

  if (!isActive) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-black flex flex-col items-center justify-center p-8 relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
        </div>

        <div className="relative z-10 text-center max-w-2xl">
          {/* Icon */}
          <div className="mb-12 relative">
            <div className="absolute inset-0 bg-red-500/20 rounded-full blur-3xl animate-pulse"></div>
            <div className="relative w-28 h-28 bg-gradient-to-br from-red-500/40 to-purple-500/40 rounded-full flex items-center justify-center border-4 border-red-500/30 backdrop-blur">
              <ShieldAlert size={80} className="text-red-400 animate-pulse" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tight">
            Autonomous <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-purple-400">Ticket Node</span>
          </h1>

          {/* Subtitle */}
          <p className="text-slate-300 text-lg md:text-xl font-medium mb-4 leading-relaxed">
            AI-Powered Entry Zone Scanner
          </p>

          {/* Description */}
          <div className="bg-gradient-to-r from-slate-800/50 to-slate-900/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8 mb-12">
            <p className="text-slate-300 leading-relaxed mb-4">
              🎯 This terminal continuously scans the physical entry zone using advanced face detection algorithms.
            </p>
            <p className="text-slate-300 leading-relaxed">
              🚀 It will automatically dispense load-balanced sequential tickets as groups enter the queue zone.
            </p>
          </div>

          {/* Features List */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-4 hover:border-red-500/30 transition-all">
              <div className="text-2xl font-black text-red-400 mb-2">⚡</div>
              <div className="text-sm font-bold text-slate-300">Real-Time Detection</div>
              <div className="text-xs text-slate-500 mt-1">Instant face scanning</div>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-4 hover:border-purple-500/30 transition-all">
              <div className="text-2xl font-black text-purple-400 mb-2">🔄</div>
              <div className="text-sm font-bold text-slate-300">Auto Ticketing</div>
              <div className="text-xs text-slate-500 mt-1">Zero manual input</div>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-4 hover:border-cyan-500/30 transition-all">
              <div className="text-2xl font-black text-cyan-400 mb-2">📊</div>
              <div className="text-sm font-bold text-slate-300">Smart Load Balancing</div>
              <div className="text-xs text-slate-500 mt-1">Optimized routing</div>
            </div>
          </div>

          {/* Activation Button */}
          <button 
            onClick={handleActivate}
            className="w-full px-12 py-6 bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-500 hover:to-purple-500 text-white font-black text-2xl rounded-2xl tracking-widest transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-[0_20px_40px_rgba(239,68,68,0.4)] hover:shadow-[0_25px_50px_rgba(239,68,68,0.6)] mb-6"
          >
            🔴 ACTIVATE ZONE SCANNER
          </button>

          {/* Info Footer */}
          <div className="text-slate-500 text-sm font-medium">
            <p>✓ Requires webcam access • ✓ Contact form appears after face detection</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex flex-col font-sans overflow-hidden relative">
      {/* FLASH SCREEN: Takes over UI when new tickets are mathematically generated */}
      <div className={`absolute inset-0 z-50 bg-gradient-to-b from-slate-900/98 to-black/98 backdrop-blur-3xl flex flex-col items-center justify-center transition-all duration-700 ${showFlash ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none translate-y-full'}`}>
         {showFlash && (
            <div className="w-full max-w-6xl p-8 animate-zoom-in">
               <div className="text-center mb-16">
                 <div className="relative inline-block mb-10">
                    <div className="absolute inset-0 rounded-full border-4 border-white/20 scale-150 animate-ping opacity-20"></div>
                    <div className="absolute inset-0 rounded-full bg-gradient-to-r from-green-500/20 to-emerald-500/20 animate-pulse"></div>
                    <CheckCircle2 size={120} className="text-green-400 drop-shadow-[0_0_50px_rgba(34,197,94,0.6)] relative z-10" />
                 </div>
                 <h1 className="text-6xl md:text-7xl font-black text-white tracking-tight mb-4 drop-shadow-lg">✓ TICKETS DISPENSED</h1>
                 <p className="text-xl md:text-2xl text-green-300 font-bold tracking-wide">Multiple guests have received their tickets!</p>
               </div>
               
               {/* Notifications Sent Banner */}
               <div className="w-full bg-gradient-to-r from-emerald-600 to-green-700 text-white p-6 md:p-8 rounded-2xl shadow-lg border-4 border-emerald-400 mb-8 animate-slide-in-top">
                 <div className="flex items-center justify-center gap-8 flex-wrap">
                   <div className="flex items-center gap-2">
                     <div className="bg-white/20 rounded-full p-2 backdrop-blur">
                       <CheckCircle2 size={28} className="text-white" />
                     </div>
                     <div>
                       <div className="font-bold text-lg">Notifications Sent</div>
                       <div className="text-sm opacity-90">SMS & Email confirmations dispatched</div>
                     </div>
                   </div>
                 </div>
               </div>
               
               <div className="w-full flex items-center justify-center py-8">
                 {/* Premium Compact Ticket - Beautiful & Small */}
                 {generatedBatch.map((ticket, idx) => (
                    <div key={ticket.id} className="relative w-full max-w-xl">
                      {/* Outer glow effect */}
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 opacity-30 blur-2xl"></div>
                      
                      {/* Main Ticket Card */}
                      <div className="relative bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-yellow-300 transform hover:scale-105 transition-all duration-500 animate-slide-in-bottom">
                        {/* Background Pattern */}
                        <div className="absolute inset-0 opacity-3 pointer-events-none">
                          <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500 rounded-full blur-3xl"></div>
                          <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-500 rounded-full blur-3xl"></div>
                        </div>

                        {/* Content */}
                        <div className="relative p-8 space-y-4">
                          {/* Top Section - Ticket Number & Counter */}
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Ticket #</div>
                              <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-600">
                                {ticket.number}
                              </div>
                            </div>
                            
                            {/* Counter Badge */}
                            <div className="bg-gradient-to-br from-red-600 to-red-700 text-white rounded-2xl p-4 shadow-lg min-w-fit text-center border-3 border-yellow-300">
                              <div className="text-xs font-bold uppercase tracking-wider opacity-90">Counter</div>
                              <div className="text-4xl font-black drop-shadow-lg">{ticket.assigned_counter}</div>
                            </div>
                          </div>

                          {/* Middle Section - Security Code & Status */}
                          <div className="grid grid-cols-2 gap-4 pt-4 border-t-2 border-slate-200">
                            <div>
                              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Code</div>
                              <div className="flex gap-1 mb-2">
                                {[1, 2, 1, 3, 2].map((w, i) => (
                                  <div key={i} className="bg-gradient-to-b from-slate-800 to-slate-900 h-6 rounded" style={{ width: `${w * 3}px` }}></div>
                                ))}
                              </div>
                              <div className="text-xs font-mono text-slate-700 tracking-wider">
                                {String(ticket.id + 1000).padStart(4, '0')}
                              </div>
                            </div>
                            
                            <div>
                              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Wait</div>
                              <div className="text-3xl font-black text-blue-600">{ticket.waiting > 0 ? ticket.waiting * 5 : 5}</div>
                              <div className="text-xs text-slate-600">minutes</div>
                            </div>
                          </div>

                          {/* Notification Status */}
                          {(ticket.notifications_sent?.sms || ticket.notifications_sent?.email) && (
                            <div className="pt-4 border-t-2 border-slate-200 space-y-2">
                              {ticket.notifications_sent?.sms && (
                                <div className="flex items-center gap-2 bg-green-50 rounded-lg p-3 border-l-4 border-green-500">
                                  <Phone size={18} className="text-green-600 flex-shrink-0" />
                                  <div>
                                    <div className="text-xs font-bold text-green-700">✓ SMS Sent</div>
                                    <div className="text-xs text-green-600">to your phone</div>
                                  </div>
                                </div>
                              )}
                              
                              {ticket.notifications_sent?.email && (
                                <div className="flex items-center gap-2 bg-blue-50 rounded-lg p-3 border-l-4 border-blue-500">
                                  <Mail size={18} className="text-blue-600 flex-shrink-0" />
                                  <div>
                                    <div className="text-xs font-bold text-blue-700">✓ Email Sent</div>
                                    <div className="text-xs text-blue-600">to your inbox</div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Footer - Action */}
                          <div className="pt-4 border-t-2 border-slate-200 text-center">
                            <button 
                              onClick={() => {
                                // Extract numeric counter ID (e.g., "C1" -> "1", "C2" -> "2")
                                const counterId = ticket.assigned_counter.replace(/\D/g, '');
                                navigate(`/counter/${counterId}`);
                              }}
                              className="inline-flex items-center gap-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white px-6 py-2 rounded-full font-bold text-sm shadow-lg transition-all duration-200 transform hover:scale-105 active:scale-95 cursor-pointer"
                            >
                              <CheckCircle2 size={18} />
                              <span>Proceed to Counter {ticket.assigned_counter}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                 ))}
               </div>
               
               <div className="flex flex-col items-center gap-8 bg-slate-900/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8">
                  <div className="text-slate-400 font-mono tracking-[0.3em] text-sm uppercase font-bold">Cooldown Period - System Resetting</div>
                  <div className="flex items-center gap-8">
                    <div className="h-2 w-80 bg-slate-800 rounded-full overflow-hidden border border-slate-700 shadow-inner">
                      <div 
                        className="h-full bg-gradient-to-r from-green-500 to-emerald-600 transition-all duration-1000 ease-linear shadow-[0_0_20px_rgba(34,197,94,0.8)]" 
                        style={{ width: `${(cooldown / 20) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-6xl font-black text-green-400 font-mono min-w-[100px] text-right">{cooldown}s</span>
                  </div>
                  <p className="text-slate-400 text-sm mt-4">Entry zone will be re-enabled when countdown completes</p>
               </div>
            </div>
         )}
      </div>

      {/* Top Status Bar */}
      <div className="relative z-10 h-20 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-red-500/30 flex items-center px-8 gap-8 shadow-[0_10px_30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${cooldown > 0 ? 'bg-yellow-500 animate-pulse' : 'bg-green-500 animate-pulse'}`}></div>
          <span className={`font-bold tracking-widest text-sm uppercase ${cooldown > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
            {cooldown > 0 ? '⏸ STANDBY' : '● ACTIVE SCANNING'}
          </span>
        </div>
        <div className="flex-1"></div>
        <div className="text-right">
          <div className="text-xs text-slate-500 uppercase tracking-widest font-bold">Live count</div>
          <div className="text-2xl font-black text-white">{liveCount} <span className="text-red-400 text-lg">👤</span></div>
        </div>
      </div>

      {/* Primary Scanner UI */}
      <div className="flex-1 relative flex items-center justify-center border border-red-500/20 overflow-hidden bg-black">
        {/* Post-Scan Contact Form Modal */}
        {showPostScanForm && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-lg z-40 flex items-center justify-center p-4">
            <div className="bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-yellow-500/50 rounded-3xl shadow-2xl max-w-md w-full p-8 animate-scale-in">
              <h2 className="text-3xl font-black text-white mb-2">Face Detected! ✓</h2>
              <p className="text-slate-400 text-sm mb-8">Provide contact details to receive ticket notifications</p>
              
              <form onSubmit={handlePostScanSubmit} className="space-y-5">
                {/* Name Field */}
                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                    <User size={18} className="text-yellow-400" />
                    Full Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={contactDetails.name}
                    onChange={(e) => setContactDetails({...contactDetails, name: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-yellow-500 transition-all"
                  />
                </div>

                {/* Phone Field */}
                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                    <Phone size={18} className="text-green-400" />
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    value={contactDetails.phone}
                    onChange={(e) => setContactDetails({...contactDetails, phone: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-green-500 transition-all"
                  />
                </div>

                {/* Email Field */}
                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                    <Mail size={18} className="text-blue-400" />
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="john@example.com"
                    value={contactDetails.email}
                    onChange={(e) => setContactDetails({...contactDetails, email: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all"
                  />
                </div>

                {/* Error Message */}
                {formError && (
                  <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm font-medium">
                    ⚠️ {formError}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-black font-black text-lg rounded-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3 mt-6"
                >
                  <CheckCircle2 size={24} />
                  <span>Issue Ticket</span>
                </button>

                {/* Skip Button */}
                <button
                  type="button"
                  onClick={handleSkipForm}
                  className="w-full px-6 py-3 bg-slate-700/50 hover:bg-slate-600/60 border border-slate-600 hover:border-slate-500 text-slate-300 hover:text-white font-bold text-sm rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <ArrowRight size={18} />
                  <span>Skip & Get Ticket (No Notifications)</span>
                </button>

                <p className="text-center text-xs text-slate-500 mt-2">
                  Provide phone or email to receive SMS/Email ticket notifications
                </p>
              </form>
            </div>
          </div>
        )}

        {modelsLoaded ? (
          <>
            <Webcam
              ref={webcamRef}
              audio={false}
              videoConstraints={{
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 720 }
              }}
              screenshotFormat="image/jpeg"
              onUserMediaError={(err) => {
                console.error("Camera error:", err);
                alert("Camera access denied. Please allow camera permissions and refresh the page.");
              }}
              className={`w-full h-full object-cover transition-all duration-1000 ${cooldown > 0 ? 'blur-3xl grayscale scale-110 opacity-20' : 'opacity-75'}`}
            />
            
            {/* Camera Border Indicator */}
            <div className={`absolute inset-0 pointer-events-none border-4 transition-all duration-500 ${cooldown > 0 ? 'border-yellow-500/30' : 'border-green-500/30'}`}></div>
            
            {/* Face Detection Zone Visualization */}
            {!cooldown && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="absolute inset-1/4 border-2 border-dashed border-green-500/50 rounded-2xl animate-pulse"></div>
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur z-20">
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-red-500/20 rounded-full blur-3xl animate-pulse"></div>
              <Clock className="relative w-16 h-16 text-red-400 animate-spin" />
            </div>
            <p className="text-xl font-bold text-slate-300">Loading AI Face Detection Models...</p>
            <p className="text-sm text-slate-500 mt-2">This may take a moment on first load</p>
          </div>
        )}

        {/* Cooldown Lock Screen Overlay */}
        {cooldown > 0 && !showFlash && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 animate-fade-in bg-gradient-to-b from-black/70 to-black/90">
             <div className="bg-black/80 backdrop-blur-xl p-12 rounded-3xl border-2 border-yellow-500/30 text-center max-w-2xl shadow-2xl">
               <div className="relative mb-8">
                 <div className="absolute inset-0 bg-yellow-500/20 rounded-full blur-2xl animate-pulse"></div>
                 <Clock className="relative w-24 h-24 text-yellow-400 mx-auto animate-spin opacity-80" />
               </div>
               <h2 className="text-5xl font-black text-white mb-4 uppercase tracking-tighter">Scanner Standby</h2>
               <p className="text-yellow-300 text-lg opacity-90 mb-10 leading-relaxed font-medium">
                 🛡️ Anti-fraud security timeout in effect. Please clear the entry zone.
               </p>
               <div className="text-8xl font-black text-yellow-400 font-mono select-none drop-shadow-lg">{cooldown}</div>
               <p className="text-slate-500 text-sm mt-8">System will reactivate automatically</p>
             </div>
          </div>
        )}

        {/* Live Face Count Display */}
        <div className="absolute top-8 left-8 z-20 bg-black/80 backdrop-blur border border-green-500/50 rounded-2xl px-6 py-4 flex items-center gap-4">
          <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse"></div>
          <div>
            <div className="text-xs text-green-400 uppercase font-bold">Detected Faces</div>
            <div className="text-3xl font-black text-white">{liveCount}</div>
          </div>
        </div>
      </div>
      
      {/* Bottom System Info Bar */}
      <div className="relative z-10 h-24 bg-gradient-to-r from-slate-950 to-black border-t border-slate-800 flex items-center px-8 gap-8 shadow-[0_-10px_30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-3 text-slate-500 font-mono">
           <Zap size={20} className="text-yellow-500" />
           <span className="tracking-widest uppercase text-sm">AI System</span>
        </div>
        <div className="flex-1 text-base font-bold text-slate-400 tracking-wide">
           {modelsLoaded ? '✓ Models Loaded • Ready for Delta Detection' : '⟳ Loading AI Models...'}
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
