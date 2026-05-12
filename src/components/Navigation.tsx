import { LayoutDashboard, Camera, Settings, LogOut, Bell, Search, Hexagon, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { icon: Camera, label: 'Vision Hub', path: '/' },
  { icon: LayoutDashboard, label: 'Analytics', path: '/dashboard' },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-screen w-20 md:w-72 bg-[#050505] border-r border-white/5 z-50 flex flex-col transition-all duration-500">
      <div className="p-8 flex items-center gap-4">
        <div className="relative group">
          <div className="absolute inset-0 bg-indigo-500 blur-lg opacity-0 group-hover:opacity-40 transition-opacity" />
          <div className="relative p-3 bg-white text-black rounded-2xl transform group-hover:rotate-[10deg] transition-transform duration-500">
            <Hexagon className="w-6 h-6 fill-current" />
          </div>
        </div>
        <div className="hidden md:flex flex-col">
          <span className="font-black text-xl tracking-tighter text-white uppercase leading-none">Vision</span>
          <span className="text-[10px] font-bold text-indigo-500 tracking-[0.3em] uppercase">Core Unit</span>
        </div>
      </div>

      <nav className="flex-1 px-6 py-12 space-y-3">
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
              <div className="hidden md:flex flex-col items-start translate-y-[1px]">
                 <span className="font-bold text-xs uppercase tracking-widest">{item.label}</span>
                 {isActive && <span className="text-[8px] font-black tracking-[0.4em] text-black/40 uppercase mt-0.5">Active Session</span>}
              </div>
              
              {isActive && (
                <motion.div
                  layoutId="active-pill"
                  className="absolute right-3 w-1.5 h-1.5 bg-black rounded-full"
                  transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-8 mt-auto space-y-6">
        <div className="hidden md:block p-6 rounded-[32px] bg-gradient-to-br from-indigo-600/20 to-purple-600/10 border border-white/5 relative overflow-hidden group">
           <div className="relative z-10">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">PRO HUB</p>
              <p className="text-white text-xs font-bold leading-relaxed">Unlock HD Cinematic Storage & Filters.</p>
           </div>
           <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-white/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors" />
        </div>

        <button className="w-full flex items-center justify-center md:justify-start gap-4 px-5 py-4 rounded-[20px] text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all group">
          <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="hidden md:block font-bold text-xs uppercase tracking-widest">Terminate</span>
        </button>
      </div>
    </aside>
  );
}

export function TopBar() {
  return (
    <header className="fixed top-0 right-0 left-20 md:left-72 h-24 bg-[#050505]/60 backdrop-blur-3xl border-b border-white/5 z-40 flex items-center justify-between px-10">
      <div className="flex items-center gap-8">
        <div className="relative hidden lg:block">
          <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500">
             <Search className="w-4 h-4" />
          </div>
          <input 
            type="text" 
            placeholder="LOCATE ASSETS..." 
            className="bg-white/5 border border-white/5 rounded-[20px] py-3 pl-12 pr-6 text-[10px] font-black tracking-widest text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/30 w-80 transition-all placeholder:text-slate-600 focus:bg-white/10"
          />
        </div>
      </div>
      
      <div className="flex items-center gap-6">
        <div className="hidden sm:flex flex-col items-end mr-2">
           <span className="text-[10px] font-black text-white uppercase tracking-widest">Pilot 09</span>
           <span className="text-[8px] font-bold text-emerald-500 tracking-[0.3em] uppercase">Verified Pulse</span>
        </div>
        
        <button className="relative p-3 bg-white/5 border border-white/5 rounded-2xl text-slate-400 hover:text-white transition-all group">
          <Bell className="w-5 h-5" />
          <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-indigo-500 rounded-full border-[3px] border-[#050505]" />
          <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 rounded-2xl transition-opacity" />
        </button>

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
