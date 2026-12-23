export type DocumentType = 'nid' | 'birth';

export type OcrEngineMode = 'ai' | 'local';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AppPage = 'home' | 'nid' | 'birth' | 'history' | 'settings' | 'developer';

export interface ExtractedDocData {
  nameBn: string;
  nameEn: string;
  fatherNameBn: string;
  fatherNameEn: string;
  motherNameBn: string;
  motherNameEn: string;
  dateOfBirth: string;
  documentNumber: string;
  // Kept for backward-compatibility with existing saved records
  fullName?: string;
  fatherName?: string;
  motherName?: string;
}

export interface ScanRecord extends ExtractedDocData {
  id: string;
  userId: string;
  documentType: DocumentType;
  rawText?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  mode: 'supabase' | 'local';
}

export interface PrivacySettings {
  ocrConsent: boolean;
  clearImageAfterSave: boolean;
  saveRawText: boolean;
}

export interface VisitorMetrics {
  liveVisitors: number;
  todayVisitors: number;
  totalVisitors: number;
}

export interface OcrProgressState {
  isScanning: boolean;
  stage: 'preparing' | 'loading' | 'initializing' | 'recognizing' | 'parsing' | 'done';
  progress: number;
  statusMessage: string;
}
