// src/compo/ExportProgress.tsx

import React from 'react';

interface ExportProgressProps {
  progress: number;
}

const ExportProgress: React.FC<ExportProgressProps> = ({ progress }) => {
  const statusText = progress < 100 ? 'Exporting Video...' : 'Export Complete!';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-md p-8 text-center">
        <div className="flex justify-center items-center mb-4">
          {progress < 100 ? (
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-400"></div>
          ) : (
            <span className="i-lucide-check-circle text-green-400 text-3xl"></span>
          )}
          <h2 className="text-2xl font-bold ml-3">{statusText}</h2>
        </div>
        
        <p className="text-gray-400 mb-6">
          Please wait, this may take a few moments.
        </p>
        
        <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden">
          <div 
            className="bg-green-600 h-full rounded-full transition-all duration-300 ease-linear"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        
        <div className="text-right text-lg font-mono mt-2">
          {Math.round(progress)}%
        </div>
      </div>
    </div>
  );
};

export default ExportProgress;