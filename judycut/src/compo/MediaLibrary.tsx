// src/compo/MediaLibrary.tsx
import React, { useState, useCallback } from 'react';
import type { MediaItem } from '../type';
import { useLanguage } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้
import { translations } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้

interface MediaLibraryProps {
  mediaFiles: MediaItem[];
  onAddToTimeline: (mediaId: string) => void;
  onRemoveMedia: (mediaId: string) => void;
  isUploading: boolean;
  onUpload: (files: FileList) => void;
}

const MediaLibrary: React.FC<MediaLibraryProps> = ({ 
  mediaFiles, 
  onAddToTimeline,
  onRemoveMedia,
  isUploading,
  onUpload
}) => {
  const [previewMedia, setPreviewMedia] = useState<MediaItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // เพิ่มส่วนนี้
  const { language } = useLanguage();
  const t = translations[language];

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUpload(e.dataTransfer.files);
    }
  }, [onUpload]);

  return (
    <div 
      className="h-full p-4 overflow-y-auto flex flex-col"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <h2 className="text-xl font-bold mb-4 flex items-center">
        <span className="i-lucide-library mr-2 text-indigo-400"></span>
        {t.mediaLibrary} {/* แก้ไข */}
      </h2>
      
      {mediaFiles.length === 0 && !isUploading ? (
        <div className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
          isDragging ? 'border-indigo-500 bg-indigo-900/20 backdrop-blur-sm' : 'border-gray-700 bg-gray-900/50'
        }`}>
          <div className="i-lucide-folder-open text-4xl mx-auto mb-4 text-indigo-500"></div>
          <p className="mb-1 text-lg font-medium">{t.dragDrop}</p> {/* แก้ไข */}
          <p className="text-sm text-gray-400 mb-4">{t.orUpload}</p> {/* แก้ไข */}
          {isDragging && (
            <div className="mt-4 text-indigo-400 animate-pulse">
              <span className="i-lucide-arrow-down-circle text-2xl animate-bounce"></span>
              <p className="mt-2">{t.dropFiles}</p> {/* แก้ไข */}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 flex-1 overflow-y-auto">
          {isUploading && (
            <div className="flex items-center justify-center p-4 bg-gray-700/50 rounded-lg backdrop-blur-sm mb-4 animate-pulse">
              <span className="i-lucide-loader animate-spin mr-2 text-indigo-400"></span>
              <span>{t.uploading}</span> {/* แก้ไข */}
            </div>
          )}
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {mediaFiles.map(media => (
              <div 
                key={media.id}
                className="relative bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl overflow-hidden cursor-pointer hover:shadow-lg transition-all duration-300 hover:scale-[1.03] group"
                onClick={() => onAddToTimeline(media.id)}
                onMouseEnter={() => setPreviewMedia(media)}
                onMouseLeave={() => setPreviewMedia(null)}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveMedia(media.id);
                  }}
                  className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 rounded-full p-1.5 text-white z-10 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                >
                  <span className="i-lucide-x text-xs"></span>
                </button>
                
                {media.type === 'image' ? (
                  <div className="aspect-video overflow-hidden">
                    <img 
                      src={media.url} 
                      alt={media.name} 
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => (e.currentTarget.src = 'fallback-image.png')}
                    />
                  </div>
                ) : media.type === 'video' ? (
                  <div className="aspect-video relative overflow-hidden">
                    <div className="bg-gradient-to-b from-gray-900/70 to-transparent absolute inset-0 z-10"></div>
                    <video 
                      src={media.url} 
                      className="w-full h-full object-cover"
                      muted
                      preload="metadata"
                    />
                    <div className="absolute bottom-2 right-2 bg-black/50 px-2 py-1 rounded-full text-xs flex items-center">
                      <span className="i-lucide-play mr-1 text-xs"></span>
                      {t.video} {/* แก้ไข */}
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-indigo-900/80 to-purple-900/80 flex flex-col items-center justify-center">
                    <span className="i-lucide-music text-3xl mb-1 text-indigo-300"></span>
                    <span className="text-xs truncate px-2">{media.name}</span>
                  </div>
                )}
                
                <div className="p-2 truncate">
                  <div className="truncate text-sm font-medium">{media.name}</div>
                  <div className="text-xs text-gray-400 flex items-center mt-1 justify-between">
                    <div>
                      {media.type === 'video' && (
                        <span className="i-lucide-film mr-1"></span>
                      )}
                      {media.type === 'audio' && (
                        <span className="i-lucide-music mr-1"></span>
                      )}
                      {media.type === 'image' && (
                        <span className="i-lucide-image mr-1"></span>
                      )}
                      {t[media.type]} {/* แก้ไข */}
                    </div>
                    <div className="text-xs bg-gray-700/50 px-1.5 py-0.5 rounded">
                      {media.duration ? media.duration.toFixed(1) + 's' : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {previewMedia && (
        <div className="mt-4 p-3 bg-gray-800/80 rounded-xl backdrop-blur-sm transition-all duration-300">
          <h3 className="font-bold mb-2 flex items-center">
            <span className="i-lucide-eye mr-2 text-indigo-400"></span>
            {t.preview} {/* แก้ไข */}
          </h3>
          {previewMedia.type === 'image' ? (
            <img 
              src={previewMedia.url} 
              alt={previewMedia.name} 
              className="w-full max-h-32 object-contain rounded-lg shadow"
            />
          ) : previewMedia.type === 'video' ? (
            <video 
              src={previewMedia.url} 
              className="w-full max-h-32 object-contain rounded-lg shadow"
              muted
              controls
            />
          ) : (
            <div className="w-full bg-gradient-to-r from-indigo-900/50 to-purple-900/50 rounded-lg flex flex-col items-center justify-center p-3">
              <span className="i-lucide-music text-3xl mb-2 text-indigo-300"></span>
              <audio 
                src={previewMedia.url} 
                controls 
                className="w-full"
              />
            </div>
          )}
          <p className="text-sm truncate mt-2">{previewMedia.name}</p>
        </div>
      )}
    </div>
  );
};

export default MediaLibrary;