export enum AppState {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  PRINTING = 'PRINTING',
  FINISHED = 'FINISHED',
  ERROR = 'ERROR'
}

export interface GenerationResult {
  originalImage: string;
  pixelImage: string | null;
}

export interface HistoryItem {
  id: number;
  imageSrc: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
}
