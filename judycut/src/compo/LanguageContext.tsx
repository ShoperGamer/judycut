// src/LanguageContext.tsx
import React, { createContext, useState, useContext, type ReactNode } from 'react';

type Language = 'en' | 'th';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('en');
  
  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const translations = {
  en: {
    welcome: "Welcome to Video Editor",
    instruction: "Add media to the timeline to start previewing",
    mediaLibrary: "Media Library",
    uploadMedia: "Upload Media",
    uploading: "Uploading...",
    dragDrop: "Drag & drop files here",
    orUpload: "or use the Upload button",
    dropFiles: "Drop files to upload",
    preview: "Preview",
    exportVideo: "Export Video",
    resolution: "Resolution",
    frameRate: "Frame Rate (fps)",
    cancel: "Cancel",
    export: "Export",
    exporting: "Exporting Video...",
    exportComplete: "Export Complete!",
    pleaseWait: "Please wait, this may take a few moments.",
    downloadReady: "Your video is ready to download!",
    successDownload: "Success! Your download will start shortly...",
    undo: "Undo",
    redo: "Redo",
    autoArrange: "Auto Arrange",
    playTimeline: "Play Timeline",
    pause: "Pause",
    removeClip: "Remove Clip",
    duration: "Duration",
    cursor: "Cursor",
    start: "Start (s)",
    end: "End (s)",
    trim: "Trim",
    extractAudio: "Extract audio",
    video: "Video",
    audio: "Audio",
    image: "Image",
    removeMedia: "Remove Media",
    addedToTimeline: "Added to timeline",
    clipRemoved: "Clip removed",
    mediaRemoved: "Media removed",
    clipTrimmed: "Clip trimmed",
    audioExtracted: "Audio extracted",
    clipsArranged: "Clips arranged consecutively",
    uploadSuccess: "files uploaded successfully",
    uploadFailed: "Upload failed",
    exportFailed: "Export failed",
    exportSuccess: "Export completed!",
    undoSuccess: "Undo successful",
    redoSuccess: "Redo successful",
  },
  th: {
    welcome: "ยินดีต้อนรับสู่โปรแกรมตัดต่อวิดีโอ",
    instruction: "เพิ่มสื่อลงในไทม์ไลน์เพื่อเริ่มการแสดงตัวอย่าง",
    mediaLibrary: "คลังสื่อ",
    uploadMedia: "อัปโหลดสื่อ",
    uploading: "กำลังอัปโหลด...",
    dragDrop: "ลากและวางไฟล์ที่นี่",
    orUpload: "หรือใช้ปุ่มอัปโหลด",
    dropFiles: "วางไฟล์เพื่ออัปโหลด",
    preview: "แสดงตัวอย่าง",
    exportVideo: "ส่งออกวิดีโอ",
    resolution: "ความละเอียด",
    frameRate: "อัตราเฟรม (fps)",
    cancel: "ยกเลิก",
    export: "ส่งออก",
    exporting: "กำลังส่งออกวิดีโอ...",
    exportComplete: "ส่งออกสำเร็จ!",
    pleaseWait: "โปรดรอสักครู่ อาจใช้เวลาสักพัก",
    downloadReady: "วิดีโอของคุณพร้อมดาวน์โหลดแล้ว!",
    successDownload: "สำเร็จ! การดาวน์โหลดจะเริ่มในไม่ช้า...",
    undo: "ย้อนกลับ",
    redo: "ทำซ้ำ",
    autoArrange: "จัดเรียงอัตโนมัติ",
    playTimeline: "เล่นไทม์ไลน์",
    pause: "หยุดชั่วคราว",
    removeClip: "ลบคลิป",
    duration: "ระยะเวลา",
    cursor: "ตำแหน่งเคอร์เซอร์",
    start: "เริ่มต้น (วินาที)",
    end: "สิ้นสุด (วินาที)",
    trim: "ตัด",
    extractAudio: "แยกเสียง",
    video: "วิดีโอ",
    audio: "เสียง",
    image: "รูปภาพ",
    removeMedia: "ลบสื่อ",
    addedToTimeline: "เพิ่มลงในไทม์ไลน์แล้ว",
    clipRemoved: "ลบคลิปแล้ว",
    mediaRemoved: "ลบสื่อแล้ว",
    clipTrimmed: "ตัดคลิปแล้ว",
    audioExtracted: "แยกเสียงแล้ว",
    clipsArranged: "จัดเรียงคลิปต่อเนื่องแล้ว",
    uploadSuccess: "อัปโหลดไฟล์สำเร็จ",
    uploadFailed: "อัปโหลดล้มเหลว",
    exportFailed: "ส่งออกล้มเหลว",
    exportSuccess: "ส่งออกสำเร็จ!",
    undoSuccess: "ย้อนกลับสำเร็จ",
    redoSuccess: "ทำซ้ำสำเร็จ",
  }
};