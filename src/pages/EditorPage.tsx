import React, { useState, useRef, useCallback } from 'react';
import { Upload, Download, Scissors, Image as ImageIcon, Video, Trash2, Zap, Layers, Sparkles, Crop } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Cropper from 'react-easy-crop';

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

export default function EditorPage() {
  const [source, setSource] = useState<string | null>(null);
  const [type, setType] = useState<'photo' | 'video' | null>(null);
  const [activeFilter, setActiveFilter] = useState('none');
  const [filterIntensity, setFilterIntensity] = useState(80);
  const [isProcessing, setIsProcessing] = useState(false);
  const [exportFormat, setExportFormat] = useState<string>('');
  const [isSplitScreen, setIsSplitScreen] = useState(false);
  
  // Cropping State
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isCropping, setIsCropping] = useState(false);
  const [croppedPixelArea, setCroppedPixelArea] = useState<any>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setSource(url);
    const isVideo = file.type.startsWith('video') || file.name.endsWith('.mov') || file.name.endsWith('.prores');
    setType(isVideo ? 'video' : 'photo');
    setExportFormat(isVideo ? 'video/mp4' : 'image/webp');
    setActiveFilter('none');
    setIsCropping(false);
  };

  const getFilterString = useCallback(() => {
    const filter = filters.find(f => f.id === activeFilter);
    if (!filter || !filter.template) return 'none';
    return filter.template(filterIntensity);
  }, [activeFilter, filterIntensity]);

  const onCropComplete = useCallback((_area: any, pixelArea: any) => {
    setCroppedPixelArea(pixelArea);
  }, []);

  const applyCrop = async () => {
    if (!source || !croppedPixelArea) return;
    setIsProcessing(true);
    try {
      const image = new Image();
      image.src = source;
      await new Promise((resolve) => (image.onload = resolve));

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = croppedPixelArea.width;
      canvas.height = croppedPixelArea.height;

      ctx.drawImage(
        image,
        croppedPixelArea.x,
        croppedPixelArea.y,
        croppedPixelArea.width,
        croppedPixelArea.height,
        0,
        0,
        croppedPixelArea.width,
        croppedPixelArea.height
      );

      const croppedUrl = canvas.toDataURL(exportFormat || 'image/png');
      setSource(croppedUrl);
      setIsCropping(false);
    } catch (e) {
      console.error("Cropping error:", e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExport = async () => {
    if (!source || !type) return;
    setIsProcessing(true);

    try {
      if (type === 'photo') {
        const canvas = canvasRef.current;
        const img = imageRef.current;
        if (!canvas || !img) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.filter = getFilterString();
        ctx.drawImage(img, 0, 0);

        const mimeType = exportFormat || 'image/webp';
        const extension = mimeType.split('/')[1];
        const exportedUrl = canvas.toDataURL(mimeType, 0.95);
        
        const link = document.createElement('a');
        link.href = exportedUrl;
        link.download = `vision-export-${Date.now()}.${extension}`;
        link.click();
      } else {
        const extension = exportFormat.split('/')[1] || 'mp4';
        const link = document.createElement('a');
        link.href = source;
        link.download = `vision-export-${Date.now()}.${extension}`;
        link.click();
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] p-4 md:p-10 lg:pl-10">
      <div className="max-w-6xl mx-auto space-y-8 md:space-y-10">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 md:gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-indigo-500 rounded-full" />
              <span className="text-[10px] font-black text-indigo-500 tracking-[0.4em] uppercase">Studio Kreatif</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase leading-tight md:leading-none">Editor Media</h1>
            <p className="text-slate-500 max-w-lg text-xs md:text-sm font-medium tracking-wide leading-relaxed">
              Unggah dan sempurnakan aset visual Anda dengan algoritma penilaian warna sinematik kami. Mendukung ProRes, WEBP, dan format resolusi tinggi lainnya.
            </p>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full md:w-auto px-8 py-4 bg-white text-black font-black rounded-2xl hover:bg-indigo-50 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-white/5 active:scale-95 text-xs uppercase tracking-widest"
             >
                <Upload className="w-4 h-4" />
                Impor Galeri
             </button>
             <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*,video/*,.mov,.prores,.webp" 
                onChange={handleFileChange}
                className="hidden" 
             />
          </div>
        </header>

        <div className="grid lg:grid-cols-12 gap-10">
          {/* Main Workspace */}
          <div className="lg:col-span-8 space-y-6">
            <div className="relative aspect-video rounded-[32px] md:rounded-[48px] bg-white/5 border border-white/5 overflow-hidden group shadow-2xl">
              {source ? (
                <>
                  {isCropping && type === 'photo' ? (
                    <div className="absolute inset-0 z-20">
                      <Cropper
                        image={source}
                        crop={crop}
                        zoom={zoom}
                        aspect={16 / 9}
                        onCropChange={setCrop}
                        onCropComplete={onCropComplete}
                        onZoomChange={setZoom}
                      />
                      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-4 z-30">
                        <button 
                          onClick={() => setIsCropping(false)}
                          className="px-6 py-2 bg-black/80 backdrop-blur-md text-white font-bold rounded-xl border border-white/10 hover:bg-black transition-all"
                        >
                          Batal
                        </button>
                        <button 
                          onClick={applyCrop}
                          disabled={isProcessing}
                          className="px-8 py-2 bg-indigo-500 text-white font-black rounded-xl hover:bg-indigo-400 transition-all shadow-xl shadow-indigo-500/20"
                        >
                          {isProcessing ? 'Memotong...' : 'Potong'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <AnimatePresence mode="wait">
                      <motion.div 
                        key={source}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="absolute inset-0 flex items-center justify-center p-4"
                      >
                        {type === 'photo' ? (
                          <img 
                            ref={imageRef}
                            src={source} 
                            alt="Workspace" 
                            style={{ filter: getFilterString() }}
                            className="max-w-full max-h-full object-contain transition-all duration-500 shadow-2xl"
                          />
                        ) : (
                          <div className={`w-full h-full flex gap-4 items-center justify-center ${isSplitScreen ? 'flex-row' : ''}`}>
                            {isSplitScreen && (
                              <div className="flex-1 flex flex-col items-center">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Original</span>
                                <video 
                                  src={source} 
                                  muted
                                  className="w-full h-full object-contain transition-all duration-500 shadow-2xl rounded-2xl border border-white/5"
                                  onPlay={(e) => {
                                    if (videoRef.current) videoRef.current.play();
                                  }}
                                  onPause={(e) => {
                                    if (videoRef.current) videoRef.current.pause();
                                  }}
                                  onSeeked={(e) => {
                                    if (videoRef.current) videoRef.current.currentTime = e.currentTarget.currentTime;
                                  }}
                                />
                              </div>
                            )}
                            <div className="flex-1 flex flex-col items-center">
                              {isSplitScreen && <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2">Edited</span>}
                              <video 
                                ref={videoRef}
                                src={source} 
                                controls
                                autoPlay
                                loop
                                style={{ filter: getFilterString() }}
                                className="w-full h-full object-contain transition-all duration-500 shadow-2xl rounded-2xl"
                              />
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  )}
                  
                  {!isCropping && (
                    <>
                      <div className="absolute top-4 left-4 md:top-8 md:left-8 flex flex-wrap items-center gap-2 md:gap-3">
                        <div className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-black/60 backdrop-blur-xl rounded-xl md:rounded-2xl border border-white/10 text-white shadow-2xl">
                          {type === 'photo' ? <ImageIcon className="w-3 md:w-3.5 h-3 md:h-3.5 text-indigo-400" /> : <Video className="w-3 md:w-3.5 h-3 md:h-3.5 text-indigo-400" />}
                          <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest">{type === 'photo' ? 'Snapshot HD' : 'Cinematic MP4'}</span>
                        </div>
                        {type === 'video' && (
                          <button 
                            onClick={() => setIsSplitScreen(!isSplitScreen)}
                            className={`flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 backdrop-blur-xl rounded-xl md:rounded-2xl border transition-all shadow-2xl ${isSplitScreen ? 'bg-indigo-500 border-indigo-400 text-white' : 'bg-white/10 border-white/10 text-slate-400 hover:text-white'}`}
                          >
                            <Zap className={`w-3 md:w-3.5 h-3 md:h-3.5 ${isSplitScreen ? 'text-white' : 'text-indigo-400'}`} />
                            <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest">{isSplitScreen ? 'Tutup Perbandingan' : 'Bandingkan Asli'}</span>
                          </button>
                        )}
                        {type === 'photo' && (
                          <button 
                            onClick={() => setIsCropping(true)}
                            className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-indigo-500/20 hover:bg-indigo-500 backdrop-blur-xl rounded-xl md:rounded-2xl border border-indigo-500/30 text-indigo-400 hover:text-white transition-all shadow-2xl"
                          >
                            <Crop className="w-3 md:w-3.5 h-3 md:h-3.5" />
                            <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest">Atur Crop</span>
                          </button>
                        )}
                      </div>

                      <button 
                        onClick={() => setSource(null)}
                        className="absolute top-4 right-4 md:top-8 md:right-8 p-3 md:p-4 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl md:rounded-2xl border border-red-500/20 backdrop-blur-xl transition-all shadow-2xl"
                      >
                        <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-6 cursor-pointer hover:bg-white/[0.02] transition-colors group"
                >
                  <div className="w-24 h-24 rounded-[32px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center group-hover:scale-110 group-hover:bg-indigo-500 transition-all duration-500">
                    <Scissors className="w-10 h-10 text-indigo-400 group-hover:text-white" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-white font-bold text-lg">Pilih Media untuk Mengedit</p>
                    <p className="text-slate-500 text-xs font-medium uppercase tracking-[0.2em]">Dukung ProRes, WEBP, PNG, MP4</p>
                  </div>
                </div>
              )}
            </div>

            {source && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-6 md:p-8 bg-white/5 border border-white/5 rounded-[32px] md:rounded-[40px] flex flex-col md:flex-row items-center justify-between gap-6"
                >
                  <div className="flex items-center gap-4 md:gap-6 w-full md:w-auto">
                     <div className="p-3 md:p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                        <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-indigo-400" />
                     </div>
                     <div>
                        <h4 className="text-white font-bold uppercase tracking-widest text-[10px] md:text-xs">Penjajaran AI Diaktifkan</h4>
                        <p className="text-slate-500 text-[10px] font-medium tracking-wide mt-1 uppercase">Output: {exportFormat.split('/')[1]?.toUpperCase() || 'HD'}</p>
                     </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                     <div className="flex bg-white/5 p-1 rounded-[16px] border border-white/5 w-full sm:w-auto justify-center">
                       {(type === 'photo' ? ['image/webp', 'image/png', 'image/jpeg'] : ['video/mp4', 'video/webm']).map((f) => (
                         <button
                           key={f}
                           onClick={() => setExportFormat(f)}
                           className={`px-3 md:px-4 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all ${exportFormat === f ? 'bg-indigo-500 text-white' : 'text-slate-500 hover:text-white'}`}
                         >
                           {f.split('/')[1]}
                         </button>
                       ))}
                     </div>

                     <button 
                       onClick={handleExport}
                       disabled={isProcessing}
                       className="w-full sm:w-auto px-10 py-4 bg-indigo-500 text-white font-black rounded-2xl hover:bg-indigo-400 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-indigo-500/20 active:scale-95 text-xs uppercase tracking-widest disabled:opacity-50"
                     >
                       <Download className="w-4 h-4" />
                       {isProcessing ? 'Sabar...' : `Ekspor ${exportFormat.split('/')[1]?.toUpperCase()}`}
                     </button>
                  </div>
                </motion.div>
            )}
          </div>

          {/* Controls Sidebar */}
          <div className="lg:col-span-4 space-y-6">
             <div className="p-6 md:p-10 bg-white/5 border border-white/5 rounded-[32px] md:rounded-[48px] backdrop-blur-md">
                <div className="flex items-center gap-4 mb-8 md:mb-10">
                  <div className="w-10 h-10 bg-indigo-500/20 rounded-2xl flex items-center justify-center border border-indigo-500/20">
                    <Layers className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-widest">Filter Estetik</h3>
                    <p className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">Kalibrasi Warna</p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between px-2">
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Intensitas</span>
                       <span className="text-[10px] font-black text-indigo-500 tracking-widest">{filterIntensity}%</span>
                    </div>
                    <input 
                      type="range" min="0" max="100" value={filterIntensity}
                      onChange={(e) => setFilterIntensity(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-4 md:grid-cols-3 gap-3">
                    {filters.map((f) => (
                      <button 
                        key={f.id}
                        onClick={() => setActiveFilter(f.id)}
                        className={`group relative aspect-square rounded-2xl border transition-all overflow-hidden ${activeFilter === f.id ? 'border-indigo-500 ring-4 ring-indigo-500/20' : 'border-white/5 hover:border-white/20'}`}
                      >
                         <div className="absolute inset-0 bg-slate-800" />
                         {source && type === 'photo' && (
                           <img 
                              src={source} 
                              alt="Preview" 
                              style={{ filter: f.template ? f.template(80) : 'none' }}
                              className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform"
                           />
                         )}
                         <div className="absolute inset-0 flex flex-col items-center justify-center p-2 bg-black/40">
                            <span className={`text-[8px] font-black uppercase tracking-widest ${activeFilter === f.id ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>{f.label}</span>
                         </div>
                      </button>
                    ))}
                  </div>
                </div>
             </div>

             <div className="p-6 md:p-8 bg-white/5 border border-white/5 rounded-[32px] md:rounded-[40px] flex flex-col items-center text-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                   <Zap className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                   <p className="text-white text-xs font-bold uppercase tracking-widest">Akselerasi GPU</p>
                   <p className="text-[10px] text-slate-500 font-medium tracking-wide mt-1">Pemrosesan real-time aktif.</p>
                </div>
             </div>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
