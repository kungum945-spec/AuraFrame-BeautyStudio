import { FolderOpen, Loader2, Save, Trash2, X } from 'lucide-react';
import type { StudioProjectRecord } from '../lib/firebase';

interface SavedProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: StudioProjectRecord[];
  activeProjectId: string | null;
  isSaving: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  onSaveCurrent: () => void;
  onSaveAsNew: () => void;
  onLoadProject: (project: StudioProjectRecord) => void;
  onDeleteProject: (projectId: string) => void;
}

export function SavedProjectsModal({
  isOpen,
  onClose,
  projects,
  activeProjectId,
  isSaving,
  isSignedIn,
  onSignIn,
  onSaveCurrent,
  onSaveAsNew,
  onLoadProject,
  onDeleteProject,
}: SavedProjectsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-projects-title"
    >
      <div className="bg-white border border-[#E7E2DC] rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-[#E7E2DC] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="w-5 h-5 text-[#9D3B4F]" aria-hidden="true" />
            <div>
              <h2 id="saved-projects-title" className="text-lg font-semibold text-[#1C1917]">
                โปรเจกต์ที่บันทึกบน Firestore
              </h2>
              <p className="text-xs text-[#57534E]">
                บันทึกข้อมูลสินค้า บทพูด แคปชั่น และพรีเซนเตอร์ข้ามอุปกรณ์อย่างปลอดภัย
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างโปรเจกต์ที่บันทึก"
            className="p-2 rounded-lg text-[#57534E] hover:bg-[#F3F0EC] hover:text-[#1C1917] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {!isSignedIn ? (
            <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-6 text-center space-y-3">
              <p className="text-sm font-medium text-[#1C1917]">
                เข้าสู่ระบบด้วย Google เพื่อบันทึกและซิงค์โปรเจกต์ของคุณ
              </p>
              <p className="text-xs text-[#57534E]">
                ข้อมูลจะถูกเก็บไว้ในบัญชีของคุณบน Firestore แบบส่วนตัวเฉพาะคุณเท่านั้น
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2B] transition-colors"
              >
                <span>เข้าสู่ระบบด้วย Google</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">
                    จัดการโปรเจกต์ปัจจุบัน
                  </p>
                  <p className="text-xs text-[#57534E]">
                    {activeProjectId
                      ? 'กำลังแก้ไขโปรเจกต์ที่บันทึกไว้ สามารถอัปเดตทับหรือบันทึกเป็นรายการใหม่ได้'
                      : 'โปรเจกต์นี้ยังไม่ได้บันทึกบน Cloud'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onSaveCurrent}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9D3B4F] text-white text-xs font-medium hover:bg-[#832F40] transition-colors disabled:opacity-50"
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{activeProjectId ? 'อัปเดตโปรเจกต์เดิม' : 'บันทึกโปรเจกต์ลง Firestore'}</span>
                  </button>

                  {activeProjectId && (
                    <button
                      type="button"
                      onClick={onSaveAsNew}
                      disabled={isSaving}
                      className="px-3.5 py-2 rounded-lg border border-[#D6CEC5] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#F3F0EC] transition-colors disabled:opacity-50"
                    >
                      บันทึกเป็นรายการใหม่
                    </button>
                  )}
                </div>
              </div>

              {projects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D6CEC5] p-8 text-center text-sm text-[#78716C]">
                  ยังไม่มีโปรเจกต์ที่บันทึกไว้ กด &ldquo;บันทึกโปรเจกต์ลง Firestore&rdquo; ด้านบนเพื่อเริ่มต้น
                </div>
              ) : (
                <div className="space-y-3">
                  {projects.map((proj) => {
                    const isActive = proj.id === activeProjectId;
                    return (
                      <div
                        key={proj.id}
                        className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                          isActive
                            ? 'border-[#9D3B4F] bg-[#FFF8F9]'
                            : 'border-[#E7E2DC] bg-white'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-[#1C1917] truncate">
                              {proj.title}
                            </p>
                            {isActive && (
                              <span className="text-[11px] font-medium text-[#9D3B4F]">
                                · กำลังใช้งาน
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#57534E]">
                            {proj.platform} · {proj.aspectRatio} · {proj.resolution} · {proj.clipStyle}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadProject(proj);
                              onClose();
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2B] transition-colors"
                          >
                            เปิดใช้งาน
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProject(proj.id)}
                            aria-label={`ลบโปรเจกต์ ${proj.title}`}
                            className="p-2 rounded-lg border border-[#E7E2DC] text-[#78716C] hover:text-[#9D3B4F] hover:border-[#9D3B4F] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
