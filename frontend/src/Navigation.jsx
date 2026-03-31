import { Link, useLocation } from 'react-router-dom';
import { Home, Smartphone, Users, Monitor, Camera, BarChart3, Menu, X } from 'lucide-react';
import { useState } from 'react';

const Navigation = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/kiosk', label: 'Ticket Counter', icon: Smartphone },
    { path: '/counter/1', label: 'Counter', icon: Users },
    { path: '/display', label: 'Display', icon: Monitor },
    { path: '/crowd-camera', label: 'Camera', icon: Camera },
    { path: '/admin-dashboard', label: 'Analytics', icon: BarChart3 },
  ];

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden md:flex bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-yellow-500/20 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between px-6 py-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-300 hover:to-yellow-500 transition-all">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center font-bold text-slate-900">Q</div>
            QueueFlow
          </Link>

          {/* Desktop Menu */}
          <div className="flex items-center gap-1">
            {navItems.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                  isActive(path)
                    ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-slate-900 shadow-lg shadow-yellow-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Icon size={18} />
                <span className="hidden lg:inline">{label}</span>
              </Link>
            ))}
          </div>

          {/* Status Indicator */}
          <div className="flex items-center gap-2 text-sm text-green-400">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span>Live</span>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <nav className="md:hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-yellow-500/20 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2 text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600">
            <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center font-bold text-slate-900">Q</div>
            QueueFlow
          </Link>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-lg transition-all"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="bg-slate-800/95 backdrop-blur border-t border-yellow-500/20 animated-fadeIn">
            <div className="flex flex-col">
              {navItems.map(({ path, label, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 border-l-4 font-medium transition-all ${
                    isActive(path)
                      ? 'bg-slate-700/50 border-yellow-500 text-yellow-400'
                      : 'border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon size={20} />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>
    </>
  );
};

export default Navigation;
