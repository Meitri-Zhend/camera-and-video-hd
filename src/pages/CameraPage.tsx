import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Camera, Download, RefreshCw, Trash2, CameraOff, Sparkles, Image as ImageIcon, Video, StopCircle, Clock, Zap, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSearch } from '../context/SearchContext';

type CaptureMode = 'photo' | 'video' | 'timelapse' | 'live';

interface MediaItem {
  id: string;
  type: CaptureMode;
  url: string;
  timestamp: number;
}

export default function CameraPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  
  const { searchQuery } = useSearch();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<VideoFacingModeEnum>('user');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const query = searchQuery.toLowerCase();
    return items.filter(item => 
      item.type.toLowerCase().includes(query) || 
      new Date(item.timestamp).toLocaleString().toLowerCase().includes(query)
    );
  }, [items, searchQuery]);
  const [error, setError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [isStabilized, setIsStabilized] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [mode, setMode] = useState<CaptureMode>('photo');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [lapseFrames, setLapseFrames] = useState(0);
  const [activeFilter, setActiveFilter] = useState('none');
  const [filterIntensity, setFilterIntensity] = useState(100);

  const filters = [
    { id: 'none', label: 'Normal' },
    { id: 'grayscale', label: 'H&P', template: (i: number) => `grayscale(${i}%)` },
    { id: 'sepia', label: 'Sepia', template: (i: number) => `sepia(${i}%)` },
    { id: 'vintage', label: 'Klasik', template: (i: number) => `sepia(${i * 0.5}%) contrast(${100 + i * 0.2}%) brightness(${100 - i * 0.1}%)` },
    { id: 'vivid', label: 'Terang', template: (i: number) => `saturate(${100 + i * 0.8}%) contrast(${100 + i * 0.1}%)` },
    { id: 'noir', label: 'Noir', template: (i: number) => `grayscale(${i}%) contrast(${100 + i * 0.5}%) brightness(${100 - i * 0.2}%)` },
    { id: 'warm', label: 'Hangat', template: (i: number) => `sepia(${i * 0.3}%) saturate(${100 + i * 0.4}%) hue-rotate(${-i * 0.1}deg)` },
    { id: 'cool', label: 'Dingin', template: (i: number) => `saturate(${100 + i * 0.2}%) hue-rotate(${i * 1.8}deg) brightness(${100 + i * 0.1}%)` },
  ];

  const getFilterString = useCallback(() => {
    const filter = filters.find(f => f.id === activeFilter);
    if (!filter || filter.id === 'none') return 'none';
    return filter.template ? filter.template(filterIntensity) : 'none';
  }, [activeFilter, filterIntensity]);

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [facingMode, isStabilized]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRecording) {
      timer = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(timer);
  }, [isRecording]);

  const startCamera = async () => {
    setIsLoading(true);
    setError(null);
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 60 },
          // @ts-ignore - Browser specific stabilization support
          videoStabilization: isStabilized
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Tidak dapat mengakses kamera atau mikrofon. Harap verifikasi izin.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCamera = () => {
    if (isRecording) return;
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  const takePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsCapturing(true);
    const context = canvasRef.current.getContext('2d');
    const width = videoRef.current.videoWidth;
    const height = videoRef.current.videoHeight;
    canvasRef.current.width = width;
    canvasRef.current.height = height;

    if (context) {
      context.filter = getFilterString();
      if (facingMode === 'user') {
        context.translate(width, 0);
        context.scale(-1, 1);
      }
      
      context.drawImage(videoRef.current, 0, 0, width, height);
      const url = canvasRef.current.toDataURL('image/png');
      setItems(prev => [{ id: Math.random().toString(36), type: 'photo', url, timestamp: Date.now() }, ...prev]);
    }
    setTimeout(() => setIsCapturing(false), 150);
  };

  const startRecording = () => {
    if (!stream || !videoRef.current || !canvasRef.current) return;
    chunksRef.current = [];
    
    // HD Quality settings for clear output
    const recordingOptions: MediaRecorderOptions = {
      videoBitsPerSecond: 5000000, // 5 Mbps for high HD detail
      audioBitsPerSecond: 128000,  // 128 kbps for crystal clear audio
    };

    // Robust codec detection
    const getSupportedMimeType = () => {
      const types = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4'
      ];
      return types.find(type => MediaRecorder.isTypeSupported(type)) || 'video/webm';
    };

    const mimeType = getSupportedMimeType();
    recordingOptions.mimeType = mimeType;

    // To ensure symmetry (mirroring) and filters are captured, we record the CANVAS stream
    // instead of the raw camera stream.
    const w = videoRef.current.videoWidth;
    const h = videoRef.current.videoHeight;
    canvasRef.current.width = w;
    canvasRef.current.height = h;

    const captureStream = canvasRef.current.captureStream(60); // 60fps for smoothness
    
    // Inject audio from the camera stream to the captured stream
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length > 0) {
      captureStream.addTrack(audioTracks[0].clone());
    }

    try {
      const recorder = new MediaRecorder(captureStream, recordingOptions);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setItems(prev => [{ id: Math.random().toString(36), type: mode === 'timelapse' ? 'timelapse' : mode, url, timestamp: Date.now() }, ...prev]);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);

      // Frame capture loop for recording (handles mirroring and filters)
      const captureInterval = setInterval(() => {
        if (!videoRef.current || !canvasRef.current || recorder.state === 'inactive') {
          clearInterval(captureInterval);
          return;
        }
        const ctx = canvasRef.current.getContext('2d', { alpha: false });
        if (ctx) {
          ctx.filter = getFilterString();
          if (facingMode === 'user') {
            ctx.setTransform(-1, 0, 0, 1, w, 0); // Correct mirroring
          } else {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }
          ctx.drawImage(videoRef.current, 0, 0, w, h);
          
          if (mode === 'timelapse') {
            setLapseFrames(prev => prev + 1);
          }
        }
      }, mode === 'timelapse' ? 500 : 16); // 16ms for ~60fps video, 500ms for timelapse

      // Auto-stop for Live Photo after 3 seconds
      if (mode === 'live') {
        setTimeout(() => {
          if (mediaRecorderRef.current?.state === 'recording') {
            stopRecording();
          }
        }, 3000);
      }
    } catch (e) {
      console.error("Recording error:", e);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const deleteItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 md:gap-10 items-start max-w-[1400px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Primary Viewport Section */}
      <div className="lg:col-span-8 space-y-6 md:space-y-8">
        <div className="relative group rounded-[32px] md:rounded-[40px] overflow-hidden bg-black border border-white/10 aspect-video shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] flex items-center justify-center">
          {isLoading && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-slate-950/80 backdrop-blur-3xl">
              <div className="relative">
                <RefreshCw className="w-12 h-12 text-indigo-500 animate-spin" />
                <div className="absolute inset-0 blur-xl bg-indigo-500/20 animate-pulse" />
              </div>
              <p className="text-slate-200 font-medium tracking-widest uppercase text-xs">Mengkalibrasi Hub Visi</p>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-8 p-12 text-center bg-slate-950">
              <div className="p-6 bg-red-500/10 rounded-full border border-red-500/20">
                <CameraOff className="w-16 h-16 text-red-500" />
              </div>
              <div className="space-y-3">
                <h3 className="text-2xl font-bold text-white tracking-tight">Lensa Terhalang</h3>
                <p className="text-slate-400 max-w-sm mx-auto leading-relaxed">{error}</p>
              </div>
              <button 
                onClick={startCamera}
                className="px-10 py-3.5 bg-white text-slate-950 font-bold rounded-2xl hover:bg-indigo-50 transition-all hover:scale-105 active:scale-95 shadow-xl"
              >
                Atur Ulang Koneksi
              </button>
            </div>
          )}

          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ 
              filter: getFilterString(),
              transform: `scaleX(${facingMode === 'user' ? -1 : 1}) ${isStabilized ? 'scale(1.1)' : 'scale(1)'}`
            }}
            className={`w-full h-full object-cover transition-all duration-1000 ${isLoading || error ? 'opacity-0' : 'opacity-100'}`}
          />

          <AnimatePresence>
            {isCapturing && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-white z-50" />
            )}
          </AnimatePresence>

          {/* HUD Elements */}
          <div className="absolute top-4 left-4 right-4 md:top-8 md:left-8 md:right-8 flex items-center justify-between z-40">
            <div className="flex items-center gap-2 md:gap-4">
              <div className={`flex items-center gap-2 md:gap-3 px-3 py-1.5 md:px-4 md:py-2 bg-black/40 backdrop-blur-md rounded-[14px] md:rounded-2xl border border-white/10 ${isRecording ? 'animate-pulse' : ''}`}>
                <div className={`w-2 md:w-2.5 h-2 md:h-2.5 rounded-full ${stream ? (isRecording ? 'bg-red-500' : 'bg-emerald-500') : 'bg-slate-600'}`} />
                <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-white">
                  {isRecording 
                    ? (mode === 'timelapse' ? `SELANG ${lapseFrames} B` : `REKAM ${formatTime(recordingTime)}`) 
                    : (stream ? 'Hub Langsung' : 'Luring')}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-indigo-500/10 backdrop-blur-md rounded-2xl border border-indigo-500/20">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">
                  {mode === 'timelapse' ? 'Selang 8x' : '1080p HD'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-3">
              <button 
                onClick={() => setIsStabilized(!isStabilized)}
                className={`p-2 md:p-3 backdrop-blur-md rounded-xl md:rounded-2xl border transition-all hover:scale-110 active:scale-95 ${isStabilized ? 'bg-emerald-500 border-emerald-400 text-white shadow-lg shadow-emerald-500/20' : 'bg-white/10 border-white/10 text-slate-400'}`}
                title="Beralih Anti-Getar"
              >
                <Zap className="w-4 h-4 md:w-5 md:h-5" />
              </button>
              <button 
                onClick={() => setShowGrid(!showGrid)}
                className={`p-2 md:p-3 backdrop-blur-md rounded-xl md:rounded-2xl border transition-all hover:scale-110 active:scale-95 ${showGrid ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/20' : 'bg-white/10 border-white/10 text-slate-400'}`}
                title="Beralih Panduan Kisi"
              >
                <Layers className="w-4 h-4 md:w-5 md:h-5" />
              </button>
              <button 
                onClick={toggleCamera}
                disabled={isRecording || isLoading}
                className="p-2 md:p-3 bg-white/10 backdrop-blur-md rounded-xl md:rounded-2xl border border-white/10 text-white hover:bg-white/20 transition-all hover:scale-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <RefreshCw className={`w-4 h-4 md:w-5 md:h-5 ${isLoading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-700'}`} />
              </button>
            </div>
          </div>

          {/* Symmetry Grid Overlay */}
          <AnimatePresence>
            {showGrid && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 pointer-events-none"
              >
                <div className="absolute top-1/3 w-full h-[1px] bg-white/20" />
                <div className="absolute top-2/3 w-full h-[1px] bg-white/20" />
                <div className="absolute left-1/3 h-full w-[1px] bg-white/20" />
                <div className="absolute left-2/3 h-full w-[1px] bg-white/20" />
                {/* Center Crosshair */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-[1px] bg-indigo-500/50" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-[1px] bg-indigo-500/50" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Master Control Hub */}
          <div className="absolute bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 z-40 flex flex-col md:flex-row items-center gap-6 md:gap-10">
             {/* Mode Toggle */}
             <div className="flex bg-black/40 backdrop-blur-2xl p-1 rounded-[20px] md:rounded-[24px] border border-white/10 shadow-lg">
                <button 
                  onClick={() => !isRecording && setMode('photo')}
                  disabled={isRecording}
                  className={`px-3 md:px-5 py-2 md:py-2.5 rounded-[16px] md:rounded-[20px] text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${mode === 'photo' ? 'bg-white text-black shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                  Foto
                </button>
                <button 
                  onClick={() => !isRecording && setMode('video')}
                  disabled={isRecording}
                  className={`px-3 md:px-5 py-2 md:py-2.5 rounded-[16px] md:rounded-[20px] text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${mode === 'video' ? 'bg-white text-black shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                  Video
                </button>
                <button 
                  onClick={() => !isRecording && setMode('live')}
                  disabled={isRecording}
                  className={`px-3 md:px-5 py-2 md:py-2.5 rounded-[16px] md:rounded-[20px] text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${mode === 'live' ? 'bg-indigo-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                  Live
                </button>
                <button 
                  onClick={() => !isRecording && setMode('timelapse')}
                  disabled={isRecording}
                  className={`px-3 md:px-5 py-2 md:py-2.5 rounded-[16px] md:rounded-[20px] text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all ${mode === 'timelapse' ? 'bg-white text-black shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                  Selang
                </button>
             </div>

             {/* Action Button */}
             <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.9 }}
              onClick={mode === 'photo' ? takePhoto : (isRecording ? stopRecording : startRecording)}
              disabled={!stream || isLoading || !!error}
              className="relative group p-1"
            >
              <div className={`absolute inset-0 blur-3xl opacity-0 group-hover:opacity-40 transition-opacity ${mode === 'photo' ? 'bg-white' : 'bg-red-500'}`} />
              <div className={`relative w-16 h-16 md:w-20 md:h-20 rounded-full border-4 flex items-center justify-center p-2 bg-transparent transition-all duration-300 ${isRecording ? 'border-red-500' : 'border-white'}`}>
                <div className={`transition-all duration-500 ${isRecording ? 'w-8 h-8 md:w-10 md:h-10 rounded-xl bg-red-500' : 'w-full h-full rounded-full bg-white'} shadow-[0_0_30px_rgba(255,255,255,0.4)]`} />
              </div>
            </motion.button>
          </div>

          {/* Aesthetic Corner Accents */}
          <div className="absolute top-6 left-6 w-16 h-16 border-t border-l border-white/20 rounded-tl-[32px] pointer-events-none" />
          <div className="absolute top-6 right-6 w-16 h-16 border-t border-r border-white/20 rounded-tr-[32px] pointer-events-none" />
          <div className="absolute bottom-6 left-6 w-16 h-16 border-b border-l border-white/20 rounded-bl-[32px] pointer-events-none" />
          <div className="absolute bottom-6 right-6 w-16 h-16 border-b border-r border-white/20 rounded-br-[32px] pointer-events-none" />
        </div>

        {/* Professional Filter Suite */}
        <div className="p-5 md:p-8 bg-slate-900/50 backdrop-blur-3xl border border-white/5 rounded-[32px] md:rounded-[40px] shadow-xl space-y-6 md:space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
            <div className="flex items-center gap-3">
              <div className="p-2 md:p-2.5 bg-indigo-500/10 rounded-xl">
                <Layers className="w-4 h-4 md:w-5 md:h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-xs md:text-sm font-bold text-white uppercase tracking-widest">Filter Estetik</h3>
                <p className="text-[8px] md:text-[10px] text-slate-500 font-medium tracking-wider">KALIBRASI RENTANG WARNA</p>
              </div>
            </div>
            
            {activeFilter !== 'none' && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-4 md:gap-6 bg-black/40 px-4 md:px-6 py-2.5 md:py-3 rounded-[18px] md:rounded-[24px] border border-white/5 flex-1 w-full md:max-w-sm"
              >
                <div className="flex items-center gap-2 shrink-0">
                   <Zap className="w-3 h-3 md:w-3.5 md:h-3.5 text-indigo-400" />
                   <span className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">Intensitas</span>
                </div>
                <input 
                  type="range" min="0" max="100" value={filterIntensity}
                  onChange={(e) => setFilterIntensity(parseInt(e.target.value))}
                  className="flex-1 accent-indigo-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-[9px] md:text-[10px] font-mono font-bold text-indigo-400 w-8 md:w-10 text-right">{filterIntensity}%</span>
              </motion.div>
            )}
          </div>

          <div className="flex items-center gap-5 overflow-x-auto pb-4 custom-scrollbar">
            {filters.map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setActiveFilter(f.id);
                  if (f.id === 'none') setFilterIntensity(100);
                }}
                className={`shrink-0 flex flex-col items-center gap-3 group px-3 py-4 rounded-[28px] transition-all duration-300 ${
                  activeFilter === f.id ? 'bg-white shadow-[0_16px_32px_-8px_rgba(255,255,255,0.2)]' : 'hover:bg-white/5 bg-slate-900/40'
                }`}
              >
                <div 
                  className={`w-16 h-16 rounded-2xl overflow-hidden shadow-inner group-hover:scale-105 transition-transform duration-500 ${activeFilter === f.id ? 'border-2 border-black/10' : 'border border-white/10'}`}
                  style={{ filter: f.template ? f.template(100) : 'none' }}
                >
                  <div className="w-full h-full bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 opacity-60" />
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest transition-colors ${activeFilter === f.id ? 'text-slate-950' : 'text-slate-500'}`}>
                  {f.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Media Vault Section */}
      <div className="lg:col-span-4 lg:sticky lg:top-28">
        <div className="bg-slate-900/50 backdrop-blur-3xl rounded-[32px] md:rounded-[40px] border border-white/5 p-6 md:p-8 flex flex-col max-h-[80vh] lg:max-h-[calc(100vh-160px)] shadow-2xl">
          <div className="flex items-center justify-between mb-6 md:mb-8 shrink-0">
            <div className="flex items-center gap-3 text-white">
              <div className="w-1.5 h-8 bg-indigo-500 rounded-full" />
              <h2 className="font-bold text-lg md:text-xl tracking-tight">Gudang Visi</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 bg-white/5 rounded-xl text-[8px] md:text-[10px] font-black text-slate-400 border border-white/5 uppercase">
                {items.length} Aset
              </span>
            </div>
          </div>

          <div id="vault-list" className="flex-1 overflow-y-auto pr-3 custom-scrollbar space-y-6">
            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-8 text-center bg-black/20 rounded-[32px] border border-dashed border-white/10">
                <div className="w-20 h-20 bg-slate-800/30 rounded-[32px] flex items-center justify-center mb-6">
                  <ImageIcon className="w-10 h-10 text-slate-700" />
                </div>
                <h4 className="text-white font-bold mb-2">{searchQuery ? 'Tidak Ada Hasil' : 'Gudang Kosong'}</h4>
                <p className="text-slate-500 text-xs leading-relaxed font-medium">
                  {searchQuery ? `Pencarian untuk "${searchQuery}" tidak menemukan aset.` : 'Momen sinematik Anda akan disimpan di sini setelah ditangkap.'}
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {filteredItems.map((item) => (
                    <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    onClick={() => setSelectedMedia(item)}
                    className="group relative rounded-[32px] overflow-hidden bg-slate-800/50 border border-white/5 shadow-lg aspect-video cursor-zoom-in"
                  >
                    {item.type === 'photo' ? (
                      <img src={item.url} alt="Snap" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    ) : (
                      <div className="relative w-full h-full flex items-center justify-center bg-black">
                        <video src={item.url} className="w-full h-full object-cover opacity-80" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-2xl">
                             <Video className="w-5 h-5 text-black fill-black" />
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-400 flex items-center justify-center gap-5">
                      <a
                        href={item.url}
                        download={`vision-${item.type}-${Date.now()}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-4 bg-white text-slate-950 rounded-full hover:scale-110 active:scale-95 transition-transform shadow-2xl"
                      >
                        <Download className="w-5 h-5" />
                      </a>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteItem(item.id);
                        }}
                        className="p-4 bg-red-500 text-white rounded-full hover:scale-110 active:scale-95 transition-transform shadow-2xl"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 opacity-60 group-hover:opacity-100 transition-opacity">
                       <span className="text-[8px] font-black uppercase tracking-widest text-white">
                         {item.type}
                       </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
          
          {items.length > 0 && (
            <button 
              onClick={() => setItems([])}
              className="mt-8 py-4 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-red-400 transition-all border-t border-white/5"
            >
              Purge Vault
            </button>
          )}
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />

      {/* Cinematic Media Viewer Overlay */}
      <AnimatePresence>
        {selectedMedia && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex flex-col pt-10"
          >
             <div className="absolute top-8 right-8 flex items-center gap-4 z-[110]">
                <a
                  href={selectedMedia.url}
                  download={`vision-export-${Date.now()}`}
                  className="p-4 bg-white/10 hover:bg-white text-white hover:text-black rounded-full transition-all flex items-center gap-3 px-6 shadow-2xl border border-white/10"
                >
                  <Download className="w-5 h-5" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Unduh Aset</span>
                </a>
                <button 
                  onClick={() => setSelectedMedia(null)}
                  className="p-4 bg-white/10 hover:bg-red-500 text-white rounded-full transition-all border border-white/10"
                >
                  <StopCircle className="w-6 h-6" />
                </button>
             </div>

             <div className="flex-1 flex flex-col items-center justify-center p-12 overflow-hidden">
                <motion.div 
                   initial={{ scale: 0.9, opacity: 0, y: 40 }}
                   animate={{ scale: 1, opacity: 1, y: 0 }}
                   transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                   className="relative max-w-5xl w-full h-full flex items-center justify-center"
                >
                   {selectedMedia.type === 'photo' ? (
                     <img 
                        src={selectedMedia.url} 
                        alt="Tampilan Diperbesar" 
                        className="max-w-full max-h-full object-contain rounded-[40px] shadow-[0_48px_96px_-24px_rgba(0,0,0,0.8)] border border-white/5" 
                     />
                   ) : (
                     <video 
                        src={selectedMedia.url} 
                        controls 
                        autoPlay 
                        className="max-w-full max-h-full rounded-[40px] shadow-[0_48px_96px_-24px_rgba(0,0,0,0.8)] border border-white/5" 
                     />
                   )}
                </motion.div>
                
                <div className="mt-12 flex flex-col items-center gap-3 opacity-60">
                   <div className="flex items-center gap-4 text-white">
                      <Clock className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-bold tracking-[0.2em]">{new Date(selectedMedia.timestamp).toLocaleString()}</span>
                   </div>
                   <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-lg border border-white/10">
                      <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{selectedMedia.type === 'photo' ? 'FOTO' : 'RENDER SINEMATIK'}</span>
                   </div>
                </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
