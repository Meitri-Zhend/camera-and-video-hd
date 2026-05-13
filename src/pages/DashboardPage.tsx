import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie } from 'recharts';
import { Camera, Image as ImageIcon, TrendingUp, Clock, HardDrive, ShieldCheck, Video, Zap, Activity, Globe, Cpu } from 'lucide-react';
import { useSearch } from '../context/SearchContext';
import { useMemo } from 'react';

const activityData = [
  { name: '01', snapshots: 12, cinema: 4 },
  { name: '02', snapshots: 18, cinema: 7 },
  { name: '03', snapshots: 15, cinema: 5 },
  { name: '04', snapshots: 25, cinema: 12 },
  { name: '05', snapshots: 32, cinema: 14 },
  { name: '06', snapshots: 20, cinema: 8 },
  { name: '07', snapshots: 14, cinema: 6 },
];

const resolutionData = [
  { name: '1080p', value: 65, color: '#FFFFFF' },
  { name: '720p', value: 25, color: '#6366f1' },
  { name: '4K', value: 10, color: '#a855f7' },
];

const stats = [
  { label: 'Ekspor Visi', value: '2.4K', icon: ImageIcon, color: 'text-white', sub: 'FOTO' },
  { label: 'Unit Video', value: '142', icon: Video, color: 'text-indigo-400', sub: 'MODUL VIDEO' },
  { label: 'Fluks Neural', value: '98.4%', icon: Activity, color: 'text-emerald-400', sub: 'STABILITAS SISTEM' },
  { label: 'Beban Neural', value: '42.1%', icon: Cpu, color: 'text-purple-400', sub: 'PEMROSESAN CPU' },
];

const operationLogs = [
  { tag: 'KEAMANAN', msg: 'Urutan kalibrasi biometrik selesai.', time: '02:41:04', color: 'text-indigo-400' },
  { tag: 'ARSIP', msg: 'Protokol redundansi: cache 4,2GB dibersihkan.', time: '01:14:22', color: 'text-purple-400' },
  { tag: 'JARINGAN', msg: 'Latensi stabil pada rata-rata 0,04ms.', time: '00:52:18', color: 'text-emerald-400' },
];

export default function DashboardPage() {
  const { searchQuery } = useSearch();

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return operationLogs;
    const query = searchQuery.toLowerCase();
    return operationLogs.filter(log => 
      log.msg.toLowerCase().includes(query) || 
      log.tag.toLowerCase().includes(query) ||
      log.time.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 max-w-[1440px] mx-auto pb-20">
      {/* Header Panel */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 border-b border-white/5 pb-10">
        <div>
          <div className="flex items-center gap-3 mb-4">
             <div className="w-1.5 h-6 bg-indigo-500 rounded-full" />
             <span className="text-[10px] font-black text-indigo-500 tracking-[0.4em] uppercase">Pusat Kendali</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase leading-tight md:leading-none">Antarmuka Perintah</h1>
          <p className="text-slate-500 mt-4 max-w-lg text-xs md:text-sm font-medium leading-relaxed tracking-wide">
            Telemetri neural waktu nyata dan analitik aset media. Memantau aliran visi aktif di seluruh jaringan terestrial.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
           <div className="px-4 md:px-6 py-3 md:py-4 bg-white/5 backdrop-blur-2xl border border-white/5 rounded-[20px] md:rounded-[24px] flex flex-col items-start md:items-end flex-1 min-w-[160px]">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Status Hub</span>
              <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-white font-bold tracking-tight">BEROPERASI PENUH</span>
              </div>
           </div>
           <div className="px-6 py-4 bg-white/5 backdrop-blur-2xl border border-white/5 rounded-[24px] flex flex-col items-end">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Sinkronisasi Global</span>
              <span className="text-white font-bold tracking-tight">LATENSI 0.04ms</span>
           </div>
        </div>
      </div>

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="group relative p-4 md:p-8 bg-white/5 backdrop-blur-xl border border-white/5 rounded-[32px] md:rounded-[40px] overflow-hidden hover:border-white/20 transition-all duration-500"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-indigo-500/10 transition-colors" />
            <div className={`p-3 md:p-4 w-fit rounded-[18px] md:rounded-[24px] bg-black/40 border border-white/5 ${stat.color} mb-4 md:mb-6`}>
              <stat.icon className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{stat.sub}</p>
              <h3 className="text-2xl md:text-4xl font-black text-white tracking-tighter uppercase">{stat.value}</h3>
              <p className="text-[8px] md:text-[10px] font-bold text-slate-400 tracking-wider pt-2">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Main Telemetry Chart */}
        <div className="lg:col-span-8 p-6 md:p-10 bg-white/5 border border-white/5 rounded-[32px] md:rounded-[48px] backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 right-0 p-10">
             <Globe className="w-24 h-24 text-white/5 rotate-12" />
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12 relative z-10">
             <div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">Aliran Transmisi</h3>
                <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-1">Aktivitas Sekuensial 7 Hari</p>
             </div>
             <div className="flex items-center gap-3 bg-black/40 p-2 rounded-2xl border border-white/5">
                <button className="px-5 py-2 bg-white text-black rounded-xl text-[10px] font-black uppercase tracking-widest">Foto</button>
                <button className="px-5 py-2 text-slate-500 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors">Video</button>
             </div>
          </div>

          <div className="h-[250px] md:h-[350px] w-full relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <defs>
                   <linearGradient id="snapGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff" stopOpacity={0.1}/>
                    <stop offset="100%" stopColor="#fff" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="cinemaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} tickLine={false} 
                  tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10, fontWeight: 900 }}
                  dy={15}
                />
                <YAxis 
                  axisLine={false} tickLine={false} 
                  tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10, fontWeight: 900 }}
                />
                <Tooltip 
                  cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }}
                  contentStyle={{ backgroundColor: '#050505', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '16px' }}
                  labelStyle={{ display: 'none' }}
                />
                <Area 
                  type="monotone" dataKey="snapshots" 
                  stroke="#fff" strokeWidth={4} strokeLinecap="round"
                  fillOpacity={1} fill="url(#snapGrad)" 
                />
                <Area 
                  type="monotone" dataKey="cinema" 
                  stroke="#6366f1" strokeWidth={3} strokeDasharray="10 5"
                  fillOpacity={1} fill="url(#cinemaGrad)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quality Distribution */}
        <div className="lg:col-span-4 p-6 md:p-10 bg-white/5 border border-white/5 rounded-[32px] md:rounded-[48px] backdrop-blur-md flex flex-col">
           <div className="mb-10">
              <h3 className="text-xl font-black text-white uppercase tracking-tight">Campuran Resolusi</h3>
              <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-1">Distribusi Kualitas Aset</p>
           </div>
           
           <div className="flex-1 min-h-[250px] relative">
              <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                    <Pie
                       data={resolutionData}
                       cx="50%" cy="50%"
                       innerRadius={60}
                       outerRadius={90}
                       paddingAngle={10}
                       dataKey="value"
                       stroke="none"
                    >
                       {resolutionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                       ))}
                    </Pie>
                    <Tooltip />
                 </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                 <span className="text-[10px] font-black text-slate-500 tracking-[0.2em] uppercase">HD Utama</span>
                 <span className="text-3xl font-black text-white tracking-tighter uppercase">65%</span>
              </div>
           </div>

           <div className="mt-8 grid grid-cols-1 gap-4">
              {resolutionData.map((item) => (
                 <div key={item.name} className="flex items-center justify-between p-4 bg-black/40 rounded-3xl border border-white/5">
                    <div className="flex items-center gap-3">
                       <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                       <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{item.name}</span>
                    </div>
                    <span className="text-xs font-black text-slate-400 font-mono tracking-widest">{item.value}%</span>
                 </div>
              ))}
           </div>
        </div>
      </div>

      {/* Operations Log */}
      <div className="p-6 md:p-10 bg-white/5 border border-white/5 rounded-[32px] md:rounded-[48px] backdrop-blur-md">
        <div className="flex items-center justify-between mb-10">
           <div>
              <h3 className="text-xl font-black text-white uppercase tracking-tight">Log Operasi</h3>
              <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-1">Jejak Audit Sistem</p>
           </div>
           <button className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-colors">
              <Zap className="w-5 h-5 text-indigo-400" />
           </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredLogs.length === 0 ? (
            <div className="col-span-full py-12 text-center bg-black/20 rounded-[32px] border border-dashed border-white/10">
              <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Log tidak ditemukan untuk "{searchQuery}"</p>
            </div>
          ) : (
            filteredLogs.map((event, i) => (
              <motion.div 
                 key={i} 
                 whileHover={{ y: -5 }}
                 className="p-6 bg-black/40 rounded-[32px] border border-white/5 flex flex-col justify-between h-40"
              >
                 <div className="flex justify-between items-start">
                    <div className={`px-3 py-1 rounded-full text-[8px] font-black tracking-widest uppercase border ${event.color} border-current opacity-60`}>
                       {event.tag}
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-600">{event.time}</span>
                 </div>
                 <p className="text-white text-xs font-bold leading-relaxed tracking-wide">{event.msg}</p>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
