// src/App.tsx
import React, { useState, useEffect } from 'react';
import MediaLibrary from './compo/MediaLibrary';
import Timeline from './compo/Timeline';
import ExportModal from './compo/ExportModal';
import Toolbar from './compo/Toolbar';
import Preview from './compo/Preview';
import ExportProgress from './compo/ExportProgress';
import type { MediaItem, TimelineClip } from './type';
import { Toaster, toast } from 'react-hot-toast';
import { PIXELS_PER_SECOND } from './constants';
import { LanguageProvider, useLanguage,  translations } from './compo/LanguageContext';

const API_URL = 'http://localhost:8080/api';

interface AppState {
  mediaFiles: MediaItem[];
  timelineClips: TimelineClip[];
}

const toAbsoluteUrl = (url: string) => {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_URL}/media/${url.split('/').pop()}`;
};

// เปลี่ยนชื่อคอมโพเนนต์หลักเพื่อหลีกเลี่ยงการซ้ำชื่อ
const MainApp: React.FC = () => {
  const [mediaFiles, setMediaFiles] = useState<MediaItem[]>([]);
  const [timelineClips, setTimelineClips] = useState<TimelineClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const [history, setHistory] = useState<AppState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekTime, setSeekTime] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const { language, setLanguage } = useLanguage(); // แก้ไขเป็น setLanguage
  const t = translations[language];

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'th' : 'en');
  };

  const saveStateToHistory = () => {
    const newState = { mediaFiles, timelineClips };
    const newHistory = [...history.slice(0, historyIndex + 1), newState];
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setMediaFiles(prevState.mediaFiles);
      setTimelineClips(prevState.timelineClips);
      setHistoryIndex(historyIndex - 1);
      toast.success(t.undoSuccess);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setMediaFiles(nextState.mediaFiles);
      setTimelineClips(nextState.timelineClips);
      setHistoryIndex(historyIndex + 1);
      toast.success(t.redoSuccess);
    }
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const getMediaDuration = (url: string): Promise<number> => {
    return new Promise((resolve) => {
      const el = document.createElement('video');
      el.src = url;
      el.preload = 'metadata';
      el.onloadedmetadata = () => resolve(el.duration || 0);
      el.onerror = () => resolve(0);
    });
  };

  const handleFileUpload = async (files: FileList) => {
    setIsUploading(true);
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append('files', file));

    try {
      const resp = await fetch(`${API_URL}/upload`, { 
        method: 'POST', 
        body: formData 
      });
      
      if (!resp.ok) throw new Error(await resp.text());
      const items: MediaItem[] = await resp.json();

      const fixed = await Promise.all(
        items.map(async (m) => {
          const url = toAbsoluteUrl(m.url);
          let duration = 0;
          if (m.type === 'video' || m.type === 'audio') {
            duration = await getMediaDuration(url);
          } else if (m.type === 'image') {
            duration = 5;
          }
          return { ...m, url, duration } as MediaItem & { duration?: number };
        })
      );

      setMediaFiles((prev) => [...prev, ...fixed]);
      toast.success(`${files.length} ${t.uploadSuccess}`);
      saveStateToHistory();
    } catch (e: any) {
      console.error(e);
      toast.error(`${t.uploadFailed}: ${e.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleExport = async (resolution: string, frameRate: number) => {
    setIsExportModalOpen(false);
    setIsExporting(true);
    setExportProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setExportProgress((p) => (p >= 95 ? p : Math.min(95, p + Math.floor(Math.random() * 7) + 1)));
      }, 500);

      const resp = await fetch(`${API_URL}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          clips: timelineClips, 
          resolution, 
          frameRate 
        }),
      });

      clearInterval(progressInterval);
      if (!resp.ok) throw new Error(await resp.text());
      setExportProgress(100);

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `video_export_${resolution}_${frameRate}fps.mp4`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setIsExporting(false);
        toast.success(t.exportSuccess);
      }, 1000);
    } catch (e: any) {
      console.error(e);
      setIsExporting(false);
      toast.error(`${t.exportFailed}: ${e.message}`);
    }
  };

  const addToTimeline = (mediaId: string) => {
    const media = mediaFiles.find((m) => m.id === mediaId);
    if (!media) return;

    let nextPos = 0;
    if (timelineClips.length > 0) {
      const last = timelineClips[timelineClips.length - 1];
      nextPos = last.timelinePosition + (last.endTime - last.startTime) / last.speed;
    }

    const duration = media.duration ?? 0;
    const newClip: TimelineClip = {
      id: `clip-${Date.now()}`,
      mediaId,
      startTime: 0,
      endTime: duration,
      timelinePosition: nextPos,
      volume: 1,
      speed: 1,
      name: media.name,
      type: media.type,
      url: media.url,
    };

    setTimelineClips((prev) => [...prev, newClip]);
    saveStateToHistory();
    toast.success(t.addedToTimeline);
  };

  const removeClip = (clipId: string) => {
    setTimelineClips((prev) => prev.filter((c) => c.id !== clipId));
    if (selectedClipId === clipId) setSelectedClipId(null);
    saveStateToHistory();
    toast.success(t.clipRemoved);
  };

  const removeMedia = (mediaId: string) => {
    setMediaFiles(prev => prev.filter(m => m.id !== mediaId));
    
    setTimelineClips(prev => {
      const newClips = prev.filter(c => c.mediaId !== mediaId);
      if (selectedClipId && !newClips.some(c => c.id === selectedClipId)) {
        setSelectedClipId(null);
      }
      return newClips;
    });
    
    saveStateToHistory();
    toast.success(t.mediaRemoved);
  };

  const moveClip = (clipId: string, newTime: number) => {
    setTimelineClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, timelinePosition: newTime } : c))
    );
    saveStateToHistory();
  };

  const adjustVolume = (clipId: string, volume: number) => {
    setTimelineClips((prev) => prev.map((c) => (c.id === clipId ? { ...c, volume } : c)));
    saveStateToHistory();
  };

  const adjustSpeed = (clipId: string, speed: number) => {
    setTimelineClips((prev) => prev.map((c) => (c.id === clipId ? { ...c, speed } : c)));
    saveStateToHistory();
  };

  const trimClip = (clipId: string, start: number, end: number) => {
    setTimelineClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, startTime: start, endTime: end } : c))
    );
    saveStateToHistory();
    toast.success(t.clipTrimmed);
  };

  const extractAudio = (clipId: string) => {
    const clip = timelineClips.find((c) => c.id === clipId);
    if (!clip || clip.type !== 'video') return;

    const newPos = clip.timelinePosition + (clip.endTime - clip.startTime) / clip.speed;
    const newClip: TimelineClip = {
      id: `audio-${Date.now()}`,
      mediaId: clip.mediaId,
      startTime: clip.startTime,
      endTime: clip.endTime,
      timelinePosition: newPos,
      volume: 1,
      speed: 1,
      name: `${t.audio} ${t.from} ${clip.name}`,
      type: 'audio',
      url: clip.url,
    };
    setTimelineClips((prev) => [...prev, newClip]);
    saveStateToHistory();
    toast.success(t.audioExtracted);
  };

  const autoArrangeClips = () => {
    const sortedClips = [...timelineClips].sort((a, b) => 
      a.timelinePosition - b.timelinePosition
    );
    
    let currentPosition = 0;
    const newClips = sortedClips.map(clip => {
      const newClip = {
        ...clip,
        timelinePosition: currentPosition
      };
      currentPosition += (clip.endTime - clip.startTime) / clip.speed;
      return newClip;
    });
    
    setTimelineClips(newClips);
    saveStateToHistory();
    toast.success(t.clipsArranged);
  };

  const playTimeline = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    
    setPlaying(true);
    let current = 0;
    const duration = timelineClips.reduce((total, clip) => {
      return Math.max(total, clip.timelinePosition + (clip.endTime - clip.startTime) / clip.speed);
    }, 0);
    
    const interval = setInterval(() => {
      if (current >= duration) {
        clearInterval(interval);
        setPlaying(false);
        setCurrentTime(0);
        return;
      }
      
      setCurrentTime(current);
      current += 0.1;
    }, 100);
  };

  const currentClip = selectedClipId
    ? timelineClips.find((c) => c.id === selectedClipId) ?? null
    : timelineClips[0] ?? null;

  const handlePlayPause = (isPlaying: boolean) => setPlaying(isPlaying);
  const handleTimeUpdate = (t: number) => setCurrentTime(t);
  const handleSeek = (t: number) => {
    setSeekTime(t);
    setTimeout(() => setSeekTime(null), 50);
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white overflow-hidden">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 2500,
          style: { 
            background: 'linear-gradient(to right, #1f2937, #111827)',
            color: '#fff',
            padding: '16px 20px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
          },
        }}
      />

      <Toolbar
        onUpload={handleFileUpload}
        onExport={() => setIsExportModalOpen(true)}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        isUploading={isUploading}
        onAutoArrange={autoArrangeClips}
        onPlayTimeline={playTimeline}
        isPlaying={playing}
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isSidebarOpen={isSidebarOpen}
        toggleLanguage={toggleLanguage} // เพิ่ม prop นี้
        currentLanguage={language} // เพิ่ม prop นี้
      />

      <div className="flex flex-1 overflow-hidden">
        {isSidebarOpen && (
          <div className="w-64 xl:w-72 bg-gray-800/80 backdrop-blur-lg border-r border-gray-700 overflow-y-auto transition-all duration-300 ease-in-out">
            <MediaLibrary
              mediaFiles={mediaFiles}
              onAddToTimeline={addToTimeline}
              onRemoveMedia={removeMedia}
              isUploading={isUploading}
              onUpload={handleFileUpload}
            />
          </div>
        )}

        <div className="flex flex-col flex-1 w-full overflow-hidden">
          <Preview
            currentClip={currentClip}
            onPlayPause={handlePlayPause}
            onTimeUpdate={handleTimeUpdate}
            playing={!!playing}
            seekTime={seekTime}
            volume={currentClip?.volume ?? 1}
            currentTime={currentTime}
          />

          <div className="flex-1 flex flex-col">
            <Timeline
              clips={timelineClips}
              selectedClipId={selectedClipId}
              onSelectClip={setSelectedClipId}
              onRemoveClip={removeClip}
              onMoveClip={moveClip}
              onTrimClip={trimClip}
              onExtractAudio={extractAudio}
              onSeek={handleSeek}
              currentTime={currentTime}
              playing={playing}
            />
          </div>
        </div>
      </div>

      {isExportModalOpen && (
        <ExportModal 
          onClose={() => setIsExportModalOpen(false)} 
          onExport={handleExport} 
        />
      )}

      {isExporting && <ExportProgress progress={exportProgress} />}
    </div>
  );
};

// เปลี่ยนชื่อคอมโพเนนต์หลัก
const App: React.FC = () => {
  return (
    <LanguageProvider>
      <MainApp /> {/* ใช้ชื่อคอมโพเนนต์ที่เปลี่ยนแล้ว */}
    </LanguageProvider>
  );
};

export default App;