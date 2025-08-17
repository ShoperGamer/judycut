export interface MediaItem {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio';
  url: string;
  file?: File; 
  duration: number;
}

export interface TimelineClip {
  id: string;
  mediaId: string;
  startTime: number;
  endTime: number;
  timelinePosition: number;
  volume: number;
  speed: number;
  name: string;
  type: 'image' | 'video' | 'audio';
  url: string;
}