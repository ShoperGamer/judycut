import React, { useState } from 'react';

interface ExportModalProps {
  onClose: () => void;
  onExport: (resolution: string, frameRate: number) => void;
}

const ExportModal: React.FC<ExportModalProps> = ({ onClose, onExport }) => {
  const [resolution, setResolution] = useState('1080p'); // แก้จาก '1080' เป็น '1080p'
  const [frameRate, setFrameRate] = useState(30);

  const handleExport = () => {
    onExport(resolution, frameRate);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl w-full max-w-md p-6 border border-gray-700">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold flex items-center">
            <span className="i-lucide-settings-2 mr-2 text-indigo-400"></span>
            Export Settings
          </h2>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <span className="i-lucide-x text-xl"></span>
          </button>
        </div>
        
        <div className="space-y-6">
          <div>
            <label className="block mb-3 text-lg font-medium">Resolution</label>
            <div className="grid grid-cols-3 gap-3">
              {['720p', '1080p', '4K'].map(res => ( // แก้จาก ['720', '1080', '4K']
                <button
                  key={res}
                  onClick={() => setResolution(res)}
                  className={`py-3 rounded-xl flex flex-col items-center justify-center transition-all ${
                    resolution === res 
                      ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 shadow-lg' 
                      : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <span className="text-2xl font-bold">{res}</span>
                  <span className="text-xs opacity-80">pixels</span>
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block mb-3 text-lg font-medium">Frame Rate</label>
            <div className="grid grid-cols-3 gap-3">
              {[15, 30, 60].map(fps => (
                <button
                  key={fps}
                  onClick={() => setFrameRate(fps)}
                  className={`py-3 rounded-xl flex flex-col items-center justify-center transition-all ${
                    frameRate === fps 
                      ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 shadow-lg' 
                      : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <span className="text-2xl font-bold">{fps}</span>
                  <span className="text-xs opacity-80">fps</span>
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button 
              onClick={onClose}
              className="px-5 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg transition-all"
            >
              Cancel
            </button>
            <button 
              onClick={handleExport}
              className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 rounded-lg flex items-center transition-all shadow-lg"
            >
              <span className="i-lucide-download mr-2"></span>
              Export Video
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;