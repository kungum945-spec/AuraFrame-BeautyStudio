import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  Link2,
  Loader2,
  Sparkles,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import type {
  APLCodeState,
  ClipStyleOption,
  DemoStyleOption,
  ProductAnalysisResult,
  ProductImageItem,
  StoreProductInfo,
  StudioSettings,
  TargetPlatform,
  VideoAspectRatio,
  VideoDurationSec,
  VideoResolution,
} from '../types/studio';
import {
  CLIP_STYLE_OPTIONS,
  DEMO_STYLE_OPTIONS,
  MAX_PRODUCT_IMAGES,
} from '../utils/studioLogic';

interface Step1Props {
  aplState: APLCodeState;
  onUpdateAplDraft: (code: string) => void;
  onSaveAplPermanently: () => void;
  onClearApl: () => void;
  settings: StudioSettings;
  onChangeSettings: (next: StudioSettings) => void;
  storeInfo: StoreProductInfo;
  onChangeStoreInfo: (next: StoreProductInfo) => void;
  images: ProductImageItem[];
  onAddImages: (items: ProductImageItem[]) => void;
  onRemoveImage: (id: string) => void;
  onLoadDemoProduct: () => void;
  analysis: ProductAnalysisResult | null;
  isAnalyzing: boolean;
  analyzeError: string | null;
  onAnalyzeProduct: () => void;
  onUseOfflineDraft?: () => void;
  onNextStep: () => void;
}

async function readAndOptimizeImageFile(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
  if (!rawDataUrl || file.size <= 900 * 1024) {
    return rawDataUrl;
  }
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1440;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round((img.width || maxDim) * scale));
      const h = Math.max(1, Math.round((img.height || maxDim) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function Step1SetupAndAnalyze({
  aplState,
  onUpdateAplDraft,
  onSaveAplPermanently,
  onClearApl,
  settings,
  onChangeSettings,
  storeInfo,
  onChangeStoreInfo,
  images,
  onAddImages,
  onRemoveImage,
  onLoadDemoProduct,
  analysis,
  isAnalyzing,
  analyzeError,
  onAnalyzeProduct,
  onUseOfflineDraft,
  onNextStep,
}: Step1Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadNotice(null);
    const remainingSlots = MAX_PRODUCT_IMAGES - images.length;
    if (remainingSlots <= 0) {
      setUploadNotice(`อัปโหลดได้สูงสุด ${MAX_PRODUCT_IMAGES} รูป กรุณาลบรูปเดิมก่อนเพิ่มใหม่`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setUploadNotice(`เลือกมา ${fileList.length} รูป ระบบรับเพิ่มได้อีก ${remainingSlots} รูป (สูงสุด ${MAX_PRODUCT_IMAGES} รูป)`);
    }

    const loaded: ProductImageItem[] = [];
    for (const file of selected) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await readAndOptimizeImageFile(file);
      if (dataUrl) {
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          dataUrl,
          mimeType: dataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : (file.type || 'image/jpeg'),
        });
      }
    }
    if (loaded.length > 0) {
      onAddImages(loaded);
    }
  };

  const platforms: TargetPlatform[] = ['TikTok Shop & Shopee', 'TikTok Shop', 'Shopee'];
  const aspectRatios: VideoAspectRatio[] = ['9:16', '1:1', '16:9'];
  const resolutions: VideoResolution[] = ['720p', '1080p'];
  const durations: Array<{ value: VideoDurationSec; label: string }> = [
    { value: 10, label: '10 วิ = 1 ฉาก' },
    { value: 20, label: '20 วิ = 2 ฉาก' },
  ];

  return (
    <div className="space-y-8">
      {/* Free APL Code Card */}
      <section
        aria-labelledby="apl-heading"
        className="bg-white border border-[#E7E2DC] rounded-xl p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#78716C]">
              <KeyRound className="w-4 h-4 text-[#9D3B4F] shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">รหัส APL ฟรี</span>
              <span aria-hidden="true">·</span>
              <span>
                {aplState.savedPermanently
                  ? 'บันทึกถาวรแล้ว ไม่ต้องกดยืนยันซ้ำเมื่อสร้างคลิป'
                  : 'บันทึกครั้งเดียว ใช้งานได้ต่อเนื่องทุกคลิป'}
              </span>
            </div>
            <h2 id="apl-heading" className="text-lg font-semibold text-[#1C1917]">
              รหัส APL ฟรีสำหรับสตูดิโอครีเอเตอร์
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="apl-code-input" className="sr-only">
              รหัส APL ฟรี
            </label>
            <input
              id="apl-code-input"
              type="text"
              value={aplState.code}
              onChange={(e) => onUpdateAplDraft(e.target.value)}
              placeholder="กรอกรหัส APL ฟรี เช่น APL-SKIN-FREE-2026"
              className="w-full sm:w-64 rounded-lg border border-[#D6CEC5] bg-[#FAF9F7] px-3.5 py-2 text-sm font-mono-tabular text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
            />
            <button
              type="button"
              onClick={onSaveAplPermanently}
              disabled={!aplState.code.trim()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1C1917] text-white hover:bg-[#332E2B] transition-colors whitespace-nowrap shrink-0 disabled:opacity-45"
            >
              {aplState.savedPermanently ? 'อัปเดตรหัสที่บันทึกไว้' : 'บันทึกรหัสถาวร'}
            </button>
            {aplState.savedPermanently && (
              <button
                type="button"
                onClick={onClearApl}
                className="px-3.5 py-2 text-sm font-medium rounded-lg border border-[#E7E2DC] text-[#57534E] hover:bg-[#F3F0EC] transition-colors whitespace-nowrap shrink-0"
              >
                ล้างรหัส
              </button>
            )}
          </div>
        </div>
        {aplState.savedPermanently && (
          <div className="mt-3 flex items-center gap-2 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              บันทึกรหัส <strong className="font-mono-tabular">{aplState.code}</strong> เรียบร้อยแล้ว
              ใช้งานได้ตลอดโดยไม่ต้องกดยืนยันซ้ำทุกครั้งที่สร้างคลิป
            </span>
          </div>
        )}
      </section>

      {/* Main 2-column setup grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Video specs & Shop factual data */}
        <div className="lg:col-span-7 space-y-6 bg-white border border-[#E7E2DC] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2DC] pb-4">
            <div>
              <h2 className="text-xl font-semibold text-[#1C1917]">
                ตั้งค่าคลิปและข้อมูลสินค้าจริงจากร้านค้า
              </h2>
              <p className="text-sm text-[#57534E] mt-0.5">
                ใช้ข้อมูลจริงของร้านเท่านั้น เพื่อให้บทพูดและแคปชั่นไม่เกินจริง
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadDemoProduct}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CEC5] bg-[#FAF9F7] text-[#1C1917] hover:bg-[#F3F0EC] transition-colors whitespace-nowrap shrink-0"
            >
              โหลดข้อมูลและรูปตัวอย่าง
            </button>
          </div>

          {/* Segmented Spec Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-[#57534E] mb-1.5">
                แพลตฟอร์มเป้าหมาย
              </span>
              <div className="flex flex-wrap gap-1 p-1 bg-[#F3F0EC] rounded-lg">
                {platforms.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, platform: p })}
                    className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      settings.platform === p
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#57534E] mb-1.5">
                อัตราส่วนคลิป (Aspect Ratio)
              </span>
              <div className="flex gap-1 p-1 bg-[#F3F0EC] rounded-lg">
                {aspectRatios.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, aspectRatio: ratio })}
                    className={`flex-1 px-3 py-1.5 text-xs font-mono-tabular font-medium rounded-md transition-colors whitespace-nowrap ${
                      settings.aspectRatio === ratio
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#57534E] mb-1.5">
                ความละเอียดคลิป (Resolution)
              </span>
              <div className="flex gap-1 p-1 bg-[#F3F0EC] rounded-lg">
                {resolutions.map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, resolution: res })}
                    className={`flex-1 px-3 py-1.5 text-xs font-mono-tabular font-medium rounded-md transition-colors whitespace-nowrap ${
                      settings.resolution === res
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#57534E] mb-1.5">
                ความยาวและจำนวนฉาก
              </span>
              <div className="flex gap-1 p-1 bg-[#F3F0EC] rounded-lg">
                {durations.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, durationSec: d.value })}
                    className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      settings.durationSec === d.value
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Clip Style & Demo Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="clip-style-select"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                รูปแบบคลิปสกินแคร์และความงาม
              </label>
              <select
                id="clip-style-select"
                value={settings.clipStyle}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    clipStyle: e.target.value as ClipStyleOption,
                  })
                }
                className="w-full rounded-lg border border-[#D6CEC5] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
              >
                {CLIP_STYLE_OPTIONS.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="demo-style-select"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                สไตล์การสาธิตสินค้า (ตามประเภทผลิตภัณฑ์)
              </label>
              <select
                id="demo-style-select"
                value={settings.demoStyle}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    demoStyle: e.target.value as DemoStyleOption,
                  })
                }
                className="w-full rounded-lg border border-[#D6CEC5] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
              >
                {DEMO_STYLE_OPTIONS.map((demo) => (
                  <option key={demo} value={demo}>
                    {demo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Store Product Data Inputs */}
          <div className="space-y-4 pt-2 border-t border-[#E7E2DC]">
            <div>
              <label
                htmlFor="product-url-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E] mb-1"
              >
                <Link2 className="w-3.5 h-3.5 text-[#9D3B4F]" aria-hidden="true" />
                <span>ลิงก์สินค้า (TikTok Shop / Shopee / เว็บไซต์แบรนด์ — AI อ่านข้อมูลให้อัตโนมัติ)</span>
              </label>
              <input
                id="product-url-input"
                type="text"
                value={storeInfo.productUrl}
                onChange={(e) =>
                  onChangeStoreInfo({ ...storeInfo, productUrl: e.target.value })
                }
                placeholder="วางลิงก์สินค้า เช่น https://shop.example.com/product/..."
                className="w-full rounded-lg border border-[#D6CEC5] bg-[#FAF9F7] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="product-name-input"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  ชื่อสินค้า (ตามหน้าปก/ร้านค้า)
                </label>
                <input
                  id="product-name-input"
                  type="text"
                  value={storeInfo.productName}
                  onChange={(e) =>
                    onChangeStoreInfo({ ...storeInfo, productName: e.target.value })
                  }
                  placeholder="เช่น Lumina Hydrating Serum"
                  className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-name-input"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  แบรนด์ / ขนาด
                </label>
                <div className="flex gap-2">
                  <input
                    id="brand-name-input"
                    type="text"
                    value={storeInfo.brandName}
                    onChange={(e) =>
                      onChangeStoreInfo({ ...storeInfo, brandName: e.target.value })
                    }
                    placeholder="แบรนด์"
                    className="w-1/2 rounded-lg border border-[#D6CEC5] px-2.5 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                  />
                  <input
                    aria-label="ปริมาณหรือขนาดสินค้า"
                    type="text"
                    value={storeInfo.sizeVolume}
                    onChange={(e) =>
                      onChangeStoreInfo({ ...storeInfo, sizeVolume: e.target.value })
                    }
                    placeholder="30 ml"
                    className="w-1/2 rounded-lg border border-[#D6CEC5] px-2.5 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="verified-highlights-input"
                className="block text-xs font-semibold text-[#57534E] mb-1"
              >
                จุดเด่น / สรรพคุณจริงที่ร้านค้าระบุ (ห้ามอวดอ้างเกินจากส่วนนี้)
              </label>
              <textarea
                id="verified-highlights-input"
                rows={2}
                value={storeInfo.verifiedHighlights}
                onChange={(e) =>
                  onChangeStoreInfo({ ...storeInfo, verifiedHighlights: e.target.value })
                }
                placeholder="เช่น ช่วยเติมความชุ่มชื้น ผิวดูอิ่มน้ำ เนื้อบางเบาซึมง่าย ไม่เหนียวเหนอะหนะ"
                className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="texture-input"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  เนื้อสัมผัส / ส่วนผสมที่ร้านแจ้ง
                </label>
                <input
                  id="texture-input"
                  type="text"
                  value={storeInfo.ingredientsOrTexture}
                  onChange={(e) =>
                    onChangeStoreInfo({ ...storeInfo, ingredientsOrTexture: e.target.value })
                  }
                  placeholder="เช่น เซรั่มเนื้อเจลใส บางเบา"
                  className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="how-to-use-input"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  วิธีใช้จริงตามฉลาก
                </label>
                <input
                  id="how-to-use-input"
                  type="text"
                  value={storeInfo.howToUse}
                  onChange={(e) =>
                    onChangeStoreInfo({ ...storeInfo, howToUse: e.target.value })
                  }
                  placeholder="เช่น หยด 2-3 หยด ทาเช้า-เย็น"
                  className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="store-price-input"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  ราคาจากร้านค้า (เว้นว่างได้ · ระบบจะไม่ตั้งราคาเอง)
                </label>
                <input
                  id="store-price-input"
                  type="text"
                  value={storeInfo.storePrice}
                  onChange={(e) =>
                    onChangeStoreInfo({ ...storeInfo, storePrice: e.target.value })
                  }
                  placeholder="ไม่ระบุ (จะไม่แสดงราคาในแคปชั่น)"
                  className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="store-promo-input"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  โปรโมชั่นจากร้านค้า (เว้นว่างได้)
                </label>
                <input
                  id="store-promo-input"
                  type="text"
                  value={storeInfo.storePromo}
                  onChange={(e) =>
                    onChangeStoreInfo({ ...storeInfo, storePromo: e.target.value })
                  }
                  placeholder="เช่น ส่งฟรีเมื่อสั่งตามเงื่อนไขร้าน"
                  className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Upload up to 6 product images & AI Analysis */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-[#1C1917]">
                  รูปสินค้าจริง (สูงสุด {MAX_PRODUCT_IMAGES} รูป)
                </h3>
                <p className="text-xs text-[#57534E]">
                  อัปโหลดหลายมุมเพื่อช่วย AI จับรูปทรง ฉลาก โลโก้ และขนาดแม่นยำขึ้น
                </p>
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-[#1C1917]">
                {images.length}/{MAX_PRODUCT_IMAGES} รูป
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={images.length >= MAX_PRODUCT_IMAGES}
              className="w-full border border-dashed border-[#C9C0B5] rounded-xl p-5 bg-[#FAF9F7] hover:bg-[#F3F0EC] transition-colors flex flex-col items-center justify-center gap-2 text-center disabled:opacity-50"
            >
              <ImagePlus className="w-6 h-6 text-[#9D3B4F]" aria-hidden="true" />
              <span className="text-sm font-medium text-[#1C1917]">
                คลิกเพื่ออัปโหลดรูปสินค้า (ได้สูงสุด {MAX_PRODUCT_IMAGES} รูป)
              </span>
              <span className="text-xs text-[#78716C]">
                แนะนำภาพหน้าตรง ด้านข้าง ด้านหลังฉลาก และหัวปั๊ม/ดรอปเปอร์
              </span>
            </button>

            {uploadNotice && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {uploadNotice}
              </p>
            )}

            {images.length > 0 ? (
              <div className="grid grid-cols-3 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="relative group rounded-lg overflow-hidden border border-[#E7E2DC] bg-[#F3F0EC] aspect-[3/4]"
                  >
                    <img
                      src={img.dataUrl}
                      alt={`รูปสินค้าที่ ${idx + 1}: ${img.name}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveImage(img.id)}
                      aria-label={`ลบรูปสินค้าที่ ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-md bg-black/70 text-white flex items-center justify-center hover:bg-black transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg bg-[#FAF9F7] border border-[#E7E2DC] p-4 text-xs text-[#78716C] text-center">
                ยังไม่มีรูปสินค้า กดอัปโหลดหรือกด "โหลดข้อมูลและรูปตัวอย่าง" ด้านซ้ายได้เลย
              </div>
            )}

            <button
              type="button"
              onClick={onAnalyzeProduct}
              disabled={isAnalyzing}
              className="w-full py-3 px-4 rounded-xl bg-[#9D3B4F] hover:bg-[#832F40] text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>กำลังวิเคราะห์ข้อมูลจากลิงก์และรูปสินค้า...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>วิเคราะห์สินค้าจากลิงก์และรูปภาพอัตโนมัติ</span>
                </>
              )}
            </button>

            {analyzeError && (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{analyzeError}</span>
                </div>
                {onUseOfflineDraft && (
                  <div>
                    <button
                      type="button"
                      onClick={onUseOfflineDraft}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-red-200 text-red-900 font-medium hover:bg-red-100/60 transition-colors"
                    >
                      สร้างบทและ Prompt ร่างจากข้อมูลร้านทันที (ไม่ใช้เซิร์ฟเวอร์ AI)
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Analysis Summary Output */}
          {analysis && (
            <section
              aria-label="ผลการวิเคราะห์สินค้าจากรูปและข้อมูลร้าน"
              className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#1C1917]">
                  ผลวิเคราะห์รูปทรงและรายละเอียดจริง
                </h3>
                <span className="text-xs font-mono-tabular text-[#57534E]">
                  วิเคราะห์ {analysis.analyzedImageCount} รูป
                </span>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[#F3F0EC]">
                  <dt className="font-semibold text-[#57534E]">รูปทรง</dt>
                  <dd className="col-span-2 text-[#1C1917]">{analysis.shapeDescription}</dd>
                </div>
                <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[#F3F0EC]">
                  <dt className="font-semibold text-[#57534E]">โทนสี</dt>
                  <dd className="col-span-2 text-[#1C1917]">{analysis.colorPalette}</dd>
                </div>
                <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[#F3F0EC]">
                  <dt className="font-semibold text-[#57534E]">ขนาด/สัดส่วน</dt>
                  <dd className="col-span-2 text-[#1C1917]">{analysis.sizeProportion}</dd>
                </div>
                <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[#F3F0EC]">
                  <dt className="font-semibold text-[#57534E]">ฉลาก & โลโก้</dt>
                  <dd className="col-span-2 text-[#1C1917]">
                    {analysis.labelLayout} · {analysis.logoDetails}
                  </dd>
                </div>
                <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[#F3F0EC]">
                  <dt className="font-semibold text-[#57534E]">ตัวอักษรบนสินค้า</dt>
                  <dd className="col-span-2 text-[#1C1917]">{analysis.visibleText}</dd>
                </div>
                {analysis.sourceLinkSummary && (
                  <div className="grid grid-cols-3 gap-2 py-1.5">
                    <dt className="font-semibold text-[#57534E]">ข้อมูลจากลิงก์สินค้า</dt>
                    <dd className="col-span-2 text-[#1C1917]">{analysis.sourceLinkSummary}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2B] transition-colors"
            >
              <span>ถัดไป: ขั้นตอนที่ 2 พรีเซนเตอร์ AI</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
