import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Film,
  Loader2,
  ShieldAlert,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  ProductImageItem,
  StoreProductInfo,
  VideoVerificationResult,
  VerificationDimensionResult,
} from '../types/studio';
import { checkVideoResolutionPass } from '../utils/studioLogic';
import {
  createDemoTestVideoFile,
  extractVideoMetadataAndFrames,
} from '../utils/videoFrameExtractor';
import { CopyButton } from './CopyButton';

interface Step7Props {
  images: ProductImageItem[];
  storeInfo: StoreProductInfo;
  result: VideoVerificationResult | null;
  onChangeResult: (next: VideoVerificationResult | null) => void;
  onPrevStep: () => void;
}

export function Step7VideoVerify({
  images,
  storeInfo,
  result,
  onChangeResult,
  onPrevStep,
}: Step7Props) {
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [videoName, setVideoName] = useState<string>('');
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>('');
  const [extractedFrames, setExtractedFrames] = useState<string[]>([]);
  const [localMeta, setLocalMeta] = useState<{
    width: number;
    height: number;
    durationSec: number;
    resLabel: string;
    resPassed: boolean;
  } | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const runVideoVerification = async (file: File) => {
    setIsVerifying(true);
    setVerifyError(null);
    setLastFile(file);
    setVideoName(file.name);
    const localUrl = URL.createObjectURL(file);
    setVideoPreviewUrl(localUrl);

    try {
      const info = await extractVideoMetadataAndFrames(file, 5);
      setExtractedFrames(info.frames);

      const resCheck = checkVideoResolutionPass(info.width, info.height);
      setLocalMeta({
        width: info.width,
        height: info.height,
        durationSec: info.durationSec,
        resLabel: resCheck.label,
        resPassed: resCheck.passed,
      });

      const response = await fetch('/api/verify-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoFrames: info.frames,
          referenceImages: images.map((i) => ({ dataUrl: i.dataUrl })),
          videoWidth: info.width,
          videoHeight: info.height,
          videoDurationSec: info.durationSec,
          storeInfo,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error || 'ไม่สามารถตรวจสอบคลิปวิดีโอด้วย AI ได้');
      }

      const aiDimensions = (json.data?.dimensions || []) as VerificationDimensionResult[];
      const normalizedDimensions: VerificationDimensionResult[] = [
        {
          key: 'resolution',
          label: 'ความละเอียดวิดีโอ (เกณฑ์ผ่าน ≥ 720p)',
          passed: resCheck.passed,
          detail: resCheck.label,
        },
        ...aiDimensions.filter((d) => d.key !== 'resolution'),
      ];

      const allPassed =
        resCheck.passed &&
        normalizedDimensions.length >= 2 &&
        normalizedDimensions.every((d) => d.passed);

      onChangeResult({
        overallPassed: allPassed,
        videoWidth: info.width,
        videoHeight: info.height,
        videoDurationSec: info.durationSec,
        resolutionLabel: resCheck.label,
        resolutionPassed: resCheck.passed,
        dimensions: normalizedDimensions,
        summaryFeedback: json.data?.summaryFeedback || '',
        fixSuggestions: json.data?.fixSuggestions || [],
        fixPromptSuggestion: json.data?.fixPromptSuggestion || '',
      });
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างตรวจสอบวิดีโอ'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleTestDemoVideo = async (targetResolution: '720p' | '1080p') => {
    setIsVerifying(true);
    setVerifyError(null);
    try {
      const demoFile = await createDemoTestVideoFile(
        images[0]?.dataUrl,
        storeInfo.productName || 'Skincare Serum',
        targetResolution
      );
      await runVideoVerification(demoFile);
    } catch (err) {
      setVerifyError(
        err instanceof Error
          ? err.message
          : `ไม่สามารถสร้างคลิปทดสอบ ${targetResolution} ได้`
      );
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E2DC] rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DC] pb-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1917]">
              นำเข้าคลิปวิดีโอเพื่อตรวจสอบความตรงปก &amp; เกณฑ์ความละเอียด 720p / 1080p
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              AI เปรียบเทียบเฟรมวิดีโอกับรูปสินค้าจริงทั้ง 6 มิติ (รูปทรง · สี · ขนาด · ฉลาก · โลโก้ · ตัวอักษร) และตรวจความละเอียด 720p / 1080p+
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleTestDemoVideo('720p')}
              disabled={isVerifying}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6CEC5] bg-[#FAF9F7] text-xs font-medium text-[#1C1917] hover:bg-[#F3F0EC] transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Film className="w-4 h-4 text-[#9D3B4F]" aria-hidden="true" />
              <span>ทดสอบคลิป 720p</span>
            </button>
            <button
              type="button"
              onClick={() => void handleTestDemoVideo('1080p')}
              disabled={isVerifying}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1C1917] bg-[#1C1917] text-xs font-medium text-white hover:bg-[#332E2B] transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Film className="w-4 h-4" aria-hidden="true" />
              <span>ทดสอบคลิป 1080p</span>
            </button>
          </div>
        </div>

        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void runVideoVerification(file);
            }
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Video Importer + Preview */}
          <div className="lg:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              disabled={isVerifying}
              className="w-full border border-dashed border-[#C9C0B5] rounded-xl p-6 bg-[#FAF9F7] hover:bg-[#F3F0EC] transition-colors flex flex-col items-center justify-center gap-2 text-center disabled:opacity-50"
            >
              {isVerifying ? (
                <Loader2 className="w-7 h-7 animate-spin text-[#9D3B4F]" aria-hidden="true" />
              ) : (
                <Upload className="w-7 h-7 text-[#9D3B4F]" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-[#1C1917]">
                {isVerifying
                  ? 'กำลังสกัดเฟรมและตรวจสอบความตรงปก...'
                  : 'นำเข้าไฟล์วิดีโอที่สร้างเสร็จแล้ว (.mp4 / .webm / .mov)'}
              </span>
              <span className="text-xs text-[#78716C]">
                รองรับการตรวจทั้งความละเอียด 720p และ 1080p+ (ตั้งแต่ 720p ขึ้นไปถือว่าผ่านเกณฑ์)
              </span>
            </button>

            {videoPreviewUrl && (
              <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#57534E]">
                  <span className="truncate font-medium text-[#1C1917]">{videoName}</span>
                  {result && (
                    <span className="font-mono-tabular shrink-0">
                      {result.videoWidth}×{result.videoHeight} · {result.videoDurationSec} วิ
                    </span>
                  )}
                </div>
                <video
                  src={videoPreviewUrl}
                  controls
                  playsInline
                  className="w-full max-h-[340px] rounded-lg bg-black object-contain"
                />
              </div>
            )}

            {extractedFrames.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#57534E]">
                  เฟรมที่ระบบดึงมาตรวจสอบ ({extractedFrames.length} เฟรม)
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {extractedFrames.map((frame, i) => (
                    <div
                      key={i}
                      className="aspect-[9/16] rounded-md overflow-hidden border border-[#E7E2DC] bg-[#F3F0EC]"
                    >
                      <img
                        src={frame}
                        alt={`เฟรมที่ ${i + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: AI Fidelity Report */}
          <div className="lg:col-span-7 space-y-4">
            {localMeta && !result && (
              <div
                className={`rounded-xl border p-4 flex items-center justify-between gap-3 text-xs ${
                  localMeta.resPassed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    ผลตรวจความละเอียดวิดีโอ (เกณฑ์ผ่าน ≥ 720p)
                  </p>
                  <p>{localMeta.resLabel} · ความยาว {localMeta.durationSec} วิ</p>
                </div>
                <span className="font-semibold whitespace-nowrap">
                  {localMeta.resPassed ? 'ผ่านเกณฑ์ 720p+' : 'ไม่ผ่านเกณฑ์ 720p'}
                </span>
              </div>
            )}

            {verifyError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{verifyError}</span>
                </div>
                {lastFile && (
                  <button
                    type="button"
                    onClick={() => void runVideoVerification(lastFile)}
                    disabled={isVerifying}
                    className="px-3 py-1.5 rounded-md bg-white border border-red-300 text-red-900 font-medium hover:bg-red-100 transition-colors whitespace-nowrap"
                  >
                    ลองตรวจด้วย AI อีกครั้ง
                  </button>
                )}
              </div>
            )}

            {!result && !isVerifying && !localMeta && (
              <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#1C1917]">
                  รอการนำเข้าวิดีโอเพื่อตรวจสอบ
                </p>
                <p className="text-xs text-[#57534E]">
                  อัปโหลดวิดีโอจากเครื่อง หรือกด "สร้างและตรวจคลิปตัวอย่าง 720p" ด้านบนเพื่อทดสอบระบบตรวจความตรงปก
                </p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                {/* Overall Verdict */}
                <div
                  className={`rounded-xl border p-5 flex items-start gap-3 ${
                    result.overallPassed
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-red-300 bg-red-50 text-red-950'
                  }`}
                >
                  {result.overallPassed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="w-6 h-6 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold">
                      {result.overallPassed
                        ? 'ผลการตรวจ: ผ่านเกณฑ์ พร้อมนำไปใช้งานจริง'
                        : 'ผลการตรวจ: ไม่ผ่านเกณฑ์ — แนะนำให้แก้ไขก่อนนำไปโพสต์ขาย'}
                    </h3>
                    <p className="text-xs opacity-90">{result.summaryFeedback}</p>
                  </div>
                </div>

                {/* 7 Dimension Grid (Resolution 720p + 6 Product Fidelity Dimensions) */}
                <div className="rounded-xl border border-[#E7E2DC] bg-white divide-y divide-[#F3F0EC]">
                  {result.dimensions.map((dim) => (
                    <div
                      key={dim.key}
                      className="p-3.5 flex items-start justify-between gap-4 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#1C1917]">{dim.label}</p>
                        <p className="text-[#57534E]">{dim.detail}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${
                          dim.passed ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {dim.passed ? (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>{dim.passed ? 'ผ่าน' : 'ไม่ผ่าน'}</span>
                      </span>
                    </div>
                  ))}
                </div>

                {/* Fix suggestions */}
                {result.fixSuggestions.length > 0 && (
                  <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-4 space-y-2 text-xs">
                    <p className="font-semibold text-[#1C1917]">แนวทางแก้ไขแนะนำก่อนนำไปใช้งาน:</p>
                    <ul className="list-disc pl-5 space-y-1 text-[#57534E]">
                      {result.fixSuggestions.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.fixPromptSuggestion && (
                  <div className="rounded-xl border border-[#E7E2DC] bg-[#FAF9F7] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1C1917]">
                        Prompt สำหรับสั่งแก้ไขวิดีโอในจุดที่ไม่ผ่าน
                      </span>
                      <CopyButton text={result.fixPromptSuggestion} label="คัดลอก Prompt แก้ไข" />
                    </div>
                    <p className="text-xs text-[#57534E] whitespace-pre-line">
                      {result.fixPromptSuggestion}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-start">
        <button
          type="button"
          onClick={onPrevStep}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6CEC5] bg-white text-[#1C1917] text-sm font-medium hover:bg-[#F3F0EC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ย้อนกลับ: แคปชั่น &amp; แฮชแท็ก</span>
        </button>
      </div>
    </div>
  );
}
