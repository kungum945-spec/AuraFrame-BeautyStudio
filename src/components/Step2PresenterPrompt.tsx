import { useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type {
  PresenterConfig,
  PresenterGender,
  ProductAnalysisResult,
  StoreProductInfo,
} from '../types/studio';
import {
  buildDefaultPresenterPrompt,
  PRESENTER_SKIN_TRAITS,
} from '../utils/studioLogic';
import { CopyButton } from './CopyButton';

const FEMALE_PRESENTER_REF = '/src/assets/images/presenter_female_20_1795792601898.jpg';
const MALE_PRESENTER_REF = '/src/assets/images/presenter_male_20_1795792601680.jpg';

interface Step2Props {
  config: PresenterConfig;
  onChangeConfig: (next: PresenterConfig) => void;
  analysis: ProductAnalysisResult | null;
  storeInfo: StoreProductInfo;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export function Step2PresenterPrompt({
  config,
  onChangeConfig,
  analysis,
  storeInfo,
  onPrevStep,
  onNextStep,
}: Step2Props) {
  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);

  const genders: Array<{ value: PresenterGender; label: string }> = [
    { value: 'female', label: 'พรีเซนเตอร์หญิง (อายุ 20)' },
    { value: 'male', label: 'พรีเซนเตอร์ชาย (อายุ 20)' },
    { value: 'both', label: 'คู่หญิง-ชาย (อายุ 20)' },
  ];

  const poseOptions = [
    'ถือสินค้าข้างแก้ม มุมรีวิวหน้ากระจก สบตากล้องชัดเจน',
    'นั่งรีวิวบนโต๊ะมินิมอล แสงธรรมชาติ สินค้าวางเด่นด้านหน้า',
    'กำลังสาธิตเนื้อผลิตภัณฑ์บนหลังมือ/แก้ม เห็นฉลากชัดเจน',
  ];

  const handleToggleTrait = (trait: string) => {
    const exists = config.skinTraits.includes(trait);
    const nextTraits = exists
      ? config.skinTraits.filter((t) => t !== trait)
      : [...config.skinTraits, trait];
    const updated = { ...config, skinTraits: nextTraits };
    updated.promptText = buildDefaultPresenterPrompt(updated, analysis, storeInfo);
    onChangeConfig(updated);
  };

  const handleRebuildLocal = () => {
    setRefineError(null);
    onChangeConfig({
      ...config,
      promptText: buildDefaultPresenterPrompt(config, analysis, storeInfo),
    });
  };

  const handleRefineWithAI = async () => {
    setIsRefining(true);
    setRefineError(null);
    try {
      const res = await fetch('/api/regenerate-presenter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gender: config.gender,
          age: config.age,
          skinTraits: config.skinTraits,
          poseStyle: config.poseStyle,
          extraNotes: config.extraNotes,
          analysisSummary: analysis?.verifiedSummary || analysis?.shapeDescription || '',
          productName: storeInfo.productName,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'ไม่สามารถสร้าง Prompt พรีเซนเตอร์ด้วย AI ได้');
      }
      onChangeConfig({
        ...config,
        promptText: json.promptText,
      });
    } catch (err) {
      setRefineError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setIsRefining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls & Editable Prompt */}
        <div className="lg:col-span-7 bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1917]">
              Prompt สร้างภาพพรีเซนเตอร์ AI แทนนายแบบ/นางแบบเดิมของร้าน
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              นำไปใช้กับรูปสินค้าในแอป Gemini เพื่อสร้างภาพพรีเซนเตอร์คู่สินค้าที่สมจริง ก่อนนำภาพไปสร้างคลิปต่อ
            </p>
          </div>

          {/* Gender */}
          <div>
            <span className="block text-xs font-semibold text-[#57534E] mb-1.5">
              เลือกเพศพรีเซนเตอร์ AI
            </span>
            <div className="flex flex-wrap gap-1 p-1 bg-[#F3F0EC] rounded-lg">
              {genders.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => {
                    const next = { ...config, gender: g.value };
                    next.promptText = buildDefaultPresenterPrompt(next, analysis, storeInfo);
                    onChangeConfig(next);
                  }}
                  className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.gender === g.value
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Age & Pose */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="presenter-age-input"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                ช่วงอายุ (ปี)
              </label>
              <input
                id="presenter-age-input"
                type="number"
                min={18}
                max={35}
                value={config.age}
                onChange={(e) => {
                  const age = Number(e.target.value) || 20;
                  const next = { ...config, age };
                  next.promptText = buildDefaultPresenterPrompt(next, analysis, storeInfo);
                  onChangeConfig(next);
                }}
                className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm font-mono-tabular text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="presenter-pose-select"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                ท่าทางและมุมกล้องคู่สินค้า
              </label>
              <select
                id="presenter-pose-select"
                value={config.poseStyle}
                onChange={(e) => {
                  const next = { ...config, poseStyle: e.target.value };
                  next.promptText = buildDefaultPresenterPrompt(next, analysis, storeInfo);
                  onChangeConfig(next);
                }}
                className="w-full rounded-lg border border-[#D6CEC5] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
              >
                {poseOptions.map((pose) => (
                  <option key={pose} value={pose}>
                    {pose}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Skin & Facial clarity traits */}
          <div>
            <span className="block text-xs font-semibold text-[#57534E] mb-2">
              คุณสมบัติใบหน้าและผิวพรรณ (เลือกปรับได้)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESENTER_SKIN_TRAITS.map((trait) => {
                const checked = config.skinTraits.includes(trait);
                return (
                  <label
                    key={trait}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#9D3B4F] bg-[#FAF4F5] text-[#1C1917]'
                        : 'border-[#E7E2DC] bg-white text-[#57534E]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleTrait(trait)}
                      className="accent-[#9D3B4F]"
                    />
                    <span>{trait}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Extra notes */}
          <div>
            <label
              htmlFor="presenter-extra-notes"
              className="block text-xs font-semibold text-[#57534E] mb-1"
            >
              ปรับแต่งเพิ่มเติม (ทรงผม เสื้อผ้า ฉากหลัง)
            </label>
            <input
              id="presenter-extra-notes"
              type="text"
              value={config.extraNotes}
              onChange={(e) => {
                const next = { ...config, extraNotes: e.target.value };
                next.promptText = buildDefaultPresenterPrompt(next, analysis, storeInfo);
                onChangeConfig(next);
              }}
              placeholder="เช่น ใส่เสื้อเชิ้ตลินินสีครีม ฉากห้องนอนมินิมอลแสงเช้า"
              className="w-full rounded-lg border border-[#D6CEC5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
            />
          </div>

          {/* Editable Prompt Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="presenter-prompt-textarea"
                className="text-xs font-semibold text-[#57534E]"
              >
                Prompt สำหรับนำไปใช้เปลี่ยนนายแบบ/นางแบบในแอป Gemini (แก้ไขได้อิสระ)
              </label>
            </div>
            <textarea
              id="presenter-prompt-textarea"
              rows={7}
              value={config.promptText}
              onChange={(e) => onChangeConfig({ ...config, promptText: e.target.value })}
              className="w-full rounded-xl border border-[#D6CEC5] bg-[#FAF9F7] p-3.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
            />
          </div>

          {refineError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              {refineError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRebuildLocal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>รีเซ็ตตามตัวเลือก</span>
              </button>
              <button
                type="button"
                onClick={handleRefineWithAI}
                disabled={isRefining}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#9D3B4F] text-[#9D3B4F] bg-white hover:bg-[#FAF4F5] transition-colors disabled:opacity-50"
              >
                {isRefining ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>เกลา Prompt ด้วย AI</span>
              </button>
            </div>

            <CopyButton
              text={config.promptText}
              label="คัดลอก Prompt พรีเซนเตอร์"
              variant="primary"
            />
          </div>
        </div>

        {/* Visual Reference Showcase */}
        <aside className="lg:col-span-5 bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#1C1917]">
              ตัวอย่างมาตรฐานภาพพรีเซนเตอร์อายุ 20 ปี
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              เน้นผิวขาวใสฉ่ำโกลว์ เห็นใบหน้าชัด เสมือนคนจริง เพื่อใช้คู่กับรูปสินค้าของร้าน
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <div className="aspect-[3/4] rounded-lg overflow-hidden bg-[#F3F0EC] border border-[#E7E2DC]">
                <img
                  src={FEMALE_PRESENTER_REF}
                  alt="ตัวอย่างพรีเซนเตอร์ AI หญิง อายุ 20 ปี ผิวฉ่ำโกลว์"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs font-medium text-[#1C1917]">หญิง · อายุ 20 ปี · Glass Skin</p>
            </div>

            <div className="space-y-2">
              <div className="aspect-[3/4] rounded-lg overflow-hidden bg-[#F3F0EC] border border-[#E7E2DC]">
                <img
                  src={MALE_PRESENTER_REF}
                  alt="ตัวอย่างพรีเซนเตอร์ AI ชาย อายุ 20 ปี ผิวสุขภาพดี"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs font-medium text-[#1C1917]">ชาย · อายุ 20 ปี · Clear Glow</p>
            </div>
          </div>

          <div className="rounded-lg bg-[#FAF9F7] border border-[#E7E2DC] p-4 text-xs text-[#57534E] space-y-1.5">
            <p className="font-semibold text-[#1C1917]">วิธีนำ Prompt ไปใช้งานจริง:</p>
            <p>1. คัดลอก Prompt ด้านซ้าย</p>
            <p>2. เปิดแอป Gemini แล้วอัปโหลดรูปสินค้าจริงของร้านเข้าไปพร้อมกัน</p>
            <p>3. วาง Prompt เพื่อให้ AI สร้างภาพพรีเซนเตอร์คู่สินค้าที่คงฉลากและรูปทรงตรงปก</p>
          </div>
        </aside>
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onPrevStep}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] text-sm font-medium hover:bg-[#F3F0EC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ย้อนกลับ: ข้อมูลสินค้า</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2B] transition-colors"
        >
          <span>ถัดไป: ขั้นตอนที่ 3 Hook 3 วิ & บทพูด 10 วิ</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
