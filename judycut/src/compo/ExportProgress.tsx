// src/compo/ExportProgress.tsx
import React from 'react';
import { useLanguage } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้
import { translations } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้

interface ExportProgressProps {
  progress: number;
}

const ExportProgress: React.FC<ExportProgressProps> = ({ progress }) => {
  // เพิ่มส่วนนี้
  const { language } = useLanguage();
  const t = translations[language];
  
  const statusText = progress < 100 ? t.exporting : t.exportComplete; // แก้ไข

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-lg flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-gradient-to-b from-gray-800 to-gray-900 border border-gray-700 rounded-xl w-full max-w-md p-8 text-center shadow-2xl">
        <div className="flex justify-center items-center mb-4">
          {progress < 100 ? (
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-400"></div>
          ) : (
            <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
              <span className="i-lucide-check text-white text-2xl"></span>
            </div>
          )}
          <h2 className="text-2xl font-bold ml-4">{statusText}</h2>
        </div>
        
        <p className="text-gray-400 mb-6">
          {progress < 100 
            ? t.pleaseWait 
            : t.downloadReady} {/* แก้ไข */}
        </p>
        
        <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
          <div 
            className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-300 ease-linear"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        
        <div className="text-right text-lg font-mono mt-3 text-indigo-300">
          {Math.round(progress)}%
        </div>
        
        {progress === 100 && (
          <div className="mt-6 animate-pulse">
            <p className="text-green-400">{t.successDownload}</p> {/* แก้ไข */}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExportProgress;