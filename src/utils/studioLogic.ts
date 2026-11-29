import type {
  APLCodeState,
  CaptionPackage,
  ClipStyleOption,
  DemoStyleOption,
  ModelFaceOptionId,
  PostAspectRatio,
  PostCardCopy,
  PresenterConfig,
  PresenterGender,
  ProductAnalysisResult,
  ProductImageItem,
  ScenePromptItem,
  SceneScriptItem,
  ScriptPackage,
  StoreProductInfo,
  StudioSettings,
  VideoDurationSec,
} from '../types/studio';

export const MAX_PRODUCT_IMAGES = 6;
export const APL_STORAGE_KEY = 'auraframe_free_apl_code_v1';
export const DEFAULT_FREE_APL_CODE = 'APL-SKIN-FREE-2026';

export const MANDATORY_FIDELITY_CLAUSE_TH =
  'ข้อกำหนดบังคับ: ให้คงรูปทรง ฉลาก โลโก้ สี ขนาด เนื้อสัมผัส ตัวอักษร ของสินค้าตามจริงให้เห็นเด่นชัด และห้ามแต่งเติมและเปลี่ยนแปลงเด็ดขาด';

export const MANDATORY_FIDELITY_CLAUSE_EN =
  'STRICT PRODUCT FIDELITY: Preserve exact original product shape, bottle/packaging silhouette, label layout, logo, color, real-world size proportion, texture, and every printed character clearly with zero alteration, distortion, or hallucinated text.';

export const CLIP_STYLE_OPTIONS: ClipStyleOption[] = [
  'สไตล์ UGC (รีวิวธรรมชาติ)',
  'สไตล์มินิมอล (Minimalist Studio)',
  'สไตล์โกดัง / โรงงาน (Warehouse / Factory)',
  'รีวิวบนโต๊ะ',
  'รีวิวหน้ากระจก',
  'ASMR Texture Focus',
  'Morning / Night Routine',
  'แกะกล่องรีวิว (Unboxing)',
];

export function getClipStyleVisualDirection(clipStyle: ClipStyleOption): string {
  switch (clipStyle) {
    case 'สไตล์ UGC (รีวิวธรรมชาติ)':
      return 'บรรยากาศถ่ายทำด้วยมือถือแบบคนใช้จริงในห้องสว่างธรรมชาติ โทนเป็นกันเอง กล้องมือถือขยับนุ่มนวลสมจริง';
    case 'สไตล์มินิมอล (Minimalist Studio)':
      return 'จัดวางบนพื้นหินอ่อน/ปูนเปลือยสีอ่อน พื้นที่ว่างโล่งสะอาด แสงซอฟต์บ็อกซ์นุ่มนวล หรูหราเรียบง่าย';
    case 'สไตล์โกดัง / โรงงาน (Warehouse / Factory)':
      return 'ฉากหลังชั้นวางสต็อกสินค้าในโกดัง/ไลน์บรรจุสะอาดตา เห็นกล่องแพ็กสินค้าเรียงเป็นระเบียบ สร้างความน่าเชื่อถือจากแหล่งผลิตและคลังสินค้า';
    case 'รีวิวบนโต๊ะ':
      return 'มุมกล้องท็อป/45 องศาบนโต๊ะเครื่องแป้งหรือโต๊ะไม้สะอาด แสงธรรมชาติส่องข้าง';
    case 'รีวิวหน้ากระจก':
      return 'มุมหน้ากระจกห้องน้ำ/โต๊ะแต่งตัวแสงเดย์ไลท์ เห็นใบหน้าและขวดสินค้าพร้อมกันชัดเจน';
    case 'ASMR Texture Focus':
      return 'มาโครโคลสอัพเน้นผิวสัมผัสและรายละเอียดบรรจุภัณฑ์ เคลื่อนกล้องช้านิ่ง';
    case 'Morning / Night Routine':
      return 'บรรยากาศกิจวัตรดูแลผิวเช้า-ก่อนนอน แสงอบอุ่นสบายตา';
    case 'แกะกล่องรีวิว (Unboxing)':
      return 'เริ่มจากเปิดกล่องพัสดุ/กล่องผลิตภัณฑ์จริงให้เห็นตัวสินค้าและฉลากครบถ้วน';
  }
}

export const DEMO_STYLE_OPTIONS: DemoStyleOption[] = [
  'เซรั่ม (Serum Dropper)',
  'สเปรย์ (Mist / Setting Spray)',
  'ครีม (Cream / Moisturizer)',
  'โลชั่น (Lotion)',
  'โฟมล้างหน้า (Facial Foam)',
  'สครับ (Scrub)',
  'กันแดด (Sunscreen)',
  'มาสก์หน้า (Mask)',
  'โทนเนอร์ / เอสเซนส์ (Toner / Essence)',
  'ลิป / เมคอัพ (Lip / Beauty Tint)',
  'ออยล์บำรุงผิว (Facial Oil)',
];

export const PRESENTER_SKIN_TRAITS = [
  'หน้าขาวใสฉ่ำโกลว์ (Dewy Glass Skin)',
  'เห็นใบหน้าชัดเจน สบตากล้องเป็นธรรมชาติ',
  'ผิวพรรณดี ขาวกระจ่างใส สมจริงดุจคนจริง',
  'ผิวละเอียดมี Texture ผิวจริง ไม่เบลอพลาสติก',
];

export const PROHIBITED_CLAIM_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /ตรงปก\s*100\s*%/gi, reason: 'ห้ามระบุคำว่า "ตรงปก 100%" ในบทพูดหรือแคปชั่น' },
  { pattern: /100\s*%/gi, reason: 'ห้ามระบุคำรับรอง "100%" เกินจริง' },
  { pattern: /รับประกันผล|การันตีเห็นผล|การันตี/gi, reason: 'ห้ามรับประกันผลหรือการันตีผลลัพธ์' },
  { pattern: /ขาวถาวร|หายขาด|รักษาโรค|แก้สิวหายขาด/gi, reason: 'ห้ามกล่าวอ้างสรรพคุณทางการแพทย์หรือเกินจริง' },
  { pattern: /เห็นผลทันทีใน\s*1\s*วัน|เห็นผลใน\s*1\s*คืน/gi, reason: 'ห้ามอวดอ้างระยะเวลาเห็นผลเกินจริง' },
];

export const PRICE_DISCOUNT_PATTERN =
  /(?:฿|บาท|ราคา\s*\d+|ลด\s*\d+\s*%|โปร\s*\d+|เหลือเพียง|เพียง\s*\d+)/gi;

export function getSceneCountForDuration(durationSec: VideoDurationSec): number {
  return durationSec === 20 ? 2 : 1;
}

export function clampProductImages<T extends ProductImageItem>(items: T[]): T[] {
  return items.slice(0, MAX_PRODUCT_IMAGES);
}

/**
 * Estimates Thai spoken duration in seconds.
 * Average clear TikTok/Shopee Thai voiceover pace is ~11–13 Thai characters/syllable-clusters per second.
 */
export function estimateThaiSpeechSeconds(text: string): number {
  const cleaned = text
    .replace(/[\n\r\t]+/g, ' ')
    .replace(/[.,!?"'()[\]{}…—\-–]/g, '')
    .trim();
  if (!cleaned) return 0;
  // Count Thai letters/digits/latin chars excluding tone/above/below diacritics
  const spokenCoreChars = cleaned.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\s]/g, '');
  const seconds = spokenCoreChars.length / 10.5;
  return Math.round(seconds * 10) / 10;
}

export function enforceSpeechTimeBudget(text: string, maxSeconds: number): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (estimateThaiSpeechSeconds(trimmed) <= maxSeconds) {
    return trimmed;
  }
  const words = trimmed.split(/\s+/);
  let acc = '';
  for (const word of words) {
    const candidate = acc ? `${acc} ${word}` : word;
    if (estimateThaiSpeechSeconds(candidate) <= maxSeconds) {
      acc = candidate;
    } else {
      break;
    }
  }
  if (acc) return acc;
  // Single long Thai run without spaces: trim character-by-character safely
  const chars = Array.from(trimmed);
  let out = '';
  for (const ch of chars) {
    const candidate = out + ch;
    if (estimateThaiSpeechSeconds(candidate) <= maxSeconds) {
      out = candidate;
    } else {
      break;
    }
  }
  return out.trim();
}

export function validateCompliance(text: string, storeInfo: StoreProductInfo): string[] {
  const issues: string[] = [];
  for (const rule of PROHIBITED_CLAIM_PATTERNS) {
    if (rule.pattern.test(text)) {
      issues.push(rule.reason);
    }
    rule.pattern.lastIndex = 0;
  }
  const hasStorePrice = Boolean(storeInfo.storePrice.trim() || storeInfo.storePromo.trim());
  if (!hasStorePrice && PRICE_DISCOUNT_PATTERN.test(text)) {
    issues.push('ร้านค้าไม่ได้ระบุราคา/ส่วนลดไว้ จึงห้ามใส่ราคาหรือส่วนลดเอง');
  }
  PRICE_DISCOUNT_PATTERN.lastIndex = 0;
  return Array.from(new Set(issues));
}

export function sanitizeComplianceText(text: string, storeInfo: StoreProductInfo): string {
  let clean = text;
  clean = clean
    .replace(/สินค้าตรงปก\s*100\s*%/gi, '')
    .replace(/ตรงปก\s*100\s*%/gi, '')
    .replace(/เห็นผล\s*100\s*%/gi, '')
    .replace(/100\s*%/gi, '')
    .replace(/รับประกันผล/gi, '')
    .replace(/การันตีเห็นผล/gi, '')
    .replace(/การันตี/gi, '')
    .replace(/ขาวถาวร/gi, 'ดูกระจ่างใสอย่างเป็นธรรมชาติ')
    .replace(/หายขาด/gi, 'ช่วยดูแลผิว');

  const hasStorePrice = Boolean(storeInfo.storePrice.trim() || storeInfo.storePromo.trim());
  if (!hasStorePrice) {
    clean = clean.replace(PRICE_DISCOUNT_PATTERN, '');
  }
  PRICE_DISCOUNT_PATTERN.lastIndex = 0;
  return clean.replace(/\s{2,}/g, ' ').trim();
}

export function checkVideoResolutionPass(
  width: number,
  height: number
): {
  passed: boolean;
  label: string;
  tier: '1080p+' | '720p' | 'below-720p';
} {
  if (width <= 0 || height <= 0) {
    return {
      passed: false,
      label: 'ไม่พบข้อมูลความละเอียดวิดีโอ',
      tier: 'below-720p',
    };
  }
  const shortSide = Math.min(width, height);
  if (shortSide >= 1080) {
    return {
      passed: true,
      label: `ผ่านเกณฑ์ (${width}×${height} · Full HD 1080p+)`,
      tier: '1080p+',
    };
  }
  if (shortSide >= 720) {
    return {
      passed: true,
      label: `ผ่านเกณฑ์ (${width}×${height} · HD 720p)`,
      tier: '720p',
    };
  }
  return {
    passed: false,
    label: `ไม่ผ่านเกณฑ์ (${width}×${height} · ต่ำกว่า 720p)`,
    tier: 'below-720p',
  };
}

export function buildDefaultPresenterPrompt(
  config: Pick<PresenterConfig, 'gender' | 'age' | 'skinTraits' | 'poseStyle' | 'extraNotes'>,
  analysis: ProductAnalysisResult | null,
  storeInfo: StoreProductInfo
): string {
  const genderLabel =
    config.gender === 'female'
      ? `หญิงสาวชาวไทย อายุ ${config.age} ปี`
      : config.gender === 'male'
        ? `ชายหนุ่มชาวไทย อายุ ${config.age} ปี`
        : `หญิงสาวและชายหนุ่มชาวไทย อายุ ${config.age} ปี คู่กัน`;

  const genderEn =
    config.gender === 'female'
      ? `20-year-old Thai woman`
      : config.gender === 'male'
        ? `20-year-old Thai man`
        : `20-year-old Thai woman and man together`;

  const productDesc = analysis?.verifiedSummary || storeInfo.productName || 'ผลิตภัณฑ์สกินแคร์';
  const shapeInfo = analysis?.shapeDescription || 'ขวด/บรรจุภัณฑ์สกินแคร์ตามภาพต้นฉบับของร้าน';
  const traitLines = config.skinTraits.length
    ? config.skinTraits.join(', ')
    : 'หน้าขาวใสฉ่ำโกลว์ เห็นใบหน้าชัดเจน ผิวพรรณดี ขาวกระจ่างใส สมจริงดุจคนจริง';

  const parts = [
    `[คำสั่งสำหรับเปลี่ยนนายแบบ/นางแบบในแอป Gemini คู่สินค้าจริง]`,
    `สร้างภาพ ${genderLabel} (${genderEn}) แทนที่นายแบบ/นางแบบเดิมของร้าน`,
    `ลักษณะใบหน้าและผิว: ${traitLines} ดวงตาคมชัด สบตากล้องเป็นธรรมชาติ แสงสตูดิโอซอฟต์เดย์ไลท์ ภาพถ่ายบุคคล 85mm เสมือนคนจริง มีรูขุมขนผิวจริง ไม่แต่งจนเป็นพลาสติก`,
    `ท่าทางและฉาก: ${config.poseStyle || 'ถือสินค้าข้างใบหน้าในมุมรีวิว UGC มินิมอล'} โดยถือ "${productDesc}" (${shapeInfo})`,
    config.extraNotes.trim() ? `รายละเอียดเพิ่มเติมจากผู้ใช้: ${config.extraNotes.trim()}` : '',
    MANDATORY_FIDELITY_CLAUSE_TH,
    MANDATORY_FIDELITY_CLAUSE_EN,
  ].filter(Boolean);

  return parts.join('\n');
}

export function getDemoFoleyCue(demoStyle: DemoStyleOption): string {
  if (demoStyle.includes('สเปรย์')) {
    return 'ASMR Foley: เสียงเปิดฝา *คลิก* เบาๆ + เสียงหัวสเปรย์พ่นละอองละเอียด *ฟู่...* 2 จังหวะ + เสียงผิวรับความชุ่มชื้นนุ่มนวล (ไร้เสียงพูด เพื่อแยกพากย์เสียงทับภายหลังได้)';
  }
  if (demoStyle.includes('ครีม')) {
    return 'ASMR Foley: เสียงหมุนเปิดฝา *กรึ๊ก* + เสียงไม้พายตักเนื้อครีมเนียนนุ่ม + เสียงปาดเนื้อครีมลงผิวเบาๆ (ไร้เสียงพูด เหมาะสำหรับนำไปใส่เสียงพากย์)';
  }
  if (demoStyle.includes('โลชั่น')) {
    return 'ASMR Foley: เสียงกดหัวปั๊ม *ปั๊ม* + เสียงลูบไล้เนื้อโลชั่นซึมซาบผิวอย่างนุ่มนวล (ไร้เสียงพูด แทรกซาวด์พากย์แยกได้อิสระ)';
  }
  if (demoStyle.includes('โฟมล้างหน้า')) {
    return 'ASMR Foley: เสียงบีบเนื้อโฟมจากหลอด + เสียงตีฟองนุ่มละเอียด *ฟู่ฟอง* + เสียงน้ำสะอาดล้างหน้าเบาๆ (ไร้เสียงพูด)';
  }
  if (demoStyle.includes('สครับ')) {
    return 'ASMR Foley: เสียงตักเนื้อสครับละเอียด + เสียงวนเนื้อสครับบนผิวเปียกเบาๆ + เสียงน้ำล้างออกสะอาดสดชื่น (ไร้เสียงพูด)';
  }
  if (demoStyle.includes('เซรั่ม')) {
    return 'ASMR Foley: เสียงหมุนฝาดรอปเปอร์แก้ว *คลิก* + เสียงหยดเซรั่ม *ติ๋ง* ลงหลังมือ/แก้ม + เสียงตบเบาๆ ให้ซึมเข้าผิว (ไร้เสียงพูด)';
  }
  return 'ASMR Foley: เสียงสัมผัสบรรจุภัณฑ์จริง + เสียงเนื้อผลิตภัณฑ์ลงบนผิวอย่างนุ่มนวล ชัดใส ไร้เสียงรบกวน (พร้อมนำไปพากย์เสียงใน CapCut/TikTok)';
}

export function getRealUsageActionForDemoStyle(demoStyle: DemoStyleOption): string {
  if (demoStyle.includes('เซรั่ม')) {
    return 'ภาพหญิงสาวผิวขาวใสฉ่ำโกลว์ ใช้หลอดดรอปเปอร์หยดเนื้อเซรั่มลงบนแก้มอย่างนุ่มนวล มองเห็นขวดเซรั่มจริง ฉลาก โลโก้ และหยดเซรั่มใสบนผิวแก้มชัดเจน';
  }
  if (demoStyle.includes('ครีม')) {
    return 'ภาพหญิงสาวผิวขาวใสฉ่ำโกลว์ ใช้นิ้วแตะเนื้อครีมและทาครีมลงบนผิวหน้า/แก้มอย่างนุ่มนวล พร้อมถือกระปุกหรือหลอดครีมจริงให้เห็นฉลากชัดเจน';
  }
  if (demoStyle.includes('สเปรย์')) {
    return 'ภาพหญิงสาวผิวขาวใสฉ่ำโกลว์ ถือขวดสเปรย์จริงฉีดพ่นละอองน้ำละเอียดลงบนใบหน้าอย่างเป็นธรรมชาติ เห็นตัวขวดและละอองละเอียดชัดเจน';
  }
  if (demoStyle.includes('โลชั่น')) {
    return 'ภาพกดหัวปั๊มโลชั่นและลูบไล้เนื้อโลชั่นลงบนแขน/ผิวกายอย่างเนียนนุ่ม พร้อมวางหรือถือขวดโลชั่นจริงให้เห็นฉลากชัดเจน';
  }
  if (demoStyle.includes('โฟมล้างหน้า')) {
    return 'ภาพบีบเนื้อโฟมล้างหน้าตีฟองนุ่มละเอียดแล้วลูบไล้ทำความสะอาดบนใบหน้าคู่กับหลอดโฟมจริงอย่างเป็นธรรมชาติ';
  }
  if (demoStyle.includes('สครับ')) {
    return 'ภาพตักเนื้อสครับละเอียดนวดวนเบาๆ บนผิวเปียกคู่กับกระปุก/ซองสครับจริงอย่างเป็นธรรมชาติ';
  }
  if (demoStyle.includes('กันแดด')) {
    return 'ภาพบีบเนื้อครีมกันแดดลงบนนิ้วแล้วทาเกลี่ยลงบนใบหน้าอย่างบางเบาไม่เป็นคราบ คู่กับหลอด/ขวดกันแดดจริงให้เห็นฉลากชัดเจน';
  }
  if (demoStyle.includes('มาสก์หน้า')) {
    return 'ภาพวางแผ่นมาสก์หรือปาดเนื้อมาสก์แนบกระชับบนใบหน้าอย่างผ่อนคลาย คู่กับซอง/กระปุกมาสก์จริง';
  }
  if (demoStyle.includes('โทนเนอร์')) {
    return 'ภาพหยดโทนเนอร์/เอสเซนส์ลงบนสำลีหรือฝ่ามือแล้วเช็ด/ตบเบาๆ ลงบนผิวหน้า คู่กับขวดสินค้าจริงชัดเจน';
  }
  if (demoStyle.includes('ลิป')) {
    return 'ภาพทาลิป/ทินต์ลงบนริมฝีปากหรือแตะลงบนแก้มอย่างเป็นธรรมชาติ คู่กับแท่ง/ตลับสินค้าจริง';
  }
  if (demoStyle.includes('ออยล์')) {
    return 'ภาพหยดออยล์บำรุงผิว 2-3 หยดลงบนฝ่ามือหรือแก้มแล้วกดซับเบาๆ บนผิวหน้า คู่กับขวดออยล์จริงชัดเจน';
  }
  return 'ภาพการใช้งานผลิตภัณฑ์สกินแคร์บนผิวหน้าหรือผิวมือตามวิธีใช้จริง คู่กับบรรจุภัณฑ์จริงให้เห็นฉลากชัดเจน';
}

export function buildRealUsageImagePrompt(
  demoStyle: DemoStyleOption,
  storeInfo: StoreProductInfo,
  analysis: ProductAnalysisResult | null
): string {
  const productName = storeInfo.productName.trim() || 'ผลิตภัณฑ์สกินแคร์ตามภาพ';
  const shapeInfo = analysis?.shapeDescription || 'รูปทรงบรรจุภัณฑ์ตามภาพต้นฉบับ';
  const colorInfo = analysis?.colorPalette || 'สีตรงตามภาพต้นฉบับ';
  const actionLine = getRealUsageActionForDemoStyle(demoStyle);

  return [
    `[Prompt สร้างภาพการใช้งานจริง (ใช้ฟรีในแอป Gemini แล้วอัปโหลดภาพลงการ์ด)]`,
    `ภาพถ่ายโฆษณาสกินแคร์สมจริงดุจภาพถ่ายจริง (Photorealistic 85mm natural daylight): ${actionLine}`,
    `สินค้าในภาพ: ${productName} (${shapeInfo}, ${colorInfo})`,
    `ห้ามใส่ข้อความ ตัวหนังสือ หรือคำบรรยายใดๆ ลงบนภาพ ให้เห็นเฉพาะภาพการใช้งานสินค้าจริงที่สะอาดตา`,
    MANDATORY_FIDELITY_CLAUSE_TH,
    MANDATORY_FIDELITY_CLAUSE_EN,
  ].join('\n');
}

export function buildScenePrompts(
  settings: StudioSettings,
  storeInfo: StoreProductInfo,
  analysis: ProductAnalysisResult | null,
  scripts: ScriptPackage
): ScenePromptItem[] {
  const sceneCount = getSceneCountForDuration(settings.durationSec);
  const productLabel = storeInfo.productName || 'ผลิตภัณฑ์สกินแคร์ตามภาพ';
  const shapeInfo = analysis?.shapeDescription || 'รูปทรงบรรจุภัณฑ์ตามภาพต้นฉบับ';
  const colorInfo = analysis?.colorPalette || 'โทนสีตรงตามภาพต้นฉบับ';
  const labelInfo = analysis?.labelLayout || 'ฉลาก โลโก้ และตัวอักษรคมชัดตามภาพต้นฉบับ';
  const foley = getDemoFoleyCue(settings.demoStyle);

  const audioDirective = settings.asmrMode
    ? 'โหมด ASMR เฉพาะทาง: ไม่มีเสียงพูดสนทนาในคลิป เน้นเสียงสัมผัสจริงของผลิตภัณฑ์และบรรยากาศเงียบใส เพื่อนำไปพากย์เสียงใน TikTok / CapCut ได้ทันที'
    : 'โหมดรีวิวพร้อมเสียงพากย์: จัดจังหวะช่องว่างเสียงพูดให้พอดีไม่เกิน 10 วินาทีต่อฉาก';

  const scenes: ScenePromptItem[] = [];

  for (let i = 1; i <= sceneCount; i++) {
    const scriptItem = scripts.scenes[i - 1];
    const styleDirection = getClipStyleVisualDirection(settings.clipStyle);
    const sceneAction =
      i === 1
        ? `ฉากเปิด Hook & สัมผัสแรก (${settings.clipStyle} — ${styleDirection}): พรีเซนเตอร์ถือ ${productLabel} (${shapeInfo}, ${colorInfo}) โชว์ฉลากหน้าตรงชัดๆ 3 วินาทีแรก แล้วเริ่มสาธิตสไตล์ ${settings.demoStyle} ให้เห็นเนื้อสัมผัสจริง`
        : `ฉากสาธิตการใช้งานจริงและจบปิดบวก (${settings.clipStyle} — ${styleDirection}): โคลสอัพการสาธิต ${settings.demoStyle} บนผิวหน้า/ผิวมืออย่างเป็นธรรมชาติ คู่กับขวดสินค้า ${productLabel} วางข้างเคียงให้เห็น ${labelInfo} ชัดเจนตลอดเฟรม`;

    const visualPrompt = [
      `[ฉากที่ ${i}/${sceneCount} | สัดส่วน ${settings.aspectRatio} | ความละเอียด ${settings.resolution} | ความยาว 10 วินาที]`,
      sceneAction,
      `รายละเอียดสินค้าจริงที่ต้องคงไว้: ${shapeInfo} · ${colorInfo} · ${labelInfo}`,
      audioDirective,
      MANDATORY_FIDELITY_CLAUSE_TH,
      MANDATORY_FIDELITY_CLAUSE_EN,
    ].join('\n');

    scenes.push({
      sceneNumber: i,
      durationLabel: i === 1 ? '00:00 - 00:10 (10 วิ)' : '00:10 - 00:20 (10 วิ)',
      visualPrompt,
      asmrAudioCue: foley,
      voiceoverGuide: scriptItem?.fullSpeech || '',
      fidelityClause: MANDATORY_FIDELITY_CLAUSE_TH,
    });
  }

  return scenes;
}

export function buildDraftScriptPackage(
  storeInfo: StoreProductInfo,
  durationSec: VideoDurationSec
): ScriptPackage {
  const name = storeInfo.productName.trim() || 'สกินแคร์ชิ้นนี้';
  const highlight =
    storeInfo.verifiedHighlights.trim() || 'เติมความชุ่มชื้นให้ผิวดูสบาย ไม่เหนอะหนะ';
  const texture = storeInfo.ingredientsOrTexture.trim() || 'เนื้อสัมผัสบางเบา เกลี่ยง่าย';
  const howToUse = storeInfo.howToUse.trim() || 'ใช้บำรุงเป็นประจำเช้า-เย็น';

  const rawHook = sanitizeComplianceText(
    `ผิวโทรมไม่สดใส ลองดูจุดเด่นของ ${name}: ${highlight.split(/[,\n]/)[0]?.trim()}`,
    storeInfo
  );
  const hook3Sec = enforceSpeechTimeBudget(rawHook, 3.0);

  const scene1Neg = 'ผิวแห้งตึง แต่งหน้าไม่ติด ดูหมองระหว่างวัน';
  const scene1Pos = sanitizeComplianceText(
    `แค่ใช้ ${name} ที่มีจุดเด่นเรื่อง ${highlight.split(/[,\n]/)[0]?.trim()} ช่วยให้ผิวรู้สึกนุ่มสบายขึ้น`,
    storeInfo
  );
  const scene1Full = enforceSpeechTimeBudget(`${scene1Neg} ลอง ${scene1Pos}`, 10.0);

  const scenes: SceneScriptItem[] = [
    {
      sceneNumber: 1,
      maxSeconds: 10,
      negativeOpening: scene1Neg,
      positiveClosing: scene1Pos,
      fullSpeech: scene1Full,
      estimatedSeconds: estimateThaiSpeechSeconds(scene1Full),
    },
  ];

  if (durationSec === 20) {
    const scene2Neg = 'เบื่อสกินแคร์ที่เหนียวเหนอะหนะ รอซึมนาน';
    const scene2Pos = sanitizeComplianceText(
      `ตัวนี้${texture} แค่${howToUse} ผิวก็ดูชุ่มชื้นสบายตลอดวัน`,
      storeInfo
    );
    const scene2Full = enforceSpeechTimeBudget(`${scene2Neg} ${scene2Pos}`, 10.0);
    scenes.push({
      sceneNumber: 2,
      maxSeconds: 10,
      negativeOpening: scene2Neg,
      positiveClosing: scene2Pos,
      fullSpeech: scene2Full,
      estimatedSeconds: estimateThaiSpeechSeconds(scene2Full),
    });
  }

  const allText = [hook3Sec, ...scenes.map((s) => s.fullSpeech)].join(' ');
  return {
    hook3Sec,
    hookEstimatedSeconds: estimateThaiSpeechSeconds(hook3Sec),
    scenes,
    complianceIssues: validateCompliance(allText, storeInfo),
  };
}

export function buildDraftCaptionPackage(storeInfo: StoreProductInfo): CaptionPackage {
  const name = storeInfo.productName.trim() || 'ผลิตภัณฑ์ดูแลผิว';
  const brand = storeInfo.brandName.trim();
  const size = storeInfo.sizeVolume.trim();
  const highlights = storeInfo.verifiedHighlights.trim() || 'ช่วยดูแลผิวให้ชุ่มชื้นและดูสุขภาพดี';
  const priceLine =
    storeInfo.storePrice.trim() || storeInfo.storePromo.trim()
      ? ` ${[storeInfo.storePrice.trim(), storeInfo.storePromo.trim()].filter(Boolean).join(' · ')}`
      : '';

  const tiktokCaption = sanitizeComplianceText(
    `${brand ? `${brand} ` : ''}${name}${size ? ` (${size})` : ''} — ${highlights}${priceLine} กดดูรายละเอียดสินค้าได้ที่ตะกร้าเลย`,
    storeInfo
  );
  const shopeeCaption = sanitizeComplianceText(
    `${brand ? `[${brand}] ` : ''}${name}${size ? ` ขนาด ${size}` : ''}\nจุดเด่นจากร้าน: ${highlights}${
      storeInfo.howToUse.trim() ? `\nวิธีใช้: ${storeInfo.howToUse.trim()}` : ''
    }${priceLine ? `\nข้อมูลราคา/โปรจากร้าน: ${priceLine.trim()}` : ''}`,
    storeInfo
  );

  const cleanTag = (raw: string) =>
    '#' + raw.replace(/[^a-zA-Z0-9\u0E00-\u0E7F]/g, '').slice(0, 24);

  const brandTag = brand ? cleanTag(brand) : '#SkincareReview';
  const tiktokHashtags = [brandTag, '#สกินแคร์', '#รีวิวบิวตี้', '#TikTokShopTH', '#ดูแลผิว'];
  const shopeeHashtags = [brandTag, '#ShopeeTH', '#สกินแคร์มินิมอล', '#บิวตี้', '#ของใช้ดูแลผิว'];

  return {
    tiktokCaption,
    tiktokHashtags,
    shopeeCaption,
    shopeeHashtags,
    complianceIssues: validateCompliance(`${tiktokCaption} ${shopeeCaption}`, storeInfo),
  };
}

function extractThaiPhrasesFromClause(clause: string): string[] {
  const stopWords = new Set([
    'ช่วย',
    'ช่วยให้',
    'ทำให้',
    'ให้',
    'ผิว',
    'ผิวหน้า',
    'ผิวกาย',
    'แลดู',
    'แล',
    'ดู',
    'ที่',
    'และ',
    'กับ',
    'เพื่อ',
    'สำหรับ',
    'อย่าง',
    'มาก',
    'เลย',
    'ได้',
    'เนื้อ',
    'ตัว',
    'นี้',
    'เป็น',
    'ของ',
    'ใน',
    'จาก',
    'การ',
    'ความ',
    'เติม',
    'ผลิตภัณฑ์',
    'เซรั่ม',
    'ครีม',
    'โลชั่น',
    'สเปรย์',
    'โฟม',
    'สครับ',
    'กันแดด',
    'มาสก์',
    'โทนเนอร์',
    'ตลอดวัน',
    'เป็นประจำ',
  ]);

  const mergedPairs: Array<[string, string, string]> = [
    ['ชุ่ม', 'ชื้น', 'ชุ่มชื้น'],
    ['อิ่ม', 'น้ำ', 'อิ่มน้ำ'],
    ['เรียบ', 'เนียน', 'เรียบเนียน'],
    ['สบาย', 'ผิว', 'สบายผิว'],
    ['บาง', 'เบา', 'บางเบา'],
    ['ซึม', 'ไว', 'ซึมไว'],
    ['ซึม', 'ง่าย', 'ซึมง่าย'],
    ['กระจ่าง', 'ใส', 'กระจ่างใส'],
    ['ขาว', 'ใส', 'กระจ่างใส'],
    ['ฉ่ำ', 'โกลว์', 'ฉ่ำโกลว์'],
    ['คุม', 'มัน', 'คุมมัน'],
    ['อ่อน', 'โยน', 'อ่อนโยน'],
    ['ลด', 'เลือน', 'ลดเลือน'],
    ['ลด', 'สิว', 'ลดสิว'],
    ['ปก', 'ป้อง', 'ปกป้อง'],
    ['กัน', 'แดด', 'กันแดด'],
  ];

  let rawWords: string[] = [];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('th', { granularity: 'word' });
    rawWords = Array.from(segmenter.segment(clause))
      .filter((s) => s.isWordLike)
      .map((s) => s.segment.trim())
      .filter(Boolean);
  } else {
    rawWords = clause.split(/\s+/).filter(Boolean);
  }

  const phrases: string[] = [];
  for (let i = 0; i < rawWords.length; i++) {
    const curr = rawWords[i];
    const next = rawWords[i + 1] || '';

    // Preserve negation prefix "ไม่" attached to the following complete word(s)
    if (curr === 'ไม่' && next) {
      const next2 = rawWords[i + 2] || '';
      if ((next === 'เหนียว' && next2.startsWith('เหนอะ')) || (next === 'เป็น' && next2 === 'คราบ')) {
        phrases.push(`${curr}${next}${next2}`);
        i += 2;
      } else if (next === 'เหนียว') {
        phrases.push('ไม่เหนอะหนะ');
        i += 1;
      } else {
        phrases.push(`${curr}${next}`);
        i += 1;
      }
      continue;
    }

    const pair = mergedPairs.find(([a, b]) => curr === a && next === b);
    if (pair) {
      phrases.push(pair[2]);
      i += 1;
      continue;
    }

    if (stopWords.has(curr)) continue;
    if (curr.length >= 2) {
      phrases.push(curr);
    }
  }
  return phrases;
}

/**
 * Condenses product highlights into 2-3 clean, minimalist words/short phrases
 * using complete Thai word boundaries so minimalist hero post cards stay uncluttered.
 */
export function condenseToShortHighlight(text: string, maxItems = 3): string {
  const cleaned = text
    .replace(/[()[\]{}"""'']/g, '')
    .trim();
  if (!cleaned) return 'ชุ่มชื้น · อิ่มน้ำ · สบายผิว';

  const targetCount = Math.max(2, Math.min(3, maxItems));
  const clauses = cleaned
    .split(/[\s,·/|/\n]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const clauseTokens = clauses.map((c) => extractThaiPhrasesFromClause(c));
  const picked: string[] = [];

  // First pass: pick up to 1 crisp word/phrase from each distinct clause for balanced variety
  for (const tokens of clauseTokens) {
    const candidate = tokens.find((t) => !picked.includes(t));
    if (candidate) {
      picked.push(candidate);
      if (picked.length >= targetCount) break;
    }
  }

  // Second pass: fill remaining slots if a single clause had multiple benefits
  if (picked.length < targetCount) {
    for (const tokens of clauseTokens) {
      for (const t of tokens) {
        if (!picked.includes(t)) {
          picked.push(t);
          if (picked.length >= targetCount) break;
        }
      }
      if (picked.length >= targetCount) break;
    }
  }

  if (picked.length >= 2) {
    return picked.join(' · ');
  }
  if (picked.length === 1) {
    return picked[0];
  }
  return clauses.slice(0, targetCount).join(' · ') || 'ชุ่มชื้น · สบายผิว';
}

export function buildCatchyMainHighlight(storeInfo: StoreProductInfo): string {
  const raw = sanitizeComplianceText(
    storeInfo.verifiedHighlights.trim() || '',
    storeInfo
  )
    .replace(/\s+/g, ' ')
    .trim();
  if (!raw) {
    return 'เผยผิวชุ่มชื้นอิ่มน้ำ สบายผิวตลอดวัน';
  }
  const clauses = raw
    .split(/[,|\n]+|\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (clauses.length === 0) {
    return 'เผยผิวชุ่มชื้นอิ่มน้ำ สบายผิวตลอดวัน';
  }

  let acc = clauses[0];
  if (acc.length > 44 && typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('th', { granularity: 'word' });
    let trimmed = '';
    for (const seg of segmenter.segment(acc)) {
      if ((trimmed + seg.segment).length > 42) break;
      trimmed += seg.segment;
    }
    return trimmed.trim() || acc.slice(0, 42);
  }

  for (let i = 1; i < clauses.length; i++) {
    const candidate = `${acc} ${clauses[i]}`;
    if (candidate.length <= 42) {
      acc = candidate;
    } else {
      break;
    }
  }
  return acc;
}

export function buildDefaultPostCopy(
  storeInfo: StoreProductInfo,
  settings: StudioSettings
): PostCardCopy {
  const name = storeInfo.productName.trim() || 'Lumina Hydrating Serum';
  const highlight =
    storeInfo.verifiedHighlights.trim().split(/[,\n]/)[0]?.trim() ||
    'ชุ่มชื้น อิ่มน้ำ สบายผิว';
  const shortMinimalHook = condenseToShortHighlight(
    sanitizeComplianceText(highlight, storeInfo),
    3
  );
  const catchyMainHeader = buildCatchyMainHighlight(storeInfo);
  const howToUse =
    storeInfo.howToUse.trim() || 'ลูบไล้เบาๆ เช้า-เย็น หลังทำความสะอาดผิว';

  return {
    heroEyebrow: name,
    heroHeadline: shortMinimalHook,
    heroSubline: catchyMainHeader,
    demoHeadline: `${name} · ${settings.demoStyle.split('(')[0].trim()}`,
    demoSteps: [
      `1. เตรียมผิวให้สะอาดก่อนใช้ ${name}`,
      `2. ${howToUse}`,
      `3. สัมผัสเนื้อผลิตภัณฑ์: ${storeInfo.ingredientsOrTexture.trim() || 'บางเบา ซึมไว สบายผิว'}`,
    ],
    demoNote:
      storeInfo.storePrice.trim() || storeInfo.storePromo.trim()
        ? [storeInfo.storePrice.trim(), storeInfo.storePromo.trim()].filter(Boolean).join(' · ')
        : 'รายละเอียดและโปรโมชั่นตามหน้าสินค้าของร้านค้า',
  };
}

export function saveAplCodeToStorage(
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null,
  state: APLCodeState
): void {
  if (!storage) return;
  if (!state.code.trim()) {
    storage.removeItem(APL_STORAGE_KEY);
    return;
  }
  storage.setItem(APL_STORAGE_KEY, JSON.stringify(state));
}

export function loadAplCodeFromStorage(
  storage: Pick<Storage, 'getItem'> | null
): APLCodeState {
  if (!storage) {
    return { code: DEFAULT_FREE_APL_CODE, savedPermanently: false, savedAt: null };
  }
  try {
    const raw = storage.getItem(APL_STORAGE_KEY);
    if (!raw) {
      return { code: DEFAULT_FREE_APL_CODE, savedPermanently: false, savedAt: null };
    }
    const parsed = JSON.parse(raw) as Partial<APLCodeState>;
    return {
      code: typeof parsed.code === 'string' && parsed.code.trim() ? parsed.code : DEFAULT_FREE_APL_CODE,
      savedPermanently: Boolean(parsed.savedPermanently),
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
    };
  } catch {
    return { code: DEFAULT_FREE_APL_CODE, savedPermanently: false, savedAt: null };
  }
}

export function extractProductUrl(rawInput: string): string {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/https?:\/\/[^\s"'<>()[\]]+/i);
  if (match) {
    return match[0].replace(/[.,;!?]+$/, '');
  }
  return trimmed;
}

export interface ModelFacePromptOption {
  id: ModelFaceOptionId;
  number: 1 | 2 | 3 | 4;
  label: string;
  description: string;
  promptClause: string;
}

export const MODEL_FACE_PROMPT_OPTIONS: ModelFacePromptOption[] = [
  {
    id: 'dewy-glass',
    number: 1,
    label: 'แบบที่ 1: หน้าขาวใส ฉ่ำโกลว์ (Dewy Glass Skin)',
    description: 'นางแบบผิวขาวใสฉ่ำโกลว์สไตล์ Dewy Glass Skin',
    promptClause: 'มีนางแบบหน้าขาวใส ฉ่ำโกลว์ Dewy Glass Skin',
  },
  {
    id: 'natural-eye',
    number: 2,
    label: 'แบบที่ 2: เห็นใบหน้าชัดเจน สบตากล้องเป็นธรรมชาติ',
    description: 'โฟกัสใบหน้าชัดเจนเป็นธรรมชาติ สบตากล้องอย่างจริงใจ',
    promptClause: 'มีนางแบบเห็นใบหน้าชัดเจนสบตากล้องเป็นธรรมชาติ',
  },
  {
    id: 'bright-real',
    number: 3,
    label: 'แบบที่ 3: ผิวพรรณดี ขาวกระจ่างใส สมจริงดุจคนจริง',
    description: 'นางแบบผิวพรรณดี ขาวกระจ่างใส สมจริงดุจคนจริง',
    promptClause: 'มีนางแบบผิวพรรณดี ขาวกระจ่างใส สมจริงดุจคนจริง',
  },
  {
    id: 'real-texture',
    number: 4,
    label: 'แบบที่ 4: ผิวละเอียด Texture ผิวจริง ไม่เบลอพลาสติก',
    description: 'คงรายละเอียดผิวจริงมี Texture ชัดเจน ไม่เบลอจนดูเป็นพลาสติก',
    promptClause: 'มีนางแบบผิวละเอียด Texture ผิวจริงไม่เบลอพลาสติก',
  },
];

export function buildSalePostGridPrompt(
  postAspect: PostAspectRatio,
  faceOptionId: ModelFaceOptionId
): string {
  const selected =
    MODEL_FACE_PROMPT_OPTIONS.find((opt) => opt.id === faceOptionId) ??
    MODEL_FACE_PROMPT_OPTIONS[0];

  return [
    `Prompt สร้างภาพโพสขายสินค้า (ขนาด ${postAspect})`,
    '',
    'ใช้ภาพอ้างอิงสินค้าเป็นต้นฉบับหลัก สร้างภาพรีวิวสินค้าสไตล์มินิมอลแบบภาพถ่ายสมจริง แบ่งองค์ประกอบเป็น 4 ช่องเท่าๆ กันแบบไร้เส้นคั่น แต่ละช่องเป็นภาพคนละมุม ได้แก่',
    '',
    '1. ภาพเปิดตัวสินค้าเต็มชิ้น ดึงดูดสายตา',
    '2. ภาพระยะใกล้ แสดงวัสดุและรายละเอียดจริง',
    '3. ภาพสินค้าในบริบทการใช้งานจริง โดยมีคนหรือมือจริงๆ',
    '4. ภาพจัดวางสินค้าอย่างสวยงาม เหมาะสำหรับโพสต์ขายออนไลน์',
    '',
    'ข้อความบนภาพ: ใส่ข้อความภาษาไทยสั้นๆ ลายมือเป็นธรรมชาติ 1 ข้อความต่อช่อง อ่านง่าย สะกดถูกต้อง สีข้อความเข้ากับสินค้า ไม่บดบังตัวสินค้า และไม่ใส่ข้อความมากเกินไป',
    '',
    'สไตล์ภาพ: Realistic มินิมอล Photography, Natural Lighting, Authentic Everyday Lifestyle, High Detail, Realistic Texture, Clean Composition, Commercial Product Photography',
    '',
    `ขนาดสัดส่วนภาพ: ${postAspect}`,
    '',
    `ข้อกำหนดสำคัญ: รักษารูปทรง สี โลโก้ ฉลาก บรรจุภัณฑ์ และรายละเอียดของสินค้าตามภาพอ้างอิง ห้ามเปลี่ยนดีไซน์ ห้ามเพิ่มอุปกรณ์ที่ไม่มีจริง ห้ามสร้างคำกล่าวอ้างสรรพคุณเกินจริง ไม่มีลายน้ำ ไม่มีข้อความภาษาอังกฤษที่ไม่จำเป็น ${selected.promptClause} และไม่มีเส้นแบ่งระหว่างช่อง`,
  ].join('\n');
}
