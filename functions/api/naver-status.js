/* /api/naver-status — 네이버 API 키 연동 상태(키 존재 여부만, 값은 절대 노출하지 않음)
   - 월간 검색량: 네이버 검색광고 API(keywordstool) — NAVER_AD_API_KEY·NAVER_AD_SECRET_KEY·NAVER_AD_CUSTOMER_ID
   - 쇼핑 순위: 네이버 쇼핑검색 API가 2026-07-31 종료되어 제공하지 않음
   - 블로그 순위: 네이버 개발자센터 검색 API 신규 발급 중단으로 보류 */
import { json } from '../_lib/util.js';

const SECRET_NAMES = [
  { key: 'NAVER_AD_API_KEY', group: 'ad', label: '네이버 검색광고 API 키(액세스 라이선스)' },
  { key: 'NAVER_AD_SECRET_KEY', group: 'ad', label: '네이버 검색광고 시크릿 키' },
  { key: 'NAVER_AD_CUSTOMER_ID', group: 'ad', label: '네이버 검색광고 고객 ID' }
];

export async function onRequestGet(context) {
  const env = context.env || {};
  let ad = true;
  const missing = [];
  SECRET_NAMES.forEach(function (s) {
    const has = !!(env[s.key] && String(env[s.key]).trim());
    if (!has) { ad = false; missing.push(s.key); }
  });

  const notice = ad
    ? '네이버 검색광고 API가 연동되어 월간 검색량(PC·모바일)·경쟁정도·연관 키워드가 활성화됩니다.'
    : '월간 검색량은 네이버 검색광고 API 키 연동 시 활성화됩니다. 지금은 실시간 자동완성 연관 키워드와 급상승 검색어를 그대로 보여 드려요.';

  return json({
    ok: true,
    configured: { ad },
    features: {
      monthlySearchVolume: ad   // /api/naver-rank
    },
    missing,
    endpoints: {
      rank: '/api/naver-rank?q=키워드'
    },
    notice,
    notes: {
      shoppingRank: '네이버 쇼핑검색 API가 2026-07-31 종료되어 쇼핑 순위 조회는 제공하지 않습니다.',
      blogRank: '블로그 순위 조회는 준비 중입니다.'
    },
    secrets: {
      ad: ['NAVER_AD_API_KEY', 'NAVER_AD_SECRET_KEY', 'NAVER_AD_CUSTOMER_ID']
    },
    checkedAt: new Date().toISOString()
  }, { headers: { 'cache-control': 'no-store' } });
}
