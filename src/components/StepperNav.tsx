import { Check } from 'lucide-react';
import type { WizardStepId } from '../types/studio';

export interface StepDefinition {
  id: WizardStepId;
  shortTitle: string;
  fullTitle: string;
}

export const WORKFLOW_STEPS: StepDefinition[] = [
  { id: 1, shortTitle: '01. สินค้า & ตั้งค่า', fullTitle: '01. รหัส APL · ตั้งค่าคลิป & วิเคราะห์สินค้า (สูงสุด 6 รูป)' },
  { id: 2, shortTitle: '02. พรีเซนเตอร์ AI', fullTitle: '02. Prompt พรีเซนเตอร์ AI ชาย/หญิง อายุ 20 ปี' },
  { id: 3, shortTitle: '03. Hook & บทพูด', fullTitle: '03. Hook 3 วิ & บทพูดไม่เกิน 10 วิ/ฉาก (เปิดลบ-ปิดบวก)' },
  { id: 4, shortTitle: '04. ASMR & ฉาก', fullTitle: '04. ASMR & Prompt วิดีโอทีละฉาก (ล็อกความตรงปก)' },
  { id: 5, shortTitle: '05. ภาพโพสขาย', fullTitle: '05. Prompt ชุดภาพโพสขายสินค้า (ขนาดภาพ & หน้านางแบบ 4 แบบ)' },
  { id: 6, shortTitle: '06. แคปชั่น & แฮชแท็ก', fullTitle: '06. แคปชั่นและแฮชแท็ก TikTok Shop & Shopee' },
  { id: 7, shortTitle: '07. ตรวจคลิป 720p+', fullTitle: '07. นำเข้าคลิปวิดีโอเพื่อตรวจสอบความตรงปก & 720p+' },
];

interface StepperNavProps {
  activeStep: WizardStepId;
  completedSteps: WizardStepId[];
  onSelectStep: (step: WizardStepId) => void;
}

export function StepperNav({ activeStep, completedSteps, onSelectStep }: StepperNavProps) {
  return (
    <nav
      aria-label="ลำดับขั้นตอนการผลิตคอนเทนต์จริง"
      className="bg-white border border-[#E7E2DC] rounded-xl p-2"
    >
      <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
        {WORKFLOW_STEPS.map((step) => {
          const isActive = activeStep === step.id;
          const isDone = completedSteps.includes(step.id);
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                aria-current={isActive ? 'step' : undefined}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9D3B4F] ${
                  isActive
                    ? 'bg-[#1C1917] text-white'
                    : isDone
                      ? 'bg-[#F3F0EC] text-[#1C1917] hover:bg-[#EAE5DF]'
                      : 'bg-transparent text-[#57534E] hover:bg-[#FAF9F7] hover:text-[#1C1917]'
                }`}
              >
                <span className="text-xs font-medium truncate">{step.shortTitle}</span>
                {isDone && !isActive && (
                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
