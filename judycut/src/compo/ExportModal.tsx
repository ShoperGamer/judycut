// src/compo/ExportModal.tsx
import React, { useState } from 'react';
import { useLanguage } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้
import { translations } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้

interface ExportModalProps {
  onClose: () => void;
  onExport: (resolution: string, frameRate: number) => void;
}

const ExportModal: React.FC<ExportModalProps> = ({ onClose, onExport }) => {
  const [resolution, setResolution] = useState('1920x1080');
  const [frameRate, setFrameRate] = useState(30);
  
  // เพิ่มส่วนนี้
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-gradient-to-b from-gray-800 to-gray-900 border border-gray-700 rounded-xl p-6 max-w-md w-full shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center">
            <span className="i-lucide-download mr-2 text-indigo-400"></span>
            {t.exportVideo} {/* แก้ไข */}
          </h2>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors duration-200 p-1 rounded-full hover:bg-gray-700"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="space-y-5">
          <div>
            <label className="block mb-2 text-gray-300">{t.resolution}</label> {/* แก้ไข */}
            <select 
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              value={resolution}
              onChange={e => setResolution(e.target.value)}
            >
              <option value="640x360">640x360 (360p)</option>
              <option value="1280x720">1280x720 (720p)</option>
              <option value="1920x1080">1920x1080 (1080p)</option>
              <option value="2560x1440">2560x1440 (1440p)</option>
              <option value="3840x2160">3840x2160 (4K)</option>
            </select>
          </div>
          <div>
            <label className="block mb-2 text-gray-300">{t.frameRate}</label> {/* แก้ไข */}
            <input
              type="number"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              value={frameRate}
              onChange={e => setFrameRate(parseInt(e.target.value) || 30)}
              min="1"
              max="60"
            />
          </div>
        </div>
        <div className="mt-6 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg transition-all duration-200 hover:scale-105"
          >
            {t.cancel} {/* แก้ไข */}
          </button>
          <button
            onClick={() => onExport(resolution, frameRate)}
            className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 rounded-lg transition-all duration-200 hover:scale-105 shadow-md"
          >
            {t.export} {/* แก้ไข */}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;