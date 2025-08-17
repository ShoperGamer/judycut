import React, { useState, useRef, useEffect } from 'react';
import MediaLibrary from './compo/MediaLibrary';
import Timeline from './compo/Timeline';
import ExportModal from './compo/ExportModal';
import Toolbar from './compo/Toolbar';
import Preview from './compo/Preview'; 
import ExportProgress from './compo/ExportProgress';
import type { MediaItem, TimelineClip } from './type'
import { Toaster, toast } from 'react-hot-toast';

const API_URL = "http://localhost:8080/api";

interface AppState {
  mediaFiles: MediaItem[];
  timelineClips: TimelineClip[];
}

const App: React.FC = () => {
  const [mediaFiles, setMediaFiles] = useState<MediaItem[]>([]);
  const [timelineClips, setTimelineClips] = useState<TimelineClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const previewRef = useRef<HTMLVideoElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  
  const [history, setHistory] = useState<AppState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  const saveStateToHistory = () => {
    const newState = { mediaFiles, timelineClips };
    const newHistory = [...history.slice(0, historyIndex + 1), newState];
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };
  
  const undoAction = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      const prevState = history[prevIndex];
      setMediaFiles(prevState.mediaFiles);
      setTimelineClips(prevState.timelineClips);
      setHistoryIndex(prevIndex);
      toast.success('Undo successful');
    }
  };
  
  const redoAction = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      const nextState = history[nextIndex];
      setMediaFiles(nextState.mediaFiles);
      setTimelineClips(nextState.timelineClips);
      setHistoryIndex(nextIndex);
      toast.success('Redo successful');
    }
  };
  
  useEffect(() => {
    saveStateToHistory();
  }, [mediaFiles, timelineClips]);

  const handleFileUpload = async (files: FileList) => {
    setIsUploading(true);
    const formData = new FormData();
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });

    try {
      const response = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData
      });
      
      const newMediaItems: MediaItem[] = await response.json();
      setMediaFiles(prev => [...prev, ...newMediaItems]);
      toast.success(`${files.length} files uploaded successfully`);
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('Upload failed. Please try again.');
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
        setExportProgress(prev => {
          const newProgress = prev + Math.floor(Math.random() * 10) + 1;
          return newProgress >= 100 ? 100 : newProgress;
        });
      }, 500);
      
      const response = await fetch(`${API_URL}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clips: timelineClips,
          resolution,
          frameRate
        })
      });

      clearInterval(progressInterval);
      setExportProgress(100);

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `video_export_${resolution}p_${frameRate}fps.mp4`;
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setIsExporting(false);
        toast.success('Export completed successfully!');
      }, 2000);
      
    } catch (error) {
      console.error('Export failed:', error);
      setIsExporting(false);
      toast.error('Export failed. Please try again.');
    }
  };

  const removeMediaFile = (mediaId: string) => {
    if (window.confirm('Are you sure you want to remove this media file?')) {
      setMediaFiles(prev => prev.filter(media => media.id !== mediaId));
      
      const clipsToRemove = timelineClips.filter(clip => clip.mediaId === mediaId);
      if (clipsToRemove.length > 0) {
        setTimelineClips(prev => prev.filter(clip => !clipsToRemove.some(c => c.id === clip.id)));
        if (selectedClipId && clipsToRemove.some(c => c.id === selectedClipId)) {
          setSelectedClipId(null);
        }
      }
      toast.success('Media removed successfully');
    }
  };

  const addToTimeline = (mediaId: string) => {
    const media = mediaFiles.find(m => m.id === mediaId);
    if (!media) return;
    
    let nextPosition = 0;
    if (timelineClips.length > 0) {
      const lastClip = timelineClips[timelineClips.length - 1];
      nextPosition = lastClip.timelinePosition + (lastClip.endTime - lastClip.startTime) * 10 + 20;
    }
    
    const newClip: TimelineClip = {
      id: `clip-${Date.now()}`,
      mediaId,
      startTime: 0,
      endTime: media.duration || 10,
      timelinePosition: nextPosition,
      volume: 1,
      speed: 1,
      name: media.name,
      type: media.type,
      url: media.url
    };
    
    setTimelineClips(prev => [...prev, newClip]);
    toast.success('Added to timeline');
  };

  const removeClip = (clipId: string) => {
    if (window.confirm('Are you sure you want to remove this clip from the timeline?')) {
      setTimelineClips(prev => prev.filter(clip => clip.id !== clipId));
      if (selectedClipId === clipId) setSelectedClipId(null);
      toast.success('Clip removed from timeline');
    }
  };

  const moveClip = (clipId: string, newPosition: number) => {
    setTimelineClips(prev => 
      prev.map(clip => 
        clip.id === clipId ? { ...clip, timelinePosition: newPosition } : clip
      )
    );
  };

  const adjustVolume = (clipId: string, volume: number) => {
    setTimelineClips(prev => 
      prev.map(clip => 
        clip.id === clipId ? { ...clip, volume } : clip
      )
    );
  };

  const adjustSpeed = (clipId: string, speed: number) => {
    setTimelineClips(prev => 
      prev.map(clip => 
        clip.id === clipId ? { ...clip, speed } : clip
      )
    );
  };

  const trimClip = (clipId: string, start: number, end: number) => {
    setTimelineClips(prev => 
      prev.map(clip => 
        clip.id === clipId ? { ...clip, startTime: start, endTime: end } : clip
      )
    );
    toast.success('Clip trimmed successfully');
  };

  const extractAudio = (clipId: string) => {
    const clip = timelineClips.find(c => c.id === clipId);
    if (!clip || clip.type !== 'video') return;
    
    const newPosition = clip.timelinePosition + (clip.endTime - clip.startTime) * 10 + 20;
    
    const newClip: TimelineClip = {
      id: `audio-${Date.now()}`,
      mediaId: clip.mediaId,
      startTime: clip.startTime,
      endTime: clip.endTime,
      timelinePosition: newPosition,
      volume: 1,
      speed: 1,
      name: `Audio from ${clip.name}`,
      type: 'audio',
      url: clip.url
    };
    
    setTimelineClips(prev => [...prev, newClip]);
    toast.success('Audio extracted successfully');
  };

  const currentClip = selectedClipId 
    ? timelineClips.find(clip => clip.id === selectedClipId) ?? null
    : timelineClips[0] ?? null;

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white">
      <Toaster position="top-right" toastOptions={{
        duration: 3000,
        style: {
          background: '#1f2937',
          color: '#fff',
          padding: '16px',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)'
        },
      }} />
      
      <Toolbar 
        onUpload={handleFileUpload} 
        onExport={() => setIsExportModalOpen(true)}
        onUndo={undoAction}
        onRedo={redoAction}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        isUploading={isUploading}
      />
      
      <div className="flex flex-1 overflow-hidden">
        <MediaLibrary 
          mediaFiles={mediaFiles} 
          onAddToTimeline={addToTimeline}
          onRemoveMedia={removeMediaFile}
          isUploading={isUploading}
        />
        
        <div className="flex flex-col flex-1">
          <Preview 
            ref={previewRef} 
            currentClip={currentClip}
          />
          
          <Timeline 
            clips={timelineClips}
            selectedClipId={selectedClipId}
            onSelectClip={setSelectedClipId}
            onRemoveClip={removeClip}
            onMoveClip={moveClip}
            onAdjustVolume={adjustVolume}
            onAdjustSpeed={adjustSpeed}
            onTrimClip={trimClip}
            onExtractAudio={extractAudio}
          />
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

export default App;