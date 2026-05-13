import { LayoutDashboard, Camera, Settings, LogOut, Bell, Search, Hexagon, User, Zap, Shield, Database, Clock, Scissors, Monitor } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { useSearch } from '../context/SearchContext';

const notifications = [
  { id: 1, type: 'system', title: 'Sistem Sinkron', msg: 'Semua modul visi beroperasi pada latensi 0.04ms.', time: 'Baru saja', icon: Zap, color: 'text-emerald-400' },
  { id: 2, type: 'security', title: 'Kalibrasi Selesai', msg: 'Biometrik wajah telah diverifikasi untuk Pilot 09.', time: '2 menit lalu', icon: Shield, color: 'text-indigo-400' },
  { id: 3, type: 'storage', title: 'Gudang Dioptimalkan', msg: 'Protokol redundansi membersihkan 4.2GB cache.', time: '1 jam lalu', icon: Database, color: 'text-purple-400' },
];

const navItems = [
  { icon: Camera, label: 'Hub Visi', path: '/' },
  { icon: Monitor, label: 'Rec Layar', path: '/recorder' },
  { icon: Scissors, label: 'Editor Media', path: '/editor' },
  { icon: LayoutDashboard, label: 'Analitik', path: '/dashboard' },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-screen w-20 lg:w-72 bg-[#050505] border-r border-white/5 z-50 hidden md:flex flex-col transition-all duration-500">
      <div className="p-8 flex items-center gap-4">
        <div className="relative group">
          <div className="absolute inset-0 bg-indigo-500 blur-lg opacity-0 group-hover:opacity-40 transition-opacity" />
          <div className="relative p-3 bg-white text-black rounded-2xl transform group-hover:rotate-[10deg] transition-transform duration-500">
            <Hexagon className="w-6 h-6 fill-current" />
          </div>
        </div>
        <div className="hidden lg:flex flex-col">
          <span className="font-black text-xl tracking-tighter text-white uppercase leading-none">Visi</span>
          <span className="text-[10px] font-bold text-indigo-500 tracking-[0.3em] uppercase">Unit Inti</span>
        </div>
      </div>

      <nav className="flex-1 px-4 lg:px-6 py-12 space-y-3">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-4 px-5 py-4 rounded-[20px] transition-all duration-300 group relative ${
                isActive 
                  ? 'bg-white text-black shadow-[0_12px_24px_-8px_rgba(255,255,255,0.2)]' 
                  : 'text-slate-500 hover:text-white hover:bg-white/5'
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? 'text-black' : 'group-hover:scale-110 transition-transform'}`} />
              <div className="hidden lg:flex flex-col items-start translate-y-[1px]">
                 <span className="font-bold text-xs uppercase tracking-widest">{item.label}</span>
                 {isActive && <span className="text-[8px] font-black tracking-[0.4em] text-black/40 uppercase mt-0.5">Sesi Aktif</span>}
              </div>
              
              {isActive && (
                <motion.div
                  layoutId="active-pill"
                  className="absolute right-3 w-1.5 h-1.5 bg-black rounded-full hidden lg:block"
                  transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 lg:p-8 mt-auto space-y-6">
        <div className="hidden lg:block p-6 rounded-[32px] bg-gradient-to-br from-indigo-600/20 to-purple-600/10 border border-white/5 relative overflow-hidden group">
           <div className="relative z-10">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">HUB PRO</p>
              <p className="text-white text-xs font-bold leading-relaxed">Buka Penyimpanan & Filter Sinematik HD.</p>
           </div>
           <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-white/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors" />
        </div>

        <button className="w-full flex items-center justify-center lg:justify-start gap-4 px-5 py-4 rounded-[20px] text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all group">
          <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="hidden lg:block font-bold text-xs uppercase tracking-widest">Hentikan</span>
        </button>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-20 bg-black/80 backdrop-blur-3xl border-t border-white/5 z-50 flex md:hidden items-center justify-around px-6 pb-2">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${isActive ? 'text-indigo-500' : 'text-slate-500 hover:text-white'}`}
          >
            <div className={`p-2 rounded-xl transition-all ${isActive ? 'bg-indigo-500/10' : ''}`}>
              <item.icon className="w-6 h-6" />
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">{item.label.split(' ')[0]}</span>
            {isActive && (
              <motion.div 
                layoutId="nav-dot"
                className="w-1 h-1 bg-indigo-500 rounded-full"
                transition={{ type: 'spring', stiffness: 400, damping: 40 }}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function TopBar() {
  const [showNotifications, setShowNotifications] = useState(false);
  const { searchQuery, setSearchQuery } = useSearch();

  return (
    <header className="fixed top-0 right-0 left-0 md:left-20 lg:left-72 h-20 md:h-24 bg-[#050505]/60 backdrop-blur-3xl border-b border-white/5 z-40 flex items-center justify-between px-6 md:px-10 transition-all">
      <div className="flex items-center gap-4 lg:gap-8">
        <div className="md:hidden p-3 bg-white text-black rounded-xl">
           <Hexagon className="w-5 h-5 fill-current" />
        </div>
        <div className="relative hidden sm:block">
          <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-600">
             <Search className="w-4 h-4" />
          </div>
          <input 
            type="text" 
            placeholder="CARI ASET..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-white/5 border border-white/5 rounded-[20px] py-3 pl-12 pr-6 text-[10px] font-black tracking-widest text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/30 w-48 lg:w-80 transition-all placeholder:text-slate-700 focus:bg-white/10"
          />
        </div>
      </div>

      
      <div className="flex items-center gap-6">
        <div className="hidden sm:flex flex-col items-end mr-2">
           <span className="text-[10px] font-black text-white uppercase tracking-widest">Pilot 09</span>
           <span className="text-[8px] font-bold text-emerald-500 tracking-[0.3em] uppercase">Denyut Terverifikasi</span>
        </div>
        
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className={`relative p-3 rounded-2xl transition-all group ${showNotifications ? 'bg-indigo-500 text-white' : 'bg-white/5 border border-white/5 text-slate-400 hover:text-white'}`}
          >
            <Bell className="w-5 h-5" />
            {!showNotifications && <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-indigo-500 rounded-full border-[3px] border-[#050505]" />}
            <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 rounded-2xl transition-opacity" />
          </button>

          <AnimatePresence>
            {showNotifications && (
              <>
                <div 
                  className="fixed inset-0 z-[-1]" 
                  onClick={() => setShowNotifications(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 sm:right-0 mt-4 w-[calc(100vw-2.5rem)] sm:w-96 bg-[#0a0a0a] border border-white/10 rounded-[32px] shadow-2xl overflow-hidden backdrop-blur-3xl z-50 translate-x-[-10px] sm:translate-x-0"
                >
                  <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <h3 className="text-xs font-black text-white uppercase tracking-[0.2em]">Pemberitahuan Sistem</h3>
                    <div className="px-2 py-1 bg-indigo-500/10 rounded-lg">
                      <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">Live</span>
                    </div>
                  </div>
                  
                  <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-6 border-b border-white/5 hover:bg-white/[0.02] transition-colors group cursor-pointer">
                        <div className="flex gap-4">
                          <div className={`p-2 rounded-xl bg-white/5 border border-white/5 ${n.color}`}>
                            <n.icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between">
                               <span className="text-[10px] font-black text-white uppercase tracking-widest">{n.title}</span>
                               <div className="flex items-center gap-1.5 opacity-40">
                                  <Clock className="w-2.5 h-2.5" />
                                  <span className="text-[8px] font-bold uppercase">{n.time}</span>
                               </div>
                            </div>
                            <p className="text-[10px] text-slate-500 font-medium leading-relaxed tracking-wide group-hover:text-slate-400 transition-colors">
                              {n.msg}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button className="w-full p-4 text-[8px] font-black text-slate-500 hover:text-white uppercase tracking-[0.3em] transition-colors bg-white/5 border-t border-white/5">
                    Bersihkan Semua Log
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="relative group">
           <div className="absolute inset-0 bg-indigo-500 blur-lg opacity-0 group-hover:opacity-40 transition-opacity" />
           <div className="relative p-1 bg-white/10 rounded-[20px] cursor-pointer">
              <div className="w-10 h-10 rounded-[18px] bg-indigo-600 flex items-center justify-center text-white overflow-hidden shadow-2xl">
                 <User className="w-5 h-5" />
              </div>
           </div>
        </div>
      </div>
    </header>
  );
}
