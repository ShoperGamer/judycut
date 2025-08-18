// src/compo/Toolbar.tsx
import React, { useRef } from 'react';
import { useLanguage } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้
import { translations } from '../compo/LanguageContext'; // เพิ่มบรรทัดนี้

interface ToolbarProps {
  onUpload: (files: FileList) => void;
  onExport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  isUploading: boolean;
  onAutoArrange: () => void;
  onPlayTimeline: () => void;
  isPlaying: boolean;
  toggleSidebar: () => void;
  isSidebarOpen: boolean;
}

const Toolbar: React.FC<ToolbarProps> = ({ 
  onUpload, 
  onExport, 
  onUndo, 
  onRedo,
  canUndo,
  canRedo,
  isUploading,
  onAutoArrange,
  onPlayTimeline,
  isPlaying,
  toggleSidebar,
  isSidebarOpen
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  
  // เพิ่มส่วนนี้
  const { language, setLanguage } = useLanguage();
  const t = translations[language];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUpload(e.target.files);
    }
  };

  // Handle drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (dropRef.current) {
      dropRef.current.classList.add('bg-indigo-700');
    }
  };

  const handleDragLeave = () => {
    if (dropRef.current) {
      dropRef.current.classList.remove('bg-indigo-700');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (dropRef.current) {
      dropRef.current.classList.remove('bg-indigo-700');
    }
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUpload(e.dataTransfer.files);
    }
  };

  // เพิ่มฟังก์ชันเปลี่ยนภาษา
  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'th' : 'en');
  };

  return (
    <div 
      ref={dropRef}
      className="bg-gradient-to-r from-gray-800 to-gray-900 p-3 border-b border-gray-700 flex flex-wrap gap-2 shadow-xl"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        className="hidden"
        accept="image/*,video/*,audio/*"
      />
      
      <button
        onClick={toggleSidebar}
        className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center transition-all duration-200 hover:scale-105"
      >
        <span className={`i-lucide-panel-left ${isSidebarOpen ? 'text-indigo-400' : 'text-gray-400'} mr-1`}></span>
      </button>
      
      {/* เพิ่มปุ่มเลือกภาษา */}
      <button
        onClick={toggleLanguage}
        className="px-3 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 rounded-lg flex items-center transition-all duration-200 hover:scale-105 shadow-md"
      >
        <span className="i-lucide-languages mr-1"></span>
        {language === 'en' ? 'TH' : 'EN'}
      </button>
      
      <button
        onClick={() => fileInputRef.current?.click()}
        className={`px-4 py-2 rounded-lg flex items-center transition-all duration-200 hover:scale-105 ${
          isUploading 
            ? 'bg-indigo-800 cursor-not-allowed' 
            : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-md'
        }`}
        disabled={isUploading}
      >
        {isUploading ? (
          <>
            <span className="i-lucide-loader animate-spin mr-2 text-base"></span>
            <span>{t.uploading}</span> {/* แก้ไข */}
          </>
        ) : (
          <>
            <span className="i-lucide-upload mr-2 text-base"></span>
            <span>{t.uploadMedia}</span> {/* แก้ไข */}
          </>
        )}
      </button>
      
      <div className="flex gap-1">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={`px-3 py-2 rounded-l-lg flex items-center transition-all duration-200 hover:scale-105 ${
            canUndo 
              ? 'bg-gradient-to-r from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-700' 
              : 'bg-gray-800 text-gray-500 cursor-not-allowed'
          }`}
        >
          <span className="i-lucide-undo mr-1"></span>
          <span>{t.undo}</span> {/* แก้ไข */}
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={`px-3 py-2 rounded-r-lg border-l border-gray-600 flex items-center transition-all duration-200 hover:scale-105 ${
            canRedo 
              ? 'bg-gradient-to-r from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-700' 
              : 'bg-gray-800 text-gray-500 cursor-not-allowed'
          }`}
        >
          <span className="i-lucide-redo mr-1"></span>
          <span>{t.redo}</span> {/* แก้ไข */}
        </button>
      </div>
      
      <button
        onClick={onAutoArrange}
        className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 rounded-lg flex items-center transition-all duration-200 hover:scale-105 shadow-md"
      >
        <span className="i-lucide-align-end-horizontal mr-2"></span>
        <span>{t.autoArrange}</span> {/* แก้ไข */}
      </button>
      
      <button
        onClick={onPlayTimeline}
        className={`px-4 py-2 rounded-lg flex items-center transition-all duration-200 hover:scale-105 shadow-md ${
          isPlaying 
            ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700' 
            : 'bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700'
        }`}
      >
        {isPlaying ? (
          <>
            <span className="i-lucide-pause mr-2"></span>
            <span>{t.pause}</span> {/* แก้ไข */}
          </>
        ) : (
          <>
            <span className="i-lucide-play mr-2"></span>
            <span>{t.playTimeline}</span> {/* แก้ไข */}
          </>
        )}
      </button>
      
      <button
        onClick={onExport}
        className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-lg flex items-center transition-all duration-200 hover:scale-105 ml-auto shadow-md"
      >
        <span className="i-lucide-download mr-2"></span>
        <span>{t.exportVideo}</span> {/* แก้ไข */}
      </button>
    </div>
  );
};

export default Toolbar;