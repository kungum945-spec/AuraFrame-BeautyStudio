import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { CaptionPackage, StoreProductInfo } from '../types/studio';
import {
  buildDraftCaptionPackage,
  sanitizeComplianceText,
  validateCompliance,
} from '../utils/studioLogic';
import { CopyButton } from './CopyButton';

interface Step6Props {
  captions: CaptionPackage;
  onChangeCaptions: (next: CaptionPackage) => void;
  storeInfo: StoreProductInfo;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export function Step6CaptionHashtags({
  captions,
  onChangeCaptions,
  storeInfo,
  onPrevStep,
  onNextStep,
}: Step6Props) {
  const revalidate = (tiktok: string, shopee: string, tTags: string[], sTags: string[]): CaptionPackage => ({
    tiktokCaption: tiktok,
    tiktokHashtags: tTags,
    shopeeCaption: shopee,
    shopeeHashtags: sTags,
    complianceIssues: validateCompliance(`${tiktok} ${shopee}`, storeInfo),
  });

  const handleCleanCaptions = () => {
    const cleanTiktok = sanitizeComplianceText(captions.tiktokCaption, storeInfo);
    const cleanShopee = sanitizeComplianceText(captions.shopeeCaption, storeInfo);
    onChangeCaptions(
      revalidate(cleanTiktok, cleanShopee, captions.tiktokHashtags, captions.shopeeHashtags)
    );
  };

  const handleRegenerate = () => {
    onChangeCaptions(buildDraftCaptionPackage(storeInfo));
  };

  const tiktokFull = `${captions.tiktokCaption}\n\n${captions.tiktokHashtags.join(' ')}`.trim();
  const shopeeFull = `${captions.shopeeCaption}\n\n${captions.shopeeHashtags.join(' ')}`.trim();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DC] pb-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1917]">
              แคปชั่น &amp; แฮชแท็กอัตโนมัติ (อ้างอิงข้อมูลร้านค้าเท่านั้น)
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              กระชับได้ใจความ · ไม่กล่าวอ้างเกินจริง · ไม่รับประกันผล · ไม่ใส่ราคาหรือส่วนลดเอง
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#9D3B4F]" aria-hidden="true" />
              <span>สร้างใหม่จากข้อมูลร้าน</span>
            </button>
            <button
              type="button"
              onClick={handleCleanCaptions}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CEC5] bg-[#FAF9F7] text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
            >
              ตรวจและล้างคำต้องห้าม
            </button>
          </div>
        </div>

        {captions.complianceIssues.length > 0 ? (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-1"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>พบข้อความที่ควรปรับปรุงก่อนโพสต์:</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5">
              {captions.complianceIssues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              ผ่านเกณฑ์: ใช้เฉพาะข้อมูลจากร้านค้า ไม่มีราคา/ส่วนลดสมมติ และไม่มีคำอวดอ้างเกินจริง
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* TikTok Shop */}
          <section className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#1C1917]">TikTok Shop</h3>
              <CopyButton text={tiktokFull} label="คัดลอกแคปชั่น + แฮชแท็ก" variant="primary" />
            </div>

            <textarea
              aria-label="แคปชั่น TikTok Shop"
              rows={4}
              value={captions.tiktokCaption}
              onChange={(e) =>
                onChangeCaptions(
                  revalidate(
                    e.target.value,
                    captions.shopeeCaption,
                    captions.tiktokHashtags,
                    captions.shopeeHashtags
                  )
                )
              }
              className="w-full rounded-lg border border-[#D6CEC5] bg-white p-3 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-xs text-[#57534E] font-medium">
                {captions.tiktokHashtags.join(' ')}
              </p>
              <CopyButton
                text={captions.tiktokHashtags.join(' ')}
                label="คัดลอกแท็ก"
              />
            </div>
          </section>

          {/* Shopee */}
          <section className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#1C1917]">Shopee Video / Feed</h3>
              <CopyButton text={shopeeFull} label="คัดลอกแคปชั่น + แฮชแท็ก" variant="primary" />
            </div>

            <textarea
              aria-label="แคปชั่น Shopee"
              rows={4}
              value={captions.shopeeCaption}
              onChange={(e) =>
                onChangeCaptions(
                  revalidate(
                    captions.tiktokCaption,
                    e.target.value,
                    captions.tiktokHashtags,
                    captions.shopeeHashtags
                  )
                )
              }
              className="w-full rounded-lg border border-[#D6CEC5] bg-white p-3 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-xs text-[#57534E] font-medium">
                {captions.shopeeHashtags.join(' ')}
              </p>
              <CopyButton
                text={captions.shopeeHashtags.join(' ')}
                label="คัดลอกแท็ก"
              />
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevStep}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] text-sm font-medium hover:bg-[#F3F0EC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ย้อนกลับ: ภาพโพสต์ขาย</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2B] transition-colors"
        >
          <span>ถัดไป: ขั้นตอนที่ 7 ตรวจความตรงปกคลิป 720p+</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
