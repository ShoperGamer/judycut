import React, { useState, useCallback } from 'react';
import type { MediaItem } from '../type';

interface MediaLibraryProps {
  mediaFiles: MediaItem[];
  onAddToTimeline: (mediaId: string) => void;
  onRemoveMedia: (mediaId: string) => void;
  isUploading: boolean;
}

const MediaLibrary: React.FC<MediaLibraryProps> = ({ 
  mediaFiles, 
  onAddToTimeline,
  onRemoveMedia,
  isUploading
}) => {
  const [previewMedia, setPreviewMedia] = useState<MediaItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);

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
      const fileList = e.dataTransfer.files;
      const formData = new FormData();
      Array.from(fileList).forEach(file => {
        formData.append('files', file);
      });
      
      // Simulate file upload
      onAddToTimeline("new-media-id");
    }
  }, [onAddToTimeline]);

  return (
    <div 
      className="w-64 bg-gray-800 p-4 overflow-y-auto flex flex-col border-r border-gray-700"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <h2 className="text-xl font-bold mb-4 flex items-center">
        <span className="i-lucide-library mr-2 text-indigo-400"></span>
        Media Library
      </h2>
      
      {mediaFiles.length === 0 && !isUploading ? (
        <div className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging ? 'border-indigo-500 bg-indigo-900/20' : 'border-gray-700'
        }`}>
          <div className="i-lucide-folder-open text-4xl mx-auto mb-2 text-gray-400"></div>
          <p className="mb-1">Drag & drop files here</p>
          <p className="text-sm text-gray-500">or use the Upload button</p>
          {isDragging && (
            <div className="mt-4 text-indigo-400 animate-pulse">
              <span className="i-lucide-arrow-down-circle text-2xl"></span>
              <p>Drop files to upload</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 flex-1 overflow-y-auto">
          {isUploading && (
            <div className="flex items-center justify-center p-4 bg-gray-700/50 rounded-lg">
              <span className="i-lucide-loader animate-spin mr-2 text-indigo-400"></span>
              <span>Uploading files...</span>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-3">
            {mediaFiles.map(media => (
              <div 
                key={media.id}
                className="relative bg-gradient-to-br from-gray-700 to-gray-800 rounded-lg overflow-hidden cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-[1.02] group"
                onClick={() => onAddToTimeline(media.id)}
                onMouseEnter={() => setPreviewMedia(media)}
                onMouseLeave={() => setPreviewMedia(null)}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveMedia(media.id);
                  }}
                  className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 rounded-full p-1 text-white z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <span className="i-lucide-x text-xs"></span>
                </button>
                
                {media.type === 'image' ? (
                  <div className="aspect-video overflow-hidden">
                    <img 
                      src={media.url} 
                      alt={media.name} 
                      className="w-full h-full object-cover"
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
                    <div className="absolute bottom-1 right-1 bg-black bg-opacity-50 px-2 py-1 rounded-full text-xs flex items-center">
                      <span className="i-lucide-play mr-1 text-xs"></span>
                      Video
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-indigo-900 to-purple-900 flex flex-col items-center justify-center">
                    <span className="i-lucide-music text-3xl mb-1 text-indigo-300"></span>
                    <span className="text-xs truncate px-2">{media.name}</span>
                  </div>
                )}
                
                <div className="p-2 truncate text-sm">
                  <div className="truncate">{media.name}</div>
                  <div className="text-xs text-gray-400 flex items-center mt-1">
                    {media.type === 'video' && (
                      <span className="i-lucide-film mr-1"></span>
                    )}
                    {media.type === 'audio' && (
                      <span className="i-lucide-music mr-1"></span>
                    )}
                    {media.type === 'image' && (
                      <span className="i-lucide-image mr-1"></span>
                    )}
                    {media.type}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {previewMedia && (
        <div className="mt-4 p-3 bg-gray-700/80 rounded-lg backdrop-blur-sm">
          <h3 className="font-bold mb-2 flex items-center">
            <span className="i-lucide-eye mr-2 text-indigo-400"></span>
            Preview
          </h3>
          {previewMedia.type === 'image' ? (
            <img 
              src={previewMedia.url} 
              alt={previewMedia.name} 
              className="w-full max-h-32 object-contain rounded"
            />
          ) : previewMedia.type === 'video' ? (
            <video 
              src={previewMedia.url} 
              className="w-full max-h-32 object-contain rounded"
              muted
              controls
            />
          ) : (
            <div className="w-full bg-gradient-to-r from-indigo-900/50 to-purple-900/50 rounded flex flex-col items-center justify-center p-3">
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