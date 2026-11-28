export interface ExtractedVideoInfo {
  width: number;
  height: number;
  durationSec: number;
  frames: string[]; // base64 data URLs
}

export async function extractVideoMetadataAndFrames(
  file: File,
  frameCount = 5
): Promise<ExtractedVideoInfo> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        cleanup();
        resolve();
      };
      const onError = () => {
        cleanup();
        reject(new Error('ไม่สามารถอ่านไฟล์วิดีโอนี้ได้ กรุณาลองไฟล์ MP4 หรือ WebM'));
      };
      const cleanup = () => {
        video.removeEventListener('loadedmetadata', onLoaded);
        video.removeEventListener('error', onError);
      };
      video.addEventListener('loadedmetadata', onLoaded);
      video.addEventListener('error', onError);
    });

    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    const rawDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 2.0;
    const durationSec = Math.round(rawDuration * 10) / 10;

    const canvas = document.createElement('canvas');
    const targetMaxDim = 640;
    const scale = width > 0 && height > 0 ? Math.min(1, targetMaxDim / Math.max(width, height)) : 1;
    canvas.width = Math.max(160, Math.round((width || 720) * scale));
    canvas.height = Math.max(160, Math.round((height || 1280) * scale));
    const ctx = canvas.getContext('2d');

    const frames: string[] = [];
    if (ctx && width > 0 && height > 0) {
      const safeCount = Math.max(1, Math.min(6, frameCount));
      for (let i = 0; i < safeCount; i++) {
        const targetTime =
          safeCount === 1
            ? Math.min(0.2, rawDuration * 0.5)
            : Math.min(rawDuration - 0.05, (rawDuration * (i + 0.5)) / safeCount);
        await seekVideo(video, Math.max(0, targetTime));
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        frames.push(canvas.toDataURL('image/jpeg', 0.82));
      }
    }

    return { width, height, durationSec, frames };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function seekVideo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', done);
      resolve();
    };
    video.addEventListener('seeked', done);
    try {
      video.currentTime = timeSec;
    } catch {
      done();
    }
    setTimeout(done, 700);
  });
}

/**
 * Generates an actual 720x1280 WebM video File in-browser from the user's product photo
 * so the user can immediately test the Step 7 video importer & 720p AI QA workflow.
 */
export async function createDemoTestVideoFile(
  productImageDataUrl?: string,
  productName = 'Skincare Serum',
  targetResolution: '720p' | '1080p' = '720p'
): Promise<File> {
  const is1080 = targetResolution === '1080p';
  const width = is1080 ? 1080 : 720;
  const height = is1080 ? 1920 : 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('เบราว์เซอร์ไม่รองรับ Canvas สำหรับสร้างวิดีโอทดสอบ');
  }

  let loadedImg: HTMLImageElement | null = null;
  if (productImageDataUrl) {
    loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = productImageDataUrl;
    });
  }

  const stream = canvas.captureStream(15);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
  });

  recorder.start(100);

  const scaleFactor = is1080 ? 1.5 : 1;
  const totalFrames = 16;
  for (let f = 0; f < totalFrames; f++) {
    ctx.fillStyle = '#F7F4EF';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#1C1917';
    ctx.font = `600 ${Math.round(32 * scaleFactor)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(productName, width / 2, Math.round(130 * scaleFactor));

    if (loadedImg) {
      const maxW = Math.round(480 * scaleFactor);
      const maxH = Math.round(740 * scaleFactor);
      const scale = Math.min(maxW / loadedImg.width, maxH / loadedImg.height);
      const drawW = loadedImg.width * scale;
      const drawH = loadedImg.height * scale;
      const offsetY = Math.sin((f / totalFrames) * Math.PI * 2) * 8 * scaleFactor;
      ctx.drawImage(
        loadedImg,
        (width - drawW) / 2,
        Math.round(240 * scaleFactor) + (maxH - drawH) / 2 + offsetY,
        drawW,
        drawH
      );
    }

    ctx.fillStyle = '#78716C';
    ctx.font = `500 ${Math.round(24 * scaleFactor)}px sans-serif`;
    ctx.fillText(
      `${width}x${height} (${targetResolution}) Frame ${f + 1}/${totalFrames}`,
      width / 2,
      Math.round(1140 * scaleFactor)
    );
    await new Promise((r) => setTimeout(r, 40));
  }

  recorder.stop();
  const blob = await stopPromise;
  return new File([blob], `demo-skincare-${targetResolution}.webm`, { type: 'video/webm' });
}
