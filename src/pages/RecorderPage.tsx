import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Monitor, Camera, Mic, MicOff, Video, VideoOff, Square, Download, Trash2, Settings, Maximize, Move, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function RecorderPage() {
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [isPipActive, setIsPipActive] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [cameraSize, setCameraSize] = useState(200);
  const [cameraPos, setCameraPos] = useState({ x: 20, y: 20 });
  const [isResizing, setIsResizing] = useState(false);
  const [useStudioFilter, setUseStudioFilter] = useState(true);
  
  const [recordedItems, setRecordedItems] = useState<{id: string, url: string, timestamp: number}[]>([]);
  const [previewItem, setPreviewItem] = useState<string | null>(null);
  const [previewSize, setPreviewSize] = useState<'normal' | 'theater'>('normal');
  
  const [targetResolution, setTargetResolution] = useState('1080p');
  const [qualityPreset, setQualityPreset] = useState('pro');
  const [exportFormat, setExportFormat] = useState('webm');
  
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const resolutions: Record<string, { w: number, h: number, defaultBitrate: number }> = {
    '720p': { w: 1280, h: 720, defaultBitrate: 5000000 },
    '1080p': { w: 1920, h: 1080, defaultBitrate: 12000000 },
    '2K': { w: 2560, h: 1440, defaultBitrate: 25000000 },
    '4K': { w: 3840, h: 2160, defaultBitrate: 50000000 }
  };

  const qualityMultipliers: Record<string, number> = {
    'standard': 0.6,
    'pro': 1.0,
    'ultra': 2.0
  };

  const formats = [
    { label: 'WebM (VP9)', value: 'webm', mime: 'video/webm;codecs=vp9,opus' },
    { label: 'WebM (VP8)', value: 'webm-legacy', mime: 'video/webm;codecs=vp8,opus' },
    { label: 'MP4 (H.264)', value: 'mp4', mime: 'video/mp4' }
  ];

  const togglePip = async () => {
    if (!cameraVideoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await cameraVideoRef.current.requestPictureInPicture();
      }
    } catch (err) {
      console.error("PiP error:", err);
      setError("Browser tidak mendukung Picture-in-Picture untuk aliran ini.");
    }
  };

  useEffect(() => {
    const video = cameraVideoRef.current;
    if (video) {
      const handleEnter = () => setIsPipActive(true);
      const handleLeave = () => setIsPipActive(false);
      video.addEventListener('enterpictureinpicture', handleEnter);
      video.addEventListener('leavepictureinpicture', handleLeave);
      return () => {
        video.removeEventListener('enterpictureinpicture', handleEnter);
        video.removeEventListener('leavepictureinpicture', handleLeave);
      };
    }
  }, [cameraStream]);

  const startStreams = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        throw new Error("Browser Anda tidak mendukung perekaman layar.");
      }

      const res = resolutions[targetResolution];
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: { 
          frameRate: 60,
          width: { ideal: res.w },
          height: { ideal: res.h }
        },
        audio: true
      });
      setScreenStream(screen);

      // Listen for stop from browser-native UI
      screen.getVideoTracks()[0].onended = () => {
        stopStreams();
      };

      if (cameraEnabled) {
        try {
          const cam = await navigator.mediaDevices.getUserMedia({
            video: { width: 1280, height: 720 },
            audio: micEnabled
          });
          setCameraStream(cam);
        } catch (camErr) {
          console.warn("Camera failed, continuing with screen only:", camErr);
          setCameraEnabled(false);
        }
      }
    } catch (err: any) {
      console.error("Error accessing media:", err);
      setError(err.name === 'NotAllowedError' ? "Izin ditolak oleh pengguna." : err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const stopStreams = () => {
    screenStream?.getTracks().forEach(t => t.stop());
    cameraStream?.getTracks().forEach(t => t.stop());
    setScreenStream(null);
    setCameraStream(null);
    if (isRecording) stopRecording();
  };

  const centerCamera = () => {
    if (!screenVideoRef.current) return;
    const containerWidth = 800; // Layout approximation
    const containerHeight = 450;
    setCameraPos({
      x: (containerWidth - cameraSize) / 2,
      y: (containerHeight - (cameraSize * 9/16)) / 2
    });
  };

  // Toggle Camera Track
  useEffect(() => {
    if (cameraStream) {
      cameraStream.getVideoTracks().forEach(t => t.enabled = cameraEnabled);
      cameraStream.getAudioTracks().forEach(t => t.enabled = micEnabled);
    }
  }, [cameraEnabled, micEnabled, cameraStream]);

  const getSupportedMimeType = () => {
    const selected = formats.find(f => f.value === exportFormat);
    if (selected && MediaRecorder.isTypeSupported(selected.mime)) {
      return selected.mime;
    }

    // Fallback logic
    const types = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4'
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return '';
  };

  const startRecording = () => {
    if (!screenStream || !canvasRef.current) return;
    
    setError(null);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Set canvas size to target resolution
    const resConfig = resolutions[targetResolution];
    canvas.width = resConfig.w;
    canvas.height = resConfig.h;

    const streamToRecord = canvas.captureStream(60);
    
    try {
      // Mix Audio
      const audioContext = new AudioContext();
      const dest = audioContext.createMediaStreamDestination();
      
      let audioSourceFound = false;
      if (screenStream.getAudioTracks().length > 0) {
        audioContext.createMediaStreamSource(screenStream).connect(dest);
        audioSourceFound = true;
      }
      if (cameraStream && cameraStream.getAudioTracks().length > 0) {
        audioContext.createMediaStreamSource(cameraStream).connect(dest);
        audioSourceFound = true;
      }

      if (audioSourceFound && dest.stream.getAudioTracks().length > 0) {
        streamToRecord.addTrack(dest.stream.getAudioTracks()[0]);
      }

      const mimeType = getSupportedMimeType();
      const bitrate = resConfig.defaultBitrate * qualityMultipliers[qualityPreset];

      const recorder = new MediaRecorder(streamToRecord, { 
        mimeType,
        videoBitsPerSecond: bitrate
      });
      
      chunksRef.current = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedItems(prev => [{ id: Math.random().toString(36), url, timestamp: Date.now() }, ...prev]);
        setIsRecording(false);
        setRecordingTime(0);
        if (timerRef.current) clearInterval(timerRef.current);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      // Animation Loop
      const draw = () => {
        if (recorder.state === 'inactive') return;

        // Draw Screen
        if (screenVideoRef.current) {
          ctx.drawImage(screenVideoRef.current, 0, 0, canvas.width, canvas.height);
        }

        // Draw Camera Overlay (Square/Rectangular)
        if (cameraVideoRef.current && cameraEnabled) {
          const aspect = cameraVideoRef.current.videoWidth / cameraVideoRef.current.videoHeight;
          const h = cameraSize / aspect;
          
          ctx.save();
          // Shadow for depth
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 30;
          ctx.shadowOffsetX = 10;
          ctx.shadowOffsetY = 10;

          // Drawing a rounded rectangle instead of circle
          const radius = 20;
          ctx.beginPath();
          ctx.moveTo(cameraPos.x + radius, cameraPos.y);
          ctx.arcTo(cameraPos.x + cameraSize, cameraPos.y, cameraPos.x + cameraSize, cameraPos.y + h, radius);
          ctx.arcTo(cameraPos.x + cameraSize, cameraPos.y + h, cameraPos.x, cameraPos.y + h, radius);
          ctx.arcTo(cameraPos.x, cameraPos.y + h, cameraPos.x, cameraPos.y, radius);
          ctx.arcTo(cameraPos.x, cameraPos.y, cameraPos.x + cameraSize, cameraPos.y, radius);
          ctx.closePath();
          ctx.clip();
          
          // Mirror camera
          ctx.translate(cameraPos.x + cameraSize, cameraPos.y);
          ctx.scale(-1, 1);
          
          if (useStudioFilter) {
            ctx.filter = 'contrast(1.1) brightness(1.05) saturate(1.1)';
          }
          
          ctx.drawImage(cameraVideoRef.current, 0, 0, cameraSize, h);
          ctx.filter = 'none'; // Reset filter
          ctx.restore();

          // Border for the box
          ctx.strokeStyle = '#6366f1';
          ctx.lineWidth = 4;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }

        requestAnimationFrame(draw);
      };
      draw();
    } catch (err: any) {
      console.error("Recording initialization failed:", err);
      setError("Gagal memulai perekaman: " + err.message);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
  };

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (screenStream && screenVideoRef.current) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  useEffect(() => {
    if (cameraStream && cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  return (
    <div className="min-h-screen bg-[#050505] p-4 md:p-10 lg:pl-10 pb-32">
      <div className="max-w-[1600px] mx-auto space-y-10">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-red-500 rounded-full" />
              <span className="text-[10px] font-black text-red-500 tracking-[0.4em] uppercase">Multi-Stream Studio</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase leading-none">Pro Recorder</h1>
            {isMobile && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-3">
                 <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                 <p className="text-amber-500 text-[10px] font-black uppercase tracking-widest">Catatan: Gunakan PC untuk fitur rekam layar penuh.</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {!screenStream ? (
              <button 
                onClick={startStreams}
                disabled={isLoading}
                className="px-8 py-4 bg-white text-black font-black rounded-2xl hover:bg-slate-100 transition-all flex items-center justify-center gap-3 shadow-2xl active:scale-95 text-xs uppercase tracking-widest disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                ) : (
                  <Monitor className="w-4 h-4" />
                )}
                {isLoading ? 'Menghubungkan...' : 'Siapkan Aliran'}
              </button>
            ) : (
              <button 
                onClick={isRecording ? stopRecording : startRecording}
                className={`px-10 py-4 font-black rounded-2xl transition-all flex items-center justify-center gap-3 shadow-2xl active:scale-95 text-xs uppercase tracking-widest ${isRecording ? 'bg-red-500 text-white shadow-red-500/20' : 'bg-indigo-500 text-white shadow-indigo-500/20'}`}
              >
                {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Monitor className="w-4 h-4" />}
                {isRecording ? `BERHENTI (${formatTime(recordingTime)})` : 'MULAI REKAM'}
              </button>
            )}
          </div>
        </header>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-3"
          >
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            KESALAHAN: {error}
          </motion.div>
        )}

        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-6">
            <div className="relative aspect-video rounded-[32px] md:rounded-[48px] bg-white/5 border border-white/10 overflow-hidden shadow-2xl group">
              {!screenStream ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 p-8 text-center text-slate-500">
                  <div className="w-24 h-24 rounded-[32px] bg-white/5 border border-white/5 flex items-center justify-center">
                    <Monitor className="w-10 h-10" />
                  </div>
                  <p className="font-bold text-lg text-slate-300">Hubungkan Jendela Studio</p>
                  <p className="text-xs uppercase tracking-[0.2em] max-w-xs">Bagikan jendela aplikasi ini untuk merekam navigasi Anda.</p>
                </div>
              ) : (
                <>
                  <video ref={screenVideoRef} autoPlay muted className="w-full h-full object-contain" />
                  
                  {/* Camera Overlay Preview (Square/Rectangular) */}
                  <AnimatePresence>
                    {cameraEnabled && (
                      <motion.div 
                        drag={!isResizing}
                        dragConstraints={{ top: 10, left: 10, right: 800, bottom: 450 }}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute cursor-move overflow-hidden rounded-2xl border-4 border-indigo-500 shadow-2xl group/cam"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePip();
                        }}
                        style={{ 
                          width: cameraSize, 
                          height: cameraSize * (9/16), // Maintain widescreen aspect
                          top: cameraPos.y, 
                          left: cameraPos.x,
                          boxShadow: '0 0 40px rgba(99, 102, 241, 0.3)'
                        }}
                      >
                        <video 
                          ref={cameraVideoRef} 
                          autoPlay 
                          muted 
                          className="w-full h-full object-cover scale-x-[-1] transition-all duration-700" 
                          style={{ filter: useStudioFilter ? 'contrast(1.1) brightness(1.05) saturate(1.1)' : 'none' }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-indigo-500/10 pointer-events-none opacity-0 group-hover/cam:opacity-100 transition-opacity">
                           <Move className="w-6 h-6 text-white" />
                        </div>

                        {/* PiP Button */}
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePip();
                          }}
                          className={`absolute top-2 right-2 p-2 rounded-lg backdrop-blur-xl transition-all z-20 ${isPipActive ? 'bg-indigo-500 text-white' : 'bg-black/40 text-white/70 hover:text-white hover:bg-black/60'}`}
                          title="Mode Gambar-dalam-Gambar"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>

                        {/* Resize Handle */}
                        <div 
                          className="absolute bottom-1 right-1 w-6 h-6 bg-indigo-500 rounded-lg cursor-nwse-resize flex items-center justify-center active:scale-95 transition-transform z-10"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setIsResizing(true);
                            const startX = e.clientX;
                            const startSize = cameraSize;
                            
                            const handleMove = (moveEvent: PointerEvent) => {
                              const delta = moveEvent.clientX - startX;
                              setCameraSize(Math.max(100, Math.min(600, startSize + delta)));
                            };
                            
                            const handleUp = () => {
                              setIsResizing(false);
                              window.removeEventListener('pointermove', handleMove);
                              window.removeEventListener('pointerup', handleUp);
                            };
                            
                            window.addEventListener('pointermove', handleMove);
                            window.addEventListener('pointerup', handleUp);
                          }}
                        >
                          <div className="w-1 h-3 bg-white/40 rounded-full rotate-45 translate-x-[1px]" />
                          <div className="w-1 h-3 bg-white/40 rounded-full rotate-45 translate-x-[-1px]" />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="absolute bottom-8 left-8 flex items-center gap-3">
                    <div className="flex items-center gap-2 px-4 py-2 bg-black/60 backdrop-blur-xl rounded-2xl border border-white/10 text-white">
                      <div className={`w-2 h-2 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
                      <span className="text-[10px] font-black uppercase tracking-widest">{isRecording ? 'Merekam HD' : 'Sistem Siap'}</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="p-8 bg-white/5 border border-white/5 rounded-[40px] flex flex-col md:flex-row items-center justify-between gap-6">
               <div className="flex items-center gap-6">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                     <Settings className="w-6 h-6 text-slate-400" />
                  </div>
                  <div>
                     <h4 className="text-white font-bold uppercase tracking-widest text-xs">Konfigurasi Perangkat</h4>
                     <p className="text-slate-500 text-[10px] font-medium tracking-wide mt-1 uppercase">Input kamera dan Mikrofon aktif</p>
                  </div>
               </div>

               <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setMicEnabled(!micEnabled)}
                    className={`p-4 rounded-2xl border transition-all ${micEnabled ? 'bg-emerald-500 border-emerald-400 text-white shadow-lg shadow-emerald-500/20' : 'bg-white/5 border-white/5 text-slate-500'}`}
                  >
                    {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                  </button>
                  <button 
                    onClick={() => setCameraEnabled(!cameraEnabled)}
                    className={`p-4 rounded-2xl border transition-all ${cameraEnabled ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/20' : 'bg-white/5 border-white/5 text-slate-500'}`}
                  >
                    {cameraEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                  </button>
               </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Control Panel */}
            <div className="p-10 bg-white/5 border border-white/5 rounded-[48px] backdrop-blur-md">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-10 h-10 bg-indigo-500/20 rounded-2xl flex items-center justify-center">
                  <Maximize className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-widest">Dimensi Visi</h3>
                  <p className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">Skala Overlay Kamera</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-2">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resolusi Output</span>
                     <span className="text-[10px] font-black text-indigo-500 tracking-widest">{targetResolution.toUpperCase()}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.keys(resolutions).map((res) => (
                      <button
                        key={res}
                        onClick={() => setTargetResolution(res)}
                        disabled={!!screenStream}
                        className={`py-3 px-2 rounded-xl text-[10px] font-black tracking-widest border transition-all ${
                          targetResolution === res 
                            ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/20' 
                            : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                        } ${screenStream ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {res.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between px-2">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kualitas Enkoding</span>
                     <span className="text-[10px] font-black text-indigo-500 tracking-widest">{qualityPreset.toUpperCase()}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {['standard', 'pro', 'ultra'].map((p) => (
                      <button
                        key={p}
                        onClick={() => setQualityPreset(p)}
                        className={`py-3 px-1 rounded-xl text-[8px] font-black tracking-widest border transition-all ${
                          qualityPreset === p 
                            ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/20' 
                            : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {p.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between px-2">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Format Ekspor</span>
                     <span className="text-[10px] font-black text-indigo-500 tracking-widest">{exportFormat.toUpperCase()}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {['webm', 'webm-legacy', 'mp4'].map((fmt) => {
                      const mime = formats.find(f => f.value === fmt)?.mime || '';
                      const isSupported = MediaRecorder.isTypeSupported(mime);
                      return (
                        <button
                          key={fmt}
                          onClick={() => setExportFormat(fmt)}
                          disabled={!isSupported}
                          className={`py-3 px-1 rounded-xl text-[8px] font-black tracking-widest border transition-all ${
                            exportFormat === fmt 
                              ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/20' 
                              : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                          } ${!isSupported ? 'opacity-20 cursor-not-allowed grayscale' : ''}`}
                        >
                          {fmt.split('-')[0].toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between px-2">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lebar Aset</span>
                     <span className="text-[10px] font-black text-indigo-500 tracking-widest">{cameraSize}PX</span>
                  </div>
                  <input 
                    type="range" min="150" max="600" step="10" value={cameraSize}
                    onChange={(e) => setCameraSize(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                   <button 
                    onClick={() => setUseStudioFilter(!useStudioFilter)}
                    className={`py-3 px-2 rounded-xl text-[10px] font-black tracking-widest border transition-all ${useStudioFilter ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' : 'bg-white/5 border-white/5 text-slate-500'}`}
                   >
                     {useStudioFilter ? 'STUDIO: AKTIF' : 'STUDIO: MATI'}
                   </button>
                   <button 
                    onClick={centerCamera}
                    className="py-3 px-2 rounded-xl text-[10px] font-black tracking-widest border border-white/5 bg-white/5 text-slate-300 hover:bg-white/10"
                   >
                     PUSATKAN KAMERA
                   </button>
                </div>
              </div>
            </div>

            {/* Results Vault */}
            <div className="flex-1 p-8 bg-slate-900/50 backdrop-blur-3xl border border-white/5 rounded-[40px] flex flex-col min-h-[400px]">
               <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                     <div className="w-1.5 h-6 bg-emerald-500 rounded-full" />
                     <h3 className="text-white font-bold uppercase tracking-widest text-xs">Gudang Rekaman</h3>
                  </div>
                  <span className="px-3 py-1 bg-white/5 rounded-lg text-[8px] font-black text-slate-500 uppercase tracking-widest">{recordedItems.length} ASET</span>
               </div>

               <div className="space-y-4 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                  {recordedItems.length === 0 ? (
                    <div className="text-center py-20 bg-black/20 rounded-[32px] border border-dashed border-white/10">
                       <p className="text-[10px] text-slate-600 font-black uppercase tracking-widest">Sesi Rekaman Kosong</p>
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {recordedItems.map((item) => (
                        <motion.div 
                          key={item.id}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="p-4 bg-white/5 border border-white/5 rounded-2xl group hover:bg-white/10 transition-all cursor-pointer"
                          onClick={() => setPreviewItem(item.url)}
                        >
                           <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                 <Video className="w-3 h-3 text-indigo-400" />
                                 <span className="text-[10px] text-white font-bold uppercase">{new Date(item.timestamp).toLocaleTimeString()}</span>
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const a = document.createElement('a');
                                  a.href = item.url;
                                  a.download = `rec-${item.id}.webm`;
                                  a.click();
                                }}
                                className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg hover:bg-indigo-500 hover:text-white transition-all"
                              >
                                 <Download className="w-3.5 h-3.5" />
                              </button>
                           </div>
                           <div className="aspect-video bg-black rounded-lg overflow-hidden relative">
                              <video src={item.url} className="w-full h-full object-cover opacity-60" />
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                 <div className="p-2 bg-white text-black rounded-full shadow-xl">
                                    <Maximize className="w-4 h-4" />
                                 </div>
                              </div>
                           </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* Global Preview Modal */}
      <AnimatePresence>
        {previewItem && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-20 bg-black/95 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={`relative aspect-video bg-black rounded-[40px] overflow-hidden border border-white/10 shadow-3xl transition-all duration-500 ${previewSize === 'theater' ? 'w-[95vw] h-[95vh]' : 'w-full max-w-6xl'}`}
            >
               <video src={previewItem} controls autoPlay className="w-full h-full" />
               <div className="absolute top-8 right-8 flex items-center gap-3">
                  <button 
                    onClick={() => setPreviewSize(prev => prev === 'normal' ? 'theater' : 'normal')}
                    className="p-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl backdrop-blur-xl transition-all"
                    title={previewSize === 'theater' ? 'Ke Ukuran Normal' : 'Mode Teater'}
                  >
                    <Maximize className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={() => setPreviewItem(null)}
                    className="p-4 bg-white/10 hover:bg-red-500 text-white rounded-2xl backdrop-blur-xl transition-all"
                  >
                    <Trash2 className="w-6 h-6" />
                  </button>
               </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
