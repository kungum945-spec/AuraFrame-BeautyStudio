import { useEffect, useState } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { Step1SetupAndAnalyze } from './components/Step1SetupAndAnalyze';
import { Step2PresenterPrompt } from './components/Step2PresenterPrompt';
import { Step3HookAndScript } from './components/Step3HookAndScript';
import { Step4AsmrScenePrompts } from './components/Step4AsmrScenePrompts';
import { Step5ProductPostPack } from './components/Step5ProductPostPack';
import { Step6CaptionHashtags } from './components/Step6CaptionHashtags';
import { Step7VideoVerify } from './components/Step7VideoVerify';
import { StepperNav, WORKFLOW_STEPS } from './components/StepperNav';
import { SavedProjectsModal } from './components/SavedProjectsModal';
import { useFirebase } from './contexts/FirebaseContext';
import type { StudioProjectRecord } from './lib/firebase';
import type {
  ClipStyleOption,
  DemoStyleOption,
  APLCodeState,
  CaptionPackage,
  PostAspectRatio,
  PostCardCopy,
  PresenterConfig,
  ProductAnalysisResult,
  ProductImageItem,
  ScenePromptItem,
  ScriptPackage,
  StoreProductInfo,
  StudioSettings,
  VideoVerificationResult,
  WizardStepId,
} from './types/studio';
import {
  buildDefaultPostCopy,
  buildDefaultPresenterPrompt,
  buildDraftCaptionPackage,
  buildDraftScriptPackage,
  buildScenePrompts,
  clampProductImages,
  condenseToShortHighlight,
  DEFAULT_FREE_APL_CODE,
  enforceSpeechTimeBudget,
  estimateThaiSpeechSeconds,
  loadAplCodeFromStorage,
  MANDATORY_FIDELITY_CLAUSE_TH,
  PRESENTER_SKIN_TRAITS,
  sanitizeComplianceText,
  saveAplCodeToStorage,
  validateCompliance,
} from './utils/studioLogic';
import { postJsonApi } from './utils/apiClient';

const DEMO_IMAGES: ProductImageItem[] = [
  {
    id: 'demo-serum-1',
    name: 'lumina-hydrating-serum-front.jpg',
    dataUrl: '/src/assets/images/demo_serum_bottle_1795792601746.jpg',
    mimeType: 'image/jpeg',
  },
  {
    id: 'demo-cream-2',
    name: 'luna-moisturizer-texture.jpg',
    dataUrl: '/src/assets/images/demo_cream_jar_1795792602382.jpg',
    mimeType: 'image/jpeg',
  },
];

const INITIAL_STORE_INFO: StoreProductInfo = {
  productUrl: '',
  productName: 'Lumina Hydrating Serum',
  brandName: 'SOLSTICE BOTANICALS',
  category: 'เซรั่มบำรุงผิวหน้า',
  sizeVolume: '30 ml',
  verifiedHighlights: 'ช่วยเติมความชุ่มชื้นให้ผิวดูอิ่มน้ำ ผิวแลดูเรียบเนียนสบายผิว ไม่เหนียวเหนอะหนะ',
  ingredientsOrTexture: 'เนื้อเซรั่มใสสีทองอ่อน บางเบา เกลี่ยง่าย ซึมไว',
  howToUse: 'หยด 2-3 หยด ลูบไล้ทั่วใบหน้าและลำคอ เช้า-เย็น',
  storePrice: '',
  storePromo: '',
};

const INITIAL_SETTINGS: StudioSettings = {
  platform: 'TikTok Shop & Shopee',
  aspectRatio: '9:16',
  resolution: '720p',
  durationSec: 20,
  clipStyle: 'สไตล์ UGC (รีวิวธรรมชาติ)',
  demoStyle: 'เซรั่ม (Serum Dropper)',
  asmrMode: true,
};

function createInitialPresenter(
  analysis: ProductAnalysisResult | null,
  storeInfo: StoreProductInfo
): PresenterConfig {
  const base = {
    gender: 'female' as const,
    age: 20,
    skinTraits: [...PRESENTER_SKIN_TRAITS],
    poseStyle: 'ถือสินค้าข้างแก้ม มุมรีวิวหน้ากระจก สบตากล้องชัดเจน',
    extraNotes: '',
  };
  return {
    ...base,
    promptText: buildDefaultPresenterPrompt(base, analysis, storeInfo),
  };
}

export default function App() {
  const [activeStep, setActiveStep] = useState<WizardStepId>(1);
  const [completedSteps, setCompletedSteps] = useState<WizardStepId[]>([]);

  const [aplState, setAplState] = useState<APLCodeState>(() =>
    loadAplCodeFromStorage(typeof window !== 'undefined' ? window.localStorage : null)
  );

  const [settings, setSettings] = useState<StudioSettings>(INITIAL_SETTINGS);
  const [storeInfo, setStoreInfo] = useState<StoreProductInfo>(INITIAL_STORE_INFO);
  const [images, setImages] = useState<ProductImageItem[]>([DEMO_IMAGES[0]]);

  const [analysis, setAnalysis] = useState<ProductAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [presenterConfig, setPresenterConfig] = useState<PresenterConfig>(() =>
    createInitialPresenter(null, INITIAL_STORE_INFO)
  );
  const [scripts, setScripts] = useState<ScriptPackage>(() =>
    buildDraftScriptPackage(INITIAL_STORE_INFO, INITIAL_SETTINGS.durationSec)
  );
  const [scenePrompts, setScenePrompts] = useState<ScenePromptItem[]>(() =>
    buildScenePrompts(
      INITIAL_SETTINGS,
      INITIAL_STORE_INFO,
      null,
      buildDraftScriptPackage(INITIAL_STORE_INFO, INITIAL_SETTINGS.durationSec)
    )
  );

  const [postAspect, setPostAspect] = useState<PostAspectRatio>('4:5');
  const [heroCustomImage, setHeroCustomImage] = useState<ProductImageItem | null>(null);
  const [demoCustomImage, setDemoCustomImage] = useState<ProductImageItem | null>(null);
  const [postCopy, setPostCopy] = useState<PostCardCopy>(() =>
    buildDefaultPostCopy(INITIAL_STORE_INFO, INITIAL_SETTINGS)
  );
  const [captions, setCaptions] = useState<CaptionPackage>(() =>
    buildDraftCaptionPackage(INITIAL_STORE_INFO)
  );
  const [videoVerifyResult, setVideoVerifyResult] = useState<VideoVerificationResult | null>(null);

  const {
    user,
    authReady,
    isSigningIn,
    authError,
    cloudAplCode,
    savedProjects,
    isSavingProject,
    syncNotice,
    syncError,
    signInWithGoogle,
    signOutUser,
    syncAplCodeToCloud,
    saveProjectToCloud,
    deleteProjectFromCloud,
    clearSyncMessages,
  } = useFirebase();

  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);

  const markStepDone = (step: WizardStepId) => {
    setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
  };

  useEffect(() => {
    if (cloudAplCode && cloudAplCode !== aplState.code) {
      const synced: APLCodeState = {
        code: cloudAplCode,
        savedPermanently: true,
        savedAt: new Date().toISOString(),
      };
      setAplState(synced);
      if (typeof window !== 'undefined') {
        saveAplCodeToStorage(window.localStorage, synced);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudAplCode]);

  useEffect(() => {
    if (aplState.savedPermanently && typeof window !== 'undefined') {
      saveAplCodeToStorage(window.localStorage, aplState);
    }
  }, [aplState]);

  const handleUpdateAplDraft = (code: string) => {
    setAplState((prev) => ({
      ...prev,
      code,
    }));
  };

  const handleSaveAplPermanently = () => {
    const cleanCode = aplState.code.trim() || DEFAULT_FREE_APL_CODE;
    const next: APLCodeState = {
      code: cleanCode,
      savedPermanently: true,
      savedAt: new Date().toISOString(),
    };
    setAplState(next);
    if (typeof window !== 'undefined') {
      saveAplCodeToStorage(window.localStorage, next);
    }
    if (user) {
      void syncAplCodeToCloud(cleanCode);
    }
  };

  const handleClearApl = () => {
    const next: APLCodeState = {
      code: '',
      savedPermanently: false,
      savedAt: null,
    };
    setAplState(next);
    if (typeof window !== 'undefined') {
      saveAplCodeToStorage(window.localStorage, next);
    }
  };

  const handleChangeSettings = (nextSettings: StudioSettings) => {
    setSettings(nextSettings);
    const updatedScripts = buildDraftScriptPackage(storeInfo, nextSettings.durationSec);
    setScripts(updatedScripts);
    setScenePrompts(buildScenePrompts(nextSettings, storeInfo, analysis, updatedScripts));
    setPostCopy(buildDefaultPostCopy(storeInfo, nextSettings));
  };

  const handleChangeStoreInfo = (nextStore: StoreProductInfo) => {
    setStoreInfo(nextStore);
    const updatedScripts = buildDraftScriptPackage(nextStore, settings.durationSec);
    setScripts(updatedScripts);
    setScenePrompts(buildScenePrompts(settings, nextStore, analysis, updatedScripts));
    setPostCopy(buildDefaultPostCopy(nextStore, settings));
    setCaptions(buildDraftCaptionPackage(nextStore));
    setPresenterConfig((prev) => ({
      ...prev,
      promptText: buildDefaultPresenterPrompt(prev, analysis, nextStore),
    }));
  };

  const handleAddImages = (items: ProductImageItem[]) => {
    setImages((prev) => clampProductImages([...prev, ...items]));
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLoadDemoProduct = () => {
    setImages(DEMO_IMAGES);
    handleChangeStoreInfo(INITIAL_STORE_INFO);
    setAnalyzeError(null);
  };

  const handleAnalyzeProduct = async () => {
    setIsAnalyzing(true);
    setAnalyzeError(null);
    try {
      const json = await postJsonApi<Record<string, any>>(
        '/api/analyze-product',
        {
          images: images.map((i) => ({ dataUrl: i.dataUrl, name: i.name })),
          storeInfo,
          settings,
          aplCode: aplState.code,
        },
        'ไม่สามารถวิเคราะห์รูปสินค้าได้'
      );

      const raw = (json.data || {}) as Record<string, any>;
      const extracted = raw.extractedStoreFields || {};
      const mergedStoreInfo: StoreProductInfo = {
        ...storeInfo,
        productName: storeInfo.productName.trim() ? storeInfo.productName : (extracted.productName || ''),
        brandName: storeInfo.brandName.trim() ? storeInfo.brandName : (extracted.brandName || ''),
        sizeVolume: storeInfo.sizeVolume.trim() ? storeInfo.sizeVolume : (extracted.sizeVolume || ''),
        verifiedHighlights: storeInfo.verifiedHighlights.trim()
          ? storeInfo.verifiedHighlights
          : (extracted.verifiedHighlights || ''),
        ingredientsOrTexture: storeInfo.ingredientsOrTexture.trim()
          ? storeInfo.ingredientsOrTexture
          : (extracted.ingredientsOrTexture || ''),
        howToUse: storeInfo.howToUse.trim() ? storeInfo.howToUse : (extracted.howToUse || ''),
      };
      if (
        mergedStoreInfo.productName !== storeInfo.productName ||
        mergedStoreInfo.verifiedHighlights !== storeInfo.verifiedHighlights
      ) {
        setStoreInfo(mergedStoreInfo);
      }

      const parsedAnalysis: ProductAnalysisResult = {
        shapeDescription: raw.analysis?.shapeDescription || 'บรรจุภัณฑ์ตามภาพต้นฉบับ',
        colorPalette: raw.analysis?.colorPalette || 'โทนสีตามภาพต้นฉบับ',
        sizeProportion: raw.analysis?.sizeProportion || mergedStoreInfo.sizeVolume || 'ตามภาพต้นฉบับ',
        labelLayout: raw.analysis?.labelLayout || 'ฉลากด้านหน้าชัดเจน',
        logoDetails: raw.analysis?.logoDetails || mergedStoreInfo.brandName || 'โลโก้ตามฉลากจริง',
        visibleText: raw.analysis?.visibleText || mergedStoreInfo.productName,
        textureCues: raw.analysis?.textureCues || mergedStoreInfo.ingredientsOrTexture,
        verifiedSummary: raw.analysis?.verifiedSummary || mergedStoreInfo.productName,
        sourceLinkSummary: raw.analysis?.sourceLinkSummary || undefined,
        analyzedImageCount: images.length,
      };
      setAnalysis(parsedAnalysis);

      const safeHook = enforceSpeechTimeBudget(
        sanitizeComplianceText(raw.hook3Sec || '', storeInfo),
        3.0
      );
      const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
      const mappedScenes = rawScenes.slice(0, settings.durationSec === 20 ? 2 : 1).map(
        (
          s: {
            sceneNumber?: number;
            negativeOpening?: string;
            positiveClosing?: string;
            fullSpeech?: string;
          },
          idx: number
        ) => {
          const speech = enforceSpeechTimeBudget(
            sanitizeComplianceText(s.fullSpeech || '', storeInfo),
            10.0
          );
          return {
            sceneNumber: s.sceneNumber || idx + 1,
            maxSeconds: 10,
            negativeOpening: sanitizeComplianceText(s.negativeOpening || '', storeInfo),
            positiveClosing: sanitizeComplianceText(s.positiveClosing || '', storeInfo),
            fullSpeech: speech,
            estimatedSeconds: estimateThaiSpeechSeconds(speech),
          };
        }
      );

      const nextScriptPkg: ScriptPackage =
        mappedScenes.length > 0
          ? {
              hook3Sec: safeHook || buildDraftScriptPackage(storeInfo, settings.durationSec).hook3Sec,
              hookEstimatedSeconds: estimateThaiSpeechSeconds(safeHook),
              scenes: mappedScenes,
              complianceIssues: validateCompliance(
                [safeHook, ...mappedScenes.map((x: { fullSpeech: string }) => x.fullSpeech)].join(' '),
                storeInfo
              ),
            }
          : buildDraftScriptPackage(storeInfo, settings.durationSec);

      setScripts(nextScriptPkg);

      const mappedPrompts: ScenePromptItem[] =
        rawScenes.length > 0
          ? rawScenes.slice(0, settings.durationSec === 20 ? 2 : 1).map(
              (
                s: {
                  sceneNumber?: number;
                  visualPrompt?: string;
                  asmrAudioCue?: string;
                  fullSpeech?: string;
                },
                idx: number
              ) => {
                const rawPrompt = (s.visualPrompt || '').trim();
                const ensuredPrompt = rawPrompt.includes('คงรูปทรง')
                  ? rawPrompt
                  : `${rawPrompt}\n${MANDATORY_FIDELITY_CLAUSE_TH}`;
                return {
                  sceneNumber: s.sceneNumber || idx + 1,
                  durationLabel: idx === 0 ? '00:00 - 00:10 (10 วิ)' : '00:10 - 00:20 (10 วิ)',
                  visualPrompt: ensuredPrompt,
                  asmrAudioCue: s.asmrAudioCue || 'ASMR Foley: เสียงสัมผัสผลิตภัณฑ์และผิวอย่างเป็นธรรมชาติ',
                  voiceoverGuide: nextScriptPkg.scenes[idx]?.fullSpeech || '',
                  fidelityClause: MANDATORY_FIDELITY_CLAUSE_TH,
                };
              }
            )
          : buildScenePrompts(settings, storeInfo, parsedAnalysis, nextScriptPkg);

      setScenePrompts(mappedPrompts);

      setPresenterConfig((prev) => ({
        ...prev,
        promptText: buildDefaultPresenterPrompt(prev, parsedAnalysis, storeInfo),
      }));

      if (raw.postCopy) {
        const rawShortHeadline = sanitizeComplianceText(raw.postCopy.heroHeadline || '', mergedStoreInfo);
        setPostCopy({
          heroEyebrow: raw.postCopy.heroEyebrow || `${mergedStoreInfo.brandName} · ${mergedStoreInfo.sizeVolume}`,
          heroHeadline: condenseToShortHighlight(rawShortHeadline, 3),
          heroSubline: sanitizeComplianceText(raw.postCopy.heroSubline || mergedStoreInfo.productName, mergedStoreInfo),
          demoHeadline: sanitizeComplianceText(raw.postCopy.demoHeadline || '', mergedStoreInfo),
          demoSteps: Array.isArray(raw.postCopy.demoSteps)
            ? raw.postCopy.demoSteps.map((st: string) => sanitizeComplianceText(st, mergedStoreInfo))
            : buildDefaultPostCopy(mergedStoreInfo, settings).demoSteps,
          demoNote: buildDefaultPostCopy(mergedStoreInfo, settings).demoNote,
        });
      }

      if (raw.captions) {
        const tCap = sanitizeComplianceText(raw.captions.tiktokCaption || '', storeInfo);
        const sCap = sanitizeComplianceText(raw.captions.shopeeCaption || '', storeInfo);
        setCaptions({
          tiktokCaption: tCap,
          tiktokHashtags: Array.isArray(raw.captions.tiktokHashtags)
            ? raw.captions.tiktokHashtags
            : ['#สกินแคร์', '#TikTokShopTH'],
          shopeeCaption: sCap,
          shopeeHashtags: Array.isArray(raw.captions.shopeeHashtags)
            ? raw.captions.shopeeHashtags
            : ['#ShopeeTH', '#บิวตี้'],
          complianceIssues: validateCompliance(`${tCap} ${sCap}`, storeInfo),
        });
      }

      markStepDone(1);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างวิเคราะห์สินค้า');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUseLocalDraftFallback = () => {
    const localAnalysis: ProductAnalysisResult = {
      shapeDescription: 'วิเคราะห์โครงร่างเบื้องต้นจากข้อมูลร้านและรูปที่แนบ (โหมดร่างอัตโนมัติ)',
      colorPalette: 'โทนสีตามรูปสินค้าต้นฉบับของร้าน',
      sizeProportion: storeInfo.sizeVolume || 'ตามสัดส่วนจริงของบรรจุภัณฑ์',
      labelLayout: 'คงฉลากด้านหน้าและตำแหน่งข้อความตามรูปต้นฉบับ',
      logoDetails: storeInfo.brandName || 'โลโก้ตามสินค้าจริง',
      visibleText: storeInfo.productName || 'ชื่อสินค้าและรายละเอียดตามฉลากจริง',
      textureCues: storeInfo.ingredientsOrTexture || 'เนื้อสัมผัสตามข้อมูลร้านระบุ',
      verifiedSummary: `${storeInfo.productName || 'ผลิตภัณฑ์สกินแคร์'} — ${storeInfo.verifiedHighlights || 'ใช้ข้อมูลจริงจากร้าน'}`,
      analyzedImageCount: images.length,
    };
    const draftScripts = buildDraftScriptPackage(storeInfo, settings.durationSec);
    setAnalysis(localAnalysis);
    setScripts(draftScripts);
    setScenePrompts(buildScenePrompts(settings, storeInfo, localAnalysis, draftScripts));
    setPostCopy(buildDefaultPostCopy(storeInfo, settings));
    setCaptions(buildDraftCaptionPackage(storeInfo));
    setPresenterConfig((prev) => ({
      ...prev,
      promptText: buildDefaultPresenterPrompt(prev, localAnalysis, storeInfo),
    }));
    setAnalyzeError(null);
    markStepDone(1);
  };

  const handleResetProject = () => {
    setActiveProjectId(null);
    setActiveStep(1);
    setCompletedSteps([]);
    setSettings(INITIAL_SETTINGS);
    const blankStore: StoreProductInfo = {
      productUrl: '',
      productName: '',
      brandName: '',
      category: 'สกินแคร์และความงาม',
      sizeVolume: '',
      verifiedHighlights: '',
      ingredientsOrTexture: '',
      howToUse: '',
      storePrice: '',
      storePromo: '',
    };
    setStoreInfo(blankStore);
    setImages([]);
    setHeroCustomImage(null);
    setDemoCustomImage(null);
    setAnalysis(null);
    setAnalyzeError(null);
    setVideoVerifyResult(null);
    setPresenterConfig(createInitialPresenter(null, blankStore));
    const blankScripts = buildDraftScriptPackage(blankStore, INITIAL_SETTINGS.durationSec);
    setScripts(blankScripts);
    setScenePrompts(buildScenePrompts(INITIAL_SETTINGS, blankStore, null, blankScripts));
    setPostCopy(buildDefaultPostCopy(blankStore, INITIAL_SETTINGS));
    setCaptions(buildDraftCaptionPackage(blankStore));
  };

  const handleSaveCurrentProject = async (forceNew = false) => {
    if (!user) {
      setIsProjectsModalOpen(true);
      return;
    }
    const savedId = await saveProjectToCloud({
      existingProjectId: forceNew ? null : activeProjectId,
      settings,
      storeInfo,
      presenter: presenterConfig,
      scripts,
      captions,
      postCopy,
    });
    if (savedId) {
      setActiveProjectId(savedId);
    }
  };

  const handleLoadProject = (proj: StudioProjectRecord) => {
    setActiveProjectId(proj.id);
    const loadedSettings: StudioSettings = {
      platform: proj.platform,
      aspectRatio: proj.aspectRatio,
      resolution: proj.resolution,
      durationSec: proj.durationSec,
      clipStyle: proj.clipStyle as ClipStyleOption,
      demoStyle: proj.demoStyle as DemoStyleOption,
      asmrMode: proj.asmrMode,
    };
    const loadedStore: StoreProductInfo = {
      productUrl: proj.productUrl,
      productName: proj.productName,
      brandName: proj.brandName,
      category: proj.category,
      sizeVolume: proj.sizeVolume,
      verifiedHighlights: proj.verifiedHighlights,
      ingredientsOrTexture: proj.ingredientsOrTexture,
      howToUse: proj.howToUse,
      storePrice: proj.storePrice,
      storePromo: proj.storePromo,
    };
    setSettings(loadedSettings);
    setStoreInfo(loadedStore);

    const rebuiltScripts = buildDraftScriptPackage(loadedStore, loadedSettings.durationSec);
    if (proj.hook3Sec) {
      rebuiltScripts.hook3Sec = proj.hook3Sec;
      rebuiltScripts.hookEstimatedSeconds = estimateThaiSpeechSeconds(proj.hook3Sec);
    }
    setScripts(rebuiltScripts);
    setScenePrompts(buildScenePrompts(loadedSettings, loadedStore, analysis, rebuiltScripts));

    setPresenterConfig((prev) => ({
      ...prev,
      promptText: proj.presenterPrompt || buildDefaultPresenterPrompt(prev, analysis, loadedStore),
    }));

    const basePostCopy = buildDefaultPostCopy(loadedStore, loadedSettings);
    setPostCopy({
      ...basePostCopy,
      heroHeadline: proj.heroHeadline || basePostCopy.heroHeadline,
      demoHeadline: proj.demoHeadline || basePostCopy.demoHeadline,
    });

    const baseCaptions = buildDraftCaptionPackage(loadedStore);
    setCaptions({
      ...baseCaptions,
      tiktokCaption: proj.tiktokCaption || baseCaptions.tiktokCaption,
      shopeeCaption: proj.shopeeCaption || baseCaptions.shopeeCaption,
    });
    setActiveStep(1);
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteProjectFromCloud(projectId);
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
    }
  };

  const goToStep = (step: WizardStepId) => {
    if (step > activeStep) {
      markStepDone(activeStep);
    }
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentStepDef = WORKFLOW_STEPS.find((s) => s.id === activeStep);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1917]">
      <HeaderBar
        activeStep={activeStep}
        onSelectStep={goToStep}
        onResetProject={handleResetProject}
        user={user}
        authReady={authReady}
        isSigningIn={isSigningIn}
        savedCount={savedProjects.length}
        onSignIn={() => void signInWithGoogle()}
        onSignOut={() => void signOutUser()}
        onOpenSavedProjects={() => setIsProjectsModalOpen(true)}
        onQuickSaveProject={() => void handleSaveCurrentProject(false)}
        isSavingProject={isSavingProject}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {(authError || syncError || syncNotice) && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium ${
              authError || syncError
                ? 'border-[#F2C6C2] bg-[#FFF5F5] text-[#9D3B4F]'
                : 'border-[#CFE3D6] bg-[#F4FAF6] text-[#1F5E3B]'
            }`}
          >
            <span>{authError || syncError || syncNotice}</span>
            <button
              type="button"
              onClick={clearSyncMessages}
              className="underline hover:no-underline shrink-0"
            >
              ปิดแจ้งเตือน
            </button>
          </div>
        )}
        {/* Studio Header & Active Spec Summary */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#9D3B4F]">
              Skincare &amp; Beauty Creator Pipeline · {settings.platform}
            </p>
            <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917] [text-wrap:balance]">
              {currentStepDef?.fullTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] font-mono-tabular">
            <span>{settings.aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span>{settings.resolution}</span>
            <span aria-hidden="true">·</span>
            <span>{settings.durationSec} วิ</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{settings.clipStyle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">
              {aplState.savedPermanently ? `APL: ${aplState.code}` : 'APL: ยังไม่บันทึกถาวร'}
            </span>
          </div>
        </section>

        {/* Sequential 7-Step Navigation */}
        <StepperNav
          activeStep={activeStep}
          completedSteps={completedSteps}
          onSelectStep={goToStep}
        />

        {/* Active Step View */}
        {activeStep === 1 && (
          <Step1SetupAndAnalyze
            aplState={aplState}
            onUpdateAplDraft={handleUpdateAplDraft}
            onSaveAplPermanently={handleSaveAplPermanently}
            onClearApl={handleClearApl}
            settings={settings}
            onChangeSettings={handleChangeSettings}
            storeInfo={storeInfo}
            onChangeStoreInfo={handleChangeStoreInfo}
            images={images}
            onAddImages={handleAddImages}
            onRemoveImage={handleRemoveImage}
            onLoadDemoProduct={handleLoadDemoProduct}
            analysis={analysis}
            isAnalyzing={isAnalyzing}
            analyzeError={analyzeError}
            onAnalyzeProduct={handleAnalyzeProduct}
            onUseOfflineDraft={handleUseLocalDraftFallback}
            onNextStep={() => goToStep(2)}
          />
        )}

        {activeStep === 2 && (
          <Step2PresenterPrompt
            config={presenterConfig}
            onChangeConfig={setPresenterConfig}
            analysis={analysis}
            storeInfo={storeInfo}
            onPrevStep={() => goToStep(1)}
            onNextStep={() => goToStep(3)}
          />
        )}

        {activeStep === 3 && (
          <Step3HookAndScript
            scripts={scripts}
            onChangeScripts={setScripts}
            storeInfo={storeInfo}
            durationSec={settings.durationSec}
            onPrevStep={() => goToStep(2)}
            onNextStep={() => goToStep(4)}
          />
        )}

        {activeStep === 4 && (
          <Step4AsmrScenePrompts
            settings={settings}
            onChangeSettings={handleChangeSettings}
            storeInfo={storeInfo}
            analysis={analysis}
            scripts={scripts}
            scenePrompts={scenePrompts}
            onChangeScenePrompts={setScenePrompts}
            onPrevStep={() => goToStep(3)}
            onNextStep={() => goToStep(5)}
          />
        )}

        {activeStep === 5 && (
          <Step5ProductPostPack
            postAspect={postAspect}
            onChangePostAspect={setPostAspect}
            postCopy={postCopy}
            onChangePostCopy={setPostCopy}
            images={images}
            storeInfo={storeInfo}
            settings={settings}
            analysis={analysis}
            heroCustomImage={heroCustomImage}
            onChangeHeroCustomImage={setHeroCustomImage}
            demoCustomImage={demoCustomImage}
            onChangeDemoCustomImage={setDemoCustomImage}
            onPrevStep={() => goToStep(4)}
            onNextStep={() => goToStep(6)}
          />
        )}

        {activeStep === 6 && (
          <Step6CaptionHashtags
            captions={captions}
            onChangeCaptions={setCaptions}
            storeInfo={storeInfo}
            onPrevStep={() => goToStep(5)}
            onNextStep={() => goToStep(7)}
          />
        )}

        {activeStep === 7 && (
          <Step7VideoVerify
            images={images}
            storeInfo={storeInfo}
            result={videoVerifyResult}
            onChangeResult={(res) => {
              setVideoVerifyResult(res);
              if (res?.overallPassed) markStepDone(7);
            }}
            onPrevStep={() => goToStep(6)}
          />
        )}
      </main>

      <SavedProjectsModal
        isOpen={isProjectsModalOpen}
        onClose={() => setIsProjectsModalOpen(false)}
        projects={savedProjects}
        activeProjectId={activeProjectId}
        isSaving={isSavingProject}
        isSignedIn={Boolean(user)}
        onSignIn={() => void signInWithGoogle()}
        onSaveCurrent={() => void handleSaveCurrentProject(false)}
        onSaveAsNew={() => void handleSaveCurrentProject(true)}
        onLoadProject={handleLoadProject}
        onDeleteProject={(id) => void handleDeleteProject(id)}
      />

      <footer className="border-t border-[#E7E2DC] bg-white py-5 px-4 sm:px-6 text-xs text-[#78716C]">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>AuraFrame Beauty Studio · สตูดิโอผลิตสื่อสกินแคร์และความงาม TikTok Shop &amp; Shopee</span>
          <span>ตรวจสอบความตรงปกและความละเอียด ≥ 720p ก่อนเผยแพร่ทุกครั้ง</span>
        </div>
      </footer>
    </div>
  );
}
