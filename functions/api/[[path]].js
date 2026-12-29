/* 알 수 없는 /api/* 경로 → JSON 404 (제거된 /api/naver-search 포함) */
import { json } from '../_lib/util.js';

export async function onRequest() {
  return json({
    ok: false,
    error: 'NOT_FOUND',
    notice: '없는 API 경로입니다. 사용 가능한 API: /api/trends · /api/autocomplete · /api/naver-rank · /api/naver-status'
  }, { status: 404 });
}
