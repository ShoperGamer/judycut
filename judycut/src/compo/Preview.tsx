import { forwardRef } from 'react';
import type { TimelineClip } from '../type';

interface PreviewProps {
  currentClip: TimelineClip | null;
}

const Preview = forwardRef<HTMLVideoElement, PreviewProps>(({ currentClip }, ref) => {
  if (!currentClip) {
    return (
      <div className="flex-1 bg-gradient-to-br from-gray-900 to-gray-800 relative overflow-hidden flex items-center justify-center">
        <div className="text-center text-gray-500 p-8 max-w-md">
          <div className="i-lucide-play-circle text-5xl mx-auto mb-4 text-gray-600"></div>
          <h2 className="text-xl font-bold mb-2">Welcome to Video Editor</h2>
          <p className="mb-4">Add media to the timeline to start previewing</p>
          <div className="flex justify-center space-x-2">
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-gradient-to-br from-gray-900 to-gray-800 relative overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center p-4">
        {currentClip.type === 'image' ? (
          <div className="relative">
            <img 
              src={currentClip.url}
              alt={currentClip.name}
              className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-xl"
              onError={(e) => (e.currentTarget.src = 'fallback-image.png')}
            />
            <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
              {currentClip.name}
            </div>
          </div>
        ) : currentClip.type === 'audio' ? (
          <div className="w-full max-w-md bg-gradient-to-r from-indigo-900/50 to-purple-900/50 p-6 rounded-xl">
            <div className="flex items-center mb-4">
              <span className="i-lucide-music text-3xl mr-3 text-indigo-300"></span>
              <div>
                <h3 className="font-bold">{currentClip.name}</h3>
                <p className="text-sm text-gray-300">Audio Clip</p>
              </div>
            </div>
            <audio 
              controls 
              className="w-full"
            >
              <source src={currentClip.url} type="audio/*" />
              Your browser does not support audio element.
            </audio>
          </div>
        ) : (
          <div className="relative w-full max-w-4xl">
            <video 
              ref={ref}
              className="w-full max-h-[70vh] object-contain rounded-lg shadow-xl"
              controls
              autoPlay
              onError={(e) => {
                const target = e.target as HTMLVideoElement;
                target.src = 'fallback-video.mp4';
              }}
            >
              <source src={currentClip.url} type="video/*" />
              Your browser does not support the video tag.
            </video>
            <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
              {currentClip.name}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default Preview;