// src/compo/Timeline.tsx
import React, { useState, useRef, useEffect } from 'react';
import type { TimelineClip } from '../type';
import { PIXELS_PER_SECOND } from '../constants';
import { useLanguage } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้
import { translations } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้

interface TimelineProps {
  clips: TimelineClip[];
  selectedClipId: string | null;
  onSelectClip: (id: string) => void;
  onRemoveClip: (id: string) => void;
  onMoveClip: (id: string, newTime: number) => void;
  onTrimClip: (id: string, start: number, end: number) => void;
  onExtractAudio: (id: string) => void;
  onSeek: (time: number) => void;
  currentTime: number;
  playing: boolean;
}

const Timeline: React.FC<TimelineProps> = ({
  clips,
  selectedClipId,
  onSelectClip,
  onRemoveClip,
  onMoveClip,
  onTrimClip,
  onExtractAudio,
  onSeek,
  currentTime,
  playing,
}) => {
  const [draggingClip, setDraggingClip] = useState<{ id: string; offsetX: number } | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // เพิ่มส่วนนี้
  const { language } = useLanguage();
  const t = translations[language];

  useEffect(() => {
    if (selectedClipId) {
      const c = clips.find((x) => x.id === selectedClipId);
      if (c) {
        setTrimStart(c.startTime);
        setTrimEnd(c.endTime);
      }
    }
  }, [selectedClipId, clips]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const positionPx = Math.max(0, e.clientX - rect.left);
    const time = positionPx / PIXELS_PER_SECOND;
    onSeek(time);
  };

  const handleMouseDownClip = (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>,
    clipId: string
  ) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const offsetX = e.clientX - rect.left - getClipLeftPx(clipId);
    setDraggingClip({ id: clipId, offsetX });
    onSelectClip(clipId);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!draggingClip || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const newLeftPx = Math.max(0, e.clientX - rect.left - draggingClip.offsetX);
    const newTime = newLeftPx / PIXELS_PER_SECOND;

    const moved = clips.find((c) => c.id === draggingClip.id);
    if (!moved) return;

    // ความกว้างเป็น px
    const clipWidthPx = (moved.endTime - moved.startTime) * PIXELS_PER_SECOND;

    // กันชนไม่ให้ชนคลิปอื่น (ใช้หน่วย px ทั้งหมด)
    let validLeftPx = newLeftPx;
    const otherClips = clips.filter((c) => c.id !== draggingClip.id);
    for (const c of otherClips) {
      const otherStartPx = c.timelinePosition * PIXELS_PER_SECOND;
      const otherEndPx = otherStartPx + (c.endTime - c.startTime) * PIXELS_PER_SECOND;
      if (newLeftPx < otherEndPx && newLeftPx + clipWidthPx > otherStartPx) {
        validLeftPx = otherEndPx + 1 * PIXELS_PER_SECOND * 0.1; // buffer 0.1s
      }
    }

    onMoveClip(draggingClip.id, validLeftPx / PIXELS_PER_SECOND);
    setDraggingClip(null);
  };

  const getClipLeftPx = (clipId: string) => {
    const c = clips.find((x) => x.id === clipId);
    if (!c) return 0;
    return c.timelinePosition * PIXELS_PER_SECOND;
  };

  const handleTrim = () => {
    if (selectedClipId) onTrimClip(selectedClipId, trimStart, trimEnd);
  };

  const videoClips = clips
    .filter((c) => c.type === 'video' || c.type === 'image')
    .sort((a, b) => a.timelinePosition - b.timelinePosition);

  const audioClips = clips
    .filter((c) => c.type === 'audio')
    .sort((a, b) => a.timelinePosition - b.timelinePosition);

  const totalDurationSec = Math.max(
    ...clips.map((c) => c.timelinePosition + (c.endTime - c.startTime) / Math.max(c.speed || 1, 1)),
    0
  );
  const totalWidthPx = totalDurationSec * PIXELS_PER_SECOND;

  return (
    <div className="bg-gray-800/80 backdrop-blur-sm border-t border-gray-700">
      <div className="flex items-center px-4 py-3 text-sm text-gray-300 bg-gray-900/50">
        <div className="mr-4">{t.duration}: {totalDurationSec.toFixed(2)}s</div> {/* แก้ไข */}
        <div>{t.cursor}: {currentTime.toFixed(2)}s</div> {/* แก้ไข */}
        <div className="ml-auto">
          {selectedClipId && (
            <button
              onClick={() => onRemoveClip(selectedClipId)}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 rounded-lg transition-all duration-200 hover:scale-105"
            >
              {t.removeClip} {/* แก้ไข */}
            </button>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative overflow-x-auto overflow-y-hidden h-48 bg-gradient-to-b from-gray-900 to-gray-800"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        {/* playhead */}
        <div
          className="absolute top-0 bottom-0 w-1 bg-blue-400 pointer-events-none shadow-lg"
          style={{ 
            left: `${currentTime * PIXELS_PER_SECOND}px`,
            boxShadow: '0 0 10px rgba(56, 189, 248, 0.7)'
          }}
        >
          <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-blue-400 rounded-full"></div>
        </div>

        {/* วิดีโอ/รูปภาพ */}
        <div className="relative h-24 border-b border-gray-700">
          {videoClips.map((clip) => {
            const left = clip.timelinePosition * PIXELS_PER_SECOND;
            const width = (clip.endTime - clip.startTime) * PIXELS_PER_SECOND;
            const selected = clip.id === selectedClipId;
            return (
              <div
                key={clip.id}
                onMouseDown={(e) => handleMouseDownClip(e, clip.id)}
                className={`absolute top-2 h-20 rounded-xl shadow-md cursor-move transition-all duration-200 hover:shadow-lg hover:z-10 ${
                  selected 
                    ? 'ring-2 ring-yellow-400 bg-gradient-to-br from-amber-600/80 to-yellow-600/80' 
                    : 'bg-gradient-to-br from-orange-600/70 to-amber-600/70'
                }`}
                style={{ left: `${left}px`, width: `${width}px` }}
                title={`${clip.name} - ${(clip.endTime - clip.startTime).toFixed(2)}s`}
              >
                <div className="px-3 py-2 text-xs font-medium truncate">
                  {clip.name} • {(clip.endTime - clip.startTime).toFixed(2)}s
                </div>
              </div>
            );
          })}
        </div>

        {/* เสียง */}
        <div className="relative h-24">
          {audioClips.map((clip) => {
            const left = clip.timelinePosition * PIXELS_PER_SECOND;
            const width = (clip.endTime - clip.startTime) * PIXELS_PER_SECOND;
            const selected = clip.id === selectedClipId;
            return (
              <div
                key={clip.id}
                onMouseDown={(e) => handleMouseDownClip(e, clip.id)}
                className={`absolute top-2 h-20 rounded-xl shadow-md cursor-move transition-all duration-200 hover:shadow-lg hover:z-10 ${
                  selected 
                    ? 'ring-2 ring-green-400 bg-gradient-to-br from-emerald-600/80 to-teal-600/80' 
                    : 'bg-gradient-to-br from-emerald-600/70 to-teal-600/70'
                }`}
                style={{ left: `${left}px`, width: `${width}px` }}
                title={`${clip.name} - Vol: ${(clip.volume * 100).toFixed(0)}% - Speed: ${(clip.speed || 1).toFixed(2)}x`}
              >
                <div className="px-3 py-2 text-xs font-medium truncate">
                  {clip.name} • Vol: {(clip.volume * 100).toFixed(0)}% • Speed: {(clip.speed || 1).toFixed(2)}x
                </div>
              </div>
            );
          })}
        </div>

        {/* ความกว้างรวม */}
        <div style={{ width: `${totalWidthPx + 200}px`, height: 1 }} />
      </div>

      {/* Trim controls */}
      {selectedClipId && (
        <div className="px-4 py-3 border-t border-gray-700 text-sm bg-gray-900/50 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1 text-gray-300">{t.start}</label> {/* แก้ไข */}
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  type="number"
                  step="0.05"
                  value={trimStart}
                  onChange={(e) => setTrimStart(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div>
                <label className="block mb-1 text-gray-300">{t.end}</label> {/* แก้ไข */}
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  type="number"
                  step="0.05"
                  value={trimEnd}
                  onChange={(e) => setTrimEnd(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={handleTrim}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 rounded-lg transition-all duration-200 hover:scale-105"
              >
                {t.trim} {/* แก้ไข */}
              </button>
              <button
                onClick={() => onExtractAudio(selectedClipId)}
                className="px-4 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 rounded-lg transition-all duration-200 hover:scale-105"
              >
                {t.extractAudio} {/* แก้ไข */}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Timeline;