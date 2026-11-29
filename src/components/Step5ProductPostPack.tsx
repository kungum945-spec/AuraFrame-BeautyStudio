import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { ModelFaceOptionId, PostAspectRatio } from '../types/studio';
import {
  buildSalePostGridPrompt,
  MODEL_FACE_PROMPT_OPTIONS,
} from '../utils/studioLogic';
import { CopyButton } from './CopyButton';

interface Step5Props {
  postAspect: PostAspectRatio;
  onChangePostAspect: (aspect: PostAspectRatio) => void;
  selectedFaceOption: ModelFaceOptionId;
  onChangeSelectedFaceOption: (faceId: ModelFaceOptionId) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

const ASPECT_SIZES: PostAspectRatio[] = ['4:5', '1:1', '9:16'];

export function Step5ProductPostPack({
  postAspect,
  onChangePostAspect,
  selectedFaceOption,
  onChangeSelectedFaceOption,
  onPrevStep,
  onNextStep,
}: Step5Props) {
  const activeOption =
    MODEL_FACE_PROMPT_OPTIONS.find((opt) => opt.id === selectedFaceOption) ??
    MODEL_FACE_PROMPT_OPTIONS[0];
  const promptText = buildSalePostGridPrompt(postAspect, activeOption.id);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-6">
        {/* Header: Title + Image Aspect Size Selector ONLY */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DC] pb-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1917]">
              Prompt สร้างภาพโพสขายสินค้า
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              เลือกขนาดภาพและแบบหน้านางแบบ 4 สไตล์ แล้วคัดลอก Prompt ไปสั่งสร้างภาพในแอปอื่นได้ทันที
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-[#57534E]">ขนาดภาพ:</span>
            <div
              className="flex gap-1 p-1 bg-[#F3F0EC] rounded-lg"
              role="group"
              aria-label="ขนาดภาพโพสขายสินค้า"
            >
              {ASPECT_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={postAspect === size}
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
          </div>
        </div>

        {/* 4 Model Face Options */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#1C1917]">
              ตัวเลือกหน้านางแบบ (เลือก 1 จาก 4 แบบ)
            </h3>
            <span className="text-xs font-medium text-[#9D3B4F]">
              กำลังเลือก: แบบที่ {activeOption.number}
            </span>
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            role="radiogroup"
            aria-label="ตัวเลือกหน้านางแบบ 4 แบบ"
          >
            {MODEL_FACE_PROMPT_OPTIONS.map((option) => {
              const isSelected = option.id === activeOption.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeSelectedFaceOption(option.id)}
                  className={`text-left rounded-xl border p-4 transition-colors flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'border-[#9D3B4F] bg-[#FFF8F9]'
                      : 'border-[#E7E2DC] bg-[#FAF9F7] hover:bg-[#F3F0EC]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[#1C1917]">
                      {option.label}
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {option.promptClause}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'border-[#9D3B4F] bg-[#9D3B4F] text-white'
                        : 'border-[#D6CEC5] bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Copyable Prompt Output */}
        <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#1C1917]">
                Prompt ชุดภาพ 4 ช่องมินิมอล ({postAspect} · หน้านางแบบที่ {activeOption.number})
              </h3>
              <p className="text-xs text-[#57534E]">
                คัดลอก Prompt ด้านล่างไปวางในแอปสร้างภาพอื่นๆ พร้อมแนบรูปสินค้าอ้างอิง
              </p>
            </div>

            <CopyButton text={promptText} label="คัดลอก Prompt" />
          </div>

          <label htmlFor="sale-post-prompt-output" className="sr-only">
            Prompt สร้างภาพโพสขายสินค้า
          </label>
          <textarea
            id="sale-post-prompt-output"
            readOnly
            rows={15}
            value={promptText}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-[#D6CEC5] bg-white px-4 py-3 text-sm text-[#1C1917] leading-relaxed focus:border-[#9D3B4F] focus:outline-none resize-y"
          />
        </div>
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
