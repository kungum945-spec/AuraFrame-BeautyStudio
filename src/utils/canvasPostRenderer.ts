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

function drawCuteSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.quadraticCurveTo(cx + radius * 0.22, cy - radius * 0.22, cx + radius, cy);
  ctx.quadraticCurveTo(cx + radius * 0.22, cy + radius * 0.22, cx, cy + radius);
  ctx.quadraticCurveTo(cx - radius * 0.22, cy + radius * 0.22, cx - radius, cy);
  ctx.quadraticCurveTo(cx - radius * 0.22, cy - radius * 0.22, cx, cy - radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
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

  // Cute soft blush-cream minimalist gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#FFFDFB');
  bgGrad.addColorStop(0.55, '#FDF7F5');
  bgGrad.addColorStop(1, '#FBEEF0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle pastel corner orbs (soft and uncluttered)
  ctx.fillStyle = 'rgba(246, 212, 218, 0.35)';
  ctx.beginPath();
  ctx.arc(width - 96, 108, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(104, height - 110, 62, 0, Math.PI * 2);
  ctx.fill();

  const pad = 64;
  ctx.strokeStyle = '#EEDADE';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, pad / 2, pad / 2, width - pad, height - pad, 34);
  ctx.stroke();

  // Gentle cute sparkle accents in top corners (away from text and product)
  drawCuteSparkle(ctx, pad + 34, pad + 40, 14, '#E598A8');
  drawCuteSparkle(ctx, width - pad - 34, pad + 40, 11, '#E598A8');

  // --- ZONE 1: Top Header (จุดเด่นหลักของสินค้า กระชับและดึงดูดความสนใจ) ---
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Cute soft pastel pill for product name
  const eyebrowText = (copy.heroEyebrow || 'AuraFrame Skincare').trim();
  ctx.font = '600 23px "Plus Jakarta Sans", "Noto Sans Thai", sans-serif';
  const eyebrowW = Math.min(width - pad * 2.6, ctx.measureText(eyebrowText).width + 58);
  const eyebrowH = 44;
  const eyebrowX = (width - eyebrowW) / 2;
  const eyebrowY = pad + 26;

  drawRoundedRect(ctx, eyebrowX, eyebrowY, eyebrowW, eyebrowH, 22);
  ctx.fillStyle = '#FCEBEF';
  ctx.fill();
  ctx.strokeStyle = '#F0CFD6';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#9D3B4F';
  ctx.fillText(eyebrowText, width / 2, eyebrowY + eyebrowH / 2 + 1);

  // Main concise catchy highlight headline at top
  const mainHeader = (copy.heroSubline || copy.heroHeadline || 'ผิวชุ่มชื้นอิ่มน้ำ สบายผิว').trim();
  const maxMainWidth = width - pad * 2.2;
  let mainFontSize = aspect === '1:1' ? 42 : 48;
  ctx.font = `700 ${mainFontSize}px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif`;
  while (mainFontSize > 32 && ctx.measureText(mainHeader).width > maxMainWidth * 1.85) {
    mainFontSize -= 2;
    ctx.font = `700 ${mainFontSize}px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif`;
  }
  const mainLines = wrapTextLines(ctx, mainHeader, maxMainWidth, 2);
  let headerY = eyebrowY + eyebrowH + 46;
  ctx.fillStyle = '#2B2123';
  for (const line of mainLines) {
    ctx.fillText(line, width / 2, headerY);
    headerY += mainFontSize + 14;
  }

  // --- ZONE 3 Reservation: 2-3 short cute feature words below the product frame ---
  const badgeTokens = (copy.heroHeadline || 'ชุ่มชื้น · อิ่มน้ำ · บางเบา')
    .split(/[·,|\n]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 3);
  const effectiveBadges = badgeTokens.length > 0 ? badgeTokens : ['ชุ่มชื้น', 'สบายผิว'];

  const badgeHeight = 52;
  const bottomAreaHeight = badgeHeight + 52;

  // --- ZONE 2: Dedicated Center Product Frame (ZERO text overlaps the product photo) ---
  const boxTop = headerY + 18;
  const boxBottom = height - pad - bottomAreaHeight;
  const boxH = Math.max(300, boxBottom - boxTop);
  const boxW = width - pad * 2.3;
  const boxX = (width - boxW) / 2;

  ctx.save();
  drawRoundedRect(ctx, boxX, boxTop, boxW, boxH, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#F2E3E6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  if (primaryImage?.dataUrl) {
    try {
      const img = await loadImage(primaryImage.dataUrl);
      const innerPad = 24;
      const availW = Math.max(100, boxW - innerPad * 2);
      const availH = Math.max(100, boxH - innerPad * 2);
      const scale = Math.min(availW / img.width, availH / img.height);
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

  // --- ZONE 3: Render 2-3 cute pastel word badges cleanly below the product box ---
  ctx.font = '600 26px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
  const gap = 18;
  const padX = 30;
  const pillWidths = effectiveBadges.map((word) =>
    Math.min(310, Math.max(132, ctx.measureText(`✿ ${word}`).width + padX * 2))
  );
  const totalBadgesW =
    pillWidths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, effectiveBadges.length - 1);
  let curX = (width - totalBadgesW) / 2;
  const badgeY = boxBottom + (height - pad - boxBottom - badgeHeight) / 2 + 4;

  effectiveBadges.forEach((word, idx) => {
    const bw = pillWidths[idx];
    const isSoftPink = idx % 2 === 0;
    drawRoundedRect(ctx, curX, badgeY, bw, badgeHeight, 26);
    ctx.fillStyle = isSoftPink ? '#FCEBEF' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = isSoftPink ? '#ECC6CF' : '#E7DCD9';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#5B343D';
    ctx.fillText(`✿ ${word}`, curX + bw / 2, badgeY + badgeHeight / 2 + 1);
    curX += bw + gap;
  });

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
