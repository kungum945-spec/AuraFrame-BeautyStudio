import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCatchyMainHighlight,
  buildDefaultPostCopy,
  buildDraftCaptionPackage,
  buildDraftScriptPackage,
  buildRealUsageImagePrompt,
  buildSalePostGridPrompt,
  buildScenePrompts,
  checkVideoResolutionPass,
  clampProductImages,
  CLIP_STYLE_OPTIONS,
  condenseToShortHighlight,
  enforceSpeechTimeBudget,
  estimateThaiSpeechSeconds,
  extractProductUrl,
  getClipStyleVisualDirection,
  getRealUsageActionForDemoStyle,
  getSceneCountForDuration,
  loadAplCodeFromStorage,
  MANDATORY_FIDELITY_CLAUSE_TH,
  MAX_PRODUCT_IMAGES,
  MODEL_FACE_PROMPT_OPTIONS,
  sanitizeComplianceText,
  saveAplCodeToStorage,
  validateCompliance,
} from './studioLogic';
import type { StoreProductInfo, StudioSettings } from '../types/studio';

const baseStore: StoreProductInfo = {
  productUrl: 'https://shop.example.com/product/lumina-serum',
  productName: 'เซรั่มไฮยา มินิมอล',
  brandName: 'SOLSTICE',
  category: 'เซรั่มบำรุงผิว',
  sizeVolume: '30 ml',
  verifiedHighlights: 'เติมความชุ่มชื้น ผิวดูอิ่มน้ำ เนื้อบางเบาไม่เหนอะหนะ',
  ingredientsOrTexture: 'เนื้อเจลเซรั่มใส เกลี่ยง่าย',
  howToUse: 'หยด 2-3 หยด ลูบไล้เช้า-เย็น',
  storePrice: '',
  storePromo: '',
};

const baseSettings: StudioSettings = {
  platform: 'TikTok Shop & Shopee',
  aspectRatio: '9:16',
  resolution: '720p',
  durationSec: 20,
  clipStyle: 'สไตล์ UGC (รีวิวธรรมชาติ)',
  demoStyle: 'เซรั่ม (Serum Dropper)',
  asmrMode: true,
};

test('720p and 1080p resolution checks pass, below 720p fails', () => {
  assert.equal(checkVideoResolutionPass(720, 1280).passed, true);
  assert.equal(checkVideoResolutionPass(1280, 720).passed, true);
  assert.equal(checkVideoResolutionPass(720, 720).passed, true);
  const fullHdPortrait = checkVideoResolutionPass(1080, 1920);
  assert.equal(fullHdPortrait.passed, true);
  assert.equal(fullHdPortrait.tier, '1080p+');
  assert.equal(checkVideoResolutionPass(1920, 1080).tier, '1080p+');
  assert.equal(checkVideoResolutionPass(480, 854).passed, false);
  assert.equal(checkVideoResolutionPass(0, 0).passed, false);
});

test('clip styles separate UGC, Minimalist, and include Warehouse/Factory', () => {
  assert.ok(CLIP_STYLE_OPTIONS.includes('สไตล์ UGC (รีวิวธรรมชาติ)'));
  assert.ok(CLIP_STYLE_OPTIONS.includes('สไตล์มินิมอล (Minimalist Studio)'));
  assert.ok(CLIP_STYLE_OPTIONS.includes('สไตล์โกดัง / โรงงาน (Warehouse / Factory)'));
  assert.ok(getClipStyleVisualDirection('สไตล์โกดัง / โรงงาน (Warehouse / Factory)').includes('โกดัง'));
});

test('minimalist hero highlight condenses to 2-3 concise phrases without clutter or broken negations', () => {
  const short = condenseToShortHighlight(baseStore.verifiedHighlights, 3);
  const parts = short.split('·').map((s) => s.trim()).filter(Boolean);
  assert.ok(parts.length >= 2 && parts.length <= 3);

  const defaultDemoHighlight =
    'ช่วยเติมความชุ่มชื้นให้ผิวดูอิ่มน้ำ ผิวแลดูเรียบเนียนสบายผิว ไม่เหนียวเหนอะหนะ';
  const condensed = condenseToShortHighlight(defaultDemoHighlight, 3);
  assert.equal(condensed.includes('ชุ่มชื '), false);
  assert.equal(condensed.includes('· แล ·'), false);
  assert.equal(condensed.includes('เรียบเนียน'), true);
  assert.equal(condensed.includes('ไม่เหนียวเหนอะหนะ') || condensed.includes('ไม่เหนอะหนะ'), true);

  const postCopy = buildDefaultPostCopy(baseStore, baseSettings);
  assert.ok(postCopy.heroHeadline.length <= 45);
  assert.equal(postCopy.demoHeadline.includes('สาธิตการใช้'), false);
});

test('real-usage demonstration prompt matches serum dropper on cheek and cream on face with fidelity lock', () => {
  const serumAction = getRealUsageActionForDemoStyle('เซรั่ม (Serum Dropper)');
  assert.ok(serumAction.includes('หยดเนื้อเซรั่มลงบนแก้ม'));

  const creamPrompt = buildRealUsageImagePrompt('ครีม (Cream / Moisturizer)', baseStore, null);
  assert.ok(creamPrompt.includes('ทาครีมลงบนผิวหน้า'));
  assert.ok(creamPrompt.includes(MANDATORY_FIDELITY_CLAUSE_TH));
});

test('duration maps 10s -> 1 scene and 20s -> 2 scenes', () => {
  assert.equal(getSceneCountForDuration(10), 1);
  assert.equal(getSceneCountForDuration(20), 2);
});

test('product image upload cap enforces maximum 6 images', () => {
  const eightImages = Array.from({ length: 8 }, (_, idx) => ({
    id: String(idx),
    name: `img-${idx}.jpg`,
    dataUrl: 'data:image/jpeg;base64,abc',
    mimeType: 'image/jpeg',
  }));
  assert.equal(clampProductImages(eightImages).length, MAX_PRODUCT_IMAGES);
});

test('compliance validator flags prohibited claims and invented prices', () => {
  const issues1 = validateCompliance('สินค้าตรงปก 100% รับประกันผล ขาวถาวร', baseStore);
  assert.ok(issues1.length >= 2);

  const issues2 = validateCompliance('โปรพิเศษเพียง 199 บาท ลด 50%', baseStore);
  assert.ok(issues2.some((i) => i.includes('ราคา/ส่วนลด')));

  const storeWithPrice: StoreProductInfo = { ...baseStore, storePrice: '290 บาท' };
  const issues3 = validateCompliance('ราคา 290 บาท ชุ่มชื้นสบายผิว', storeWithPrice);
  assert.equal(issues3.length, 0);

  const cleaned = sanitizeComplianceText('สินค้าตรงปก 100% รับประกันผล เพียง 199 บาท', baseStore);
  assert.equal(cleaned.includes('100%'), false);
  assert.equal(cleaned.includes('199'), false);
});

test('hook <= 3s and per-scene speech <= 10s are strictly enforced', () => {
  const longText =
    'เซรั่มตัวนี้ช่วยเติมความชุ่มชื้นให้ผิวหน้าดูอิ่มน้ำตลอดวัน เนื้อสัมผัสบางเบาซึมไวไม่เหนียวเหนอะหนะ เหมาะกับอากาศร้อนและคนแต่งหน้าบ่อยมากๆ ลองใช้เช้าเย็นหลังล้างหน้าได้เลย'.repeat(2);
  const capped3 = enforceSpeechTimeBudget(longText, 3.0);
  const capped10 = enforceSpeechTimeBudget(longText, 10.0);

  assert.ok(estimateThaiSpeechSeconds(capped3) <= 3.0);
  assert.ok(estimateThaiSpeechSeconds(capped10) <= 10.0);

  const pkg = buildDraftScriptPackage(baseStore, 20);
  assert.ok(pkg.hookEstimatedSeconds <= 3.0);
  assert.equal(pkg.scenes.length, 2);
  for (const scene of pkg.scenes) {
    assert.ok(scene.estimatedSeconds <= 10.0);
    assert.ok(scene.negativeOpening.length > 0);
    assert.ok(scene.positiveClosing.length > 0);
  }
});

test('every generated scene prompt embeds the mandatory product fidelity clause', () => {
  const pkg = buildDraftScriptPackage(baseStore, 20);
  const prompts = buildScenePrompts(baseSettings, baseStore, null, pkg);
  assert.equal(prompts.length, 2);
  for (const p of prompts) {
    assert.ok(p.visualPrompt.includes(MANDATORY_FIDELITY_CLAUSE_TH));
    assert.ok(p.asmrAudioCue.includes('ASMR'));
  }
});

test('captions omit price/discount when store info leaves them blank', () => {
  const captions = buildDraftCaptionPackage(baseStore);
  assert.equal(captions.complianceIssues.length, 0);
  assert.equal(/บาท|ลด\s*\d+%/i.test(captions.tiktokCaption), false);
});

test('APL code persistence saves once and reloads cleanly', () => {
  const memory = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memory.set(k, v);
    },
    removeItem: (k: string) => {
      memory.delete(k);
    },
  };
  saveAplCodeToStorage(mockStorage, {
    code: 'APL-MY-SHOP-99',
    savedPermanently: true,
    savedAt: '2026-11-27T07:20:00Z',
  });
  const loaded = loadAplCodeFromStorage(mockStorage);
  assert.equal(loaded.code, 'APL-MY-SHOP-99');
  assert.equal(loaded.savedPermanently, true);
});

test('extractProductUrl extracts clean URL from Shopee/TikTok share text', () => {
  assert.equal(
    extractProductUrl('ดูสินค้าใน Shopee เลย https://th.shp.ee/abc123! รีบกดนะ'),
    'https://th.shp.ee/abc123'
  );
  assert.equal(
    extractProductUrl('  https://vt.tiktok.com/ZSN123456/  '),
    'https://vt.tiktok.com/ZSN123456/'
  );
  assert.equal(extractProductUrl('   '), '');
});

test('buildCatchyMainHighlight and buildDefaultPostCopy produce concise top headline and 2-3 word badges', () => {
  const catchy = buildCatchyMainHighlight(baseStore);
  assert.ok(catchy.length > 0 && catchy.length <= 44);
  assert.equal(catchy.includes('100%'), false);
  assert.equal(catchy.endsWith(' ผิว'), false);

  const longDemoStore: StoreProductInfo = {
    ...baseStore,
    verifiedHighlights: 'ช่วยเติมความชุ่มชื้นให้ผิวดูอิ่มน้ำ ผิวแลดูเรียบเนียนสบายผิว ไม่เหนียวเหนอะหนะ',
  };
  assert.equal(buildCatchyMainHighlight(longDemoStore), 'ช่วยเติมความชุ่มชื้นให้ผิวดูอิ่มน้ำ');

  const copy = buildDefaultPostCopy(baseStore, baseSettings);
  assert.equal(copy.heroEyebrow, baseStore.productName);
  assert.equal(copy.heroSubline, catchy);
  const words = copy.heroHeadline.split('·').map((s) => s.trim()).filter(Boolean);
  assert.ok(words.length >= 2 && words.length <= 3);
});

test('sale post grid prompt includes aspect size, 4-panel structure, and each of 4 model face options', () => {
  assert.equal(MODEL_FACE_PROMPT_OPTIONS.length, 4);

  const p1 = buildSalePostGridPrompt('4:5', 'dewy-glass');
  assert.ok(p1.includes('4:5'));
  assert.ok(p1.includes('แบ่งองค์ประกอบเป็น 4 ช่องเท่าๆ กันแบบไร้เส้นคั่น'));
  assert.ok(p1.includes('มีนางแบบหน้าขาวใส ฉ่ำโกลว์ Dewy Glass Skin'));

  const p2 = buildSalePostGridPrompt('1:1', 'natural-eye');
  assert.ok(p2.includes('1:1'));
  assert.ok(p2.includes('มีนางแบบเห็นใบหน้าชัดเจนสบตากล้องเป็นธรรมชาติ'));

  const p3 = buildSalePostGridPrompt('9:16', 'bright-real');
  assert.ok(p3.includes('9:16'));
  assert.ok(p3.includes('มีนางแบบผิวพรรณดี ขาวกระจ่างใส สมจริงดุจคนจริง'));

  const p4 = buildSalePostGridPrompt('4:5', 'real-texture');
  assert.ok(p4.includes('มีนางแบบผิวละเอียด Texture ผิวจริงไม่เบลอพลาสติก'));
});

