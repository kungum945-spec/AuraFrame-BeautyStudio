import type { PostAspectRatio, PostCardCopy, ProductImageItem } from '../types/studio';

export function getPostCanvasDimensions(aspect: PostAspectRatio): { width: number; height: number } {
  switch (aspect) {
    case '4:5':
      return { width: 1080, height: 1350 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '9:16':
      return { width: 1080, height: 1920 };
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  const pushCharSplit = (segment: string) => {
    let run = '';
    for (const ch of Array.from(segment)) {
      const test = run + ch;
      if (ctx.measureText(test).width > maxWidth && run) {
        lines.push(run);
        run = ch;
        if (lines.length >= maxLines) return;
      } else {
        run = test;
      }
    }
    if (run && lines.length < maxLines) {
      lines.push(run);
    }
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = '';
        if (lines.length >= maxLines) break;
      }
      if (ctx.measureText(word).width > maxWidth) {
        pushCharSplit(word);
        if (lines.length >= maxLines) break;
      } else {
        current = word;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderMinimalistHeroPost(
  aspect: PostAspectRatio,
  copy: PostCardCopy,
  primaryImage: ProductImageItem | undefined
): Promise<string> {
  const { width, height } = getPostCanvasDimensions(aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Minimalist warm porcelain background
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, width, height);

  const pad = 76;
  ctx.strokeStyle = '#E7E2DC';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, pad / 2, pad / 2, width - pad, height - pad, 24);
  ctx.stroke();

  // Dedicated minimalist typography header zone (never overlaps product image)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9D3B4F';
  ctx.font = '600 24px "Plus Jakarta Sans", "Noto Sans Thai", sans-serif';
  ctx.fillText(copy.heroEyebrow, width / 2, pad + 54);

  // 2-3 word crisp product highlight (auto-scale gently to stay clean and uncluttered)
  ctx.fillStyle = '#1C1917';
  const maxHeadlineWidth = width - pad * 2.2;
  let headFontSize = 52;
  ctx.font = `700 ${headFontSize}px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif`;
  while (headFontSize > 38 && ctx.measureText(copy.heroHeadline).width > maxHeadlineWidth) {
    headFontSize -= 2;
    ctx.font = `700 ${headFontSize}px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif`;
  }
  const headlineLines = wrapTextLines(ctx, copy.heroHeadline, maxHeadlineWidth, 2);
  let textY = pad + 128;
  for (const line of headlineLines) {
    ctx.fillText(line, width / 2, textY);
    textY += headFontSize + 14;
  }

  // Quiet single-line product name
  ctx.fillStyle = '#78716C';
  ctx.font = '500 26px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
  const subLines = wrapTextLines(ctx, copy.heroSubline, width - pad * 2.4, 1);
  for (const line of subLines) {
    ctx.fillText(line, width / 2, textY + 6);
    textY += 36;
  }

  // Dedicated product showcase frame cleanly separated below typography
  const boxTop = textY + 42;
  const boxBottom = height - pad - 24;
  const boxH = Math.max(360, boxBottom - boxTop);
  const boxW = width - pad * 2.2;
  const boxX = (width - boxW) / 2;

  ctx.save();
  drawRoundedRect(ctx, boxX, boxTop, boxW, boxH, 28);
  ctx.fillStyle = '#F3EFE9';
  ctx.fill();
  ctx.clip();

  if (primaryImage?.dataUrl) {
    try {
      const img = await loadImage(primaryImage.dataUrl);
      const scale = Math.min(boxW / img.width, boxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = boxX + (boxW - drawW) / 2;
      const drawY = boxYCenter(boxTop, boxH, drawH);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } catch {
      ctx.fillStyle = '#78716C';
      ctx.font = '500 28px "Noto Sans Thai", sans-serif';
      ctx.fillText('ภาพสินค้าจริงจากร้าน', width / 2, boxTop + boxH / 2);
    }
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
}

function boxYCenter(boxTop: number, boxH: number, drawH: number): number {
  return boxTop + (boxH - drawH) / 2;
}

export async function renderDemoGuidePost(
  aspect: PostAspectRatio,
  _copy: PostCardCopy,
  primaryImage: ProductImageItem | undefined,
  secondaryImage: ProductImageItem | undefined
): Promise<string> {
  const { width, height } = getPostCanvasDimensions(aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean cream-stone backdrop with zero text clutter — pure real-use showcase
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, width, height);

  const pad = 52;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, pad / 2, pad / 2, width - pad, height - pad, 24);
  ctx.fill();
  ctx.strokeStyle = '#E7E2DC';
  ctx.lineWidth = 2;
  ctx.stroke();

  const imgSource = secondaryImage || primaryImage;
  const boxX = pad;
  const boxY = pad;
  const boxW = width - pad * 2;
  const boxH = height - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 20);
  ctx.fillStyle = '#F3EFE9';
  ctx.fill();
  ctx.clip();

  if (imgSource?.dataUrl) {
    try {
      const img = await loadImage(imgSource.dataUrl);
      const scale = Math.max(boxW / img.width, boxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      ctx.drawImage(
        img,
        boxX + (boxW - drawW) / 2,
        boxY + (boxH - drawH) / 2,
        drawW,
        drawH
      );
    } catch {
      ctx.fillStyle = '#78716C';
      ctx.font = '500 28px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('อัปโหลดภาพการใช้งานจริงของสินค้า', width / 2, height / 2);
    }
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
}
