import { ArrowLeft, ArrowRight, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import type {
  ProductAnalysisResult,
  ScenePromptItem,
  ScriptPackage,
  StoreProductInfo,
  StudioSettings,
} from '../types/studio';
import { buildScenePrompts, MANDATORY_FIDELITY_CLAUSE_TH } from '../utils/studioLogic';
import { CopyButton } from './CopyButton';

interface Step4Props {
  settings: StudioSettings;
  onChangeSettings: (next: StudioSettings) => void;
  storeInfo: StoreProductInfo;
  analysis: ProductAnalysisResult | null;
  scripts: ScriptPackage;
  scenePrompts: ScenePromptItem[];
  onChangeScenePrompts: (next: ScenePromptItem[]) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export function Step4AsmrScenePrompts({
  settings,
  onChangeSettings,
  storeInfo,
  analysis,
  scripts,
  scenePrompts,
  onChangeScenePrompts,
  onPrevStep,
  onNextStep,
}: Step4Props) {
  const handleToggleAsmrMode = (asmrMode: boolean) => {
    const nextSettings = { ...settings, asmrMode };
    onChangeSettings(nextSettings);
    onChangeScenePrompts(buildScenePrompts(nextSettings, storeInfo, analysis, scripts));
  };

  const handleRebuildPrompts = () => {
    onChangeScenePrompts(buildScenePrompts(settings, storeInfo, analysis, scripts));
  };

  const handleEditPrompt = (sceneNumber: number, value: string) => {
    const next = scenePrompts.map((item) =>
      item.sceneNumber === sceneNumber ? { ...item, visualPrompt: value } : item
    );
    onChangeScenePrompts(next);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DC] pb-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1917]">
              ASMR &amp; Prompt สร้างวิดีโอทีละฉาก ({scenePrompts.length} ฉาก · {settings.durationSec} วิ)
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              สัดส่วน {settings.aspectRatio} · ความละเอียด {settings.resolution} · สไตล์ {settings.clipStyle} · สาธิต {settings.demoStyle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 p-1 bg-[#F3F0EC] rounded-lg">
              <button
                type="button"
                onClick={() => handleToggleAsmrMode(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  settings.asmrMode
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ASMR เฉพาะทาง (ไปพากย์เสียงเอง)</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleAsmrMode(false)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  !settings.asmrMode
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>มีเสียงพูดตามบท</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleRebuildPrompts}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] hover:bg-[#F3F0EC] transition-colors whitespace-nowrap"
            >
              รีเฟรช Prompt ทุกฉาก
            </button>
          </div>
        </div>

        {/* Mandatory Product Fidelity Guardrail Notice */}
        <div className="rounded-lg border border-[#E7E2DC] bg-[#FAF9F7] p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#9D3B4F] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-[#1C1917] space-y-1">
            <p className="font-semibold">คำสั่งล็อกความตรงปกอัตโนมัติในทุกฉาก:</p>
            <p className="text-[#57534E]">{MANDATORY_FIDELITY_CLAUSE_TH}</p>
          </div>
        </div>

        {/* Scene Cards */}
        <div className="space-y-5">
          {scenePrompts.map((scene) => (
            <section
              key={scene.sceneNumber}
              aria-label={`Prompt ฉากที่ ${scene.sceneNumber}`}
              className="rounded-xl border border-[#E7E2DC] bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#1C1917]">
                    ฉากที่ {scene.sceneNumber} · {scene.durationLabel}
                  </h3>
                  <p className="text-xs text-[#57534E]">
                    {settings.asmrMode
                      ? 'สร้างคลิปแบบไร้เสียงพูดเพื่อนำไปพากย์เสียงใน CapCut / TikTok / แอปตัดต่อ'
                      : 'สร้างคลิปพร้อมจังหวะบทพูด'}
                  </p>
                </div>

                <CopyButton
                  text={scene.visualPrompt}
                  label={`คัดลอก Prompt ฉากที่ ${scene.sceneNumber}`}
                  variant="primary"
                />
              </div>

              <textarea
                aria-label={`Prompt วิดีโอฉากที่ ${scene.sceneNumber}`}
                rows={6}
                value={scene.visualPrompt}
                onChange={(e) => handleEditPrompt(scene.sceneNumber, e.target.value)}
                className="w-full rounded-lg border border-[#D6CEC5] bg-[#FAF9F7] p-3.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#9D3B4F] focus:outline-none"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-[#E7E2DC] bg-[#FAF9F7] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1C1917]">ASMR Sound &amp; Foley Cue</span>
                    <CopyButton text={scene.asmrAudioCue} label="คัดลอก Cue" />
                  </div>
                  <p className="text-[#57534E]">{scene.asmrAudioCue}</p>
                </div>

                <div className="rounded-lg border border-[#E7E2DC] bg-[#FAF9F7] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1C1917]">
                      บทสำหรับพากย์เสียงทับในแอป (≤10 วิ)
                    </span>
                    <CopyButton
                      text={scripts.scenes[scene.sceneNumber - 1]?.fullSpeech || scene.voiceoverGuide}
                      label="คัดลอกบทพากย์"
                    />
                  </div>
                  <p className="text-[#57534E]">
                    {scripts.scenes[scene.sceneNumber - 1]?.fullSpeech ||
                      scene.voiceoverGuide ||
                      'ไม่มีบทพูด'}
                  </p>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevStep}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] text-sm font-medium hover:bg-[#F3F0EC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ย้อนกลับ: บทพูด</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2B] transition-colors"
        >
          <span>ถัดไป: ขั้นตอนที่ 5 ชุดภาพโพสต์ขายสินค้า</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
