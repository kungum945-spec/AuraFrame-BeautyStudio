export type VideoAspectRatio = '9:16' | '1:1' | '16:9';
export type VideoResolution = '720p' | '1080p';
export type VideoDurationSec = 10 | 20;
export type PostAspectRatio = '4:5' | '1:1' | '9:16';
export type ModelFaceOptionId = 'dewy-glass' | 'natural-eye' | 'bright-real' | 'real-texture';
export type TargetPlatform = 'TikTok Shop & Shopee' | 'TikTok Shop' | 'Shopee';

export type ClipStyleOption =
  | 'สไตล์ UGC (รีวิวธรรมชาติ)'
  | 'สไตล์มินิมอล (Minimalist Studio)'
  | 'สไตล์โกดัง / โรงงาน (Warehouse / Factory)'
  | 'รีวิวบนโต๊ะ'
  | 'รีวิวหน้ากระจก'
  | 'ASMR Texture Focus'
  | 'Morning / Night Routine'
  | 'แกะกล่องรีวิว (Unboxing)';

export type DemoStyleOption =
  | 'สเปรย์ (Mist / Setting Spray)'
  | 'ครีม (Cream / Moisturizer)'
  | 'โลชั่น (Lotion)'
  | 'โฟมล้างหน้า (Facial Foam)'
  | 'สครับ (Scrub)'
  | 'เซรั่ม (Serum Dropper)'
  | 'กันแดด (Sunscreen)'
  | 'มาสก์หน้า (Mask)'
  | 'โทนเนอร์ / เอสเซนส์ (Toner / Essence)'
  | 'ลิป / เมคอัพ (Lip / Beauty Tint)'
  | 'ออยล์บำรุงผิว (Facial Oil)';

export type PresenterGender = 'female' | 'male' | 'both';

export interface ProductImageItem {
  id: string;
  name: string;
  dataUrl: string;
  mimeType: string;
}

export interface StoreProductInfo {
  productUrl: string;
  productName: string;
  brandName: string;
  category: string;
  sizeVolume: string;
  verifiedHighlights: string;
  ingredientsOrTexture: string;
  howToUse: string;
  storePrice: string;
  storePromo: string;
}

export interface StudioSettings {
  platform: TargetPlatform;
  aspectRatio: VideoAspectRatio;
  resolution: VideoResolution;
  durationSec: VideoDurationSec;
  clipStyle: ClipStyleOption;
  demoStyle: DemoStyleOption;
  asmrMode: boolean;
}

export interface ProductAnalysisResult {
  shapeDescription: string;
  colorPalette: string;
  sizeProportion: string;
  labelLayout: string;
  logoDetails: string;
  visibleText: string;
  textureCues: string;
  verifiedSummary: string;
  sourceLinkSummary?: string;
  analyzedImageCount: number;
}

export interface PresenterConfig {
  gender: PresenterGender;
  age: number;
  skinTraits: string[];
  poseStyle: string;
  extraNotes: string;
  promptText: string;
}

export interface SceneScriptItem {
  sceneNumber: number;
  maxSeconds: number;
  negativeOpening: string;
  positiveClosing: string;
  fullSpeech: string;
  estimatedSeconds: number;
}

export interface ScriptPackage {
  hook3Sec: string;
  hookEstimatedSeconds: number;
  scenes: SceneScriptItem[];
  complianceIssues: string[];
}

export interface ScenePromptItem {
  sceneNumber: number;
  durationLabel: string;
  visualPrompt: string;
  asmrAudioCue: string;
  voiceoverGuide: string;
  fidelityClause: string;
}

export interface CaptionPackage {
  tiktokCaption: string;
  tiktokHashtags: string[];
  shopeeCaption: string;
  shopeeHashtags: string[];
  complianceIssues: string[];
}

export interface PostCardCopy {
  heroEyebrow: string;
  heroHeadline: string;
  heroSubline: string;
  demoHeadline: string;
  demoSteps: string[];
  demoNote: string;
}

export interface VerificationDimensionResult {
  key: 'shape' | 'color' | 'size' | 'label' | 'logo' | 'text' | 'resolution';
  label: string;
  passed: boolean;
  detail: string;
}

export interface VideoVerificationResult {
  overallPassed: boolean;
  videoWidth: number;
  videoHeight: number;
  videoDurationSec: number;
  resolutionLabel: string;
  resolutionPassed: boolean;
  dimensions: VerificationDimensionResult[];
  summaryFeedback: string;
  fixSuggestions: string[];
  fixPromptSuggestion: string;
}

export interface APLCodeState {
  code: string;
  savedPermanently: boolean;
  savedAt: string | null;
}

export type WizardStepId = 1 | 2 | 3 | 4 | 5 | 6 | 7;
