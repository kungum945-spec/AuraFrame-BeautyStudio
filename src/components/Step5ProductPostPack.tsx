import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  PostAspectRatio,
  PostCardCopy,
  ProductAnalysisResult,
  ProductImageItem,
  StoreProductInfo,
  StudioSettings,
} from '../types/studio';
import {
  renderDemoGuidePost,
  renderMinimalistHeroPost,
} from '../utils/canvasPostRenderer';
import {
  buildDefaultPostCopy,
  buildRealUsageImagePrompt,
  condenseToShortHighlight,
  getRealUsageActionForDemoStyle,
} from '../utils/studioLogic';
import { CopyButton } from './CopyButton';

interface Step5Props {
  postAspect: PostAspectRatio;
  onChangePostAspect: (aspect: PostAspectRatio) => void;
  postCopy: PostCardCopy;
  onChangePostCopy: (next: PostCardCopy) => void;
  images: ProductImageItem[];
  storeInfo: StoreProductInfo;
  settings: StudioSettings;
  analysis: ProductAnalysisResult | null;
  heroCustomImage: ProductImageItem | null;
  onChangeHeroCustomImage: (img: ProductImageItem | null) => void;
  demoCustomImage: ProductImageItem | null;
  onChangeDemoCustomImage: (img: ProductImageItem | null) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

function readFileAsProductImage(file: File): Promise<ProductImageItem> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        dataUrl: String(reader.result || ''),
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.readAsDataURL(file);
  });
}

export function Step5ProductPostPack({
  postAspect,
  onChangePostAspect,
  postCopy,
  onChangePostCopy,
  images,
  storeInfo,
  settings,
  analysis,
  heroCustomImage,
  onChangeHeroCustomImage,
  demoCustomImage,
  onChangeDemoCustomImage,
  onPrevStep,
  onNextStep,
}: Step5Props) {
  const [heroDataUrl, setHeroDataUrl] = useState<string>('');
  const [demoDataUrl, setDemoDataUrl] = useState<string>('');

  const [heroDeleted, setHeroDeleted] = useState(false);
  const [demoDeleted, setDemoDeleted] = useState(false);

  const [isRenderingHero, setIsRenderingHero] = useState(false);
  const [isRenderingDemo, setIsRenderingDemo] = useState(false);
  const [generatedCount, setGeneratedCount] = useState(0);

  const heroFileInputRef = useRef<HTMLInputElement | null>(null);
  const demoFileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveHeroSource = heroCustomImage ?? images[0];
  const effectiveDemoSource = demoCustomImage ?? images[1] ?? images[0];

  const generateHeroImage = async (
    aspectToUse = postAspect,
    copyToUse = postCopy,
    sourceOverride: ProductImageItem | undefined = effectiveHeroSource
  ) => {
    setIsRenderingHero(true);
    try {
      const heroUrl = await renderMinimalistHeroPost(aspectToUse, copyToUse, sourceOverride);
      setHeroDataUrl(heroUrl);
      setHeroDeleted(false);
      setGeneratedCount((c) => c + 1);
    } finally {
      setIsRenderingHero(false);
    }
  };

  const generateDemoImage = async (
    aspectToUse = postAspect,
    copyToUse = postCopy,
    sourceOverride: ProductImageItem | undefined = effectiveDemoSource
  ) => {
    setIsRenderingDemo(true);
    try {
      const demoUrl = await renderDemoGuidePost(
        aspectToUse,
        copyToUse,
        sourceOverride,
        sourceOverride
      );
      setDemoDataUrl(demoUrl);
      setDemoDeleted(false);
      setGeneratedCount((c) => c + 1);
    } finally {
      setIsRenderingDemo(false);
    }
  };

  const generatePostPack = async (aspectToUse = postAspect, copyToUse = postCopy) => {
    setIsRenderingHero(true);
    setIsRenderingDemo(true);
    try {
      const [heroUrl, demoUrl] = await Promise.all([
        renderMinimalistHeroPost(aspectToUse, copyToUse, effectiveHeroSource),
        renderDemoGuidePost(aspectToUse, copyToUse, effectiveDemoSource, effectiveDemoSource),
      ]);
      setHeroDataUrl(heroUrl);
      setDemoDataUrl(demoUrl);
      setHeroDeleted(false);
      setDemoDeleted(false);
      setGeneratedCount((c) => c + 1);
    } finally {
      setIsRenderingHero(false);
      setIsRenderingDemo(false);
    }
  };

  const handleUploadHeroFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const uploaded = await readFileAsProductImage(file);
    onChangeHeroCustomImage(uploaded);
    await generateHeroImage(postAspect, postCopy, uploaded);
  };

  const handleUploadDemoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const uploaded = await readFileAsProductImage(file);
    onChangeDemoCustomImage(uploaded);
    await generateDemoImage(postAspect, postCopy, uploaded);
  };

  const handleDeleteHeroImage = () => {
    setHeroDataUrl('');
    onChangeHeroCustomImage(null);
    setHeroDeleted(true);
  };

  const handleDeleteDemoImage = () => {
    setDemoDataUrl('');
    onChangeDemoCustomImage(null);
    setDemoDeleted(true);
  };

  useEffect(() => {
    if (!heroDeleted && !demoDeleted) {
      void generatePostPack(postAspect, postCopy);
    } else {
      if (!heroDeleted) void generateHeroImage(postAspect, postCopy, effectiveHeroSource);
      if (!demoDeleted) void generateDemoImage(postAspect, postCopy, effectiveDemoSource);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postAspect, images]);

  const handleDownload = (dataUrl: string, filename: string) => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const aspectSizes: PostAspectRatio[] = ['4:5', '1:1', '9:16'];
  const previewAspectClass =
    postAspect === '4:5'
      ? 'aspect-[4/5]'
      : postAspect === '1:1'
        ? 'aspect-square'
        : 'aspect-[9/16] max-h-[540px] mx-auto';

  const isRenderingAny = isRenderingHero || isRenderingDemo;
  const demoShortType = settings.demoStyle.split('(')[0].trim();
  const realUsageAction = getRealUsageActionForDemoStyle(settings.demoStyle);
  const realUsagePrompt = buildRealUsageImagePrompt(settings.demoStyle, storeInfo, analysis);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DC] pb-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1917]">
              ชุดภาพโพสต์ขายสินค้า (เปิดตัวมินิมอล + ภาพการใช้งานจริง)
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              อัปโหลดรูปจริง สร้างภาพ ลบภาพ หรือดาวน์โหลดแยกทีละการ์ดได้ในขนาด {postAspect}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1 p-1 bg-[#F3F0EC] rounded-lg" role="group" aria-label="ขนาดภาพโพสต์สินค้า">
              {aspectSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onChangePostAspect(size)}
                  className={`px-3.5 py-1.5 text-xs font-mono-tabular font-medium rounded-md transition-colors whitespace-nowrap ${
                    postAspect === size
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => generatePostPack(postAspect, postCopy)}
              disabled={isRenderingAny}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9D3B4F] hover:bg-[#832F40] text-white text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {isRenderingAny ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <span aria-hidden="true">📦</span>
              )}
              <span>สร้างชุดภาพโพสต์ ({postAspect})</span>
            </button>
          </div>
        </div>

        {/* Editable minimal copy for Hero Card + Real-Usage Specification */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAF9F7] border border-[#E7E2DC] rounded-xl p-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="post-hero-headline"
                className="block text-xs font-semibold text-[#57534E]"
              >
                จุดเด่นสั้น 2–3 คำบนภาพเปิดตัว (สไตล์มินิมอล · ไม่ทับตัวสินค้า)
              </label>
              <button
                type="button"
                onClick={() => {
                  const condensed = condenseToShortHighlight(
                    postCopy.heroHeadline || storeInfo.verifiedHighlights,
                    3
                  );
                  const next = { ...postCopy, heroHeadline: condensed };
                  onChangePostCopy(next);
                  void generateHeroImage(postAspect, next);
                }}
                className="text-xs font-medium text-[#9D3B4F] hover:underline whitespace-nowrap"
              >
                คัดสั้น 2–3 คำ
              </button>
            </div>
            <input
              id="post-hero-headline"
              type="text"
              value={postCopy.heroHeadline}
              onChange={(e) =>
                onChangePostCopy({ ...postCopy, heroHeadline: e.target.value })
              }
              className="w-full rounded-lg border border-[#D6CEC5] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="block text-xs font-semibold text-[#57534E]">
                แนวภาพการใช้งานจริง ({demoShortType}) · ไม่มีตัวหนังสือทับภาพ
              </span>
              <button
                type="button"
                onClick={() => {
                  const resetCopy = buildDefaultPostCopy(storeInfo, settings);
                  onChangePostCopy(resetCopy);
                  void generatePostPack(postAspect, resetCopy);
                }}
                className="text-xs font-medium text-[#9D3B4F] hover:underline"
              >
                ดึงจากข้อมูลร้านใหม่
              </button>
            </div>
            <p className="text-xs text-[#1C1917] bg-white border border-[#D6CEC5] rounded-lg px-3 py-2 leading-relaxed">
              {realUsageAction}
            </p>
          </div>
        </div>

        {/* Rendered 2-Card Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Card 1: Minimalist Hero Opening */}
          <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-4 space-y-3">
            <input
              ref={heroFileInputRef}
              type="file"
              accept="image/*"
              aria-label="เลือกไฟล์รูปภาพเปิดตัวสินค้า"
              onChange={(e) => void handleUploadHeroFile(e)}
              className="hidden"
            />

            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#1C1917]">
                  ภาพที่ 1: ภาพเปิดตัวสินค้า (สไตล์มินิมอล)
                </h3>
                <p className="text-xs text-[#57534E]">
                  ขนาด {postAspect} · เปิดด้วยข้อความบอกจุดเด่นดึงดูดสายตา
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => heroFileInputRef.current?.click()}
                  aria-label="อัปโหลดรูปภาพเปิดตัวสินค้า"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D6CEC5] text-xs font-medium text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>อัปโหลดรูป</span>
                </button>

                <button
                  type="button"
                  onClick={() => void generateHeroImage(postAspect, postCopy)}
                  disabled={isRenderingHero}
                  aria-label="สร้างภาพเปิดตัวสินค้า"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#9D3B4F] hover:bg-[#832F40] text-white text-xs font-medium transition-colors disabled:opacity-50"
                >
                  {isRenderingHero ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>สร้างภาพ</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeleteHeroImage}
                  disabled={!heroDataUrl || isRenderingHero}
                  aria-label="ลบภาพเปิดตัวสินค้า"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D6CEC5] text-xs font-medium text-[#78716C] hover:text-[#9D3B4F] hover:border-[#9D3B4F] transition-colors disabled:opacity-45"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ลบภาพ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownload(heroDataUrl, `post-hero-${postAspect.replace(':', 'x')}.png`)}
                  disabled={!heroDataUrl}
                  aria-label="ดาวน์โหลดภาพเปิดตัวสินค้า PNG"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D6CEC5] text-xs font-medium text-[#1C1917] hover:bg-[#F3F0EC] transition-colors disabled:opacity-45"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ดาวน์โหลด PNG</span>
                </button>
              </div>
            </div>

            <div className={`w-full overflow-hidden rounded-lg border border-[#E7E2DC] bg-white ${previewAspectClass}`}>
              {heroDataUrl ? (
                <img
                  src={heroDataUrl}
                  alt="ตัวอย่างภาพเปิดตัวสินค้าสไตล์มินิมอล"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center p-6">
                  <ImagePlus className="w-8 h-8 text-[#D6CEC5]" aria-hidden="true" />
                  <p className="text-xs text-[#78716C]">
                    {heroDeleted
                      ? 'ลบภาพเปิดตัวสินค้าแล้ว อัปโหลดรูปใหม่หรือกด "สร้างภาพ" เพื่อสร้างใหม่'
                      : 'กำลังจัดวางภาพเปิดตัวสินค้า...'}
                  </p>
                  {heroDeleted && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => heroFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6CEC5] bg-white hover:bg-[#F3F0EC] text-[#1C1917] text-xs font-medium transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>อัปโหลดรูปจากเครื่อง</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void generateHeroImage(postAspect, postCopy)}
                        disabled={isRenderingHero}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9D3B4F] hover:bg-[#832F40] text-white text-xs font-medium transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>สร้างภาพเปิดตัวสินค้า</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Real-Use Product Visual (NO "สาธิตการใช้" label on card) */}
          <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-4 space-y-3">
            <input
              ref={demoFileInputRef}
              type="file"
              accept="image/*"
              aria-label="เลือกไฟล์รูปภาพการใช้งานจริง"
              onChange={(e) => void handleUploadDemoFile(e)}
              className="hidden"
            />

            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#1C1917]">
                  ภาพที่ 2: ภาพการใช้งานจริง ({demoShortType})
                </h3>
                <p className="text-xs text-[#57534E]">
                  ขนาด {postAspect} · ภาพใช้งานจริงตามประเภทสินค้า (ไร้ตัวหนังสือบนภาพ)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => demoFileInputRef.current?.click()}
                  aria-label="อัปโหลดรูปภาพการใช้งานจริง"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D6CEC5] text-xs font-medium text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>อัปโหลดรูป</span>
                </button>

                <button
                  type="button"
                  onClick={() => void generateDemoImage(postAspect, postCopy)}
                  disabled={isRenderingDemo}
                  aria-label="สร้างภาพการใช้งานจริง"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#9D3B4F] hover:bg-[#832F40] text-white text-xs font-medium transition-colors disabled:opacity-50"
                >
                  {isRenderingDemo ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>สร้างภาพ</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeleteDemoImage}
                  disabled={!demoDataUrl || isRenderingDemo}
                  aria-label="ลบภาพการใช้งานจริง"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D6CEC5] text-xs font-medium text-[#78716C] hover:text-[#9D3B4F] hover:border-[#9D3B4F] transition-colors disabled:opacity-45"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ลบภาพ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownload(demoDataUrl, `post-usage-${postAspect.replace(':', 'x')}.png`)}
                  disabled={!demoDataUrl}
                  aria-label="ดาวน์โหลดภาพการใช้งานจริง PNG"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D6CEC5] text-xs font-medium text-[#1C1917] hover:bg-[#F3F0EC] transition-colors disabled:opacity-45"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ดาวน์โหลด PNG</span>
                </button>
              </div>
            </div>

            <div className={`w-full overflow-hidden rounded-lg border border-[#E7E2DC] bg-white ${previewAspectClass}`}>
              {demoDataUrl ? (
                <img
                  src={demoDataUrl}
                  alt="ตัวอย่างภาพการใช้งานจริงของสินค้า"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center p-6">
                  <ImagePlus className="w-8 h-8 text-[#D6CEC5]" aria-hidden="true" />
                  <p className="text-xs text-[#78716C]">
                    {demoDeleted
                      ? 'ลบภาพการใช้งานจริงแล้ว อัปโหลดรูปจริงหรือกด "สร้างภาพ" เพื่อสร้างใหม่'
                      : 'กำลังจัดวางภาพการใช้งานจริง...'}
                  </p>
                  {demoDeleted && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => demoFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6CEC5] bg-white hover:bg-[#F3F0EC] text-[#1C1917] text-xs font-medium transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>อัปโหลดรูปจากเครื่อง</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void generateDemoImage(postAspect, postCopy)}
                        disabled={isRenderingDemo}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9D3B4F] hover:bg-[#832F40] text-white text-xs font-medium transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>สร้างภาพการใช้งานจริง</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Free Real-Usage Image Prompt ready to copy into Gemini app */}
            <div className="rounded-lg border border-[#E7E2DC] bg-white p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1C1917]">
                  คำสั่งสร้างภาพการใช้งานจริง ({demoShortType}) · ใช้ฟรีในแอป Gemini แล้วอัปโหลดรูปมาใส่
                </span>
                <CopyButton text={realUsagePrompt} label="คัดลอก Prompt" />
              </div>
              <p className="text-[11px] text-[#57534E] whitespace-pre-line leading-relaxed max-h-28 overflow-y-auto">
                {realUsagePrompt}
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#78716C] font-mono-tabular">
          อัปเดตชุดภาพล่าสุดแล้ว ({generatedCount} ครั้ง) · ขนาดสัดส่วน {postAspect}
        </p>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevStep}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] text-sm font-medium hover:bg-[#F3F0EC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ย้อนกลับ: ASMR &amp; ฉาก</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2B] transition-colors"
        >
          <span>ถัดไป: ขั้นตอนที่ 6 แคปชั่น &amp; แฮชแท็ก</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
