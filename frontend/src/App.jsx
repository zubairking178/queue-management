import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navigation from './Navigation';
import Kiosk from './Kiosk';
import Display from './Display';
import Counter from './Counter';
import CrowdCamera from './CrowdCamera';
import AdminDashboard from './AdminDashboard';
import { Smartphone, Users, Monitor, Camera, BarChart3, Zap, Shield, TrendingUp } from 'lucide-react';

function App() {
  const features = [
    {
      icon: Smartphone,
      title: 'Smart Kiosk',
      description: 'AI-powered ticket generation with face detection',
      color: 'from-blue-500 to-blue-600',
      action: '/kiosk'
    },
    {
      icon: Users,
      title: 'Staff Counter',
      description: 'Manage queue and serve customers efficiently',
      color: 'from-purple-500 to-purple-600',
      action: '/counter/1'
    },
    {
      icon: Monitor,
      title: 'Display Screen',
      description: 'Real-time display for waiting customers',
      color: 'from-cyan-500 to-cyan-600',
      action: '/display'
    },
    {
      icon: Camera,
      title: 'Crowd Camera',
      description: 'Monitor crowd density and analytics',
      color: 'from-green-500 to-green-600',
      action: '/crowd-camera'
    },
    {
      icon: BarChart3,
      title: 'Analytics',
      description: 'View detailed dashboard and insights',
      color: 'from-orange-500 to-orange-600',
      action: '/admin-dashboard'
    },
  ];

  return (
    <Router>
      <Navigation />
      <Routes>
        <Route path="/" element={
          <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden">
            {/* Hero Section */}
            <div className="relative px-4 sm:px-6 lg:px-8 pt-20 pb-12 overflow-hidden">
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl"></div>
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl"></div>
              </div>

              <div className="relative max-w-6xl mx-auto text-center">
                <div className="inline-block mb-6 px-4 py-2 bg-yellow-500/10 border border-yellow-500/30 rounded-full">
                  <span className="text-yellow-400 font-medium text-sm">🚀 Next Generation Queue Management</span>
                </div>

                <h1 className="text-5xl md:text-6xl font-black mb-6 tracking-tight">
                  <span className="text-white">Queue Management </span>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600">Reimagined</span>
                </h1>

                <p className="text-xl md:text-2xl text-slate-300 mb-8 max-w-3xl mx-auto">
                  AI-powered autonomous ticketing with intelligent load balancing. Transform your customer experience with real-time crowd analytics and predictive routing.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
                  <a
                    href="/kiosk"
                    className="px-8 py-4 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-slate-900 font-bold rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg shadow-yellow-500/30"
                  >
                    Launch Kiosk
                  </a>
                  <a
                    href="/admin-dashboard"
                    className="px-8 py-4 bg-slate-700/50 hover:bg-slate-700 border border-slate-600 text-white font-bold rounded-xl transition-all duration-300"
                  >
                    View Analytics
                  </a>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto mb-12">
                  <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
                    <div className="text-3xl font-bold text-yellow-400">99%</div>
                    <div className="text-sm text-slate-400">Accuracy</div>
                  </div>
                  <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
                    <div className="text-3xl font-bold text-blue-400">2s</div>
                    <div className="text-sm text-slate-400">Response</div>
                  </div>
                  <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
                    <div className="text-3xl font-bold text-green-400">24/7</div>
                    <div className="text-sm text-slate-400">Uptime</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Features Grid */}
            <div className="px-4 sm:px-6 lg:px-8 py-20">
              <div className="max-w-6xl mx-auto">
                <h2 className="text-4xl font-black text-center mb-16">
                  <span className="text-white">Powerful </span>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600">Features</span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                  {features.map((feature, i) => {
                    const Icon = feature.icon;
                    return (
                      <a
                        key={i}
                        href={feature.action}
                        className="group relative bg-gradient-to-b from-slate-800/50 to-slate-900/50 border border-slate-700/50 hover:border-yellow-500/50 rounded-2xl p-6 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-xl hover:shadow-yellow-500/10"
                      >
                        <div className={`w-14 h-14 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                          <Icon size={28} className="text-white" />
                        </div>
                        <h3 className="text-lg font-bold mb-2 group-hover:text-yellow-400 transition-colors">{feature.title}</h3>
                        <p className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">{feature.description}</p>
                        <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/0 to-yellow-500/0 group-hover:from-yellow-500/5 group-hover:to-yellow-500/5 rounded-2xl transition-all"></div>
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Features Highlight */}
            <div className="px-4 sm:px-6 lg:px-8 py-20 border-t border-slate-700/30">
              <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <Zap className="w-8 h-8 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Lightning Fast</h3>
                      <p className="text-slate-400">Instant ticket generation with AI face detection</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <Shield className="w-8 h-8 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Secure & Reliable</h3>
                      <p className="text-slate-400">Enterprise-grade security with 99.9% uptime</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <TrendingUp className="w-8 h-8 text-green-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Intelligent Analytics</h3>
                      <p className="text-slate-400">Real-time crowd density tracking and insights</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-700/30">
              <div className="max-w-6xl mx-auto text-center text-slate-400">
                <p>© 2026 QueueFlow. AI-Powered Queue Management System.</p>
              </div>
            </div>
          </div>
        } />
        <Route path="/kiosk" element={<Kiosk />} />
        <Route path="/display" element={<Display />} />
        <Route path="/counter/:id" element={<Counter />} />
        <Route path="/crowd-camera" element={<CrowdCamera />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
