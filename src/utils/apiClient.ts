export class ApiResponseError extends Error {
  status: number;
  isBackendUnavailable: boolean;

  constructor(message: string, status: number, isBackendUnavailable = false) {
    super(message);
    this.name = 'ApiResponseError';
    this.status = status;
    this.isBackendUnavailable = isBackendUnavailable;
  }
}

export interface ParsedApiPayload<T = Record<string, unknown>> {
  ok?: boolean;
  error?: string;
  data?: T;
  promptText?: string;
}

export function parseApiTextResponse<T = Record<string, unknown>>(
  rawText: string,
  status: number,
  ok: boolean,
  fallbackMessage: string
): ParsedApiPayload<T> {
  const trimmed = (rawText || '').trim();
  let parsed: ParsedApiPayload<T> | null = null;

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      parsed = JSON.parse(trimmed) as ParsedApiPayload<T>;
    } catch {
      parsed = null;
    }
  }

  if (parsed) {
    if (!ok || parsed.ok === false) {
      throw new ApiResponseError(parsed.error || fallbackMessage, status, status === 404);
    }
    return parsed;
  }

  const lower = trimmed.toLowerCase();
  if (
    status === 404 ||
    lower.includes('the page could not be found') ||
    lower.includes('cannot post /api') ||
    lower.includes('not found')
  ) {
    throw new ApiResponseError(
      'ไม่พบเซิร์ฟเวอร์หลังบ้าน (/api) หรือเปิดใช้งานผิดหน้า — กรุณาเปิดผ่านหน้า Preview หลักใน AI Studio (หรือกดอัปเดตลิงก์แชร์ใหม่) แล้วลองอีกครั้ง',
      status || 404,
      true
    );
  }

  if (status === 413 || lower.includes('too large') || lower.includes('entity too large')) {
    throw new ApiResponseError(
      'ขนาดไฟล์รูปภาพหรือวิดีโอรวมกันใหญ่เกินไป กรุณาลดจำนวนรูปหรือเลือกไฟล์ที่เล็กลงแล้วลองใหม่',
      413,
      false
    );
  }

  if (status >= 500 || lower.startsWith('<!doctype') || lower.startsWith('<html')) {
    throw new ApiResponseError(
      `เซิร์ฟเวอร์กำลังรีสตาร์ทหรือตอบกลับไม่สมบูรณ์ (HTTP ${status || 500}) กรุณารอสักครู่แล้วกดลองใหม่`,
      status || 500,
      false
    );
  }

  throw new ApiResponseError(fallbackMessage, status || 500, false);
}

export async function postJsonApi<T = Record<string, unknown>>(
  url: string,
  body: unknown,
  fallbackMessage: string
): Promise<ParsedApiPayload<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiResponseError(
      'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ตหรือรีเฟรชหน้าเว็บ',
      0,
      true
    );
  }

  const rawText = await response.text();
  return parseApiTextResponse<T>(rawText, response.status, response.ok, fallbackMessage);
}
