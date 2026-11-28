import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-4-hydrogen';

const MANDATORY_FIDELITY_CLAUSE_TH =
  'ข้อกำหนดบังคับ: ให้คงรูปทรง ฉลาก โลโก้ สี ขนาด เนื้อสัมผัส ตัวอักษร ของสินค้าตามจริงให้เห็นเด่นชัด และห้ามแต่งเติมและเปลี่ยนแปลงเด็ดขาด';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ (Settings > Secrets)');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand/i.test(msg);
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw lastError;
}

function formatGeminiError(error: unknown, fallbackMsg: string): string {
  const raw = error instanceof Error ? error.message : fallbackMsg;
  if (/503|UNAVAILABLE|high demand/i.test(raw)) {
    return 'ระบบ AI กำลังมีผู้ใช้งานหนาแน่นชั่วคราว (503) กรุณากดลองใหม่อีกครั้งในอีกสักครู่';
  }
  if (/429|RESOURCE_EXHAUSTED/i.test(raw)) {
    return 'ใช้งานเกินโควตาชั่วคราว (429) กรุณารอสักครู่แล้วลองใหม่ หรือตรวจสอบคีย์ใน Settings > Secrets';
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|400|403/i.test(raw)) {
    return 'ไม่สามารถยืนยันสิทธิ์ API Key ได้ กรุณาตรวจสอบ GEMINI_API_KEY ใน Settings > Secrets';
  }
  return raw || fallbackMsg;
}

function parseDataUrlToInlinePart(dataUrl: string, fallbackMime = 'image/jpeg') {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (match) {
    return {
      inlineData: {
        mimeType: match[1] || fallbackMime,
        data: match[2],
      },
    };
  }
  return null;
}

async function resolveImagePart(dataUrlOrPath: string) {
  if (dataUrlOrPath.startsWith('data:')) {
    return parseDataUrlToInlinePart(dataUrlOrPath);
  }
  // Support bundled local /src/assets/images/* paths for demo mode
  if (dataUrlOrPath.startsWith('/src/assets/')) {
    const cleanRel = dataUrlOrPath.replace(/^\/+/, '');
    const absPath = path.resolve(__dirname, cleanRel);
    if (fs.existsSync(absPath)) {
      const buf = fs.readFileSync(absPath);
      const ext = path.extname(absPath).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';
      return {
        inlineData: {
          mimeType,
          data: buf.toString('base64'),
        },
      };
    }
  }
  return null;
}

const app = express();
app.use(express.json({ limit: '30mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model: MODEL_ID });
});

app.post('/api/analyze-product', async (req, res) => {
  try {
    const { images = [], storeInfo, settings } = req.body as {
      images: Array<{ dataUrl: string; name?: string }>;
      storeInfo: Record<string, string>;
      settings: {
        platform: string;
        aspectRatio: string;
        resolution: string;
        durationSec: number;
        clipStyle: string;
        demoStyle: string;
        asmrMode: boolean;
      };
    };

    const ai = getGeminiClient();
    const imageParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];
    for (const item of images.slice(0, 6)) {
      const part = await resolveImagePart(item.dataUrl);
      if (part) imageParts.push(part);
    }

    const rawInputUrl = (storeInfo.productUrl || '').trim();
    const extractedUrlMatch = rawInputUrl.match(/https?:\/\/[^\s"'<>()[\]]+/i);
    const rawUrl = extractedUrlMatch ? extractedUrlMatch[0].replace(/[.,;!?]+$/, '') : '';
    let urlContextSummary = '';
    if (rawUrl) {
      try {
        const urlRes = await callWithRetry(() =>
          ai.models.generateContent({
            model: MODEL_ID,
            contents: `อ่านข้อมูลผลิตภัณฑ์สกินแคร์/ความงามจากลิงก์นี้: ${rawUrl}
สรุปเฉพาะข้อเท็จจริงที่ปรากฏบนหน้าสินค้า: ชื่อสินค้า, แบรนด์, ปริมาณ/ขนาด, จุดเด่นสำคัญ, ส่วนผสม/เนื้อสัมผัส, วิธีใช้ และราคา/โปรโมชั่นที่ร้านระบุจริง (ห้ามแต่งเติมเกินจริง)`,
            config: {
              tools: [{ urlContext: {} }],
            },
          })
        );
        urlContextSummary = (urlRes.text || '').trim();
      } catch {
        urlContextSummary = 'ไม่สามารถดึงเนื้อหาจากลิงก์ได้โดยตรง (อาจติดสิทธิ์เข้าสู่ระบบของแพลตฟอร์ม) จึงวิเคราะห์จากรูปสินค้าและข้อมูลที่ระบุ';
      }
    }

    const sceneCount = settings.durationSec === 20 ? 2 : 1;
    const hasPrice = Boolean(storeInfo.storePrice?.trim() || storeInfo.storePromo?.trim());

    const prompt = `คุณคือผู้เชี่ยวชาญการวิเคราะห์ผลิตภัณฑ์สกินแคร์และความงามและครีเอทีฟคอนเทนต์ TikTok Shop & Shopee
${rawUrl ? `ลิงก์สินค้าที่ร้านระบุ: ${rawUrl}\nสรุปข้อมูลที่อ่านได้จากลิงก์: ${urlContextSummary || 'ไม่มีข้อมูลเพิ่มเติมจากลิงก์'}\n` : ''}
ข้อมูลจริงจากร้านค้า (ใช้ได้เฉพาะข้อมูลที่ร้านระบุหรืออ่านได้จากลิงก์/ฉลากสินค้า ห้ามแต่งเติมเกินจริง):
- ชื่อสินค้า: ${storeInfo.productName || 'วิเคราะห์จากลิงก์และรูปสินค้า'}
- แบรนด์: ${storeInfo.brandName || 'วิเคราะห์จากลิงก์และรูปสินค้า'}
- หมวดหมู่: ${storeInfo.category || 'สกินแคร์และความงาม'}
- ปริมาณ/ขนาด: ${storeInfo.sizeVolume || 'วิเคราะห์จากลิงก์และรูปสินค้า'}
- จุดเด่นที่ร้านระบุจริง: ${storeInfo.verifiedHighlights || 'วิเคราะห์จากลิงก์และฉลากสินค้า'}
- เนื้อสัมผัส/ส่วนผสมที่ร้านระบุ: ${storeInfo.ingredientsOrTexture || 'วิเคราะห์จากลิงก์และภาพ'}
- วิธีใช้ตามฉลาก: ${storeInfo.howToUse || 'วิเคราะห์จากลิงก์และฉลาก'}
- ราคา/โปรโมชั่นจากร้าน: ${hasPrice ? `${storeInfo.storePrice || ''} ${storeInfo.storePromo || ''}` : 'ร้านไม่ได้ระบุ (ห้ามใส่ราคาหรือส่วนลดเองเด็ดขาด เว้นแต่มีระบุในลิงก์ร้านค้าจริง)'}

การตั้งค่าคลิป:
- แพลตฟอร์ม: ${settings.platform}
- สัดส่วน: ${settings.aspectRatio} | ความละเอียด: ${settings.resolution}
- ความยาว: ${settings.durationSec} วินาที (${sceneCount} ฉาก, ฉากละไม่เกิน 10 วินาที)
- รูปแบบคลิป: ${settings.clipStyle}
- สไตล์การสาธิตสินค้า: ${settings.demoStyle}
- โหมดเสียง: ${settings.asmrMode ? 'ASMR เฉพาะทาง (ไร้เสียงพูดเพื่อให้ผู้ใช้นำไปพากย์เสียงเองในแอปอื่น)' : 'รีวิวพร้อมเสียงพากย์'}

กฎเคร่งครัด:
1. วิเคราะห์รูปทรง สี ขนาด/สัดส่วน ฉลาก โลโก้ ตัวอักษรที่เห็นจริงบนภาพสินค้าและข้อมูลจากลิงก์ (หากไม่มีข้อมูลให้ระบุอย่างซื่อสัตย์)
2. สร้าง Hook 3 วินาทีแรก (สั้น กระชับ ไม่เกิน 3 วินาทีพูด) จากจุดเด่นจริงของสินค้า
3. สร้างบทพูด ${sceneCount} ฉาก: แต่ละฉากต้องสั้นกระชับพูดจบภายในไม่เกิน 10 วินาที ห้ามพูดวนไปวนมา ต้องเปิดด้วยปัญหา (ลบ) และปิดจบด้วยข้อดีจากข้อมูลจริงของร้าน (บวก)
4. ห้ามแต่งเติม/อวดอ้างสรรพคุณนอกเหนือจากที่ร้านระบุ ห้ามรับประกันผล ห้ามใช้คำว่า "ตรงปก 100%" หรือ "100%" ห้ามใส่ราคา/ส่วนลดเองหากร้านไม่ได้ระบุ
5. สร้าง Prompt วิดีโอทีละฉาก (${sceneCount} ฉาก) โดยทุกฉากต้องปิดท้ายด้วยประโยคบังคับนี้ครบถ้วน: "${MANDATORY_FIDELITY_CLAUSE_TH}"
6. สำหรับ postCopy.heroHeadline บนภาพโพสต์เปิดตัวสไตล์มินิมอล: ให้คัดเฉพาะจุดเด่นสั้นมากๆ แค่ 2-3 คำ/วลีสั้น คั่นด้วย " · " (เช่น "ชุ่มชื้น · อิ่มน้ำ · บางเบา") เพื่อไม่ให้รกหรือทับตัวสินค้า
7. สร้างแคปชั่นและแฮชแท็กสำหรับ TikTok Shop และ Shopee ที่กระชับตรงข้อเท็จจริง`;

    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model: MODEL_ID,
        contents: {
          parts: [...imageParts, { text: prompt }],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              extractedStoreFields: {
                type: Type.OBJECT,
                properties: {
                  productName: { type: Type.STRING },
                  brandName: { type: Type.STRING },
                  sizeVolume: { type: Type.STRING },
                  verifiedHighlights: { type: Type.STRING },
                  ingredientsOrTexture: { type: Type.STRING },
                  howToUse: { type: Type.STRING },
                },
              },
              analysis: {
                type: Type.OBJECT,
                properties: {
                  shapeDescription: { type: Type.STRING },
                  colorPalette: { type: Type.STRING },
                  sizeProportion: { type: Type.STRING },
                  labelLayout: { type: Type.STRING },
                  logoDetails: { type: Type.STRING },
                  visibleText: { type: Type.STRING },
                  textureCues: { type: Type.STRING },
                  verifiedSummary: { type: Type.STRING },
                  sourceLinkSummary: { type: Type.STRING },
                },
                required: [
                  'shapeDescription',
                  'colorPalette',
                  'sizeProportion',
                  'labelLayout',
                  'logoDetails',
                  'visibleText',
                  'textureCues',
                  'verifiedSummary',
                ],
              },
              hook3Sec: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sceneNumber: { type: Type.INTEGER },
                    negativeOpening: { type: Type.STRING },
                    positiveClosing: { type: Type.STRING },
                    fullSpeech: { type: Type.STRING },
                    visualPrompt: { type: Type.STRING },
                    asmrAudioCue: { type: Type.STRING },
                  },
                  required: [
                    'sceneNumber',
                    'negativeOpening',
                    'positiveClosing',
                    'fullSpeech',
                    'visualPrompt',
                    'asmrAudioCue',
                  ],
                },
              },
              postCopy: {
                type: Type.OBJECT,
                properties: {
                  heroEyebrow: { type: Type.STRING },
                  heroHeadline: { type: Type.STRING },
                  heroSubline: { type: Type.STRING },
                  demoHeadline: { type: Type.STRING },
                  demoSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['heroEyebrow', 'heroHeadline', 'heroSubline', 'demoHeadline', 'demoSteps'],
              },
              captions: {
                type: Type.OBJECT,
                properties: {
                  tiktokCaption: { type: Type.STRING },
                  tiktokHashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                  shopeeCaption: { type: Type.STRING },
                  shopeeHashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['tiktokCaption', 'tiktokHashtags', 'shopeeCaption', 'shopeeHashtags'],
              },
            },
            required: ['analysis', 'hook3Sec', 'scenes', 'postCopy', 'captions'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text || '{}').trim());
    if (urlContextSummary && parsed.analysis && !parsed.analysis.sourceLinkSummary) {
      parsed.analysis.sourceLinkSummary = urlContextSummary;
    }
    res.json({ ok: true, data: parsed });
  } catch (error) {
    const message = formatGeminiError(error, 'เกิดข้อผิดพลาดในการวิเคราะห์สินค้า');
    res.status(500).json({ ok: false, error: message });
  }
});

app.post('/api/regenerate-presenter', async (req, res) => {
  try {
    const { gender, age, skinTraits, poseStyle, extraNotes, analysisSummary, productName } = req.body;
    const ai = getGeminiClient();

    const prompt = `ช่วยสร้าง Prompt ภาษาไทยและภาษาอังกฤษสำหรับใช้ในแอป Gemini เพื่อเปลี่ยนรูปนายแบบ/นางแบบคู่สินค้าแทนรูปนายแบบ/นางแบบของทางร้าน
ข้อมูลพรีเซนเตอร์ที่ต้องการ:
- เพศ: ${gender === 'female' ? 'หญิง' : gender === 'male' ? 'ชาย' : 'หญิงและชายคู่กัน'}
- อายุ: ${age || 20} ปี
- ผิวและใบหน้า: ${(skinTraits || []).join(', ') || 'หน้าขาวใสฉ่ำโกลว์ เห็นใบหน้าชัดเจน ผิวพรรณดี ขาว สมจริงดุจคนจริง'}
- ท่าทาง/ฉาก: ${poseStyle || 'ถือสินค้าข้างใบหน้า สไตล์ UGC มินิมอล'}
- สินค้าที่ถือ: ${productName || 'สกินแคร์'} (${analysisSummary || 'ตามภาพสินค้าต้นฉบับ'})
- ข้อความเพิ่มเติมจากผู้ใช้: ${extraNotes || 'ไม่มี'}

กติกาสำคัญ:
- เน้นภาพถ่ายสมจริงดุจคนจริง (Photorealistic 85mm portrait) ไม่ดูเป็นการ์ตูนหรือพลาสติก
- ต้องระบุคำสั่งห้ามเปลี่ยนรูปทรง ฉลาก โลโก้ สี ขนาด เนื้อสัมผัส และตัวอักษรของสินค้าเด็ดขาด
ตอบกลับเป็นข้อความ Prompt ที่พร้อมคัดลอกใช้งานได้ทันที`;

    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
      })
    );

    res.json({ ok: true, promptText: (response.text || '').trim() });
  } catch (error) {
    const message = formatGeminiError(error, 'ไม่สามารถสร้าง Prompt พรีเซนเตอร์ได้');
    res.status(500).json({ ok: false, error: message });
  }
});

app.post('/api/verify-video', async (req, res) => {
  try {
    const {
      videoFrames = [],
      referenceImages = [],
      videoWidth = 0,
      videoHeight = 0,
      videoDurationSec = 0,
      storeInfo = {},
    } = req.body as {
      videoFrames: string[];
      referenceImages: Array<{ dataUrl: string }>;
      videoWidth: number;
      videoHeight: number;
      videoDurationSec: number;
      storeInfo: Record<string, string>;
    };

    const ai = getGeminiClient();
    const parts: Array<{ inlineData: { mimeType: string; data: string } }> = [];

    for (const ref of referenceImages.slice(0, 4)) {
      const p = await resolveImagePart(ref.dataUrl);
      if (p) parts.push(p);
    }
    for (const frame of videoFrames.slice(0, 6)) {
      const p = await resolveImagePart(frame);
      if (p) parts.push(p);
    }

    const prompt = `คุณคือผู้ตรวจสอบความตรงปกของสินค้าในคลิปวิดีโอโฆษณาสกินแคร์และความงาม (Product Fidelity QA)
ภาพชุดแรกที่แนบมาคือ "ภาพสินค้าต้นฉบับจากร้าน" และภาพชุดถัดมาคือ "เฟรมตัวอย่างจากคลิปวิดีโอที่สร้างเสร็จแล้ว"
ข้อมูลสินค้าจริง: ${storeInfo.productName || 'สกินแคร์'} (${storeInfo.sizeVolume || ''})
ข้อมูลความละเอียดวิดีโอ: ${videoWidth}x${videoHeight} ความยาว ${videoDurationSec} วินาที

โปรดเปรียบเทียบสินค้าในเฟรมวิดีโอกับภาพสินค้าต้นฉบับอย่างละเอียดทั้ง 6 มิติ:
1. shape (รูปทรงบรรจุภัณฑ์)
2. color (สีของขวด/กระปุก/ฝา/เนื้อ)
3. size (ขนาดและสัดส่วนเมื่อเทียบกับมือ/ใบหน้า)
4. label (ตำแหน่งและรูปแบบฉลาก)
5. logo (ความถูกต้องของโลโก้)
6. text (ความคมชัดและถูกต้องของตัวอักษรบนฉลาก)

หมายเหตุสำคัญ:
- หากในคลิปไม่เห็นตัวสินค้าชัดเจน หรือรูปทรง/สี/ฉลาก/ตัวอักษรเพี้ยน ให้ระบุว่าไม่ผ่าน (passed: false) พร้อมบอกวิธีแก้ไขชัดเจน
- ห้ามยืนยันว่า "ตรงปก 100%" แต่ให้สรุปเป็นผลการตรวจ QA ว่า "ผ่านเกณฑ์" หรือ "ไม่ผ่านเกณฑ์ (ควรแก้ไข)"`;

    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model: MODEL_ID,
        contents: { parts: [...parts, { text: prompt }] },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dimensions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: { type: Type.STRING },
                    label: { type: Type.STRING },
                    passed: { type: Type.BOOLEAN },
                    detail: { type: Type.STRING },
                  },
                  required: ['key', 'label', 'passed', 'detail'],
                },
              },
              summaryFeedback: { type: Type.STRING },
              fixSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              fixPromptSuggestion: { type: Type.STRING },
            },
            required: ['dimensions', 'summaryFeedback', 'fixSuggestions', 'fixPromptSuggestion'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json({ ok: true, data: parsed });
  } catch (error) {
    const message = formatGeminiError(error, 'ไม่สามารถตรวจสอบวิดีโอด้วย AI ได้');
    res.status(500).json({ ok: false, error: message });
  }
});

app.all('/api/*', (_req, res) => {
  res.status(404).json({ ok: false, error: 'ไม่พบ API ปลายทางที่เรียกใช้งาน' });
});

app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (!req.path.startsWith('/api/')) {
      return next(err);
    }
    const status =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      status === 413
        ? 'ขนาดไฟล์รูปภาพหรือวิดีโอรวมกันใหญ่เกินขีดจำกัด (30MB) กรุณาลดจำนวนรูปหรือเลือกไฟล์ขนาดเล็กลง'
        : formatGeminiError(err, 'เกิดข้อผิดพลาดบนเซิร์ฟเวอร์');
    res.status(status).json({ ok: false, error: message });
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AuraFrame Beauty Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
