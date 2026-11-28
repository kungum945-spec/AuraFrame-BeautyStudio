import { Cloud, LogIn, LogOut, Save } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { WizardStepId } from '../types/studio';

interface HeaderBarProps {
  activeStep: WizardStepId;
  onSelectStep: (step: WizardStepId) => void;
  onResetProject: () => void;
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  savedCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenSavedProjects: () => void;
  onQuickSaveProject: () => void;
  isSavingProject: boolean;
}

export function HeaderBar({
  activeStep,
  onSelectStep,
  onResetProject,
  user,
  authReady,
  isSigningIn,
  savedCount,
  onSignIn,
  onSignOut,
  onOpenSavedProjects,
  onQuickSaveProject,
  isSavingProject,
}: HeaderBarProps) {
  const navItems: Array<{ label: string; step: WizardStepId }> = [
    { label: 'ข้อมูลสินค้า', step: 1 },
    { label: 'พรีเซนเตอร์ AI', step: 2 },
    { label: 'บทพูด & ASMR', step: 3 },
    { label: 'ภาพโพสต์', step: 5 },
    { label: 'ตรวจวิดีโอ 720p+', step: 7 },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E7E2DC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectStep(1)}
          className="font-display text-2xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9D3B4F]"
        >
          AuraFrame Studio
        </button>

        <nav
          aria-label="ทางลัดขั้นตอนการทำงาน"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#57534E]"
        >
          {navItems.map((item) => {
            const isCurrent =
              activeStep === item.step || (item.step === 3 && activeStep === 4);
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onSelectStep(item.step)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9D3B4F] ${
                  isCurrent
                    ? 'text-[#1C1917] border-[#9D3B4F] font-semibold'
                    : 'border-transparent hover:text-[#1C1917] hover:border-[#D6CEC5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {authReady && user ? (
            <>
              <button
                type="button"
                onClick={onOpenSavedProjects}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-white border border-[#D6CEC5] rounded-lg hover:bg-[#F3F0EC] transition-colors whitespace-nowrap"
              >
                <Cloud className="w-3.5 h-3.5 text-[#9D3B4F]" aria-hidden="true" />
                <span>โปรเจกต์ที่บันทึก ({savedCount})</span>
              </button>

              <button
                type="button"
                onClick={onQuickSaveProject}
                disabled={isSavingProject}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#9D3B4F] rounded-lg hover:bg-[#832F40] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSavingProject ? 'กำลังบันทึก...' : 'บันทึก Cloud'}</span>
              </button>

              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#E7E2DC]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'บัญชี Google'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-[#D6CEC5]"
                  />
                ) : null}
                <span className="text-xs font-medium text-[#57534E] max-w-[110px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="ออกจากระบบ Google"
                  title="ออกจากระบบ"
                  className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#F3F0EC] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={!authReady || isSigningIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1C1917] bg-white border border-[#D6CEC5] rounded-lg hover:bg-[#F3F0EC] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5 text-[#9D3B4F]" aria-hidden="true" />
              <span>{isSigningIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ Google'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetProject}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#1C1917] rounded-lg hover:bg-[#332E2B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9D3B4F]"
          >
            เริ่มโปรเจกต์ใหม่
          </button>
        </div>
      </div>
    </header>
  );
}
