import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Sidebar, TopBar, BottomNav } from './components/Navigation';
import CameraPage from './pages/CameraPage';
import DashboardPage from './pages/DashboardPage';
import EditorPage from './pages/EditorPage';
import RecorderPage from './pages/RecorderPage';
import { SearchProvider } from './context/SearchContext';

export default function App() {
  return (
    <Router>
      <SearchProvider>
        <div className="min-h-screen bg-[#050505] text-slate-100 font-sans selection:bg-indigo-500/30">
          {/* Immersive Atmospheric Layers */}
          <div className="fixed inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-[10%] right-[10%] w-[50%] h-[50%] bg-indigo-600/5 rounded-full blur-[140px]" />
            <div className="absolute bottom-[20%] left-[20%] w-[40%] h-[40%] bg-purple-600/5 rounded-full blur-[120px]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.02)_0%,transparent_70%)] opacity-50" />
          </div>

          <Sidebar />
          <BottomNav />
          
          <div className="md:pl-20 lg:pl-72 flex flex-col min-h-screen relative z-10 transition-all duration-500 pb-20 md:pb-0">
            <TopBar />
            
            <main className="flex-1 mt-20 md:mt-24 p-4 md:p-10">
              <div className="max-w-[1500px] mx-auto">
                <Routes>
                  <Route path="/" element={<CameraPage />} />
                  <Route path="/recorder" element={<RecorderPage />} />
                  <Route path="/editor" element={<EditorPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                </Routes>
              </div>
            </main>
          </div>

          <style dangerouslySetInnerHTML={{ __html: `
            .custom-scrollbar::-webkit-scrollbar {
              width: 5px;
              height: 5px;
            }
            .custom-scrollbar::-webkit-scrollbar-track {
              background: transparent;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb {
              background: rgba(255, 255, 255, 0.05);
              border-radius: 20px;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover {
              background: rgba(255, 255, 255, 0.1);
            }
            /* Hide scrollbar for Chrome, Safari and Opera */
            .no-scrollbar::-webkit-scrollbar {
              display: none;
            }
            /* Hide scrollbar for IE, Edge and Firefox */
            .no-scrollbar {
              -ms-overflow-style: none; /* IE and Edge */
              scrollbar-width: none; /* Firefox */
            }
          `}} />
        </div>
      </SearchProvider>
    </Router>
  );
}
