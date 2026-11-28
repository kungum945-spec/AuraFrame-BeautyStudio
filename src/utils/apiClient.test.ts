import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiResponseError, parseApiTextResponse } from './apiClient';

test('parseApiTextResponse returns parsed JSON on 200 ok', () => {
  const res = parseApiTextResponse('{"ok":true,"data":{"a":1}}', 200, true, 'fallback');
  assert.equal(res.ok, true);
  assert.deepEqual(res.data, { a: 1 });
});

test('parseApiTextResponse surfaces JSON error message when server returns 500 JSON', () => {
  assert.throws(
    () => parseApiTextResponse('{"ok":false,"error":"โควตาเต็มชั่วคราว"}', 500, false, 'fallback'),
    (err: unknown) => {
      assert.ok(err instanceof ApiResponseError);
      assert.equal(err.message, 'โควตาเต็มชั่วคราว');
      assert.equal(err.isBackendUnavailable, false);
      return true;
    }
  );
});

test('parseApiTextResponse handles "The page could not be found" plain text without JSON SyntaxError', () => {
  assert.throws(
    () => parseApiTextResponse('The page could not be found', 404, false, 'fallback'),
    (err: unknown) => {
      assert.ok(err instanceof ApiResponseError);
      assert.equal(err.isBackendUnavailable, true);
      assert.match(err.message, /ไม่พบเซิร์ฟเวอร์หลังบ้าน/);
      assert.doesNotMatch(err.message, /Unexpected token/i);
      return true;
    }
  );
});

test('parseApiTextResponse handles 413 Payload Too Large gracefully', () => {
  assert.throws(
    () => parseApiTextResponse('Request Entity Too Large', 413, false, 'fallback'),
    (err: unknown) => {
      assert.ok(err instanceof ApiResponseError);
      assert.equal(err.status, 413);
      assert.match(err.message, /ใหญ่เกินไป/);
      return true;
    }
  );
});

test('parseApiTextResponse handles HTML 502 gateway page gracefully', () => {
  assert.throws(
    () => parseApiTextResponse('<!DOCTYPE html><html><body>502 Bad Gateway</body></html>', 502, false, 'fallback'),
    (err: unknown) => {
      assert.ok(err instanceof ApiResponseError);
      assert.equal(err.status, 502);
      assert.match(err.message, /HTTP 502/);
      return true;
    }
  );
});
