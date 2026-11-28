import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { ScriptPackage, StoreProductInfo, VideoDurationSec } from '../types/studio';
import {
  buildDraftScriptPackage,
  enforceSpeechTimeBudget,
  estimateThaiSpeechSeconds,
  sanitizeComplianceText,
  validateCompliance,
} from '../utils/studioLogic';
import { CopyButton } from './CopyButton';

interface Step3Props {
  scripts: ScriptPackage;
  onChangeScripts: (next: ScriptPackage) => void;
  storeInfo: StoreProductInfo;
  durationSec: VideoDurationSec;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export function Step3HookAndScript({
  scripts,
  onChangeScripts,
  storeInfo,
  durationSec,
  onPrevStep,
  onNextStep,
}: Step3Props) {
  const recalcPackage = (nextHook: string, nextScenes: ScriptPackage['scenes']): ScriptPackage => {
    const allText = [nextHook, ...nextScenes.map((s) => s.fullSpeech)].join(' ');
    return {
      hook3Sec: nextHook,
      hookEstimatedSeconds: estimateThaiSpeechSeconds(nextHook),
      scenes: nextScenes.map((s) => ({
        ...s,
        estimatedSeconds: estimateThaiSpeechSeconds(s.fullSpeech),
      })),
      complianceIssues: validateCompliance(allText, storeInfo),
    };
  };

  const handleUpdateHook = (val: string) => {
    onChangeScripts(recalcPackage(val, scripts.scenes));
  };

  const handleUpdateSceneSpeech = (sceneNum: number, val: string) => {
    const updatedScenes = scripts.scenes.map((s) =>
      s.sceneNumber === sceneNum ? { ...s, fullSpeech: val } : s
    );
    onChangeScripts(recalcPackage(scripts.hook3Sec, updatedScenes));
  };

  const handleAutoTighten = () => {
    const cleanHook = enforceSpeechTimeBudget(
      sanitizeComplianceText(scripts.hook3Sec, storeInfo),
      3.0
    );
    const cleanScenes = scripts.scenes.map((s) => ({
      ...s,
      fullSpeech: enforceSpeechTimeBudget(sanitizeComplianceText(s.fullSpeech, storeInfo), 10.0),
    }));
    onChangeScripts(recalcPackage(cleanHook, cleanScenes));
  };

  const handleRegenerateFromStore = () => {
    onChangeScripts(buildDraftScriptPackage(storeInfo, durationSec));
  };

  const fullScriptCopy = [
    `[Hook 3 วิ]: ${scripts.hook3Sec}`,
    ...scripts.scenes.map((s) => `[บทพูดฉากที่ ${s.sceneNumber} (≤10 วิ)]: ${s.fullSpeech}`),
  ].join('\n');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DC] pb-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1917]">
              Hook 3 วินาที &amp; บทพูดกระชับไม่เกิน 10 วินาทีต่อฉาก
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              เปิดด้วยปัญหาผิว (ลบ) ปิดด้วยจุดเด่นจริงของร้าน (บวก) · ไม่พูดวน · ไม่อวดอ้างเกินจริง
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRegenerateFromStore}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#9D3B4F]" aria-hidden="true" />
              <span>สร้างใหม่จากข้อมูลร้าน</span>
            </button>
            <button
              type="button"
              onClick={handleAutoTighten}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CEC5] bg-[#FAF9F7] text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
            >
              บีบเวลา ≤10 วิ &amp; ล้างคำต้องห้าม
            </button>
            <CopyButton text={fullScriptCopy} label="คัดลอกบทพูดทั้งหมด" variant="primary" />
          </div>
        </div>

        {/* Compliance Banner */}
        {scripts.complianceIssues.length > 0 ? (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-1"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>พบข้อความที่อาจผิดข้อกำหนดร้านค้า / แพลตฟอร์ม:</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5">
              {scripts.complianceIssues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              ผ่านเกณฑ์ความถูกต้อง: ไม่อวดอ้างเกินจริง · ไม่ใช้คำว่า "ตรงปก 100%" · อ้างอิงข้อมูลร้านค้าจริง
            </span>
          </div>
        )}

        {/* Hook 3 Sec */}
        <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#1C1917]">
                Hook เปิดคลิป 3 วินาทีแรก
              </h3>
              <p className="text-xs text-[#57534E]">
                ดึงดูดความสนใจทันทีด้วยจุดเด่นหลักของสินค้า สั้น กระชับ
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-mono-tabular font-semibold ${
                  scripts.hookEstimatedSeconds <= 3.0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                เวลาพูดโดยประมาณ: {scripts.hookEstimatedSeconds.toFixed(1)} / 3.0 วิ
              </span>
              <CopyButton text={scripts.hook3Sec} label="คัดลอก Hook" />
            </div>
          </div>

          <textarea
            aria-label="ข้อความ Hook 3 วินาที"
            rows={2}
            value={scripts.hook3Sec}
            onChange={(e) => handleUpdateHook(e.target.value)}
            className="w-full rounded-lg border border-[#D6CEC5] bg-white p-3 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
          />
        </div>

        {/* Scene Scripts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {scripts.scenes.map((scene) => {
            const withinBudget = scene.estimatedSeconds <= 10.0;
            return (
              <div
                key={scene.sceneNumber}
                className="rounded-xl border border-[#E7E2DC] bg-white p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1C1917]">
                    บทพูดฉากที่ {scene.sceneNumber} (จำกัดไม่เกิน 10 วิ)
                  </h3>
                  <span
                    className={`text-xs font-mono-tabular font-semibold ${
                      withinBudget ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {scene.estimatedSeconds.toFixed(1)} / 10.0 วิ
                  </span>
                </div>

                <div className="text-xs text-[#57534E] space-y-1 bg-[#FAF9F7] rounded-lg p-3 border border-[#E7E2DC]">
                  <p>
                    <strong className="text-[#1C1917]">เปิดด้วยลบ:</strong> {scene.negativeOpening}
                  </p>
                  <p>
                    <strong className="text-[#1C1917]">ปิดด้วยบวก:</strong> {scene.positiveClosing}
                  </p>
                </div>

                <textarea
                  aria-label={`บทพูดฉากที่ ${scene.sceneNumber}`}
                  rows={3}
                  value={scene.fullSpeech}
                  onChange={(e) => handleUpdateSceneSpeech(scene.sceneNumber, e.target.value)}
                  className="w-full rounded-lg border border-[#D6CEC5] bg-white p-3 text-sm text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
                />

                {!withinBudget && (
                  <p className="text-xs text-red-700">
                    บทพูดยาวเกิน 10 วินาที กด "บีบเวลา ≤10 วิ" ด้านบนหรือตัดทอนให้กระชับลง
                  </p>
                )}

                <div className="flex justify-end">
                  <CopyButton
                    text={scene.fullSpeech}
                    label={`คัดลอกบทพูดฉากที่ ${scene.sceneNumber}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevStep}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] text-sm font-medium hover:bg-[#F3F0EC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ย้อนกลับ: พรีเซนเตอร์ AI</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2B] transition-colors"
        >
          <span>ถัดไป: ขั้นตอนที่ 4 ASMR &amp; Prompt ทีละฉาก</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
