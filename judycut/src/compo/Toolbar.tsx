import React, { useRef } from 'react';

interface ToolbarProps {
  onUpload: (files: FileList) => void;
  onExport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  isUploading: boolean;
}

const Toolbar: React.FC<ToolbarProps> = ({ 
  onUpload, 
  onExport, 
  onUndo, 
  onRedo,
  canUndo,
  canRedo,
  isUploading
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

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

  return (
    <div 
      ref={dropRef}
      className="bg-gray-800 p-3 border-b border-gray-700 flex items-center"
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
        onClick={() => fileInputRef.current?.click()}
        className={`px-4 py-2 rounded flex items-center mr-3 ${
          isUploading 
            ? 'bg-indigo-800 cursor-not-allowed' 
            : 'bg-indigo-600 hover:bg-indigo-700'
        }`}
        disabled={isUploading}
      >
        {isUploading ? (
          <>
            <span className="i-lucide-loader animate-spin mr-2"></span>
            Uploading...
          </>
        ) : (
          <>
            <span className="i-lucide-upload mr-2"></span>
            Upload Media
          </>
        )}
      </button>
      
      <div className="flex">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={`px-3 py-2 rounded-l flex items-center ${
            canUndo 
              ? 'bg-gray-700 hover:bg-gray-600' 
              : 'bg-gray-800 text-gray-500 cursor-not-allowed'
          }`}
        >
          <span className="i-lucide-undo mr-1"></span>
          Undo
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={`px-3 py-2 rounded-r border-l border-gray-600 flex items-center ${
            canRedo 
              ? 'bg-gray-700 hover:bg-gray-600' 
              : 'bg-gray-800 text-gray-500 cursor-not-allowed'
          }`}
        >
          <span className="i-lucide-redo mr-1"></span>
          Redo
        </button>
      </div>
      
      <button
        onClick={onExport}
        className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded flex items-center ml-auto"
      >
        <span className="i-lucide-download mr-2"></span>
        Export Video
      </button>
    </div>
  );
};

export default Toolbar;