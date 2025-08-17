import React, { useState, useRef, useEffect } from 'react';
import type { TimelineClip } from '../type';

interface TimelineProps {
  clips: TimelineClip[];
  selectedClipId: string | null;
  onSelectClip: (id: string) => void;
  onRemoveClip: (id: string) => void;
  onMoveClip: (id: string, newPosition: number) => void;
  onAdjustVolume: (id: string, volume: number) => void;
  onAdjustSpeed: (id: string, speed: number) => void;
  onTrimClip: (id: string, start: number, end: number) => void;
  onExtractAudio: (id: string) => void;
}

const Timeline: React.FC<TimelineProps> = ({
  clips,
  selectedClipId,
  onSelectClip,
  onRemoveClip,
  onMoveClip,
  onAdjustVolume,
  onAdjustSpeed,
  onTrimClip,
  onExtractAudio
}) => {
  const [draggingClip, setDraggingClip] = useState<{id: string, offset: number} | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(10);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  
  useEffect(() => {
    if (selectedClipId) {
      const clip = clips.find(c => c.id === selectedClipId);
      if (clip) {
        setTrimStart(clip.startTime);
        setTrimEnd(clip.endTime);
      }
    }
  }, [selectedClipId, clips]);

  const handleDragStart = (e: React.DragEvent, clipId: string) => {
    setDraggingClip({ id: clipId, offset: e.clientX });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!timelineRef.current) return;
    
    const rect = timelineRef.current.getBoundingClientRect();
    const position = Math.max(0, e.clientX - rect.left);
    setCurrentTime(position / 10);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggingClip || !timelineRef.current) return;
    
    const rect = timelineRef.current.getBoundingClientRect();
    const newPosition = Math.max(0, e.clientX - rect.left);
    
    const movedClip = clips.find(c => c.id === draggingClip.id);
    if (!movedClip) return;
    
    const clipWidth = (movedClip.endTime - movedClip.startTime) * 10;
    let validPosition = newPosition;
    
    const otherClips = clips.filter(c => c.id !== draggingClip.id);
    for (const clip of otherClips) {
      const otherClipStart = clip.timelinePosition;
      const otherClipEnd = otherClipStart + (clip.endTime - clip.startTime) * 10;
      
      if (newPosition < otherClipEnd && newPosition + clipWidth > otherClipStart) {
        validPosition = otherClipEnd + 10;
        break;
      }
    }
    
    onMoveClip(draggingClip.id, validPosition);
    setDraggingClip(null);
    setCurrentTime(0);
  };

  const handleTrim = () => {
    if (selectedClipId) {
      onTrimClip(selectedClipId, trimStart, trimEnd);
    }
  };

  const videoClips = clips
    .filter(clip => clip.type === 'video' || clip.type === 'image')
    .sort((a, b) => a.timelinePosition - b.timelinePosition);
  
  const audioClips = clips
    .filter(clip => clip.type === 'audio')
    .sort((a, b) => a.timelinePosition - b.timelinePosition);
    
  const totalDuration = Math.max(
    ...clips.map(clip => clip.timelinePosition + (clip.endTime - clip.startTime) * 10),
    0
  );

  return (
    <div className="bg-gray-800/90 p-4 border-t border-gray-700 backdrop-blur-sm">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-xl font-bold flex items-center">
          <span className="i-lucide-timeline mr-2 text-indigo-400"></span>
          Timeline
        </h2>
        {clips.length > 0 && (
          <div className="text-sm text-gray-400 flex items-center">
            <span className="i-lucide-clock mr-1"></span>
            Duration: {(totalDuration / 10).toFixed(1)}s
          </div>
        )}
      </div>
      
      <div 
        ref={timelineRef}
        className="bg-gradient-to-b from-gray-900 to-gray-800 rounded-lg relative overflow-x-auto shadow-inner"
        style={{ height: '240px' }}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragLeave={() => setCurrentTime(0)}
      >
        {clips.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <div className="i-lucide-move-horizontal text-4xl mx-auto mb-3 text-gray-600"></div>
              <p>Drag media here to start editing</p>
            </div>
          </div>
        ) : (
          <>
            {/* Timeline ruler */}
            <div className="absolute top-0 left-0 w-full h-8 bg-gradient-to-b from-gray-800 to-gray-900 flex text-xs z-10">
              {Array.from({ length: Math.ceil(totalDuration / 80) + 1 }).map((_, i) => (
                <div 
                  key={i} 
                  className="border-r border-gray-600 relative flex-1" 
                >
                  <div className="absolute top-1 left-1 text-gray-400">{i}s</div>
                  {[...Array(4)].map((_, j) => (
                    <div 
                      key={j} 
                      className="absolute top-0 h-2 border-r border-gray-600" 
                      style={{ left: `${(j+1)*20}px` }}
                    ></div>
                  ))}
                </div>
              ))}
            </div>
            
            {/* Playhead */}
            {currentTime > 0 && (
              <div 
                className="absolute top-0 h-full w-0.5 bg-indigo-400 z-20"
                style={{ left: `${currentTime * 10}px` }}
              >
                <div className="absolute top-0 w-3 h-3 bg-indigo-400 rounded-full -ml-1.5 -mt-1.5"></div>
              </div>
            )}
            
            {/* Video Track */}
            <div className="absolute top-8 left-0 w-full h-20 mt-2">
              <div className="text-xs text-gray-400 mb-1 flex items-center">
                <span className="i-lucide-film mr-1"></span>
                Video Track
              </div>
              <div className="relative h-full">
                {videoClips.map(clip => (
                  <div
                    key={clip.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, clip.id)}
                    onClick={() => onSelectClip(clip.id)}
                    className={`absolute h-16 rounded-lg overflow-hidden cursor-move transition-all duration-200 shadow-lg
                      ${selectedClipId === clip.id ? 'ring-2 ring-indigo-500 scale-[1.02] z-10' : 'ring-1 ring-gray-600'}
                      ${clip.type === 'video' ? 'bg-gradient-to-br from-blue-900 to-blue-800' : 'bg-gradient-to-br from-green-900 to-green-800'}`}
                    style={{ 
                      left: `${clip.timelinePosition}px`, 
                      width: `${(clip.endTime - clip.startTime) * 10}px`,
                      minWidth: '40px'
                    }}
                  >
                    <div className="h-6 px-2 flex items-center bg-black bg-opacity-50 truncate text-xs">
                      <span className="truncate flex-1">{clip.name}</span>
                      <span className="ml-2 bg-black/30 px-1 rounded text-xs">
                        {((clip.endTime - clip.startTime) / clip.speed).toFixed(1)}s
                      </span>
                    </div>
                    <div className="p-1 text-xs flex justify-between">
                      <div>
                        {clip.type === 'video' && <span className="i-lucide-film mr-1"></span>}
                        {clip.type === 'image' && <span className="i-lucide-image mr-1"></span>}
                      </div>
                      <div>
                        Vol: {(clip.volume * 100).toFixed(0)}% | 
                        Speed: {clip.speed}x
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Audio Track */}
            <div className="absolute top-28 left-0 w-full h-20 mt-2">
              <div className="text-xs text-gray-400 mb-1 flex items-center">
                <span className="i-lucide-music mr-1"></span>
                Audio Track
              </div>
              <div className="relative h-full">
                {audioClips.map(clip => (
                  <div
                    key={clip.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, clip.id)}
                    onClick={() => onSelectClip(clip.id)}
                    className={`absolute h-16 rounded-lg overflow-hidden cursor-move transition-all duration-200 shadow-lg
                      ${selectedClipId === clip.id ? 'ring-2 ring-indigo-500 scale-[1.02] z-10' : 'ring-1 ring-gray-600'}
                      bg-gradient-to-br from-purple-900 to-purple-800`}
                    style={{ 
                      left: `${clip.timelinePosition}px`, 
                      width: `${(clip.endTime - clip.startTime) * 10}px`,
                      minWidth: '40px'
                    }}
                  >
                    <div className="h-6 px-2 flex items-center bg-black bg-opacity-50 truncate text-xs">
                      <span className="truncate flex-1">{clip.name}</span>
                      <span className="ml-2 bg-black/30 px-1 rounded text-xs">
                        {((clip.endTime - clip.startTime) / clip.speed).toFixed(1)}s
                      </span>
                    </div>
                    <div className="p-1 text-xs flex justify-between">
                      <div>
                        <span className="i-lucide-music mr-1"></span>
                      </div>
                      <div>
                        Vol: {(clip.volume * 100).toFixed(0)}% | 
                        Speed: {clip.speed}x
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
      
      {/* Clip controls */}
      {selectedClipId && (
        <div className="mt-4 p-4 bg-gradient-to-br from-gray-700 to-gray-800 rounded-lg border border-gray-600">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold flex items-center">
              <span className="i-lucide-sliders mr-2 text-indigo-400"></span>
              Clip Controls
            </h3>
            <button 
              onClick={() => onRemoveClip(selectedClipId)}
              className="text-red-400 hover:text-red-300 flex items-center transition-colors"
            >
              <span className="i-lucide-trash-2 mr-1"></span>
              Remove
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1 text-sm flex items-center">
                <span className="i-lucide-volume-2 mr-2"></span>
                Volume
              </label>
              <div className="flex items-center">
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.01" 
                  defaultValue="1"
                  onChange={(e) => onAdjustVolume(selectedClipId, parseFloat(e.target.value))}
                  className="w-full accent-indigo-500"
                />
                <span className="ml-2 w-10 text-sm bg-gray-700 px-2 py-1 rounded">
                  {clips.find(c => c.id === selectedClipId)?.volume.toFixed(2)}
                </span>
              </div>
            </div>
            
            <div>
              <label className="block mb-1 text-sm flex items-center">
                <span className="i-lucide-gauge mr-2"></span>
                Speed
              </label>
              <div className="flex items-center">
                <input 
                  type="range" 
                  min="0.25" 
                  max="4" 
                  step="0.25" 
                  defaultValue="1"
                  onChange={(e) => onAdjustSpeed(selectedClipId, parseFloat(e.target.value))}
                  className="w-full accent-indigo-500"
                />
                <span className="ml-2 w-10 text-sm bg-gray-700 px-2 py-1 rounded">
                  {clips.find(c => c.id === selectedClipId)?.speed.toFixed(2)}x
                </span>
              </div>
            </div>
            
            <div className="col-span-2">
              <label className="block mb-1 text-sm flex items-center">
                <span className="i-lucide-scissors mr-2"></span>
                Trim
              </label>
              <div className="flex space-x-2 items-center bg-gray-800 p-2 rounded">
                <div className="flex-1">
                  <div className="text-xs text-gray-400 mb-1">Start: {trimStart.toFixed(1)}s</div>
                  <input 
                    type="range" 
                    min="0"
                    max={trimEnd - 0.1}
                    step="0.1"
                    value={trimStart}
                    onChange={(e) => setTrimStart(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
                
                <div className="w-8 text-center text-gray-400">
                  <span className="i-lucide-arrow-right"></span>
                </div>
                
                <div className="flex-1">
                  <div className="text-xs text-gray-400 mb-1">End: {trimEnd.toFixed(1)}s</div>
                  <input 
                    type="range" 
                    min={trimStart + 0.1}
                    max={clips.find(c => c.id === selectedClipId)?.endTime || 10}
                    step="0.1"
                    value={trimEnd}
                    onChange={(e) => setTrimEnd(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
                
                <button 
                  onClick={handleTrim}
                  className="ml-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 px-3 py-1.5 rounded text-sm flex items-center transition-all"
                >
                  <span className="i-lucide-check mr-1"></span>
                  Apply
                </button>
              </div>
            </div>
            
            <div className="col-span-2">
              <button 
                onClick={() => onExtractAudio(selectedClipId)}
                className="flex items-center bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 px-3 py-1.5 rounded text-sm w-full justify-center transition-all"
              >
                <span className="i-lucide-headphones mr-1"></span>
                Extract Audio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Timeline;