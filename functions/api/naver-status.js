/* /api/naver-status — 네이버 API 키 연동 상태(키 존재 여부만, 값은 절대 노출하지 않음) */
import { json } from '../_lib/util.js';

const SECRET_NAMES = [
  { key: 'NAVER_AD_API_KEY', group: 'ad', label: '네이버 검색광고 API 키(액세스 라이선스)' },
  { key: 'NAVER_AD_SECRET_KEY', group: 'ad', label: '네이버 검색광고 시크릿 키' },
  { key: 'NAVER_AD_CUSTOMER_ID', group: 'ad', label: '네이버 검색광고 고객 ID' },
  { key: 'NAVER_CLIENT_ID', group: 'openapi', label: '네이버 오픈 API 클라이언트 ID' },
  { key: 'NAVER_CLIENT_SECRET', group: 'openapi', label: '네이버 오픈 API 클라이언트 시크릿' }
];

export async function onRequestGet(context) {
  const env = context.env || {};
  const present = {};
  const missing = [];
  SECRET_NAMES.forEach(function (s) {
    const has = !!(env[s.key] && String(env[s.key]).trim());
    present[s.group] = present[s.group] || true;
    if (!has) { present[s.group] = false; missing.push(s.key); }
  });
  const ad = !!present.ad;
  const openapi = !!present.openapi;
  const notice = ad && openapi
    ? '네이버 API 키가 연동되어 월간 검색량·쇼핑/블로그 순위가 활성화됩니다.'
    : '월간 검색량·쇼핑/블로그 순위는 네이버 API 키 연동 시 활성화됩니다. 지금은 위 실시간 자동완성 연관키워드와 구글 트렌드를 그대로 보여 드려요.';

  return json({
    ok: true,
    configured: { ad, openapi },
    features: {
      monthlySearchVolume: ad,   // /api/naver-rank
      shoppingRank: openapi,     // /api/naver-search
      blogRank: openapi          // /api/naver-search
    },
    missing,
    endpoints: {
      rank: '/api/naver-rank?q=키워드',
      search: '/api/naver-search?q=키워드'
    },
    notice,
    secrets: {
      ad: ['NAVER_AD_API_KEY', 'NAVER_AD_SECRET_KEY', 'NAVER_AD_CUSTOMER_ID'],
      openapi: ['NAVER_CLIENT_ID', 'NAVER_CLIENT_SECRET']
    },
    checkedAt: new Date().toISOString()
  }, { headers: { 'cache-control': 'no-store' } });
}
