import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  type FieldValue,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  PostCardCopy,
  PresenterConfig,
  ScriptPackage,
  StoreProductInfo,
  StudioSettings,
  CaptionPackage,
} from '../types/studio';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const FIREBASE_PROJECT_INFO = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirestoreUserMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'โควตาการใช้งานฐานข้อมูล Firestore รายวันเต็มแล้ว ระบบจะรีเซ็ตในวันถัดไป';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return 'ไม่มีสิทธิ์เข้าถึงข้อมูลนี้ กรุณาตรวจสอบการเข้าสู่ระบบด้วย Google';
  }
  if (raw.includes('the client is offline')) {
    return 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาตรวจสอบอินเทอร์เน็ตและการตั้งค่า Firebase';
  }
  return 'เกิดข้อผิดพลาดระหว่างเชื่อมต่อ Firestore กรุณาลองใหม่อีกครั้ง';
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

// Synchronized verbatim with firebase-blueprint.json bounds
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  uidMax: 128,
  displayNameMax: 120,
  photoUrlMax: 500,
  aplCodeMax: 64,
  titleMax: 160,
  clipStyleMax: 80,
  demoStyleMax: 80,
  productUrlMax: 500,
  productNameMax: 160,
  brandNameMax: 120,
  categoryMax: 80,
  sizeVolumeMax: 60,
  verifiedHighlightsMax: 1000,
  ingredientsOrTextureMax: 500,
  howToUseMax: 500,
  storePriceMax: 80,
  storePromoMax: 200,
  presenterPromptMax: 3000,
  hook3SecMax: 400,
  tiktokCaptionMax: 1200,
  shopeeCaptionMax: 1500,
  heroHeadlineMax: 80,
  demoHeadlineMax: 120,
} as const;

function clampStr(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function isValidBlueprintDocId(id: string): boolean {
  return id.length >= 1 && id.length <= BLUEPRINT_LIMITS.uidMax && BLUEPRINT_LIMITS.idPattern.test(id);
}

export interface StudioProjectRecord {
  id: string;
  ownerId: string;
  title: string;
  platform: StudioSettings['platform'];
  aspectRatio: StudioSettings['aspectRatio'];
  resolution: StudioSettings['resolution'];
  durationSec: StudioSettings['durationSec'];
  clipStyle: string;
  demoStyle: string;
  asmrMode: boolean;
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
  presenterPrompt: string;
  hook3Sec: string;
  tiktokCaption: string;
  shopeeCaption: string;
  heroHeadline: string;
  demoHeadline: string;
  createdAt?: Timestamp | FieldValue;
  updatedAt?: Timestamp | FieldValue;
}

export function buildUserProfilePayload(params: {
  uid: string;
  displayName: string;
  photoUrl: string;
  aplCode: string;
  isCreate: boolean;
}) {
  const base = {
    uid: clampStr(params.uid, BLUEPRINT_LIMITS.uidMax),
    displayName: clampStr(params.displayName || 'ครีเอเตอร์บิวตี้', BLUEPRINT_LIMITS.displayNameMax),
    photoUrl: clampStr(params.photoUrl, BLUEPRINT_LIMITS.photoUrlMax),
    aplCode: clampStr(params.aplCode, BLUEPRINT_LIMITS.aplCodeMax),
    updatedAt: serverTimestamp(),
  };
  return params.isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

export function buildStudioProjectPayload(params: {
  ownerId: string;
  settings: StudioSettings;
  storeInfo: StoreProductInfo;
  presenter: PresenterConfig;
  scripts: ScriptPackage;
  captions: CaptionPackage;
  postCopy: PostCardCopy;
  isCreate: boolean;
}) {
  const safeTitle =
    clampStr(params.storeInfo.productName, BLUEPRINT_LIMITS.titleMax) ||
    clampStr(params.storeInfo.brandName, BLUEPRINT_LIMITS.titleMax) ||
    'โปรเจกต์สกินแคร์';

  const core = {
    ownerId: clampStr(params.ownerId, BLUEPRINT_LIMITS.uidMax),
    title: safeTitle,
    platform: params.settings.platform,
    aspectRatio: params.settings.aspectRatio,
    resolution: params.settings.resolution,
    durationSec: params.settings.durationSec,
    clipStyle: clampStr(params.settings.clipStyle, BLUEPRINT_LIMITS.clipStyleMax),
    demoStyle: clampStr(params.settings.demoStyle, BLUEPRINT_LIMITS.demoStyleMax),
    asmrMode: Boolean(params.settings.asmrMode),
    productUrl: clampStr(params.storeInfo.productUrl, BLUEPRINT_LIMITS.productUrlMax),
    productName: clampStr(params.storeInfo.productName, BLUEPRINT_LIMITS.productNameMax),
    brandName: clampStr(params.storeInfo.brandName, BLUEPRINT_LIMITS.brandNameMax),
    category: clampStr(params.storeInfo.category, BLUEPRINT_LIMITS.categoryMax),
    sizeVolume: clampStr(params.storeInfo.sizeVolume, BLUEPRINT_LIMITS.sizeVolumeMax),
    verifiedHighlights: clampStr(
      params.storeInfo.verifiedHighlights,
      BLUEPRINT_LIMITS.verifiedHighlightsMax
    ),
    ingredientsOrTexture: clampStr(
      params.storeInfo.ingredientsOrTexture,
      BLUEPRINT_LIMITS.ingredientsOrTextureMax
    ),
    howToUse: clampStr(params.storeInfo.howToUse, BLUEPRINT_LIMITS.howToUseMax),
    storePrice: clampStr(params.storeInfo.storePrice, BLUEPRINT_LIMITS.storePriceMax),
    storePromo: clampStr(params.storeInfo.storePromo, BLUEPRINT_LIMITS.storePromoMax),
    presenterPrompt: clampStr(params.presenter.promptText, BLUEPRINT_LIMITS.presenterPromptMax),
    hook3Sec: clampStr(params.scripts.hook3Sec, BLUEPRINT_LIMITS.hook3SecMax),
    tiktokCaption: clampStr(params.captions.tiktokCaption, BLUEPRINT_LIMITS.tiktokCaptionMax),
    shopeeCaption: clampStr(params.captions.shopeeCaption, BLUEPRINT_LIMITS.shopeeCaptionMax),
    heroHeadline: clampStr(params.postCopy.heroHeadline, BLUEPRINT_LIMITS.heroHeadlineMax),
    demoHeadline: clampStr(params.postCopy.demoHeadline, BLUEPRINT_LIMITS.demoHeadlineMax),
    updatedAt: serverTimestamp(),
  };

  return params.isCreate ? { ...core, createdAt: serverTimestamp() } : core;
}
