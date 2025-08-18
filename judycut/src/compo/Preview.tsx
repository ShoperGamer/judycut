// src/compo/Preview.tsx
import { useRef, useEffect, useState } from 'react';
import type { TimelineClip } from '../type';
import { useLanguage } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้
import { translations } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้

interface PreviewProps {
  currentClip: TimelineClip | null;
  onPlayPause: (playing: boolean) => void;
  onTimeUpdate: (time: number) => void;
  playing: boolean;
  seekTime: number | null;
  volume: number;
  currentTime: number;
}

const Preview = ({
  currentClip, 
  onPlayPause, 
  onTimeUpdate, 
  playing, 
  seekTime,
  volume,
  currentTime
}: PreviewProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // เพิ่มส่วนนี้
  const { language } = useLanguage();
  const t = translations[language];

  // ตั้งค่าความดังเสียง
  useEffect(() => {
    if (currentClip?.type === 'video' && videoRef.current) {
      videoRef.current.volume = volume;
    } else if (currentClip?.type === 'audio' && audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume, currentClip]);

  // อัพเดทตำแหน่งการเล่นเมื่อมีการ seek
  useEffect(() => {
    if (seekTime === null) return;
    if (!currentClip) return;

    if (currentClip.type === 'video' && videoRef.current) {
      if (!Number.isNaN(seekTime)) {
        videoRef.current.currentTime = seekTime;
      }
    } else if (currentClip.type === 'audio' && audioRef.current) {
      audioRef.current.currentTime = seekTime;
    }
  }, [seekTime, currentClip]);

  // ควบคุมการเล่น/หยุด
  useEffect(() => {
    if (!currentClip) return;

    const playMedia = async () => {
      try {
        if (currentClip.type === 'video' && videoRef.current) {
          await videoRef.current.play();
        } else if (currentClip.type === 'audio' && audioRef.current) {
          await audioRef.current.play();
        }
      } catch (e: any) {
        setError('Failed to play: ' + (e?.message || 'unknown error'));
        onPlayPause(false);
      }
    };

    if (playing) {
      void playMedia();
    } else {
      if (currentClip.type === 'video' && videoRef.current) {
        videoRef.current.pause();
      } else if (currentClip.type === 'audio' && audioRef.current) {
        audioRef.current.pause();
      }
    }
  }, [playing, currentClip, onPlayPause]);

  // รีเซ็ตเมื่อเปลี่ยนคลิป
  useEffect(() => {
    setError('');
    onTimeUpdate(0);
    setDuration(0);
    onPlayPause(false);
  }, [currentClip, onPlayPause, onTimeUpdate]);

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      document.documentElement.requestFullscreen().catch(e => {
        console.error('Fullscreen error:', e);
      });
    } else {
      document.exitFullscreen();
    }
    setIsFullscreen(!isFullscreen);
  };

  if (!currentClip) {
    return (
      <div className="flex-1 bg-gradient-to-br from-gray-900 to-gray-800 relative overflow-hidden flex items-center justify-center">
        <div className="text-center text-gray-500 p-8 max-w-md">
          <div className="i-lucide-play-circle text-5xl mx-auto mb-4 text-indigo-500 animate-pulse"></div>
          <h2 className="text-xl font-bold mb-2">{t.welcome}</h2> {/* แก้ไข */}
          <p className="mb-6 text-gray-400">{t.instruction}</p> {/* แก้ไข */}
          <div className="flex justify-center space-x-2">
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  const handleLoadedMetadata = () => {
    if (currentClip.type === 'video' && videoRef.current) {
      setDuration(videoRef.current.duration || 0);
    } else if (currentClip.type === 'audio' && audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleMediaTimeUpdate = () => {
    if (currentClip.type === 'video' && videoRef.current) {
      onTimeUpdate(videoRef.current.currentTime);
    } else if (currentClip.type === 'audio' && audioRef.current) {
      onTimeUpdate(audioRef.current.currentTime);
    }
  };

  const handleEnded = () => {
    onPlayPause(false);
    if (currentClip.type === 'video' && videoRef.current) {
      videoRef.current.currentTime = 0;
    } else if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    onTimeUpdate(0);
  };

  return (
    <div className="flex-1 bg-gradient-to-br from-gray-900 to-gray-800 relative overflow-hidden flex flex-col">
      {error && (
        <div className="bg-red-500 text-white p-3 text-center absolute top-0 left-0 right-0 z-50 animate-fadeIn">
          {error}
        </div>
      )}
      
      <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-1.5 rounded-full text-sm z-10 backdrop-blur-sm">
        <span className="truncate max-w-[100px] sm:max-w-none inline-block">{currentClip.name}</span> | {t[currentClip.type].toUpperCase()} {/* แก้ไข */}
      </div>
      
      <div className="flex-1 flex items-center justify-center p-4 relative">
        {currentClip.type === 'image' ? (
          <div className="relative max-h-[80vh] w-full flex justify-center">
            <img 
              src={currentClip.url}
              alt={currentClip.name}
              crossOrigin="anonymous"
              className="max-h-[50vh] sm:max-h-[70vh] w-auto max-w-full object-contain rounded-xl shadow-2xl transition-all duration-300"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '';
                setError('Failed to load image');
              }}
            />
          </div>
        ) : currentClip.type === 'audio' ? (
          <div className="w-full max-w-md bg-gradient-to-r from-indigo-900/50 to-purple-900/50 p-4 sm:p-6 rounded-xl backdrop-blur-sm">
            <div className="flex items-center mb-4">
              <span className="i-lucide-music text-3xl mr-3 text-indigo-300"></span>
              <div>
                <h3 className="font-bold truncate max-w-[150px] sm:max-w-none">{currentClip.name}</h3>
                <p className="text-sm text-gray-300">{t.audio} Clip</p> {/* แก้ไข */}
              </div>
            </div>
            <audio 
              ref={audioRef}
              src={currentClip.url}
              crossOrigin="anonymous"
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleMediaTimeUpdate}
              onEnded={handleEnded}
              controls
              className="w-full"
            />
          </div>
        ) : (
          <div className="relative w-full max-w-4xl group">
            <video 
              ref={videoRef}
              src={currentClip.url}
              crossOrigin="anonymous"
              className="w-full max-h-[50vh] sm:max-h-[70vh] object-contain rounded-xl shadow-2xl transition-all duration-300 group-hover:shadow-indigo-500/30"
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleMediaTimeUpdate}
              onEnded={handleEnded}
              onError={() => setError('Failed to load video')}
              controls={false}
            />
            <button
              onClick={toggleFullscreen}
              className="absolute bottom-4 right-4 bg-black/50 text-white p-2 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <span className="i-lucide-maximize"></span>
            </button>
          </div>
        )}
      </div>

      {(currentClip.type === 'video' || currentClip.type === 'audio') && (
        <div className="bg-gray-900/80 p-3 sm:p-4 border-t border-gray-700 backdrop-blur-sm">
          <div className="flex items-center gap-3 sm:gap-4 max-w-4xl mx-auto">
            <button 
              onClick={() => onPlayPause(!playing)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-lg transition-transform duration-200 hover:scale-105"
            >
              {playing ? (
                <span className="i-lucide-pause text-white text-xl"></span>
              ) : (
                <span className="i-lucide-play text-white text-xl"></span>
              )}
            </button>
            
            <div className="flex-1">
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={(e) => {
                  const time = parseFloat(e.target.value);
                  onTimeUpdate(time);
                  if (currentClip.type === 'video' && videoRef.current) {
                    videoRef.current.currentTime = time;
                  } else if (currentClip.type === 'audio' && audioRef.current) {
                    audioRef.current.currentTime = time;
                  }
                }}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-sm text-gray-400 mt-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ฟังก์ชันจัดรูปแบบเวลา (วินาที -> นาที:วินาที)
function formatTime(seconds: number): string {
  if (isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export default Preview;