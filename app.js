/* =============================================================================
   우리집 가계부 — app.js
   부부가 함께 쓰는 가계부. 구글시트(Apps Script 웹앱)와 동기화하거나,
   연결 전에는 이 기기(localStorage)에만 저장한다.
   ============================================================================= */
'use strict';

/* ---------------------------------- 상수 ---------------------------------- */
const VERSION = '1.2.2';
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const TABS = { home: '홈', ledger: '가계부', fixed: '월급·고정지출', accounts: '계좌·카드', stats: '통계' };
const OWNERS = ['아내', '남편', '공동'];

const CATS = [
  { n: '식비', i: '🥗', bg: '#FBEEE4', fg: '#A2623C', subs: ['외식/배달', '시장/마트', '카페/커피', '간식', '편의점'] },
  { n: '주거비', i: '🏠', bg: '#E7F1E7', fg: '#4A7856', subs: ['관리비', '월세', '대출이자', '도시가스', '전기/수도', '인터넷/통신'] },
  { n: '생활용품비', i: '🧻', bg: '#EEF3E3', fg: '#6B7B3F', subs: ['기타 생활용품', '주방/욕실', '세탁/청소', '반려동물'] },
  { n: '문화생활비', i: '🎬', bg: '#EFEAF7', fg: '#6A5B95', subs: ['구독/멤버십', '영화/공연', '도서', '취미'] },
  { n: '의료비', i: '🩺', bg: '#E6EFF7', fg: '#4A6E92', subs: ['병원/약국', '건강검진', '영양제'] },
  { n: '교통/주유', i: '🚗', bg: '#EAF0EC', fg: '#42705F', subs: ['주유/충전', '대중교통', '택시', '주차'] },
  { n: '공동/차량비', i: '🚙', bg: '#E4F0EA', fg: '#3F7361', subs: ['자동차보험', '자동차세', '정비/세차', '기타 공동'] },
  { n: '교육/육아', i: '🧸', bg: '#FCF1E7', fg: '#A2673F', subs: ['어린이집', '학원/문화센터', '교재/도서', '기저귀/분유', '육아용품', '장난감'] },
  { n: '경조사/선물', i: '🎁', bg: '#FBEAEA', fg: '#A65A5A', subs: ['경조사', '선물', '회비'] },
  { n: '기타', i: '📦', bg: '#F1EFE9', fg: '#6C675B', subs: ['기타', '수수료', '이자'] }
];
const CATMAP = Object.fromEntries(CATS.map((c) => [c.n, c]));
const FLOW_COLORS = ['#8FBF9F', '#C7D9B6', '#E3C9A3', '#B9A6C9', '#9FBFC6', '#E2B4A6', '#BFC9A9', '#D9CBB4', '#A8B7C9', '#D6CFC0'];
const OWNER_COLOR = { 아내: '#E8A9B6', 남편: '#A8C4E4', 공동: '#8FBF9F' };

const DEF_SETTINGS = {
  wife_name: '언이',
  husband_name: '호야',
  monthly_budget: '0',
  wife_share: '0',
  husband_share: '0',
  wife_salary: '0',
  husband_salary: '0'
};

/* ---------------------------------- 도구 ---------------------------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.prototype.slice.call(r.querySelectorAll(s));
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const n = Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, ''));
  return isFinite(n) ? n : 0;
};
const won = (n) => Math.round(num(n)).toLocaleString('ko-KR');
const sum = (arr, f) =>
  arr.reduce((a, x) => a + (f ? f(x) : typeof x === 'number' ? x : num(x && x.amount)), 0);
const uid = (p = 'tx') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const NOW = new Date();
const todayStr = `${NOW.getFullYear()}-${pad(NOW.getMonth() + 1)}-${pad(NOW.getDate())}`;
const todayYM = todayStr.slice(0, 7);

function moneyBig(n) {
  const v = Math.round(Math.abs(num(n)));
  if (v < 10000) return `<span class="n">${won(v)}</span><span class="u">원</span>`;
  const m = Math.floor(v / 10000);
  const r = v % 10000;
  if (!r) return `<span class="n">${won(m)}</span><span class="u">만원</span>`;
  return `<span class="n">${won(m)}</span><span class="u">만</span><span class="n">${won(r)}</span><span class="u">원</span>`;
}
function manLabel(n) {
  const v = Math.round(Math.abs(num(n)));
  if (!v) return '0원';
  if (v < 10000) return won(v) + '원';
  const m = Math.floor(v / 10000);
  const r = v % 10000;
  return r ? `${won(m)}만 ${won(r)}원` : `${won(m)}만원`;
}
function manShort(n) {
  const v = Math.round(num(n));
  if (!v) return '';
  if (v >= 10000) {
    const m = v / 10000;
    return (Math.round(m * 10) / 10).toLocaleString('ko-KR') + '만';
  }
  return won(v);
}
function pct(a, b) {
  if (!b) return 0;
  return (a / b) * 100;
}

/* 날짜 */
function shiftMonth(ym, d) {
  let [y, m] = ym.split('-').map(Number);
  m += d;
  while (m < 1) {
    m += 12;
    y -= 1;
  }
  while (m > 12) {
    m -= 12;
    y += 1;
  }
  return `${y}-${pad(m)}`;
}
function monthInfo(ym) {
  const [y, m] = ym.split('-').map(Number);
  const dim = new Date(y, m, 0).getDate();
  const isCur = ym === todayYM;
  const isPast = ym < todayYM;
  const day = isCur ? NOW.getDate() : dim;
  return { y, m, dim, isCur, isPast, day };
}
function ymLabel(ym) {
  const { y, m } = monthInfo(ym);
  return `${y}년 ${m}월`;
}
function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(s);
  return isNaN(d) ? null : d;
}
function dateLabel(s) {
  const d = parseDate(s);
  if (!d) return String(s || '');
  return `${d.getMonth() + 1}/${d.getDate()} (${WEEK[d.getDay()]})`;
}
function dayHeadLabel(s) {
  const d = parseDate(s);
  if (!d) return String(s || '');
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`;
}

/* ---------------------------------- 저장소 ---------------------------------- */
const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
  raw(k, d) {
    try {
      return localStorage.getItem(k) || d;
    } catch (e) {
      return d;
    }
  },
  setRaw(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  }
};

const emptyData = () => ({ txs: [], fixed: [], settings: Object.assign({}, DEF_SETTINGS), accounts: [] });

const S = {
  month: todayYM,
  tab: 'home',
  data: emptyData(),
  api: '',
  status: 'local', // local | online | offline | syncing
  lastSync: null,
  pending: [],
  type: 'expense',
  q: '',
  search: false,
  sel: -1,
  rows: [],
  flow: 'cat',
  statView: 'cat',
  statOwner: 'all',
  statYear: NOW.getFullYear(),
  entry: null,
  demo: false,
  busy: false,
  refocus: null,
  confirmFn: null,
  qaManual: false,
  payAddOpen: false,
  voice: { rec: null, on: false, target: '' },
  receipt: { busy: false, progress: 0, stage: '', text: '', thumb: '', summary: '', error: '', open: false, parsed: null }
};

/* ---------------------------------- 정규화 ---------------------------------- */
function normTx(t) {
  const date = (String(t.date || '').match(/^\d{4}-\d{2}-\d{2}/) ? String(t.date).slice(0, 10) : todayStr);
  return {
    id: t.id || uid(),
    date,
    type: t.type === 'income' ? 'income' : 'expense',
    merchant: String(t.merchant || t.name || '').trim(),
    amount: Math.abs(num(t.amount)),
    category: String(t.category || '기타'),
    subcategory: String(t.subcategory || (CATMAP[t.category] ? CATMAP[t.category].subs[0] : '기타')),
    payment: String(t.payment || ''),
    owner: OWNERS.includes(t.owner) ? t.owner : '공동',
    memo: String(t.memo || ''),
    created_at: t.created_at || new Date().toISOString()
  };
}
function normFixed(f) {
  return {
    id: f.id || uid('fx'),
    name: String(f.name || '').trim() || '고정지출',
    amount: Math.abs(num(f.amount)),
    day: clamp(num(f.day) || 1, 1, 31),
    payment: String(f.payment || ''),
    category: String(f.category || '기타'),
    subcategory: String(f.subcategory || ''),
    owner: OWNERS.includes(f.owner) ? f.owner : '공동',
    active: f.active === false || f.active === 'FALSE' || f.active === 'false' || f.active === 0 ? false : true,
    last_recorded_ym: String(f.last_recorded_ym || '')
  };
}
function normAccount(a) {
  return {
    id: a.id || uid('ac'),
    name: String(a.name || '').trim() || '계좌',
    type: ['카드', '계좌', '페이'].includes(a.type) ? a.type : '카드',
    owner: OWNERS.includes(a.owner) ? a.owner : '공동',
    target_amount: Math.abs(num(a.target_amount)),
    note: String(a.note || '')
  };
}
function normAll(d) {
  const out = {
    txs: (d.txs || []).map(normTx),
    fixed: (d.fixed || []).map(normFixed),
    settings: Object.assign({}, DEF_SETTINGS, d.settings || {}),
    accounts: (d.accounts || []).map(normAccount)
  };
  return out;
}

/* ---------------------------------- 상태 접근 ---------------------------------- */
const st = (k, d = '') => {
  const v = S.data.settings[k];
  return v === undefined || v === null || v === '' ? d : v;
};
const wifeName = () => String(st('wife_name', '언이'));
const husName = () => String(st('husband_name', '호야'));
const myName = (o) => (o === '아내' ? wifeName() : o === '남편' ? husName() : '공동');
const ownerBadge = (o) => (o === '아내' ? '아' : o === '남편' ? '남' : '공');
const ownerClass = (o) => (o === '아내' ? 'w' : o === '남편' ? 'h' : 'j');
const budgetTotal = () => num(st('monthly_budget')) || num(st('wife_share')) + num(st('husband_share'));
const catOf = (n) => CATMAP[n] || { n: n || '기타', i: '📦', bg: '#F1EFE9', fg: '#6C675B', subs: [] };

function txsOf(ym, type) {
  return S.data.txs.filter((t) => (t.date || '').slice(0, 7) === ym && (!type || t.type === type));
}
function spentOf(ym) {
  return sum(txsOf(ym, 'expense'));
}
function activeFixed() {
  return S.data.fixed.filter((f) => f.active);
}
function pendingFixed(ym) {
  return activeFixed().filter((f) => f.last_recorded_ym !== ym);
}
function fixedRecordedSum(ym) {
  return sum(
    txsOf(ym, 'expense').filter((t) => String(t.memo || '').indexOf('고정지출') === 0 && t.date <= todayStr)
  );
}
/* 결제수단 기본값 — 계좌·카드를 아직 등록하지 않아도 카드·페이가 항상 선택지에 보이게 */
const DEFAULT_PAYMENTS = [
  '신용카드',
  '체크카드',
  '삼성카드',
  '현대카드',
  '하나카드',
  '카카오페이',
  '네이버페이',
  '현금',
  '계좌이체'
];
function paymentsList() {
  const base = S.data.accounts.map((a) => a.name).filter(Boolean);
  const extra = (st('payments', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
  return Array.from(new Set([...base, ...extra, ...DEFAULT_PAYMENTS])).filter(Boolean);
}
function paymentIcon(p) {
  const name = String(p == null ? '' : p);
  const acc = S.data.accounts.find((a) => a.name === name);
  if (/페이|pay/i.test(name)) return '📱';
  if (/현금|현찰/.test(name)) return '💵';
  if (/계좌|이체|통장|은행|뱅크/.test(name)) return '🏦';
  if (/카드/.test(name)) return '💳';
  if (acc) return acc.type === '카드' ? '💳' : acc.type === '페이' ? '📱' : '🏦';
  return '💳';
}
function cardUsage(name, ym) {
  return sum(txsOf(ym, 'expense').filter((t) => t.payment === name));
}

/* =============================================================================
   자동 분류 — 내용(거래처)만 치면 대분류·세부 분류를 골라 준다.
   1순위: 이 가계부에 이미 있는 같은 내용의 최근 거래
   2순위: 한국 생활·육아 키워드 사전
   ============================================================================= */
const CAT_RULES = [
  {
    c: '식비',
    s: '외식/배달',
    k: ['배달의민족', '배달', '배민', '요기요', '쿠팡이츠', '식당', '음식점', '치킨', '피자', '햄버거', '맥도날드', '버거킹', '맘스터치', '롯데리아', '서브웨이', '이삭토스트', '떡볶이', '김밥', '국밥', '칼국수', '돈까스', '파스타', '초밥', '삼겹살', '고기', '갈비', '족발', '보쌈', '순대', '냉면', '국수', '짜장면', '짬뽕', '탕수육', '뷔페', '분식', '라면', '스테이크', '샐러드', '도시락', '본죽', '한솥']
  },
  {
    c: '식비',
    s: '시장/마트',
    k: ['이마트', '홈플러스', '롯데마트', '트레이더스', '코스트코', '하나로마트', '식자재', '마켓컬리', '컬리', '오아시스', '시장', '정육점', '반찬', '과일', '야채', '채소', '계란', '우유', '노브랜드', '메가마트', '농협', '장보기']
  },
  {
    c: '식비',
    s: '카페/커피',
    k: ['스타벅스', '스벅', '투썸플레이스', '투썸', '메가커피', '메가엠지씨', '컴포즈커피', '컴포즈', '빽다방', '이디야', '폴바셋', '할리스', '커피빈', '탐앤탐스', '엔제리너스', '카페', '커피', '베이커리', '빵집', '파리바게뜨', '뚜레쥬르']
  },
  {
    c: '식비',
    s: '간식',
    k: ['베스킨라빈스', '베라', '던킨', '과자', '아이스크림', '케이크', '디저트', '탕후루', '초콜릿', '젤리', '마카롱', '도넛', '붕어빵', '호떡', '와플']
  },
  { c: '식비', s: '편의점', k: ['GS25', 'CU', '세븐일레븐', '이마트24', '미니스톱', '편의점'] },

  { c: '주거비', s: '관리비', k: ['관리비', '아파트관리', '관리사무소', '장기수선'] },
  { c: '주거비', s: '월세', k: ['월세', '전세', '임대료', '임대'] },
  { c: '주거비', s: '대출이자', k: ['주담대', '대출이자', '대출', '이자', '원리금'] },
  { c: '주거비', s: '도시가스', k: ['도시가스', '가스비', '가스요금', '대성에너지'] },
  { c: '주거비', s: '전기/수도', k: ['전기요금', '전기', '한전', '한국전력', '수도요금', '수도', '상수도', '하수도'] },
  {
    c: '주거비',
    s: '인터넷/통신',
    k: ['SK텔레콤', 'SKT', 'LG유플러스', '유플러스', 'KT', '케이티', '알뜰폰', '통신비', '인터넷', '휴대폰', '요금제', '티월드', 'U+']
  },

  {
    c: '생활용품비',
    s: '기타 생활용품',
    k: ['다이소', '올리브영', '쿠팡', '생필품', '휴지', '물티슈', '건전지', '키친타월', '행주', '랩', '호일', '마스크', '살림', '정리함']
  },
  {
    c: '생활용품비',
    s: '주방/욕실',
    k: ['샴푸', '린스', '바디워시', '치약', '칫솔', '주방세제', '수세미', '비누', '핸드워시', '로션', '화장품', '클렌징', '면도', '샤워']
  },
  {
    c: '생활용품비',
    s: '세탁/청소',
    k: ['세탁세제', '섬유유연제', '세탁소', '크린토피아', '쓰레기봉투', '종량제', '청소기', '청소용품', '세제', '얼룩']
  },
  { c: '생활용품비', s: '반려동물', k: ['사료', '강아지', '고양이', '애견', '반려동물', '배변패드', '캣타워'] },

  {
    c: '문화생활비',
    s: '구독/멤버십',
    k: ['넷플릭스', '유튜브프리미엄', '유튜브', '쿠팡와우', '로켓와우', '네이버플러스', '멜론', '지니뮤직', '스포티파이', '디즈니', '웨이브', '티빙', '왓챠', '캡컷', '캔바', '아이클라우드', '클라우드', '애플뮤직', '애플', 'apple', '구글원', '어도비', '정기결제', '구독', '멤버십']
  },
  {
    c: '문화생활비',
    s: '영화/공연',
    k: ['CGV', '씨지브이', '롯데시네마', '메가박스', '영화관', '영화', '공연', '전시', '연극', '뮤지컬', '콘서트']
  },
  {
    c: '문화생활비',
    s: '도서',
    k: ['교보문고', '예스24', '알라딘', '영풍문고', '서점', '도서', '북스', '밀리의서재', '리디', '전자책', '책']
  },
  { c: '문화생활비', s: '취미', k: ['취미', '키트', '만들기', '공방', '원데이클래스', '클래스'] },

  {
    c: '의료비',
    s: '병원/약국',
    k: ['병원', '의원', '내과', '소아과', '이비인후과', '치과', '안과', '피부과', '정형외과', '산부인과', '한의원', '약국', '처방', '진료', '진찰', '응급실', '신경외과', '비뇨기과', '재활의학과', '정신건강의학과']
  },
  { c: '의료비', s: '건강검진', k: ['건강검진', '종합검진', '국가검진', '검진'] },
  { c: '의료비', s: '영양제', k: ['유산균', '비타민', '영양제', '오메가3', '철분', '루테인', '칼슘', '콜라겐', '홍삼', '프로바이오틱스'] },

  {
    c: '교통/주유',
    s: '주유/충전',
    k: ['주유소', '주유', 'SK에너지', 'GS칼텍스', '에쓰오일', 'S-OIL', '현대오일뱅크', '오일뱅크', '충전소', '하이패스', '톨게이트', '고속도로', '휘발유', '경유', '기름', 'LPG', '전기충전']
  },
  { c: '교통/주유', s: '대중교통', k: ['지하철', '버스', 'KTX', 'SRT', '기차', '코레일', '티머니', '교통카드', '시내버스', '광역버스'] },
  { c: '교통/주유', s: '택시', k: ['택시', '카카오T', '카카오택시', '우버', '타다'] },
  { c: '교통/주유', s: '주차', k: ['주차장', '주차비', '주차', '카카오모빌리티', '파킹'] },

  { c: '공동/차량비', s: '자동차보험', k: ['자동차보험', '다이렉트보험', '자보', '차보험'] },
  { c: '공동/차량비', s: '자동차세', k: ['자동차세', '차량세'] },
  { c: '공동/차량비', s: '정비/세차', k: ['세차', '정비소', '타이어', '엔진오일', '카센터', '블루핸즈', '오토큐', '정비', '부품'] },

  {
    c: '교육/육아',
    s: '어린이집',
    k: ['어린이집', '유치원', '키즈스쿨', '원비', '방과후', '보육료', '학부모']
  },
  {
    c: '교육/육아',
    s: '학원/문화센터',
    k: ['문화센터', '문센', '키리키', '트니트니', '발레', '학원', '태권도', '미술', '피아노', '영어', '수학', '코딩', '논술', '수영', '축구교실', '오르프', '유아체육', '음악']
  },
  {
    c: '교육/육아',
    s: '교재/도서',
    k: ['잉글리시에그', '세이펜', '전집', '워크북', '그림책', '동화책', '학습지', '교재', '문제집', '독서', '한글']
  },
  {
    c: '교육/육아',
    s: '기저귀/분유',
    k: ['기저귀', '하기스', '팸퍼스', '분유', '이유식', '젖병', '쪽쪽이', '빨대컵', '기저귀가방', '아기옷', '배변훈련']
  },
  {
    c: '교육/육아',
    s: '육아용품',
    k: ['아비노', '베이비', '유아용품', '육아용품', '아기용품', '베이비로션', '아기로션', '유아로션', '유아세제', '아기세제', '아기물티슈']
  },
  {
    c: '교육/육아',
    s: '장난감',
    k: ['장난감', '레고', '키즈카페', '토이저러스', '놀이터', '인형', '보드게임', '블록', '피규어', '뽀로로']
  },

  { c: '경조사/선물', s: '경조사', k: ['축의금', '부의금', '조의금', '장례', '결혼식', '결혼', '돌잔치', '환갑', '칠순', '조문', '축하금'] },
  { c: '경조사/선물', s: '선물', k: ['선물', '꽃집', '꽃다발', '꽃', '케익', '생일', '기프티콘', '상품권', '답례품'] },
  { c: '경조사/선물', s: '회비', k: ['회비', '동창회', '동호회', '모임비', '친목회'] },

  { c: '기타', s: '기타', k: ['기타'] },
  { c: '기타', s: '수수료', k: ['수수료', '이체수수료', '출금수수료', 'ATM'] },
  { c: '기타', s: '이자', k: [] }
];

/* 검색용으로 글자를 다듬는다: 소문자 · 공백/기호 제거 */
const normKey = (s) =>
  String(s == null ? '' : s)
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, '')
    .replace(/[.,·:;!?()[\]{}<>~_\-\\/|"“”‘’'+]/g, '');
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* 키워드 사전에서 가장 길게(=가장 구체적으로) 걸린 규칙을 고른다 */
function matchKeyword(text) {
  const norm = normKey(text);
  const lower = String(text == null ? '' : text).toLowerCase();
  if (!norm) return null;
  let best = null;
  CAT_RULES.forEach((r) => {
    (r.k || []).forEach((kw) => {
      const k = normKey(kw);
      if (!k) return;
      let score = 0;
      if (k.length === 1) {
        // 한 글자 키워드(책·꽃 등)는 띄어 쓴 낱말일 때만
        if (new RegExp('(^|[\\s,·])' + escapeRe(k) + '(?=$|[\\s,·!?.])').test(lower)) score = 2;
      } else if (/^[a-z0-9]+$/.test(k)) {
        // 영문·숫자 키워드(CU·KT·GS25)는 단어 경계에서만
        if (new RegExp('(^|[^a-z0-9])' + escapeRe(k) + '(?=$|[^a-z0-9])').test(lower)) score = k.length + 1;
      } else if (norm.indexOf(k) >= 0) {
        score = k.length;
      }
      if (!score) return;
      if (norm === k) score += 4;
      if (!best || score > best.score) best = { score, category: r.c, subcategory: r.s, keyword: kw };
    });
  });
  return best;
}

/**
 * 내용 → { category, subcategory, source: 'history' | 'keyword', matched/keyword }
 * 지출이 아니면(null) 분류를 바꾸지 않는다.
 */
function guessCategory(merchantText, stateTransactions) {
  const raw = String(merchantText == null ? '' : merchantText).trim();
  const key = normKey(raw);
  if (!key) return null;
  const list = (stateTransactions || S.data.txs || []).filter(
    (t) => t && t.category && t.subcategory && t.type !== 'income'
  );
  const sorted = list.slice().sort(
    (a, b) =>
      String(b.date || '').localeCompare(String(a.date || '')) ||
      String(b.created_at || '').localeCompare(String(a.created_at || ''))
  );
  // 1) 같은 내용의 최근 거래를 먼저 찾는다(완전 일치 → 부분 일치).
  let partial = null;
  for (const t of sorted) {
    const mk = normKey(t.merchant);
    if (!mk) continue;
    if (mk === key) {
      return { category: t.category, subcategory: t.subcategory, source: 'history', matched: t.merchant, exact: true };
    }
    if (partial) continue;
    let overlap = '';
    if (mk.length >= 2 && key.indexOf(mk) >= 0) overlap = mk;
    else if (key.length >= 2 && mk.indexOf(key) >= 0) overlap = key;
    if (!overlap) continue;
    const ratio = overlap.length / Math.max(mk.length, key.length);
    if (ratio >= 0.6) partial = { t, ratio, overlap };
  }
  const kw = matchKeyword(raw);
  if (partial && (!kw || partial.ratio >= 0.75 || normKey(kw.keyword).length <= partial.overlap.length)) {
    return { category: partial.t.category, subcategory: partial.t.subcategory, source: 'history', matched: partial.t.merchant };
  }
  if (kw) return { category: kw.category, subcategory: kw.subcategory, source: 'keyword', keyword: kw.keyword };
  if (partial) {
    return { category: partial.t.category, subcategory: partial.t.subcategory, source: 'history', matched: partial.t.merchant };
  }
  return null;
}

/* =============================================================================
   말로 입력 — "오늘 이마트 8만7천원 삼성카드" → 날짜·금액·결제수단·내용·분류
   ============================================================================= */
const VOICE_PAY_ALIAS = {
  삼카: '삼성카드',
  현카: '현대카드',
  하카: '하나카드',
  체카: '체크카드',
  신카: '신용카드',
  국카: '국민카드',
  롯카: '롯데카드',
  카톡페이: '카카오페이',
  카카오페이: '카카오페이',
  네페이: '네이버페이',
  네이버페이: '네이버페이',
  현찰: '현금',
  현금: '현금',
  계좌이체: '계좌이체',
  이체: '계좌이체',
  통장: '계좌이체',
  카드: '신용카드'
};
const VOICE_STOPWORD = /^(결제|결제했어|결제함|결제했음|냈어|냈음|썼어|썼음|샀어|샀음|줬어|줬음|했어|해줘|기록해줘|입력해줘|기록|입력|좀|그리고|그러면|에|에서|으로|로|은|는|이|가|을|를|도|의|와|과|만|원|해)$/;

function ymdOf(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function extractVoiceDate(text) {
  let rest = String(text || '');
  const today = new Date();
  const rel = [
    [/엊그제|그저께|그제/, 2],
    [/어제/, 1],
    [/오늘|금일/, 0]
  ];
  let date = ymdOf(today);
  let hit = '';
  for (const [re, back] of rel) {
    const m = re.exec(rest);
    if (!m) continue;
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    date = ymdOf(d);
    hit = m[0];
    break;
  }
  if (hit) {
    rest = rest.replace(hit, ' ');
    return { date, rest };
  }
  let m = /(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})일?/.exec(rest);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!isNaN(d)) {
      rest = rest.replace(m[0], ' ');
      return { date: ymdOf(d), rest };
    }
  }
  m = /(\d{1,2})\s*월\s*(\d{1,2})\s*일?/.exec(rest);
  if (m) {
    const d = new Date(today.getFullYear(), Number(m[1]) - 1, Number(m[2]));
    if (!isNaN(d)) {
      rest = rest.replace(m[0], ' ');
      return { date: ymdOf(d), rest };
    }
  }
  m = /(\d{1,2})\s*일\s*전/.exec(rest);
  if (m) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - Number(m[1]));
    rest = rest.replace(m[0], ' ');
    return { date: ymdOf(d), rest };
  }
  return { date, rest };
}

/* 한글 수사 금액: 오천오백원 → 5500 */
function parseKoNumeral(s) {
  const D = { 영: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 };
  const U = { 십: 10, 백: 100, 천: 1000 };
  let total = 0;
  let section = 0;
  let num = 0;
  let seen = false;
  for (const ch of String(s)) {
    if (Object.prototype.hasOwnProperty.call(D, ch)) {
      num = D[ch];
      seen = true;
    } else if (U[ch]) {
      section += (num || 1) * U[ch];
      num = 0;
      seen = true;
    } else if (ch === '만') {
      section += num;
      num = 0;
      total += (section || 1) * 10000;
      section = 0;
      seen = true;
    } else if (ch === '억') {
      section += num;
      num = 0;
      total = (total + (section || 1)) * 100000000;
      section = 0;
      seen = true;
    } else {
      return 0;
    }
  }
  return seen ? total + section + num : 0;
}

function extractVoiceAmount(text) {
  const s = String(text || '');
  const n = (x) => Number(String(x).replace(/[^0-9]/g, '')) || 0;
  const tries = [
    [/(\d[\d,]*)\s*만\s*(\d[\d,]*)\s*천\s*원?/, (m) => n(m[1]) * 10000 + n(m[2]) * 1000],
    [/(\d[\d,]*)\s*만\s*(\d[\d,]*)\s*원/, (m) => n(m[1]) * 10000 + n(m[2])],
    [/(\d[\d,]*)\s*만\s*(\d[\d,]*)/, (m) => n(m[1]) * 10000 + n(m[2])],
    [/(\d[\d,]*)\s*만\s*원?/, (m) => n(m[1]) * 10000],
    [/(\d[\d,]*)\s*천\s*원?/, (m) => n(m[1]) * 1000],
    [/(\d[\d,]*)\s*백\s*원?/, (m) => n(m[1]) * 100],
    [/(\d[\d,]*)\s*원/, (m) => n(m[1])],
    [/(?:^|[^\d])(\d{3,})(?![\s]*(?:월|일|시|년|개|명|번|%))/, (m) => n(m[1])]
  ];
  for (const [re, fn] of tries) {
    const m = re.exec(s);
    if (!m) continue;
    const value = fn(m);
    if (!value) continue;
    return { value, rest: s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length) };
  }
  // 한글 수사: "오천오백원" "삼만원" "만원"
  const tokens = s.split(/\s+/);
  for (const tok of tokens) {
    const core = tok.replace(/[.,!?]/g, '');
    if (!core) continue;
    const hasWon = /원$/.test(core);
    const body = hasWon ? core.slice(0, -1) : core;
    if (!/^[영일이삼사오육칠팔구십백천만억]+$/.test(body)) continue;
    if (!hasWon && !/[십백천만억]/.test(body)) continue;
    const value = parseKoNumeral(body);
    if (!value) continue;
    return { value, rest: s.replace(tok, ' ') };
  }
  return { value: 0, rest: s };
}

function extractVoicePayment(text) {
  let rest = String(text || '');
  const names = paymentsList().filter((p) => p && p.length >= 2).sort((a, b) => b.length - a.length);
  for (const name of names) {
    if (rest.indexOf(name) >= 0) return { payment: name, rest: rest.split(name).join(' ') };
  }
  const aliases = Object.keys(VOICE_PAY_ALIAS).sort((a, b) => b.length - a.length);
  for (const a of aliases) {
    if (rest.indexOf(a) >= 0) {
      const mapped = VOICE_PAY_ALIAS[a];
      if (mapped) return { payment: mapped, rest: rest.split(a).join(' ') };
    }
  }
  return { payment: '', rest };
}

function extractVoiceOwner(text) {
  let rest = String(text || '');
  const pairs = [
    [wifeName(), '아내'],
    ['아내', '아내'],
    ['내꺼', '아내'],
    ['내거', '아내'],
    [husName(), '남편'],
    ['남편', '남편'],
    ['신랑', '남편'],
    ['공동', '공동'],
    ['같이', '공동'],
    ['함께', '공동']
  ];
  for (const [word, owner] of pairs) {
    if (word && rest.indexOf(word) >= 0) return { owner, rest: rest.split(word).join(' ') };
  }
  return { owner: '', rest };
}

function tidyMerchant(text) {
  return String(text || '')
    .replace(/[,\u00b7]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !VOICE_STOPWORD.test(t))
    .map((t) => (t.length >= 3 ? t.replace(/(에서|으로|로)$/, '') : t))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 음성/문장 입력 → 거래 초안 */
function parseVoiceTx(text) {
  const src = String(text == null ? '' : text).trim();
  const out = {
    ok: false,
    text: src,
    type: 'expense',
    amount: 0,
    date: todayStr,
    payment: '',
    owner: '',
    merchant: '',
    category: '',
    subcategory: '',
    source: ''
  };
  if (!src) return out;

  if (/(월급|급여|보너스|상여|수입|입금|환급|용돈\s*받|돈\s*받|들어왔|들어옴)/.test(src)) out.type = 'income';

  const d = extractVoiceDate(src);
  out.date = d.date;
  const a = extractVoiceAmount(d.rest);
  out.amount = a.value;
  const p = extractVoicePayment(a.rest);
  out.payment = p.payment;
  const o = extractVoiceOwner(p.rest);
  out.owner = o.owner;

  let merchant = tidyMerchant(o.rest);
  if (!merchant) {
    const inc = /(월급|급여|보너스|상여|수입|입금|환급)/.exec(src);
    merchant = inc ? inc[0] : '';
  }
  out.merchant = merchant;

  const g = guessCategory(merchant || src, S.data.txs);
  if (g && g.category && catOf(g.category).subs.indexOf(g.subcategory) >= 0) {
    out.category = g.category;
    out.subcategory = g.subcategory;
    out.source = g.source;
  }
  out.ok = !!(out.amount || out.merchant || out.payment || out.category);
  return out;
}

/* ---------- 입력 시트 · 빠른 입력에 자동 분류 반영 ---------- */
function autoCatEntry(text) {
  const e = S.entry;
  if (!e || e.id || e.manualCat || e.type !== 'expense' || !text) return;
  const g = guessCategory(text, S.data.txs);
  if (!g) return;
  if (!catOf(g.category).subs || catOf(g.category).subs.indexOf(g.subcategory) < 0) return;
  if (e.category === g.category && e.subcategory === g.subcategory) {
    e.autoCat = true;
    syncEntryCatDOM();
    return;
  }
  e.category = g.category;
  e.subcategory = g.subcategory;
  e.autoCat = true;
  syncEntryCatDOM();
}

/* 시트 전체를 다시 그리지 않고 분류 칩만 바꿔 끼운다(입력 중 포커스 유지) */
function syncEntryCatDOM() {
  const e = S.entry;
  if (!e) return;
  $$('#modalRoot .chips.strong [data-act="e-cat"]').forEach((b) => b.classList.toggle('on', b.dataset.v === e.category));
  const subs = catOf(e.category).subs || [];
  const wrap = $('#e-sub-chips');
  if (wrap) {
    const cur = $$('#e-sub-chips [data-act="e-sub"]').map((b) => b.dataset.v).join('|');
    if (cur !== subs.join('|')) {
      wrap.innerHTML = subs
        .map((s) => `<button class="chip plain ${e.subcategory === s ? 'on' : ''}" data-act="e-sub" data-v="${esc(s)}">${esc(s)}</button>`)
        .join('');
    } else {
      $$('#e-sub-chips [data-act="e-sub"]').forEach((b) => b.classList.toggle('on', b.dataset.v === e.subcategory));
    }
  }
  const hint = $('#e-sub-hint');
  if (hint) hint.textContent = catOf(e.category).n;
  const badge = $('#e-autocat');
  if (badge) badge.style.display = e.autoCat ? 'inline-flex' : 'none';
  updateEntryLead();
}

function qaAutoCat() {
  const name = $('#qa-name');
  const cat = $('#qa-cat');
  const sub = $('#qa-sub');
  if (!name || !cat || !sub || S.qaManual) return;
  const g = guessCategory(name.value, S.data.txs);
  if (!g) return;
  const subs = catOf(g.category).subs || [];
  if (subs.indexOf(g.subcategory) < 0) return;
  cat.value = g.category;
  const cur = $$('#qa-sub option').map((o) => o.value).join('|');
  if (cur !== subs.join('|')) sub.innerHTML = subs.map((s) => `<option>${esc(s)}</option>`).join('');
  sub.value = g.subcategory;
}

/* ---------- 음성 인식 ---------- */
function setVoiceBtn(on) {
  const b = $('#e-voice-btn');
  if (b) {
    b.textContent = on ? '⏹ 듣는 중…' : '🎤 말로 입력';
    b.classList.toggle('on', !!on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  const mic = $('#qa-mic');
  if (mic) {
    mic.textContent = on ? '⏹' : '🎤';
    mic.classList.toggle('on', !!on);
  }
}

function stopVoiceUI() {
  S.voice.on = false;
  setVoiceBtn(false);
}

function startVoice(target) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    toast('이 브라우저에서는 음성 인식이 지원되지 않아요. 아래 칸에 문장을 직접 넣어 주세요.', 'err');
    const t = $('#e-voice-text');
    if (t) t.focus();
    return;
  }
  if (S.voice.on) {
    try {
      S.voice.rec && S.voice.rec.stop();
    } catch (e) {}
    stopVoiceUI();
    return;
  }
  try {
    S.voice.rec && S.voice.rec.abort();
  } catch (e) {}
  let rec;
  try {
    rec = new SR();
  } catch (e) {
    toast('음성 인식을 시작하지 못했어요. 아래 칸에 문장을 직접 넣어 주세요.', 'err');
    return;
  }
  rec.lang = 'ko-KR';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  S.voice.rec = rec;
  S.voice.on = true;
  S.voice.target = target || 'entry';
  setVoiceBtn(true);
  rec.onresult = (ev) => {
    let transcript = '';
    try {
      transcript = ev.results[0][0].transcript || '';
    } catch (e) {}
    stopVoiceUI();
    handleVoiceText(transcript, S.voice.target);
  };
  rec.onerror = (ev) => {
    const code = ev && ev.error;
    stopVoiceUI();
    if (code === 'not-allowed' || code === 'service-not-allowed') toast('마이크 사용을 허용해 주세요.', 'err');
    else if (code === 'no-speech') toast('소리가 들리지 않았어요. 다시 눌러 주세요.', 'err');
    else toast('음성 인식이 안 됐어요. 아래 칸에 문장을 직접 넣어 주세요.', 'err');
    const t = $('#e-voice-text');
    if (t) t.focus();
  };
  rec.onend = () => stopVoiceUI();
  try {
    rec.start();
    toast('듣고 있어요… 예: "오늘 이마트 8만7천원 삼성카드"');
  } catch (e) {
    stopVoiceUI();
    toast('음성 인식을 시작하지 못했어요. 아래 칸에 문장을 직접 넣어 주세요.', 'err');
  }
}

function handleVoiceText(text, target) {
  const t = String(text == null ? '' : text).trim();
  if (!t) {
    toast('인식된 내용이 없어요. 다시 한 번 말해 주세요.', 'err');
    return;
  }
  const v = parseVoiceTx(t);
  if (!v.ok) {
    toast('금액이나 내용을 찾지 못했어요 · "' + t + '"', 'err');
    return;
  }
  if (target === 'quick') {
    applyVoiceToQuick(v);
    toast('인식 완료! 확인하고 + 를 눌러 주세요', 'ok');
  } else {
    applyVoiceToEntry(v);
    toast('인식 완료! 확인 후 저장을 눌러 주세요', 'ok');
  }
}

function applyVoiceToQuick(v) {
  if (v.type === 'income' && S.type !== 'income') {
    S.type = 'income';
    render();
  }
  const name = $('#qa-name');
  const amt = $('#qa-amt');
  const pay = $('#qa-pay');
  const date = $('#qa-date');
  const cat = $('#qa-cat');
  const sub = $('#qa-sub');
  if (!name || !amt) return;
  if (v.type === 'expense' && v.category && cat && sub) {
    cat.value = v.category;
    const subs = catOf(v.category).subs || [];
    sub.innerHTML = subs.map((s) => `<option>${esc(s)}</option>`).join('');
    sub.value = v.subcategory;
  }
  if (v.merchant) name.value = v.merchant;
  if (v.amount) amt.value = won(v.amount);
  if (v.date && date) date.value = v.date;
  if (v.payment && pay) {
    if (!Array.prototype.some.call(pay.options, (o) => o.value === v.payment)) pay.add(new Option(v.payment, v.payment));
    pay.value = v.payment;
  }
}

function applyVoiceToEntry(v) {
  if (!S.entry) openEntry(null);
  const e = S.entry;
  if (!e) return;
  syncEntryFromDOM();
  e.manualCat = false;
  if (v.type === 'income') e.type = 'income';
  if (v.amount) e.amount = String(v.amount);
  if (v.date) e.date = v.date;
  if (v.payment) e.payment = v.payment;
  if (v.owner) e.owner = v.owner;
  if (v.merchant) e.merchant = v.merchant;
  if (e.type === 'expense' && v.category && (catOf(v.category).subs || []).indexOf(v.subcategory) >= 0) {
    e.category = v.category;
    e.subcategory = v.subcategory;
    e.autoCat = true;
  }
  S.payAddOpen = false;
  openModal(entryHTML());
}

/* =============================================================================
   영수증 사진 → 자동 입력 (브라우저 안에서 한국어 OCR · Tesseract.js v5)
   사진을 고를 때만 CDN에서 OCR 엔진을 불러온다(앱 첫 로딩은 그대로 가볍게).
   ============================================================================= */
const TESS_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
let tessLibPromise = null;
let tessWorkerPromise = null;
let tessProgressFn = null;

function freshReceiptState() {
  return { busy: false, progress: 0, stage: '', text: '', thumb: '', summary: '', error: '', open: false, parsed: null, hints: null, lines: [] };
}

/* Tesseract.js 를 그때그때 script 태그로 받아온다 */
function loadTesseractLib() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tessLibPromise) return tessLibPromise;
  tessLibPromise = new Promise((resolve, reject) => {
    let settled = false;
    const fail = (why) => {
      if (settled) return;
      settled = true;
      tessLibPromise = null;
      reject(new Error(why));
    };
    const s = document.createElement('script');
    s.src = TESS_CDN;
    s.async = true;
    s.onload = () => {
      if (settled) return;
      if (!window.Tesseract) return fail('OCR 파일을 불러오지 못했어요');
      settled = true;
      resolve(window.Tesseract);
    };
    s.onerror = () => fail('OCR 파일을 불러오지 못했어요');
    document.head.appendChild(s);
    setTimeout(() => fail('OCR 파일을 불러오는 데 시간이 너무 걸려요'), 45000);
  });
  return tessLibPromise;
}

function getTessWorker() {
  if (tessWorkerPromise) return tessWorkerPromise;
  tessWorkerPromise = (async () => {
    const T = await loadTesseractLib();
    return T.createWorker('kor+eng', 1, {
      logger: (m) => {
        if (typeof tessProgressFn === 'function') tessProgressFn(m);
      }
    });
  })().catch((e) => {
    tessWorkerPromise = null;
    throw e;
  });
  return tessWorkerPromise;
}

/* Tesseract 진행 상황 → 0~100% */
function ocrPct(m) {
  const p = m && typeof m.progress === 'number' ? m.progress : 0;
  const s = String((m && m.status) || '');
  if (s.indexOf('recognizing') >= 0) return Math.round(22 + 78 * p);
  if (s.indexOf('initializing api') >= 0) return Math.round(18 + 4 * p);
  if (s.indexOf('language') >= 0) return Math.round(8 + 10 * p);
  if (s.indexOf('core') >= 0) return Math.round(3 + 5 * p);
  return null;
}

/* 사진 → 최대 가로 1400px · 그레이스케일 · 대비 보정 (인식률용) */
function preprocessReceiptImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const nw = img.naturalWidth || img.width;
        const nh = img.naturalHeight || img.height;
        if (!nw || !nh) throw new Error('사진 크기를 읽지 못했어요');
        let scale = Math.min(1, 1400 / nw);
        if (nw * scale < 900) scale = Math.min(3, 900 / nw);
        const w = Math.max(1, Math.round(nw * scale));
        const h = Math.max(1, Math.round(nh * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        // 색은 버리지 않고 따로 남긴다 — 네이버페이 초록 배지처럼 글자로는 안 읽히는 표시를 확인할 때 쓴다
        const color = document.createElement('canvas');
        color.width = w;
        color.height = h;
        const cctx = color.getContext('2d');
        cctx.fillStyle = '#ffffff';
        cctx.fillRect(0, 0, w, h);
        cctx.drawImage(c, 0, 0);
        const im = ctx.getImageData(0, 0, w, h);
        const d = im.data;
        const n = (d.length / 4) | 0;
        let sumL = 0;
        const gray = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          const o = i * 4;
          const g = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
          gray[i] = g;
          sumL += g;
        }
        const mean = sumL / n;
        const contrast = 1.45;
        for (let i = 0; i < n; i++) {
          const v = clamp((gray[i] - mean) * contrast + mean + 6, 0, 255);
          const o = i * 4;
          d[o] = d[o + 1] = d[o + 2] = v;
          d[o + 3] = 255;
        }
        ctx.putImageData(im, 0, 0);
        const dataUrl = c.toDataURL('image/jpeg', 0.92);
        const t = document.createElement('canvas');
        const tw = 120;
        const thh = Math.max(1, Math.round((h / w) * tw));
        t.width = tw;
        t.height = thh;
        const tc = t.getContext('2d');
        tc.fillStyle = '#ffffff';
        tc.fillRect(0, 0, tw, thh);
        tc.drawImage(c, 0, 0, tw, thh);
        resolve({ dataUrl, thumb: t.toDataURL('image/jpeg', 0.72), width: w, height: h, color });
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('사진을 열지 못했어요'));
    };
    img.src = url;
  });
}

async function ocrDataUrl(dataUrl, onPct) {
  const worker = await getTessWorker();
  tessProgressFn = (m) => {
    const p = ocrPct(m);
    if (p != null) onPct(p);
  };
  try {
    const res = await worker.recognize(dataUrl);
    const data = (res && res.data) || {};
    return { text: data.text || '', lines: ocrLineBoxes(data) };
  } finally {
    tessProgressFn = null;
  }
}

/* OCR 결과에서 줄과 위치(bbox)를 꺼낸다 — 사진 안의 어느 줄인지 알아야 금액·배지를 짚을 수 있다 */
function ocrLineBoxes(data) {
  const out = [];
  const src = Array.isArray(data && data.lines) ? data.lines : [];
  src.forEach((l) => {
    const t = String((l && l.text) || '').trim();
    const b = l && l.bbox;
    if (t && b && isFinite(b.x0) && isFinite(b.y0)) out.push({ text: t, b: { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 } });
  });
  if (out.length) return out;
  // 줄 정보가 없을 때는 TSV(단어 단위)에서 다시 묶는다
  const tsv = String((data && data.tsv) || '');
  if (!tsv) return out;
  const acc = {};
  tsv.split('\n').slice(1).forEach((row) => {
    const c = row.split('\t');
    if (c.length < 12 || c[0] !== '5') return;
    const x0 = +c[6], y0 = +c[7], w0 = +c[8], h0 = +c[9];
    if (!isFinite(x0) || !isFinite(y0)) return;
    const key = c[1] + '|' + c[2] + '|' + c[3] + '|' + c[4];
    if (!acc[key]) acc[key] = { text: '', b: { x0, y0, x1: x0 + w0, y1: y0 + h0 } };
    acc[key].text += (acc[key].text ? ' ' : '') + c[11];
    acc[key].b.x0 = Math.min(acc[key].b.x0, x0);
    acc[key].b.y0 = Math.min(acc[key].b.y0, y0);
    acc[key].b.x1 = Math.max(acc[key].b.x1, x0 + w0);
    acc[key].b.y1 = Math.max(acc[key].b.y1, y0 + h0);
  });
  return Object.keys(acc).map((k) => acc[k]).filter((l) => l.text.trim());
}

/* 금액이 적힌 줄에 네이버페이 배지(N pay, 초록색)가 있는지 색으로 확인한다.
   배지는 로고 그림이라 글자 인식이 안 되고, 초록 원색만 남아 있어 픽셀로 찾는다. */
function detectNpayBadge(colorCanvas, lines) {
  if (!colorCanvas || !lines || !lines.length) return false;
  const target = lines.find(
    (l) => /[,.]\d{3}/.test(l.text) && !/\d{3}\s*-\s*\d{3,4}\s*-\s*\d{4}/.test(l.text) && l.b
  );
  if (!target) return false;
  const y0 = Math.max(0, Math.floor(target.b.y0 - 12));
  const y1 = Math.min(colorCanvas.height, Math.ceil(target.b.y1 + 12));
  if (y1 - y0 < 4) return false;
  const ctx = colorCanvas.getContext('2d');
  let im;
  try {
    im = ctx.getImageData(0, y0, colorCanvas.width, y1 - y0);
  } catch (e) {
    return false;
  }
  const d = im.data;
  let green = 0;
  const total = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (g >= 150 && r <= 100 && g - r >= 70 && g - b >= 40) green++;
  }
  return green >= 800 && green / total >= 0.015;
}

/* ---------- 영수증 글자 파서 ---------- */
const RECEIPT_TOTAL_RE = /(합\s*계|총\s*액|총\s*합|결제\s*금액|승인\s*금액|청구\s*금액|카드\s*결제|판매\s*합계|결제\s*합계|받을\s*금액|총\s*결제|구매\s*금액|결제액|지불\s*금액|합계\s*금액)/;
const RECEIPT_META_RE = /(영수증|매출\s*전표|고객용|보관용|사업자|등록\s*번호|법인\s*번호|대표자?|주소|전화|TEL|FAX|승인\s*번호|승인\s*일시|카드\s*번호|유효\s*기간|거래\s*일시|일시|시간|POS|단말|업태|종목|부가\s*세|과세|면세|포인트|적립|할인|쿠폰|품명|수량|단가|금액|합\s*계|총\s*액|일자|주문\s*번호|테이블|계산서|일련\s*번호|비고|서명|감사합니다|방문해|web\s*발신|발신|광고|알림|문자)/i;

function receiptCleanLine(l) {
  return String(l == null ? '' : l)
    .replace(/[|｜]/g, ' ')
    .replace(/[·•]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* 금액 후보를 찾을 때 방해되는 번호(전화·사업자·카드·날짜·시간)를 지운다 */
const RECEIPT_NUM_NOISE = [
  /\b\d{2,4}[-–~]\d{3,4}[-–~]\d{4}\b/g,
  /\b\d{3}[-–]\d{2}[-–]\d{5}\b/g,
  /\b\d{4}[-– ]\d{4}[-– ]\d{4}[-– ]\d{4}\b/g,
  /\b\d{4}\s*[-./년]\s*\d{1,2}\s*[-./월]\s*\d{1,2}\s*일?/g,
  /\b\d{2}\s*[-./]\s*\d{1,2}\s*[-./]\s*\d{1,2}\b/g,
  /\b\d{1,2}\s*:\s*\d{2}(?::\d{2})?\b/g
];

function stripReceiptNumNoise(line) {
  let s = String(line || '');
  RECEIPT_NUM_NOISE.forEach((re) => {
    s = s.replace(re, ' ');
  });
  return s;
}

function receiptAmountsIn(line) {
  const s = stripReceiptNumNoise(line);
  const out = [];
  const re = /(\d{1,3}(?:[,.]\d{3})+|\d+)\s*(원)?/g;
  let m;
  while ((m = re.exec(s))) {
    const raw = m[1];
    const value = Number(raw.replace(/[,.]/g, ''));
    if (!isFinite(value) || value <= 0 || value > 100000000) continue;
    out.push({ value, comma: /[,.]/.test(raw), won: m[2] === '원', at: m.index });
  }
  return out;
}

/* 모바일 쇼핑 주문 상세(네이버·쿠팡 등) 화면 — '합계' 줄 대신 상품 줄에 금액이 붙는다 */
const RECEIPT_ORDER_RE = /(주문\s*상세|주문\s*정보|주문\s*내역|주문\s*상품|상품\s*주문\s*번호|주문\s*번호|구매\s*확정|배송\s*조회|도착\s*보장|내일\s*배송|반품\s*요청|교환\s*요청|장바구니|결제\s*정보)/;

/* 주문 화면의 머리글·버튼 글자 — 가게 이름·상품명 후보에서 뺀다 */
const RECEIPT_UI_RE = /(주문\s*상세|주문\s*정보|주문\s*내역|주문\s*상품|멤버십|전용\s*혜택|패밀리\s*대표|결제\s*요청|배송\s*중|배송\s*조회|배송\s*지|배송\s*정보|구매\s*확정|반품\s*요청|교환\s*요청|문의하기|도착\s*보장|도착\s*예정|내일\s*배송|무료\s*배송|수량|옵션|바로\s*구매|장바구니|리뷰|쿠폰|적립|혜택|결제\s*수단|복사|보기|닫기|저장|취소|(?:안내|공지|감사합니다)\s*$)/;

/* 배송·도착 예정일 — 결제일이 아니므로 날짜 후보에서 뺀다 */
const RECEIPT_DELIVERY_RE = /(도착\s*보장|도착\s*예정|도착\s*완료|배송\s*중|배송\s*예정|배송\s*지|배송\s*조회|내일\s*배송|오늘\s*도착|출고|수령|픽업|방문\s*예정)/;
const RECEIPT_DATE_LABEL_RE = /(결제\s*일시|결제일|주문\s*일시|주문일|거래\s*일시|거래일)/;

function receiptIsOrderScreen(text) {
  return RECEIPT_ORDER_RE.test(String(text == null ? '' : text));
}

/* 한 줄에서 '실제 낸 금액' 하나 고르기:
   '원'이 붙은 금액 > 콤마로 자리를 찍은 금액 > 앞에 나온 금액.
   취소선 원가(58,000)나 배지 숫자는 '원'도 콤마도 없거나 뒤에 와서 밀린다. */
function receiptAmountOne(line) {
  const cands = receiptAmountsIn(line);
  let best = null;
  cands.forEach((c, i) => {
    const score = (c.won ? 6 : 0) + (c.comma ? 3 : 0) + (c.value >= 100 ? 1 : 0) - i * 0.5;
    if (!best || score > best.score) best = { value: c.value, score };
  });
  return best;
}

function receiptTotal(lines, text) {
  const src = text == null ? lines.join('\n') : text;
  const orderScreen = receiptIsOrderScreen(src);
  // 1) '총 결제금액·합계·주문금액'처럼 이름이 붙은 줄
  let best = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // 받은금액·거스름돈·잔액 줄은 합계가 아니다(현금 영수증)
    if (/(받은\s*금액|거스름|잔액|누적|한도|할인|포인트|적립|배송비|쿠폰)/.test(line)) continue;
    if (!RECEIPT_TOTAL_RE.test(line) && !/(총\s*결제|최종\s*결제|결제\s*예정\s*금액|주문\s*금액|상품\s*금액|결제\s*금액)/.test(line)) continue;
    const c = receiptAmountOne(line);
    if (!c || c.value < 50) continue;
    const score = c.score + i * 0.01;
    if (!best || score >= best.score) best = { value: c.value, score };
  }
  if (best) return best.value;

  // 2) 쇼핑 주문 상세: 상품 줄의 '35,600원 58,000' → '원'이 붙은 실결제가
  if (orderScreen) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/(주문\s*번호|배송\s*지|전화|휴대폰|\d{3}\s*-\s*\d{3,4}\s*-\s*\d{4})/.test(line)) continue;
      if (/(할인|적립|포인트|배송비|쿠폰|원가)/.test(line)) continue;
      const c = receiptAmountOne(line);
      if (!c || c.value < 100) continue;
      const pricey = /원/.test(line) || /(수량|\d\s*개|옵션)/.test(line) || receiptAmountsIn(line).length >= 2;
      if (!pricey) continue;
      return c.value;
    }
  }

  // 3) 마지막 수단 — 일반 종이 영수증은 합계가 가장 크다
  let max = 0;
  lines.forEach((line) => {
    // 누적·잔액·한도·포인트 같은 줄은 합계가 아니다
    if (/(누적|잔액|한도|잔여|포인트|적립|할인|부가\s*세|거스름|받은\s*돈)/.test(line)) return;
    receiptAmountsIn(line).forEach((c) => {
      if (!(c.won || c.comma || c.value >= 1000)) return;
      if (c.value > max) max = c.value;
    });
  });
  return max;
}

function receiptDate(text, lines) {
  const src = String(text || '');
  const all = Array.isArray(lines) && lines.length ? lines : src.split(/\r?\n/);
  const mk = (y, mo, d) => {
    y = Number(y);
    mo = Number(mo);
    d = Number(d);
    if (y < 100) y += 2000;
    if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return '';
    return `${y}-${pad(mo)}-${pad(d)}`;
  };
  const compactDate = (digits) => (digits && digits.length >= 8 ? mk(digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)) : '');

  /* 문자열 하나에서 날짜 하나 — 염격한 것부터 */
  const dateIn = (s) => {
    const found = [];
    let m;
    const pushAll = (re, yy) => {
      while ((m = re.exec(s))) {
        const y = yy ? 2000 + Number(m[1]) : m[1];
        if (yy && (Number(m[1]) < 20 || Number(m[1]) > 39)) continue;
        const v = mk(y, m[2], m[3]);
        if (v) found.push(v);
      }
    };
    pushAll(/(20\d{2})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?/g, false);
    if (found.length) return found[0];
    pushAll(/(\d{2})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})(?!\d)/g, true);
    if (found.length) return found[0];
    pushAll(/(20\d{2})(\d{2})(\d{2})(?!\d)/g, false);
    if (found.length) return found[0];
    // 주문번호처럼 길게 붙은 숫자의 앞 8자리 (2026112966212081 → 2026-11-29)
    const reLong = /(\d{12,20})/g;
    while ((m = reLong.exec(s))) {
      const v = compactDate(m[1]);
      if (v) found.push(v);
    }
    if (found.length) return found[0];
    // 카드 문자·간단 영수증의 "11/29" 는 올해로 본다(앞으로 3일 넘게 남는 날짜면 작년)
    const noNoise = stripReceiptNumNoise(s);
    const reShort = /(\d{1,2})\s*[-./]\s*(\d{1,2})(?!\d)/g;
    while ((m = reShort.exec(noNoise))) {
      const mo = Number(m[1]);
      const d = Number(m[2]);
      if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
      let y = NOW.getFullYear();
      const guess = new Date(y, mo - 1, d);
      if (guess.getTime() - NOW.getTime() > 1000 * 60 * 60 * 24 * 3) y -= 1;
      const v = mk(y, mo, d);
      if (v) found.push(v);
    }
    if (found.length) return found[0];
    const reMd = /(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
    while ((m = reMd.exec(s))) {
      const mo = Number(m[1]);
      const d = Number(m[2]);
      if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
      let y = NOW.getFullYear();
      const guess = new Date(y, mo - 1, d);
      if (guess.getTime() - NOW.getTime() > 1000 * 60 * 60 * 24 * 3) y -= 1;
      const v = mk(y, mo, d);
      if (v) found.push(v);
    }
    return found[0] || '';
  };

  // 1) '결제일시·주문일시' 라벨이 붙은 줄
  for (const line of all) {
    if (!RECEIPT_DATE_LABEL_RE.test(line)) continue;
    if (RECEIPT_DELIVERY_RE.test(line)) continue;
    const v = dateIn(line);
    if (v) return v;
  }
  // 2) 주문번호 앞 8자리 — 주문 화면은 '도착보장 11.30'을 결제일로 보이게 하므로 이걸 먼저
  for (const line of all) {
    if (!/(주문\s*번호|승인\s*번호|결제\s*번호)/.test(line)) continue;
    const m = /(\d{12,20})/.exec(line);
    if (!m) continue;
    const v = compactDate(m[1]);
    if (v) return v;
  }
  // 3) 배송·도착 줄을 빼고 나서 날짜 찾기
  const body = all.filter((l) => !RECEIPT_DELIVERY_RE.test(l)).join('\n');
  const v3 = dateIn(body);
  if (v3) return v3;
  // 4) 배송 줄밖에 없을 때만 전체에서
  return dateIn(src);
}

function receiptPayment(text) {
  const s = String(text || '');
  const flat = s.replace(/\s+/g, '');
  const generic = ['신용카드', '체크카드', '현금', '계좌이체', '카드'];
  // 1) 구체적인 카드·페이 이름을 먼저(머리글의 "신용카드 매출전표" 보다 우선)
  const pays = paymentsList()
    .filter((p) => p && p.replace(/\s+/g, '').length >= 2 && generic.indexOf(p.replace(/\s+/g, '')) < 0)
    .sort((a, b) => b.length - a.length);
  for (const p of pays) {
    const key = p.replace(/\s+/g, '');
    if (key && flat.indexOf(key) >= 0) return p;
  }
  const rules = [
    ['네이버페이', /네이버\s*페이|네이버페이|\bN\s*pay\b|\bNpay\b|엔\s*페이/i],
    ['카카오페이', /카카오\s*페이|카톡\s*페이/],
    ['삼성카드', /삼성\s*카드/],
    ['현대카드', /현대\s*카드/],
    ['신한카드', /신한\s*카드/],
    ['국민카드', /국민\s*카드|KB\s*카드/i],
    ['하나카드', /하나\s*카드/],
    ['롯데카드', /롯데\s*카드/],
    ['우리카드', /우리\s*카드/],
    ['농협카드', /농협\s*카드|NH\s*카드/i],
    ['비씨카드', /비씨\s*카드|BC\s*카드/i]
  ];
  for (const [name, re] of rules) if (re.test(s)) return name;
  // 2) "결제수단: 체크" 처럼 라벨이 붙은 줄
  const label = /(결제\s*수단|거래\s*구분|카드\s*종류|지불\s*수단)\s*[:：]?\s*([^\n]+)/i.exec(s);
  if (label) {
    if (/체크/.test(label[2])) return '체크카드';
    if (/신용/.test(label[2])) return '신용카드';
    if (/현금/.test(label[2])) return '현금';
  }
  // 3) 매출전표·영수증 머리글의 "신용카드" 는 결제수단이 아니므로 건너뛴다
  const body = s
    .split(/\r?\n/)
    .filter((l) => !/(매출\s*전표|영수증|간이|세금\s*계산서)/.test(l))
    .join('\n');
  if (/체크/.test(body)) return '체크카드';
  if (/현금|현찰/.test(body)) return '현금';
  if (/신용/.test(body)) return '신용카드';
  return '';
}

function cleanReceiptMerchant(s) {
  let v = String(s || '')
    .replace(/^\s*(20\d{2}|\d{2})\s*[-./]\s*\d{1,2}\s*[-./]\s*\d{1,2}\s*일?\s*/, '')
    .replace(/^\s*\d{1,2}\s*[-./]\s*\d{1,2}\s+/, '')
    .replace(/^\s*\d{1,2}\s*:\s*\d{2}(?::\d{2})?\s*/, '')
    .replace(/^\s*\d{3}[-–]\d{2}[-–]\d{5}\s*/, '')
    .replace(/^(?:tel|fax)\b.*$/i, ' ')
    .replace(/\b(?:tel|fax)\b.*$/i, ' ')
    .replace(/\d{2,4}[-–]\d{3,4}[-–]\d{4}.*$/, ' ')
    .replace(/[|｜]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[^0-9A-Za-z가-힣]+/, '')
    .replace(/[^0-9A-Za-z가-힣)\]]+$/, '')
    .trim();
  if (v.length < 2 || v.length > 40) return '';
  if (!/[가-힣A-Za-z]/.test(v)) return '';
  if ((v.match(/[가-힣A-Za-z]/g) || []).length < 2) return '';
  return v;
}

/* 상품명다운 줄인지 — 가격·날짜·번호·머리글·주소를 뺀다 */
function receiptProductish(line, name) {
  if (!name || name.length < 4) return false;
  if (name.length > 60) return false;
  if (!/[가-힣]{2,}/.test(name)) return false;
  if (RECEIPT_UI_RE.test(name) || RECEIPT_META_RE.test(name)) return false;
  // 결제수단 글자는 상품명이 아니다
  if (/(신용\s*카드|체크\s*카드|카카오\s*페이|네이버\s*페이|계좌\s*이체|현금|(?:삼성|현대|신한|국민|하나|롯데|우리|농협|비씨)\s*카드)/.test(name)) return false;
  if (/(부재시|문앞|놓아\s*주|배송지|주소|\*\*\*|보기\s*$|복사\s*$|^주문\s*(상세|상품))/.test(name)) return false;
  if (/(광역시|특별시|자치도|[가-힣]+(?:읍|면)\s|[가-힣]+(?:로|길)\s*\d|우편번호|\d{5}\s*\()/.test(name)) return false;
  const t = String(line || '');
  if (/(\d{3}\s*-\s*\d{3,4}\s*-\s*\d{4}|20\d{2}\s*[-./]\s*\d{1,2}\s*[-./]\s*\d{1,2}|\d{1,3}[,.]\d{3}\s*원?\s*$)/.test(t)) return false;
  return true;
}

function cleanProductName(s) {
  return String(s == null ? '' : s)
    .trim()
    // 앞머리의 짧은 괄호 덩어리·숫자표시를 걷어낸다: "30 (비60/)아비노…" → "아비노…"
    .replace(/^[\s\d~-]{0,4}(?:\([^)]{0,14}\)\s*)+/, '')
    .replace(/^[\s\d.,~·-]+/, '')
    .replace(/[\s.·,…~]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* 상품명 — 화면에서는 '수량' 줄 바로 위, 또는 …로 잘린 이름 */
function receiptProductLine(lines) {
  const qtyIdx = lines.findIndex((l) => /(수량|옵션)/.test(l));
  if (qtyIdx > 0) {
    for (let i = qtyIdx - 1; i >= Math.max(0, qtyIdx - 3); i--) {
      const name = cleanProductName(lines[i]);
      if (receiptProductish(lines[i], name)) return name;
    }
  }
  const cands = [];
  lines.forEach((line, i) => {
    const t = String(line || '').trim();
    if (t.length < 4) return;
    const name = cleanProductName(t);
    if (!receiptProductish(t, name)) return;
    let score = name.length;
    // 쇼핑 주문 화면은 긴 상품명을 …로 잘라 보여 준다
    if (/[.…]{2,}\s*$/.test(t)) score += 30;
    cands.push({ i, name, score });
  });
  if (!cands.length) return '';
  cands.sort((a, b) => b.score - a.score || a.i - b.i);
  return cands[0].name;
}

/* 이름다운 한 줄인지 (가게 이름 후보) */
function shopLike(line) {
  const t = String(line == null ? '' : line).trim();
  if (!t || t.length < 2 || t.length > 20) return '';
  if (RECEIPT_UI_RE.test(t) || RECEIPT_META_RE.test(t)) return '';
  if (!/[가-힣]{2,}/.test(t)) return '';
  if (/(원|[,.]\d{3}|배송|주문|도착|결제|수량)/.test(t)) return '';
  return cleanReceiptMerchant(t) || '';
}

/* 쇼핑몰 이름 — '공식몰·스토어·마켓'으로 끝나는 줄, 없으면 주문 카드의 머리 */
function receiptShopName(lines) {
  for (const line of lines) {
    const t = String(line || '');
    const m = /(?:^|\s)([가-힣A-Za-z0-9&.\s]{2,20}?)\s*(공식몰|스토어|스토아|마켓|샵)(?:\s|$|[\(\[])/.exec(t);
    if (!m) continue;
    const name = (m[1].trim() + ' ' + m[2]).replace(/\s+/g, ' ').trim();
    if (RECEIPT_UI_RE.test(name)) continue;
    const v = cleanReceiptMerchant(name);
    if (v) return v;
  }
  // '주문상품' 머리글 바로 다음 줄이 가게 이름인 경우가 많다
  for (let i = 0; i < lines.length; i++) {
    if (!/(주문\s*상품|주문\s*상세|판매자)/.test(lines[i])) continue;
    for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
      const v = shopLike(lines[j]);
      if (v) return v;
    }
  }
  // '무료 배송·배송비' 바로 앞 줄
  for (let i = 1; i < lines.length; i++) {
    if (!/(무료\s*배송|배송비)/.test(lines[i])) continue;
    const v = shopLike(lines[i - 1]);
    if (v) return v;
  }
  return '';
}

function receiptMerchant(lines, opts) {
  const orderScreen = !!(opts && opts.orderScreen);
  for (const line of lines) {
    const m = /(?:가맹점\s*명?|상호\s*명?|업체\s*명|매장\s*명)\s*[:：]?\s*(.*)$/i.exec(line);
    if (!m) continue;
    const v = cleanReceiptMerchant(m[1]);
    if (v && !RECEIPT_META_RE.test(v)) return v;
  }
  // 주문 화면: '켄뷰 공식몰' + '아비노베이비 데일리모이스춰로'
  const shop = receiptShopName(lines);
  const product = receiptProductLine(lines);
  if (orderScreen) {
    const parts = [];
    if (shop) parts.push(shop);
    if (product && (!shop || normKey(product).indexOf(normKey(shop)) < 0)) parts.push(product);
    const v = parts.join(' ').slice(0, 40).trim();
    if (v.length >= 2) return v;
  }
  if (shop) return shop;
  for (const line of lines.slice(0, 10)) {
    if (!/[가-힣]{2,}|[A-Za-z]{3,}/.test(line)) continue;
    if (RECEIPT_META_RE.test(line) || RECEIPT_UI_RE.test(line)) continue;
    const v = cleanReceiptMerchant(line);
    if (!v) continue;
    if (/^(\d|\W)/.test(v) && !/[가-힣]{2,}/.test(v)) continue;
    if (/(원|승인|결제|합계|금액)/.test(v)) continue;
    return v;
  }
  if (product) return product.slice(0, 40);
  return '';
}

function receiptSummary(p) {
  if (!p) return '';
  const bits = [];
  if (p.amount) bits.push(won(p.amount) + '원');
  if (p.merchant) bits.push(p.merchant);
  if (p.date) bits.push(p.date);
  if (p.payment) bits.push(p.payment);
  if (p.category) bits.push(p.category + (p.subcategory ? ' › ' + p.subcategory : ''));
  return bits.join(' · ');
}

/** 영수증 OCR 원문 → { amount, date, payment, merchant, category, subcategory, … }
 *  hints: 글자로는 알 수 없지만 사진에서 확인한 것(네이버페이 배지 등) */
function parseReceiptText(ocrText, hints) {
  const raw = String(ocrText == null ? '' : ocrText);
  const lines = raw
    .split(/\r?\n/)
    .map(receiptCleanLine)
    .filter((l) => l && !/^[-=_*.\s~]+$/.test(l));
  const flat = lines.join('\n');
  const orderScreen = receiptIsOrderScreen(flat);
  const out = {
    ok: false,
    raw,
    text: raw,
    lines,
    amount: 0,
    date: '',
    payment: '',
    merchant: '',
    product: '',
    type: 'expense',
    category: '',
    subcategory: '',
    source: '',
    summary: ''
  };
  out.amount = receiptTotal(lines, flat);
  out.date = receiptDate(flat, lines);
  out.payment = receiptPayment(flat);
  if (!out.payment && hints && hints.npay) out.payment = '네이버페이';
  out.merchant = receiptMerchant(lines, { orderScreen });
  out.product = receiptProductLine(lines);
  const catText = [out.merchant, out.product].filter(Boolean).join(' ');
  const g = catText ? guessCategory(catText, S.data.txs) : null;
  if (g && g.category && (catOf(g.category).subs || []).indexOf(g.subcategory) >= 0) {
    out.category = g.category;
    out.subcategory = g.subcategory;
    out.source = g.source;
  }
  out.ok = !!(out.amount || out.merchant || out.date || out.payment);
  out.summary = receiptSummary(out);
  return out;
}

/* 파싱 결과를 입력 시트 칸에 채운다 */
function applyReceiptToEntry(p) {
  const e = S.entry;
  if (!e || !p) return;
  if (p.amount) {
    e.amount = String(p.amount);
    const a = $('#e-amount');
    if (a) a.value = won(p.amount);
  }
  if (p.merchant) {
    e.merchant = p.merchant;
    const n = $('#e-name');
    if (n) n.value = p.merchant;
  }
  if (p.date) {
    e.date = p.date;
    const d = $('#e-date');
    if (d) d.value = p.date;
  }
  if (p.payment) {
    e.payment = p.payment;
    const s = $('#e-pay');
    if (s) {
      if (!Array.prototype.some.call(s.options, (o) => o.value === p.payment)) s.add(new Option(p.payment, p.payment));
      s.value = p.payment;
    }
  }
  if (e.type === 'expense' && p.category && (catOf(p.category).subs || []).indexOf(p.subcategory) >= 0) {
    e.category = p.category;
    e.subcategory = p.subcategory;
    e.autoCat = true;
    e.manualCat = false;
  }
  updateEntryLead();
}

function receiptStateText() {
  const r = S.receipt;
  if (r.busy) return '영수증 읽는 중… ' + Math.round(r.progress || 0) + '%';
  if (r.error) return r.error;
  if (r.summary) return '✅ ' + r.summary;
  return '사진을 고르면 금액·날짜·가게를 읽어요';
}

function updateReceiptDOM() {
  const r = S.receipt;
  const st = $('#e-receipt-state');
  if (st) {
    st.textContent = receiptStateText();
    st.className = 'rcpt-state' + (r.error ? ' err' : r.summary && !r.busy ? ' ok' : '');
  }
  const bar = $('#e-receipt-bar');
  if (bar) bar.style.display = r.busy ? 'block' : 'none';
  const fill = $('#e-receipt-fill');
  if (fill) fill.style.width = Math.max(3, Math.min(100, r.progress || 0)) + '%';
  const btn = $('#e-receipt-btn');
  if (btn) btn.classList.toggle('busy', !!r.busy);
  const th = $('#e-receipt-thumb');
  if (th && r.thumb) th.src = r.thumb;
  const tx = $('#e-receipt-text');
  if (tx && document.activeElement !== tx) tx.value = r.text;
}

async function handleReceiptFile(file) {
  if (!S.entry || !file) return;
  const r = S.receipt;
  if (r.busy) return;
  if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|heic|heif|webp|bmp)$/i.test(file.name || '')) {
    toast('사진 파일을 골라 주세요', 'err');
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    toast('사진이 너무 커요(20MB 이하). 더 작은 사진으로 해 주세요', 'err');
    return;
  }
  r.busy = true;
  r.error = '';
  r.summary = '';
  r.text = '';
  r.parsed = null;
  r.progress = 3;
  r.stage = '사진 준비 중…';
  rerenderEntry();
  updateReceiptDOM();
  try {
    const pre = await preprocessReceiptImage(file);
    if (!S.entry) return;
    r.thumb = pre.thumb;
    r.progress = 7;
    r.stage = '글자 읽을 준비 중…';
    rerenderEntry();
    updateReceiptDOM();
    const ocr = await ocrDataUrl(pre.dataUrl, (pct) => {
      r.progress = Math.max(r.progress, pct);
      updateReceiptDOM();
    });
    if (!S.entry) return;
    const text = ocr.text;
    r.text = text;
    const hints = { npay: detectNpayBadge(pre.color, ocr.lines) };
    r.hints = hints;
    r.lines = ocr.lines;
    const p = parseReceiptText(text, hints);
    r.parsed = p;
    applyReceiptToEntry(p);
    r.busy = false;
    r.progress = 100;
    r.summary = p.summary;
    if (!p.amount && !p.merchant) r.error = '글자를 잘 못 읽었어요. 아래에서 고쳐 다시 채워 보세요';
    rerenderEntry();
    if (p.amount) toast('영수증에서 ' + won(p.amount) + '원을 읽었어요', 'ok');
    else if (p.ok) toast('영수증에서 읽은 내용을 채웠어요. 확인해 주세요', 'ok');
    else toast('영수증을 읽지 못했어요. 직접 입력해 주세요', 'err');
  } catch (err) {
    r.busy = false;
    r.progress = 0;
    r.error = '영수증을 읽지 못했어요 · ' + ((err && err.message) || '알 수 없는 문제');
    if (S.entry) rerenderEntry();
    toast('영수증을 읽지 못했어요. 직접 입력하거나 말로 입력을 써 주세요', 'err');
  }
}

function receiptHTML() {
  const r = S.receipt;
  const hasText = !!(r.text || r.busy);
  return `<div class="fsect">
      <div class="lbl">영수증 사진 <span class="hint">사진 한 장이면 금액·날짜·가게가 채워져요</span></div>
      <div class="rcpt-row">
        <label class="btn-ghost rcpt-btn${r.busy ? ' busy' : ''}" id="e-receipt-btn" for="e-receipt-file" role="button" tabindex="0" aria-label="영수증 사진 올리기">${r.busy ? '⏳ 읽는 중…' : '📷 영수증 사진'}</label>
        <input type="file" id="e-receipt-file" class="rcpt-file" accept="image/*" aria-label="영수증 사진 선택" />
        ${r.thumb ? `<img class="rcpt-thumb" id="e-receipt-thumb" src="${r.thumb}" alt="영수증 미리보기" />` : ''}
        <div class="rcpt-state${r.error ? ' err' : r.summary && !r.busy ? ' ok' : ''}" id="e-receipt-state">${esc(receiptStateText())}</div>
      </div>
      <div class="rcpt-bar" id="e-receipt-bar" style="display:${r.busy ? 'block' : 'none'}"><span id="e-receipt-fill" style="width:${Math.max(3, Math.min(100, r.progress || 0))}%"></span></div>
      ${hasText
        ? `<details class="rcpt-view" id="e-receipt-view"${r.open ? ' open' : ''}>
             <summary>읽은 내용 보기 <span class="hint">틀린 글자는 고쳐서 다시 채울 수 있어요</span></summary>
             <textarea id="e-receipt-text" rows="6" spellcheck="false" placeholder="영수증에서 읽은 글자가 여기에 보여요">${esc(r.text)}</textarea>
             <div class="rcpt-actions"><button class="btn-ghost" data-act="e-receipt-apply">이 내용으로 다시 채우기</button></div>
           </details>`
        : ''}
    </div>`;
}

/* ---------------------------------- 동기화 ---------------------------------- */
function setStatus(s) {
  S.status = s;
  renderStatus();
}
function saveData() {
  LS.set('hb.data.v1', S.data);
}
function loadData() {
  const d = LS.get('hb.data.v1', null);
  S.data = d ? normAll(d) : emptyData();
  S.demo = LS.raw('hb.demo', '') === '1';
  S.api = LS.raw('hb.api', '') || '';
  S.lastSync = LS.get('hb.lastSync', null);
  S.pending = LS.get('hb.pending', []) || [];
  const qa = new URLSearchParams(location.search).get('api');
  if (qa) {
    S.api = decodeURIComponent(qa.trim());
    LS.setRaw('hb.api', S.api);
  }
  if (S.api) setStatus('offline');
}

async function apiGet() {
  const url = S.api + (S.api.includes('?') ? '&' : '?') + 't=' + Date.now();
  const res = await fetch(url, { method: 'GET', redirect: 'follow' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const j = await res.json();
  if (!j || j.ok === false) throw new Error((j && j.error) || '응답 오류');
  return j.data || j;
}
async function apiPost(payload) {
  const res = await fetch(S.api, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const j = await res.json();
  if (!j || j.ok === false) throw new Error((j && j.error) || '응답 오류');
  return j.data || j;
}
function adopt(d) {
  const n = normAll(d);
  // 서버에 없는 로컬 전용 값은 유지하지 않는다(서버가 기준).
  S.data = n;
  saveData();
}

async function post(payload) {
  if (!S.api) return;
  try {
    const data = await apiPost(payload);
    if (data && (data.txs || data.settings || data.fixed || data.accounts)) adopt(data);
    S.lastSync = Date.now();
    LS.set('hb.lastSync', S.lastSync);
    S.pending = S.pending.filter((p) => p !== payload);
    LS.set('hb.pending', S.pending);
    setStatus('online');
    if (S.pending.length) flushPending();
  } catch (e) {
    if (!S.pending.includes(payload)) {
      S.pending.push(payload);
      LS.set('hb.pending', S.pending);
    }
    setStatus('offline');
    throw e;
  }
}

let flushing = false;
async function flushPending() {
  if (flushing || !S.api || !S.pending.length) return;
  flushing = true;
  try {
    const queue = S.pending.slice();
    for (const p of queue) {
      try {
        const data = await apiPost(p);
        if (data && (data.txs || data.settings || data.fixed || data.accounts)) adopt(data);
        S.pending = S.pending.filter((x) => x !== p);
        LS.set('hb.pending', S.pending);
        S.lastSync = Date.now();
        LS.set('hb.lastSync', S.lastSync);
      } catch (e) {
        break;
      }
    }
    setStatus(S.pending.length ? 'offline' : 'online');
  } finally {
    flushing = false;
  }
}

async function refresh(silent) {
  if (!S.api) {
    if (!silent) toast('아직 구글시트에 연결되지 않았어요. 더보기 → 동기화에서 주소를 넣어 주세요.', 'err');
    return;
  }
  setStatus('syncing');
  try {
    if (S.pending.length) await flushPending();
    const data = await apiGet();
    adopt(data);
    S.lastSync = Date.now();
    LS.set('hb.lastSync', S.lastSync);
    setStatus('online');
    render();
    if (!silent) toast('구글시트에서 새로 받았어요', 'ok');
  } catch (e) {
    setStatus('offline');
    if (!silent) toast('동기화하지 못했어요 · ' + (e.message || e), 'err');
  }
}

/* ---------------------------------- 리듀서 ---------------------------------- */
function applyAction(p) {
  const d = S.data;
  const now = new Date().toISOString();
  switch (p.action) {
    case 'add_tx': {
      const t = normTx(Object.assign({}, p.tx || p));
      t.created_at = now;
      d.txs.push(t);
      break;
    }
    case 'update_tx': {
      const src = p.tx || p;
      const i = d.txs.findIndex((t) => t.id === (src.id || p.id));
      if (i >= 0) d.txs[i] = Object.assign({}, d.txs[i], normTx(Object.assign({}, d.txs[i], src)));
      break;
    }
    case 'delete_tx': {
      const id = p.id || (p.tx && p.tx.id);
      d.txs = d.txs.filter((t) => t.id !== id);
      break;
    }
    case 'bulk_add_tx': {
      (p.txs || []).forEach((x) => {
        const t = normTx(x);
        t.created_at = now;
        d.txs.push(t);
      });
      break;
    }
    case 'save_fixed': {
      const f = normFixed(Object.assign({}, p.fixed || p));
      const i = d.fixed.findIndex((x) => x.id === f.id);
      if (i >= 0) d.fixed[i] = f;
      else d.fixed.push(f);
      break;
    }
    case 'delete_fixed': {
      const id = p.id || (p.fixed && p.fixed.id);
      d.fixed = d.fixed.filter((f) => f.id !== id);
      break;
    }
    case 'record_fixed': {
      const id = p.id || (p.fixed && p.fixed.id);
      const f = d.fixed.find((x) => x.id === id);
      if (!f) break;
      const ym = p.ym || (p.date ? String(p.date).slice(0, 7) : todayYM);
      if (f.last_recorded_ym === ym) break;
      const mi = monthInfo(ym);
      const date = p.date || `${ym}-${pad(Math.min(f.day || 1, mi.dim))}`;
      const amount = num(p.amount) || f.amount;
      d.txs.push(
        normTx({
          date,
          type: 'expense',
          merchant: f.name,
          amount,
          category: f.category,
          subcategory: f.subcategory,
          payment: p.payment || f.payment,
          owner: f.owner,
          memo: '고정지출',
          created_at: now
        })
      );
      f.last_recorded_ym = ym;
      break;
    }
    case 'save_settings': {
      Object.assign(d.settings, p.settings || {});
      break;
    }
    case 'save_account': {
      const a = normAccount(Object.assign({}, p.account || p));
      const i = d.accounts.findIndex((x) => x.id === a.id);
      if (i >= 0) d.accounts[i] = a;
      else d.accounts.push(a);
      break;
    }
    case 'delete_account': {
      const id = p.id || (p.account && p.account.id);
      d.accounts = d.accounts.filter((a) => a.id !== id);
      break;
    }
    case 'reset_all': {
      d.txs = [];
      d.fixed = [];
      d.accounts = [];
      d.settings = {};
      break;
    }
    default:
      break;
  }
}

async function act(payload) {
  applyAction(payload);
  saveData();
  render();
  if (S.api) {
    try {
      await post(payload);
      render();
    } catch (e) {
      toast('저장했지만 구글시트 전송은 실패했어요 (연결되면 다시 보낼게요)', 'err');
      render();
    }
  }
}

/* ---------------------------------- 표시 조각 ---------------------------------- */
function catPill(cat, sub) {
  const c = catOf(cat);
  return `<span class="catpill" style="background:${c.bg};color:${c.fg}">${c.i} ${esc(cat)}${
    sub ? `<span class="sep">›</span>${esc(sub)}` : ''
  }</span>`;
}
function avatar(o, extra = '') {
  return `<span class="avatar ${ownerClass(o)} ${extra}">${ownerBadge(o)}</span>`;
}
function bar(fill, hatch = 0, extra = '', mark = null) {
  const f = clamp(fill, 0, 100);
  const h = clamp(hatch, 0, 100 - f);
  return `<div class="bar ${extra}">
    <div class="bar-fill" style="width:${f}%"></div>
    ${h > 0.2 ? `<div class="bar-fill hatch" style="left:${f}%;width:${h}%"></div>` : ''}
    ${mark != null ? `<div class="bar-mark" style="left:${clamp(mark, 0, 100)}%"></div>` : ''}
  </div>`;
}
function stackBar(items) {
  const total = items.reduce((a, b) => a + b.v, 0);
  if (!total) return `<div class="stackbar"><i style="background:#EFE9DC;width:100%"></i></div>`;
  return `<div class="stackbar">${items
    .filter((i) => i.v > 0)
    .map((i) => `<i style="background:${i.c};width:${Math.max(0.6, (i.v / total) * 100)}%"></i>`)
    .join('')}</div>`;
}
function legend(items) {
  return `<div class="legend">${items
    .filter((i) => i.v > 0)
    .map((i) => `<span><i style="background:${i.c}"></i>${esc(i.n)} <b>${won(i.v)}</b></span>`)
    .join('')}</div>`;
}

/* =============================================================================
   홈
   ============================================================================= */
function viewHome() {
  const ym = S.month;
  const mi = monthInfo(ym);
  const exp = txsOf(ym, 'expense');
  const spent = sum(exp);
  const prevYm = shiftMonth(ym, -1);
  const pmi = monthInfo(prevYm);
  const cmpDay = Math.min(mi.day, pmi.dim);
  const prevSpent = sum(txsOf(prevYm, 'expense').filter((t) => t.date <= `${prevYm}-${pad(cmpDay)}`));
  const diff = spent - prevSpent;
  const budget = budgetTotal();
  const pend = pendingFixed(ym);
  const upcoming = sum(pend);
  const fixedDone = fixedRecordedSum(ym);
  const fill = budget ? pct(spent, budget) : 0;
  const hatch = budget ? pct(upcoming, budget) : 0;
  const left = budget - spent;

  const delta =
    diff === 0
      ? `<div class="delta">지난달 ${cmpDay}일까지와 같아요</div>`
      : diff > 0
      ? `<div class="delta"><span class="tri">▲</span> 지난달 ${cmpDay}일까지보다 <b class="up">${won(diff)}원</b> 더 썼어요</div>`
      : `<div class="delta"><span class="tri down">▼</span> 지난달 ${cmpDay}일까지보다 <b class="down">${won(-diff)}원</b> 덜 썼어요</div>`;

  const shareRow = (o) => {
    const v = o === '아내' ? num(st('wife_share')) : num(st('husband_share'));
    return `<div class="share-row">
      ${avatar(o)}
      <span class="person"><span class="nm">${esc(myName(o))}</span></span>
      <span class="amount num">${won(v)}원</span>
      <button class="change" data-act="set-share" data-owner="${o}">바꾸기</button>
    </div>`;
  };

  /* 이 달 할 일 */
  const todoHTML = pend.length
    ? pend
        .slice(0, 3)
        .map(
          (f) => `<div class="todo-item">
        <span class="cat-icon" style="background:${catOf(f.category).bg}">${catOf(f.category).i}</span>
        <span class="nm">${esc(f.name)}<span class="meta"> · ${esc(f.payment || '결제수단 없음')}</span></span>
        <input class="todo-input num" data-fx="${f.id}" inputmode="numeric" value="${won(f.amount)}" aria-label="${esc(f.name)} 금액" />
        <button class="btn-mini" data-act="record-fixed" data-id="${f.id}">기록</button>
      </div>`
        )
        .join('') +
      `<div class="card-foot-note" style="display:flex;align-items:center;gap:8px">✓ ${pend.length}건 남음 · 합계 <b>${won(
        upcoming
      )}원</b><button class="btn-mini ghost" style="margin-left:auto" data-act="tab" data-tab="fixed">보기</button></div>`
    : `<div class="empty" style="padding:22px 6px"><b>이번 달 고정지출은 다 기록했어요</b>기록할 것이 남으면 여기에 떠요.</div>`;

  /* 각자 어디로 보냈나 */
  const sentCol = (o) => {
    const salary = num(o === '아내' ? st('wife_salary') : st('husband_salary'));
    const share = num(o === '아내' ? st('wife_share') : st('husband_share'));
    const ownFx = sum(activeFixed().filter((f) => f.owner === o));
    const jointFx = sum(activeFixed().filter((f) => f.owner === '공동')) / 2;
    const fx = Math.round(ownFx + jointFx);
    const remain = salary - share - fx;
    return `<div class="col">
      <div class="colhead">
        ${avatar(o)}
        <span class="person"><span class="nm">${esc(myName(o))}</span></span>
        <span class="right">${pmi.m}월에 받은 월급 <b>${salary ? won(salary) + '원' : '—'}</b></span>
      </div>
      <div class="kv"><span class="k">생활비 <i>공동 통장으로 · 매달 1일</i></span><span class="v">${share ? won(share) + '원' : '—'}</span></div>
      <div class="kv"><span class="k">고정지출 <i>${o === '아내' ? '본인 카드' : '본인 카드'} · 공동 절반 포함</i></span><span class="v">${
      fx ? won(fx) + '원' : '—'
    }</span></div>
      <div class="kv"><span class="k">남은 돈 <i>투자·저축으로</i></span><span class="v ${
      remain < 0 ? 'r' : 'g'
    }">${salary ? won(remain) + '원' : '—'}</span></div>
    </div>`;
  };

  /* 어디에 썼나 */
  const byCat = {};
  exp.forEach((t) => {
    byCat[t.category] = (byCat[t.category] || 0) + num(t.amount);
  });
  const catNames = Array.from(new Set([...Object.keys(byCat), ...CATS.filter((c) => num(st('budget:' + c.n)) > 0).map((c) => c.n)]));
  catNames.sort((a, b) => (byCat[b] || 0) - (byCat[a] || 0));
  const pace = mi.isCur ? (mi.day / mi.dim) * 100 : mi.isPast ? 100 : 0;
  const catRows = catNames.length
    ? catNames
        .map((n) => {
          const c = catOf(n);
          const v = byCat[n] || 0;
          const b = num(st('budget:' + n));
          return `<div class="catrow">
        <div class="left"><span class="cat-icon" style="background:${c.bg}">${c.i}</span><span class="nm">${esc(n)}</span>
          <span class="sub">${b ? '예산 ' + manLabel(b) : ''}</span></div>
        ${b ? bar(pct(v, b), 0, 'slim', pace) : '<span></span>'}
        <div class="right">${b ? `<b>${won(v)}</b>원 <span class="muted">/ 예산 ${manLabel(b)}</span>` : `${won(v)}원 <span class="muted">· 예산 없음</span>`}</div>
      </div>`;
        })
        .join('')
    : `<div class="empty"><b>아직 이번 달 지출이 없어요</b>+ 입력으로 첫 기록을 남겨 보세요.</div>`;

  /* 카드 실적 */
  const cards = S.data.accounts.filter((a) => a.type === '카드');
  const cardHTML = cards.length
    ? cards
        .map((a) => {
          const used = cardUsage(a.name, ym) + sum(pendingFixed(ym).filter((f) => f.payment === a.name));
          const target = num(a.target_amount);
          const ach = target && used >= target;
          return `<div style="margin-bottom:12px">
        <div class="card-head tight" style="margin-bottom:6px">
          <span class="card-title" style="font-size:12.5px">${esc(a.name)}</span>
          ${target ? `<span class="badge ${ach ? 'ok' : ''}">${ach ? '✓ 달성' : ''}</span>` : ''}
          <span class="card-label" style="margin-left:auto">${target ? manLabel(target) + ' 최소' : '목표 없음'}</span>
        </div>
        <div class="bignum xs">${moneyBig(used)}<span class="tail">/ ${target ? manLabel(target) : '—'}</span></div>
        ${target ? bar(pct(used, target), 0, 'slim') : ''}
        <div class="muted" style="margin-top:6px">${
            target && !ach ? `최소실적까지 ${won(target - used)}원 남았어요` : '나갈 고정지출 포함'
          }</div>
      </div>`;
        })
        .join('')
    : `<div class="empty" style="padding:16px 4px">카드를 등록하면 최소실적을 같이 봐 드려요.<br /><button class="btn-mini ghost" data-act="tab" data-tab="accounts">계좌·카드</button></div>`;

  /* 돈의 흐름 */
  const ownerItems = OWNERS.map((o) => ({
    n: myName(o),
    v: sum(exp.filter((t) => t.owner === o)),
    c: OWNER_COLOR[o]
  })).filter((x) => x.v > 0);

  const grp = (keyFn, colorFn) => {
    const m = new Map();
    exp.forEach((t) => {
      const k = keyFn(t) || '기타';
      m.set(k, (m.get(k) || 0) + num(t.amount));
    });
    return Array.from(m.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([k, v], i) => ({ n: k, v, c: colorFn ? colorFn(k, i) : FLOW_COLORS[i % FLOW_COLORS.length] }));
  };
  const flowChips = `<div class="seg" style="margin-bottom:2px">
    <button data-act="flow" data-v="cat" class="${S.flow === 'cat' ? 'on' : ''}">분류별</button>
    <button data-act="flow" data-v="pay" class="${S.flow === 'pay' ? 'on' : ''}">카드·계좌별</button>
    <button data-act="flow" data-v="owner" class="${S.flow === 'owner' ? 'on' : ''}">구성원별</button>
  </div>`;

  const flowItems =
    S.flow === 'pay' ? grp((t) => t.payment || '결제수단 없음') : S.flow === 'owner' ? ownerItems : grp((t) => t.category, (k) => catOf(k).i ? FLOW_COLORS[CATS.findIndex((c) => c.n === k) % FLOW_COLORS.length] : null);

  const jointItems = grp((t) => t.category).filter((x) => {
    const j = exp.filter((t) => t.category === x.n && t.owner === '공동');
    return sum(j) > 0;
  });
  const jointTotal = sum(exp.filter((t) => t.owner === '공동'));

  const flowHTML = spent
    ? `<div class="flow">
      <div class="flow-head"><span class="n">1</span> 누가 썼나 <span class="r">${won(spent)}원</span></div>
      ${stackBar(ownerItems)}
      ${legend(ownerItems)}
    </div>
    <div class="flow">
      <div class="flow-head"><span class="n">2</span> ${S.flow === 'pay' ? '어느 카드·계좌로' : S.flow === 'owner' ? '구성원별' : '어느 분류로'}</div>
      ${stackBar(flowItems)}
      ${legend(flowItems.slice(0, 6))}
    </div>
    <div class="flow">
      <div class="flow-head"><span class="n">3</span> 공동 생활비는 어디에 <span class="r">${won(jointTotal)}원</span></div>
      ${stackBar(jointItems)}
      ${legend(jointItems.slice(0, 6))}
    </div>`
    : `<div class="empty" style="padding:26px 4px">기록이 쌓이면 누가 · 어디에 썼는지 여기에 보여 드려요.</div>`;

  return `<div class="home-grid">
    <section class="card pad-lg c2">
      <div class="card-head tight"><span class="card-label">${mi.m}월 생활비 · 지금까지</span>
        ${mi.isCur ? `<span class="badge" style="margin-left:auto">${mi.day}일 기준</span>` : ''}</div>
      <div class="bignum">${moneyBig(spent)}<span class="tail">썼어요</span></div>
      ${delta}
      <div class="muted" style="margin-top:4px">오늘까지 나간 고정지출 ${won(fixedDone)}원 포함 · 지난달 ${cmpDay}일까지 ${won(
    prevSpent
  )}원</div>
      <div class="hr"></div>
      <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:8px">
        <span class="card-title">${mi.m}월 남은 생활비</span>
        <b style="font-size:14px">${budget ? manLabel(Math.max(0, left)) : '예산 미설정'}</b>
        ${budget && left < 0 ? `<span class="badge over">${won(-left)}원 초과</span>` : ''}
      </div>
      ${budget ? bar(fill, hatch, 'tall') : '<div class="bar tall"><div class="bar-fill" style="width:0"></div></div>'}
      <div class="muted" style="margin-top:7px">${won(spent)}원 나갔어요${
    upcoming ? ` · 빗금 = 이 달 나갈 고정지출 중 아직 안 적은 것 ${won(upcoming)}원` : ''
  }</div>
      <div class="hr dashed"></div>
      ${shareRow('아내')}
      ${shareRow('남편')}
      <div class="card-foot-note">매달 1일 자동이체로 들어온 것으로 봐요. ${
    budget ? '' : '월급·고정지출 탭에서 생활비를 정해 주세요.'
  }</div>
    </section>

    <section class="card c1">
      <div class="card-head">
        <span class="card-title">${mi.m}월 할 일</span>
        <span class="card-label" style="margin-left:auto">기록할 것 ${pend.length}건${
    upcoming ? ' · ' + manLabel(upcoming) : ''
  }</span>
      </div>
      ${todoHTML}
    </section>

    <section class="card c3">
      <div class="card-head">
        <span class="card-title">각자 어디로 보냈나</span>
        <span class="card-label">${wifeName()} · ${husName()}</span>
        <button class="card-link green" data-act="tab" data-tab="fixed">월급·고정지출 ›</button>
      </div>
      <div class="split2">${sentCol('아내')}${sentCol('남편')}</div>
    </section>

    <section class="card c2">
      <div class="card-head">
        <span class="card-title">어디에 썼나 · 대분류별</span>
        <span class="card-label">${mi.m}월</span>
        <button class="card-link" data-act="tab" data-tab="ledger">가계부 ›</button>
      </div>
      ${catRows}
      <div class="card-foot-note">┃ 눈금 = 오늘까지 쓰면 적당한 양 · 예산을 넣은 분류만 막대가 나와요.</div>
    </section>

    <div class="stack c1">
      <section class="card">
        <div class="card-head">
          <span class="card-title">카드 실적</span>
          <button class="card-link" data-act="tab" data-tab="accounts">계좌·카드 ›</button>
        </div>
        ${cardHTML}
      </section>
      <section class="card">
        <div class="card-head tight"><span class="card-title">돈의 흐름</span></div>
        ${spent ? flowChips : ''}
        ${flowHTML}
      </section>
    </div>
  </div>`;
}

/* =============================================================================
   가계부
   ============================================================================= */
function filteredTxs(ym) {
  let list = txsOf(ym).slice();
  if (S.type !== 'all') list = list.filter((t) => t.type === S.type);
  const q = S.q.trim().toLowerCase();
  if (q) {
    list = list.filter((t) =>
      [t.merchant, t.category, t.subcategory, t.payment, t.memo, t.owner, won(t.amount)].join(' ').toLowerCase().includes(q)
    );
  }
  list.sort((a, b) => (a.date === b.date ? String(b.created_at).localeCompare(String(a.created_at)) : b.date.localeCompare(a.date)));
  return list;
}

function quickBarHTML() {
  const ym = S.month;
  const mi = monthInfo(ym);
  const defDate = ym === todayYM ? todayStr : `${ym}-${pad(Math.min(mi.day, mi.dim))}`;
  const pays = paymentsList();
  const catOpts = CATS.map((c) => `<option value="${esc(c.n)}">${esc(c.n)}</option>`).join('');
  return `<div class="quick">
    <input type="date" id="qa-date" value="${defDate}" aria-label="날짜" />
    <div class="qa-name-wrap">
      <input type="text" id="qa-name" placeholder="내용 (예: 스타벅스)" aria-label="내용" />
      <button class="qa-mic" id="qa-mic" data-act="qa-voice" aria-label="말로 입력" title="말로 입력">🎤</button>
    </div>
    <input type="text" id="qa-amt" class="amt" inputmode="numeric" placeholder="0" aria-label="금액" />
    <select id="qa-cat" aria-label="대분류">${catOpts}</select>
    <select id="qa-sub" aria-label="중분류">${CATMAP['식비'].subs.map((s) => `<option>${esc(s)}</option>`).join('')}</select>
    <select id="qa-pay" aria-label="결제수단">${pays.map((p) => `<option>${esc(p)}</option>`).join('')}</select>
    <button class="add" data-act="quick-add" aria-label="빠른 저장">+</button>
  </div>`;
}

function viewLedger() {
  const ym = S.month;
  const mi = monthInfo(ym);
  const list = filteredTxs(ym);
  S.rows = list.map((t) => t.id);
  const expSum = sum(list.filter((t) => t.type === 'expense'));
  const incSum = sum(list.filter((t) => t.type === 'income'));

  const groups = [];
  let cur = null;
  list.forEach((t) => {
    if (!cur || cur.date !== t.date) {
      cur = { date: t.date, items: [] };
      groups.push(cur);
    }
    cur.items.push(t);
  });

  const body = groups.length
    ? groups
        .map((g) => {
          const e = sum(g.items.filter((t) => t.type === 'expense'));
          const i = sum(g.items.filter((t) => t.type === 'income'));
          return `<div class="daygroup">
        <div class="dayhead"><b>${dayHeadLabel(g.date)}</b><span>${g.items.length}건</span><span class="right">${
            e ? '지출 ' + won(e) + '원' : ''
          }${e && i ? ' · ' : ''}${i ? '수입 ' + won(i) + '원' : ''}</span></div>
        ${g.items.map(rowHTML).join('')}
      </div>`;
        })
        .join('')
    : `<div class="empty"><b>${mi.m}월 기록이 없어요</b>위 빠른 입력이나 + 입력으로 바로 남길 수 있어요.</div>`;

  const side = sideHTML(ym);

  return `<div class="toolbar">
    <div class="seg">
      <button data-act="ftype" data-v="expense" class="${S.type === 'expense' ? 'on' : ''}">지출</button>
      <button data-act="ftype" data-v="income" class="${S.type === 'income' ? 'on' : ''}">수입</button>
      <button data-act="ftype" data-v="all" class="${S.type === 'all' ? 'on' : ''}">전체</button>
    </div>
    <button class="chip ${S.search ? 'on-soft' : 'ghost'} only-desktop" data-act="toggle-search" aria-label="검색">🔍</button>
    ${S.search ? `<input id="searchbox" class="text-input" style="height:30px;width:180px;font-size:12.5px" placeholder="내용·분류·결제수단 검색" value="${esc(
      S.q
    )}" />` : ''}
    <span class="grow"></span>
    <span class="sum">${S.type === 'income' ? '받은 돈' : S.type === 'expense' ? '쓴 돈' : '합계'} <b>${list.length}건</b> ${
    S.type === 'income' ? won(incSum) : won(expSum)
  }원</span>
    <label class="chip ghost" style="margin-left:6px;cursor:pointer">명세서 업로드
      <input type="file" id="csvFile" accept=".csv,text/csv" hidden /></label>
    <button class="chip ghost" data-act="csv-export">CSV로 내보내기</button>
  </div>

  <div class="ledger-layout">
    <section class="card ledger-card">
      ${quickBarHTML()}
      <div class="quick-mobile">
        <button class="btn-ghost" data-act="add">＋ 빠른 입력</button>
        <button class="btn-ghost" data-act="qa-voice">🎤 말로 입력</button>
        <button class="btn-ghost" data-act="toggle-search">🔍 검색</button>
      </div>
      <div class="ledger-head"><span>날짜</span><span>내용</span><span style="text-align:right">금액</span><span>분류</span><span>결제수단</span></div>
      <div id="ledgerList">${body}</div>
      <div class="ledger-foot"><span><b>Tab</b> 다음 칸</span><span><b>Enter</b> 저장하고 다음 줄</span><span><b>Esc</b> 취소</span><span><b>↑ ↓</b> 줄 이동</span><span><b>E</b> 수정</span><span><b>Del</b> 삭제</span></div>
    </section>
    ${side}
  </div>`;
}

function rowHTML(t) {
  const selected = S.sel >= 0 && S.rows[S.sel] === t.id;
  return `<div class="lrow ${selected ? 'sel' : ''}" data-act="edit" data-id="${t.id}" tabindex="0">
    <span class="c-date">${dateLabel(t.date)}</span>
    <span class="c-name"><span>${esc(t.merchant || '(내용 없음)')}</span>${
    t.memo && t.memo.indexOf('고정지출') === 0 ? '<span class="badge" style="height:16px;font-size:9px">고정</span>' : ''
  }</span>
    <span class="c-amt ${t.type === 'income' ? 'income' : ''}">${t.type === 'income' ? '+' : ''}${won(t.amount)}원</span>
    <span class="c-cat">${catPill(t.category, t.subcategory)}</span>
    <span class="c-pay">${paymentIcon(t.payment)} ${esc(t.payment || '—')}</span>
  </div>`;
}

function sideHTML(ym) {
  const mi = monthInfo(ym);
  const pend = pendingFixed(ym);
  const upcoming = activeFixed()
    .slice()
    .sort((a, b) => a.day - b.day);
  const cards = S.data.accounts.filter((a) => a.type === '카드');
  const exp = txsOf(ym, 'expense');
  const byCat = {};
  exp.forEach((t) => (byCat[t.category] = (byCat[t.category] || 0) + num(t.amount)));
  const catList = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

  const upHTML = upcoming.length
    ? upcoming
        .slice(0, 6)
        .map((f) => {
          const done = f.last_recorded_ym === ym;
          const dday = f.day - (mi.isCur ? NOW.getDate() : mi.dim);
          const c = catOf(f.category);
          return `<div class="upcoming">
        <span class="dot" style="background:${c.bg}">${c.i}</span>
        <span class="nm">${esc(f.name)}<span class="muted" style="font-size:10px"> · ${esc(f.payment || '')}</span></span>
        <span class="amt">${won(f.amount)}원</span>
        <span class="when">${done ? '<span style="color:var(--green)">✓ 기록</span>' : dday >= 0 ? `D-${dday} · ${f.day}일` : `${f.day}일 지남`}</span>
      </div>`;
        })
        .join('')
    : `<div class="empty" style="padding:14px 4px">등록된 고정지출이 없어요.</div>`;

  const todoHTML = pend.length
    ? pend
        .slice(0, 2)
        .map(
          (f) => `<div class="todo-item" style="padding:7px 0">
        <span class="cat-icon" style="background:${catOf(f.category).bg}">${catOf(f.category).i}</span>
        <span class="nm">${esc(f.name)}<span class="meta"> · ${esc(f.payment || '')}</span></span>
        <input class="todo-input num" data-fx="${f.id}" inputmode="numeric" value="${won(f.amount)}" aria-label="금액" />
        <button class="btn-mini" data-act="record-fixed" data-id="${f.id}">기록</button>
      </div>`
        )
        .join('')
    : `<div class="empty" style="padding:14px 4px;font-size:11.5px">이번 달 고정지출은 모두 기록했어요 ✓</div>`;

  const cardHTML = cards.length
    ? cards
        .filter((a) => num(a.target_amount) > 0)
        .map((a) => {
          const used = cardUsage(a.name, ym) + sum(pendingFixed(ym).filter((f) => f.payment === a.name));
          const target = num(a.target_amount);
          return `<div style="padding:6px 0">
        <div style="display:flex;align-items:baseline;gap:6px;margin-bottom:5px">
          <span style="font-size:11.5px;font-weight:600">${esc(a.name)}</span>
          <span class="badge ${used >= target ? 'ok' : ''}" style="margin-left:auto;height:18px;font-size:9.5px">${
            used >= target ? '✓ 달성' : '최소 ' + manLabel(target)
          }</span>
        </div>
        <div style="font-size:13px;font-weight:700;font-variant-numeric:tabular-nums">${won(used)}원 <span class="muted" style="font-weight:400">/ ${manLabel(
            target
          )}</span></div>
        ${bar(pct(used, target), 0, 'slim')}
      </div>`;
        })
        .join('') || `<div class="empty" style="padding:12px 4px;font-size:11.5px">목표를 넣은 카드가 없어요.</div>`
    : `<div class="empty" style="padding:12px 4px;font-size:11.5px">카드를 등록해 주세요.</div>`;

  return `<aside class="side">
    <section class="card">
      <div class="card-head tight"><span class="card-title">공동 고정지출</span>
        <button class="card-link" data-act="tab" data-tab="fixed">월급·고정지출 ›</button></div>
      ${todoHTML}
      <div class="hr dashed"></div>
      <div class="card-head tight" style="margin-bottom:4px"><span class="card-label">곧 나가요</span></div>
      ${upHTML}
    </section>
    <section class="card">
      <div class="card-head tight"><span class="card-title">카드 실적</span></div>
      ${cardHTML}
    </section>
    <section class="card">
      <div class="card-head tight"><span class="card-title">${mi.m}월 분류별</span>
        <span class="card-label" style="margin-left:auto">${won(sum(exp))}원</span></div>
      <div class="catlist">${
        catList.length
          ? catList
              .map(
                ([n, v]) => `<div class="row"><span class="cat-icon" style="background:${catOf(n).bg};width:18px;height:18px;font-size:10px">${
                  catOf(n).i
                }</span><span class="nm">${esc(n)}</span><span class="amt">${won(v)}원</span></div>`
              )
              .join('')
          : '<div class="empty" style="padding:12px">아직 없어요</div>'
      }</div>
    </section>
  </aside>`;
}

/* =============================================================================
   월급 · 고정지출
   ============================================================================= */
function viewFixed() {
  const ym = S.month;
  const mi = monthInfo(ym);
  const totalBudget = budgetTotal();
  const fxTotal = sum(activeFixed());
  const fxOwn = (o) => sum(activeFixed().filter((f) => f.owner === o));

  const personForm = (o) => {
    const isW = o === '아내';
    return `<div class="person-card ${isW ? 'w' : 'h'}">
      <div class="ph">${avatar(o)}<span>${isW ? '아내' : '남편'}</span><span class="tag">${isW ? 'wife' : 'husband'}</span></div>
      <div class="field-row">
        <div class="field"><label>이름</label><input data-setting="${isW ? 'wife_name' : 'husband_name'}" value="${esc(
      isW ? wifeName() : husName()
    )}" placeholder="${isW ? '언이' : '호야'}" /></div>
        <div class="field"><label>월급(세후)</label><input class="num" inputmode="numeric" data-setting="${
          isW ? 'wife_salary' : 'husband_salary'
        }" value="${num(st(isW ? 'wife_salary' : 'husband_salary')) || ''}" placeholder="0" /></div>
      </div>
      <div class="field"><label>생활비 분담 · 매달 1일</label><input class="num" inputmode="numeric" data-setting="${
        isW ? 'wife_share' : 'husband_share'
      }" value="${num(st(isW ? 'wife_share' : 'husband_share')) || ''}" placeholder="0" />
        <span class="hint">이번 달 부담 ${won(Math.round(fxOwn(o) + sum(activeFixed().filter((f) => f.owner === '공동')) / 2))}원 (공동 절반 포함)</span></div>
    </div>`;
  };

  const rows = S.data.fixed.length
    ? S.data.fixed
        .slice()
        .sort((a, b) => a.day - b.day)
        .map((f) => {
          const done = f.last_recorded_ym === ym;
          const c = catOf(f.category);
          return `<div class="fx-row ${f.active ? '' : 'off'}">
        <span class="sw"><button class="switch ${f.active ? 'on' : ''}" data-act="toggle-fixed" data-id="${f.id}" aria-label="활성"></button></span>
        <span class="nm"><span class="cat-icon" style="background:${c.bg};width:18px;height:18px;font-size:10px">${c.i}</span><span>${esc(
            f.name
          )}</span></span>
        <span class="amt">${won(f.amount)}원</span>
        <span class="meta m-day">${f.day}일</span>
        <span class="meta m-pay">${paymentIcon(f.payment)} ${esc(f.payment || '—')}</span>
        <span class="meta m-cat">${esc(f.category)}${f.subcategory ? ' › ' + esc(f.subcategory) : ''} · ${esc(myName(f.owner))}</span>
        <span class="acts">
          ${done ? `<span class="badge ok" style="height:24px">✓</span>` : `<button class="btn-mini" data-act="record-fixed" data-id="${f.id}">기록</button>`}
          <button class="btn-mini ghost" data-act="edit-fixed" data-id="${f.id}" aria-label="수정">✎</button>
          <button class="btn-mini ghost" data-act="del-fixed" data-id="${f.id}" aria-label="삭제">✕</button>
        </span>
      </div>`;
        })
        .join('')
    : `<div class="empty"><b>등록된 고정지출이 없어요</b>월세·관리비·구독처럼 매달 나가는 돈을 넣어 두면 홈에서 한 번에 기록할 수 있어요.<br /><button class="btn-mini" data-act="add-fixed">첫 고정지출 추가</button></div>`;

  return `<div class="two-col fixed-layout">
    <section class="card pad-lg">
      <div class="card-head"><span class="card-title">우리집 설정</span><span class="card-label">이름·월급·생활비 분담</span></div>
      <div class="summary-strip">
        <span>월 생활비 <b>${totalBudget ? manLabel(totalBudget) : '미설정'}</b></span>
        <span>고정지출 합계 <b>${manLabel(fxTotal)}</b></span>
        <span>남는 돈 <b>${manLabel(Math.max(0, totalBudget - fxTotal))}</b></span>
      </div>
      <div class="two-col" style="gap:10px">
        ${personForm('아내')}
        ${personForm('남편')}
      </div>
      <div class="field" style="margin-top:12px"><label>이번 달 공동 생활비 예산</label>
        <input class="num" inputmode="numeric" data-setting="monthly_budget" value="${num(st('monthly_budget')) || ''}" placeholder="예: 4000000" />
        <span class="hint">비워 두면 두 사람 분담액의 합으로 계산해요.</span></div>
      <div class="settings-save">
        <button class="btn-primary" data-act="save-settings">저장</button>
        <span class="muted">저장하면 홈·통계에 바로 반영돼요.</span>
      </div>
    </section>

    <section class="card pad-lg">
      <div class="card-head"><span class="card-title">고정지출</span>
        <span class="card-label">${activeFixed().length}건 사용 중 · 이번 달 미기록 ${pendingFixed(ym).length}건</span>
        <button class="card-link green" data-act="add-fixed">+ 추가</button></div>
      <div class="fx-row head"><span></span><span>이름</span><span style="text-align:right">금액</span><span>결제일</span><span>결제수단</span><span>분류 · 담당</span><span></span></div>
      <div class="fixed-table">${rows}</div>
      <div class="card-foot-note">결제일이 지나면 홈 '이번 달 할 일'에 떠요. <b>기록</b>을 누르면 지출로 한 번에 들어가요.</div>
    </section>
  </div>`;
}

/* =============================================================================
   계좌 · 카드
   ============================================================================= */
function viewAccounts() {
  const ym = S.month;
  const mi = monthInfo(ym);
  const list = S.data.accounts;
  const cards = list.filter((a) => a.type === '카드');
  const totalUsed = sum(cards.map((a) => cardUsage(a.name, ym)));

  return `<div class="toolbar">
    <span class="card-label">${mi.m}월 카드 사용액 <b style="color:var(--ink);font-size:13px">${won(totalUsed)}원</b></span>
    <span class="grow"></span>
    <button class="btn-primary" style="height:34px;padding:0 14px;font-size:12.5px" data-act="add-acc">+ 카드·계좌 추가</button>
  </div>
  <div class="acc-grid">
    ${
      list.length
        ? list
            .map((a) => {
              const used = a.type === '카드' ? cardUsage(a.name, ym) + sum(pendingFixed(ym).filter((f) => f.payment === a.name)) : cardUsage(a.name, ym);
              const target = num(a.target_amount);
              const ach = target && used >= target;
              return `<div class="acc-card">
        <div class="acts">
          <button data-act="edit-acc" data-id="${a.id}" aria-label="수정">✎</button>
          <button data-act="del-acc" data-id="${a.id}" aria-label="삭제">✕</button>
        </div>
        <div class="top">
          <span class="avatar sm ${ownerClass(a.owner)}">${ownerBadge(a.owner)}</span>
          <span class="name">${esc(a.name)}</span>
          <span class="type">${esc(a.type)}</span>
        </div>
        <div class="used">${won(used)}<small>원 · ${mi.m}월</small> ${ach ? '<span class="badge ok" style="vertical-align:middle">✓ 달성</span>' : ''}</div>
        ${target ? bar(pct(used, target), 0, 'slim') : ''}
        <div class="note">${
            target
              ? `${ach ? '최소실적 달성' : '최소실적 ' + manLabel(target) + '까지 ' + won(Math.max(0, target - used)) + '원 남음'}${
                  used > target ? ' · ' + won(used - target) + '원 초과' : ''
                }`
              : '최소실적 목표 없음'
          }${a.note ? ' · ' + esc(a.note) : ''}</div>
      </div>`;
            })
            .join('')
        : `<div class="empty" style="grid-column:1/-1"><b>카드·계좌를 등록해 주세요</b>결제수단 이름과 같게 넣으면 이번 달 사용액이 자동으로 잡혀요.</div>`
    }
  </div>
  <div class="card" style="margin-top:14px">
    <div class="card-head tight"><span class="card-title">이렇게 계산해요</span></div>
    <div class="muted">· 카드 사용액 = 이번 달 ‘결제수단’이 그 카드인 지출 합계 + 이번 달 아직 안 적은 고정지출<br />
    · 최소실적은 카드마다 ‘목표 금액’을 넣으면 홈 카드 실적과 함께 자동으로 채워져요.<br />
    · 결제수단 이름(예: 하나카드)과 카드 이름이 같아야 합계가 잡혀요.</div>
  </div>`;
}

/* =============================================================================
   통계
   ============================================================================= */
function ownerMatch(o) {
  if (S.statOwner === 'all') return true;
  if (S.statOwner === 'joint') return o === '공동';
  return o === S.statOwner;
}
function statTxs(year) {
  return S.data.txs.filter((t) => String(t.date).slice(0, 4) === String(year) && ownerMatch(t.owner));
}
function statMonths(year, list) {
  const set = new Set(list.map((t) => String(t.date).slice(5, 7)));
  const arr = [];
  for (let m = 1; m <= 12; m++) if (set.has(pad(m))) arr.push(pad(m));
  const cur = Number(todayYM.slice(0, 4)) === Number(year);
  if (cur && !arr.includes(todayYM.slice(5, 7))) arr.push(todayYM.slice(5, 7));
  return arr.sort();
}

function viewStats() {
  const year = S.statYear;
  const all = statTxs(year);
  const exp = all.filter((t) => t.type === 'expense');
  const months = statMonths(year, all);
  const curYM = todayYM;
  const curMonth = `${year}-${curYM.slice(5, 7)}`;

  const monthTotals = months.map((m) => sum(exp.filter((t) => String(t.date).slice(5, 7) === m)));
  const maxTotal = Math.max(1, ...monthTotals);

  const chart = `<div class="chart">${months
    .map((m) => {
      const v = sum(exp.filter((t) => String(t.date).slice(5, 7) === m));
      const isCur = `${year}-${m}` === curMonth;
      return `<div class="col ${isCur ? 'cur dim' : ''}">
      <div class="v">${v ? Math.round(v / 10000).toLocaleString('ko-KR') + '만' : '-'}</div>
      <div class="b" style="height:${Math.max(4, Math.round((v / maxTotal) * 120))}px"></div>
      <div class="m">${Number(m)}월${isCur ? '<br />산정 중' : ''}</div>
    </div>`;
    })
    .join('')}</div>`;

  const chips = `<div class="toolbar" style="margin-bottom:12px">
    <div class="seg">
      <button data-act="stat-view" data-v="cat" class="${S.statView === 'cat' ? 'on' : ''}">항목별</button>
      <button data-act="stat-view" data-v="sub" class="${S.statView === 'sub' ? 'on' : ''}">세부항목별</button>
      <button data-act="stat-view" data-v="month" class="${S.statView === 'month' ? 'on' : ''}">월별 요약</button>
    </div>
    <span style="width:8px"></span>
    <div class="seg">
      <button data-act="stat-owner" data-v="joint" class="${S.statOwner === 'joint' ? 'on' : ''}">공동 생활비</button>
      <button data-act="stat-owner" data-v="wife" class="${S.statOwner === 'wife' ? 'on' : ''}">${esc(wifeName())}</button>
      <button data-act="stat-owner" data-v="husband" class="${S.statOwner === 'husband' ? 'on' : ''}">${esc(husName())}</button>
      <button data-act="stat-owner" data-v="all" class="${S.statOwner === 'all' ? 'on' : ''}">우리집 전체</button>
    </div>
    <span class="grow"></span>
    <div class="monthnav" style="background:#fff">
      <button data-act="year-prev" aria-label="지난해">‹</button>
      <span class="label num">${year}년</span>
      <button data-act="year-next" aria-label="다음해">›</button>
    </div>
  </div>`;

  if (!months.length) {
    return `${chips}<section class="card"><div class="empty"><b>${year}년 기록이 아직 없어요</b>가계부에 지출을 남기면 여기에 쌓여요.<br /><button class="btn-mini" data-act="tab" data-tab="ledger">가계부로</button></div></section>`;
  }

  /* 월별 요약 */
  if (S.statView === 'month') {
    const rows = months
      .map((m, i) => {
        const ym = `${year}-${m}`;
        const e = sum(exp.filter((t) => String(t.date).slice(5, 7) === m));
        const inc = sum(all.filter((t) => t.type === 'income' && String(t.date).slice(5, 7) === m));
        const prev = i > 0 ? monthTotals[i - 1] : 0;
        const d = prev ? ((e - prev) / prev) * 100 : 0;
        return `<tr><td>${Number(m)}월${ym === curMonth ? ' <span class="badge" style="height:16px;font-size:9px">산정 중</span>' : ''}</td>
          <td class="${ym === curMonth ? 'hl' : ''}">${won(e)}</td><td>${inc ? won(inc) : '-'}</td><td>${won(inc - e)}</td>
          <td style="color:${d > 0 ? 'var(--red)' : d < 0 ? 'var(--green)' : 'var(--ink-3)'}">${prev ? (d > 0 ? '+' : '') + d.toFixed(0) + '%' : '-'}</td></tr>`;
      })
      .join('');
    const totalE = sum(monthTotals);
    const totalI = sum(all.filter((t) => t.type === 'income'));
    return `${chips}
      <section class="card" style="margin-bottom:12px">
        <div class="card-head"><span class="card-title">월별 쓴 돈</span><span class="card-label">${year}년 · ${esc(
      S.statOwner === 'all' ? '우리집 전체' : S.statOwner === 'joint' ? '공동 생활비' : myName(S.statOwner)
    )}</span></div>
        ${chart}
        <div class="card-foot-note">빗금 막대 = 이번 달(산정 중). 위 숫자는 만원 단위예요.</div>
      </section>
      <section class="card">
        <div class="card-head"><span class="card-title">월별 요약</span><span class="card-label">${year}년</span></div>
        <div class="scrollhint">← 옆으로 밀면 월별 금액을 더 볼 수 있어요</div>
        <div class="tablewrap"><table class="stat">
          <thead><tr><th>월</th><th>쓴 돈</th><th>수입</th><th>남은 돈</th><th>전월 대비</th></tr></thead>
          <tbody>${rows}<tr class="total"><td>합계</td><td>${won(totalE)}</td><td>${won(totalI)}</td><td>${won(totalI - totalE)}</td><td></td></tr></tbody>
        </table></div>
      </section>`;
  }

  /* 항목별 / 세부항목별 */
  const keyOf = (t) => (S.statView === 'sub' ? `${t.category} › ${t.subcategory}` : t.category);
  const keyMap = new Map();
  exp.forEach((t) => {
    const k = keyOf(t);
    if (!keyMap.has(k)) keyMap.set(k, { key: k, cat: t.category, vals: {} });
    const v = keyMap.get(k);
    const m = String(t.date).slice(5, 7);
    v.vals[m] = (v.vals[m] || 0) + num(t.amount);
  });
  const rowsData = Array.from(keyMap.values()).sort(
    (a, b) => sum(Object.values(b.vals)) - sum(Object.values(a.vals))
  );
  const measured = months.filter((m) => `${year}-${m}` !== curMonth);
  const avgBase = Math.max(1, measured.length);
  const grand = sum(exp);
  const colTotal = (m) => sum(exp.filter((t) => String(t.date).slice(5, 7) === m));
  const totalRow = months.reduce((a, m) => a + colTotal(m), 0);

  const head = `<tr><th>분류</th>${months
    .map((m) => `<th class="${`${year}-${m}` === curMonth ? 'hl' : ''}">${Number(m)}월</th>`)
    .join('')}<th>합계</th><th>월평균</th><th>비율</th></tr>`;

  const body = rowsData
    .map((r) => {
      const total = sum(Object.values(r.vals));
      return `<tr>
        <td><span class="nmm">${
          S.statView === 'sub'
            ? `<i style="color:${catOf(r.cat).fg}">${catOf(r.cat).i}</i>${esc(r.key)}`
            : `<i>${catOf(r.key).i}</i>${esc(r.key)}`
        }</span></td>
        ${months.map((m) => `<td class="${`${year}-${m}` === curMonth ? 'hl' : ''}">${r.vals[m] ? won(r.vals[m]) : '-'}</td>`).join('')}
        <td>${won(total)}</td><td>${won(total / avgBase)}</td><td>${((total / (grand || 1)) * 100).toFixed(1)}%</td>
      </tr>`;
    })
    .join('');

  const totalLine = `<tr class="total"><td>쓴 돈</td>${months
    .map((m) => `<td class="${`${year}-${m}` === curMonth ? 'hl' : ''}">${won(colTotal(m))}</td>`)
    .join('')}<td>${won(totalRow)}</td><td>${won(totalRow / avgBase)}</td><td>100%</td></tr>`;

  const rateRow = (label, catName) => {
    const vals = months.map((m) => {
      const t = colTotal(m);
      const v = sum(exp.filter((x) => String(x.date).slice(5, 7) === m && x.category === catName));
      return t ? ((v / t) * 100).toFixed(0) + '%' : '-';
    });
    const tv = sum(exp.filter((x) => x.category === catName));
    return `<tr class="rate"><td>${label}</td>${vals.map((v, i) => `<td class="${`${year}-${months[i]}` === curMonth ? 'hl' : ''}">${v}</td>`).join('')}
      <td></td><td>${grand ? ((tv / grand) * 100).toFixed(0) + '%' : '-'}</td><td></td></tr>`;
  };

  const note = `<div class="card-foot-note">월평균은 끝난 달만 나눠요. 산정 중인 ${Number(curMonth.slice(5, 7))}월은 빼고 계산해요.${
    S.statOwner === 'joint' ? ' 지금은 공동 생활비만 보고 있어요.' : ''
  }</div>`;

  return `${chips}
    <section class="card" style="margin-bottom:12px">
      <div class="card-head"><span class="card-title">월별 쓴 돈</span>
        <span class="card-label">${year}년 · ${esc(S.statOwner === 'all' ? '우리집 전체' : S.statOwner === 'joint' ? '공동 생활비' : myName(S.statOwner))}</span>
        <span class="card-label" style="margin-left:auto">올해 합계 <b style="color:var(--ink)">${won(totalRow)}원</b></span></div>
      ${chart}
      <div class="card-foot-note">빗금 막대 = 이번 달(산정 중). 위 숫자는 만원 단위예요.</div>
    </section>
    <section class="card">
      <div class="card-head"><span class="card-title">${S.statView === 'sub' ? '세부항목별' : '항목별'} 월별 표</span>
        <span class="card-label">합계 · 월평균 · 비율</span></div>
      <div class="scrollhint">← 옆으로 밀면 월별 금액을 더 볼 수 있어요</div>
      <div class="tablewrap"><table class="stat">
        <thead>${head}</thead>
        <tbody>${totalLine}${body}${rateRow('주거비율', '주거비')}${rateRow('식비율', '식비')}</tbody>
      </table></div>
      ${note}
    </section>`;
}

/* =============================================================================
   렌더
   ============================================================================= */
function render() {
  $('#monthLabel').textContent = ymLabel(S.month);
  $('#mobTitle').textContent = TABS[S.tab] || '홈';
  $('#pageTitle').textContent = TABS[S.tab] || '홈';
  const sub = $('#pageSub');
  if (sub) {
    if (!S.api) sub.textContent = '이 기기에만 저장 중 · 더보기에서 구글시트를 연결하면 같이 써요';
    else if (S.status === 'online') sub.textContent = '구글시트 연결됨 · 마지막 동기화 ' + (S.lastSync ? timeLabel(S.lastSync) : '방금');
    else if (S.status === 'syncing') sub.textContent = '구글시트에서 받아오는 중…';
    else sub.textContent = '연결을 기다리는 중 · 이 기기에 저장한 뒤 다시 올려요';
  }
  $$('#mainnav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
  $$('#tabbar button[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
  document.body.dataset.tab = S.tab;

  const views = { home: viewHome, ledger: viewLedger, fixed: viewFixed, accounts: viewAccounts, stats: viewStats };
  const v = $('#view');
  v.innerHTML = (views[S.tab] || viewHome)();
  bindQuickBar();
  renderStatus();
  if (S.refocus) {
    const el = $(S.refocus);
    if (el) el.focus();
    S.refocus = null;
  }
}

function renderStatus() {
  const s = S.status;
  const t = S.lastSync ? timeLabel(S.lastSync) : '';
  let txt = '';
  if (!S.api) txt = 'local';
  else if (s === 'online') txt = 'synced';
  else if (s === 'syncing') txt = 'syncing';
  else txt = 'offline';
  $('#statusLine').textContent = `v${VERSION} · ${txt}${t ? ' · ' + t : ''} · ${S.data.txs.length}건`;
}
function timeLabel(ts) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function syncBarHTML() {
  if (!S.api) {
    return `<div class="syncbar"><span class="led"></span><span class="grow"><b>로컬 모드</b> · 이 기기에만 저장돼요</span><button data-act="settings">구글시트 연결</button></div>`;
  }
  const cls = S.status === 'online' ? 'on' : S.status === 'syncing' ? 'warn' : 'err';
  const label =
    S.status === 'online'
      ? '연결됨'
      : S.status === 'syncing'
      ? '동기화 중…'
      : S.pending.length
      ? `동기화 대기 ${S.pending.length}건`
      : '연결 확인 필요';
  return `<div class="syncbar ${cls}"><span class="led"></span><span class="grow"><b>${label}</b>${
    S.lastSync ? ' · 마지막 ' + timeLabel(S.lastSync) : ''
  }</span><button data-act="sync">지금 새로고침</button><button data-act="settings">설정</button></div>`;
}

/* =============================================================================
   토스트 · 확인
   ============================================================================= */
function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'toast ' + (kind || '');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .3s, transform .3s';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 320);
  }, 2200);
}

function openModal(inner, opts = {}) {
  const wide = opts.wide !== false;
  $('#modalRoot').innerHTML = `<div class="scrim" data-act="close-modal"></div>
    <div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${inner}</div>`;
  document.body.classList.add('sheet-open');
}
function closeModal() {
  $('#modalRoot').innerHTML = '';
  document.body.classList.remove('sheet-open');
  S.entry = null;
}

function confirmModal(opts) {
  openModal(
    `<div class="sheet-head" style="padding-top:16px"><h2>${esc(opts.title || '확인')}</h2><button class="close" data-act="close-modal">닫기</button></div>
     <div class="sheet-body"><div class="muted" style="font-size:12.5px;line-height:1.7">${opts.body || ''}</div></div>
     <div class="sheet-foot"><div style="display:flex;gap:8px">
       <button class="btn-ghost" style="flex:1;height:46px;border-radius:12px" data-act="close-modal">취소</button>
       <button class="btn-primary" style="flex:1.4;height:46px;border-radius:12px;${opts.danger ? 'background:var(--red)' : ''}" data-act="confirm-ok">${esc(
      opts.okText || '확인'
    )}</button>
     </div></div>`
  );
  S.confirmFn = opts.onOk || null;
}

/* =============================================================================
   입력 시트
   ============================================================================= */
function defaultEntry() {
  const ym = S.month;
  const mi = monthInfo(ym);
  const date = ym === todayYM ? todayStr : `${ym}-${pad(Math.min(mi.day, mi.dim))}`;
  const pays = paymentsList();
  return {
    id: '',
    date,
    type: 'expense',
    amount: '',
    merchant: '',
    category: '식비',
    subcategory: '외식/배달',
    payment: pays[0] || '현금',
    owner: '공동',
    memo: '',
    manualCat: false,
    autoCat: false
  };
}

function freqCats() {
  const since = new Date(NOW.getTime() - 1000 * 60 * 60 * 24 * 60);
  const map = new Map();
  S.data.txs
    .filter((t) => t.type === 'expense' && parseDate(t.date) >= since)
    .forEach((t) => {
      const k = t.category + '|' + t.subcategory;
      map.set(k, (map.get(k) || 0) + 1);
    });
  const arr = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (!arr.length) {
    return [
      ['식비', '외식/배달'],
      ['식비', '카페/커피'],
      ['식비', '시장/마트'],
      ['생활용품비', '기타 생활용품'],
      ['교통/주유', '주유/충전'],
      ['문화생활비', '구독/멤버십']
    ];
  }
  return arr.map(([k]) => k.split('|'));
}

function entryHTML() {
  const e = S.entry;
  const isIncome = e.type === 'income';
  const pays = paymentsList();
  const cat = catOf(e.category);
  const frequent = freqCats();
  const dateVal = e.date || todayStr;

  return `<div class="sheet-grip"></div>
  <div class="sheet-head"><h2>입력</h2><button class="close" data-act="close-modal">닫기</button></div>
  <div class="sheet-body">
    <div class="seg" style="width:100%;background:#efe9dd">
      <button data-act="e-type" data-v="expense" class="${!isIncome ? 'on' : ''}" style="flex:1">지출</button>
      <button data-act="e-type" data-v="income" class="${isIncome ? 'on' : ''}" style="flex:1">수입 (환불·이자 등)</button>
    </div>

    <div class="fsect">
      <div class="lbl">금액</div>
      <div class="money-input"><input id="e-amount" class="num" inputmode="numeric" value="${
        e.amount ? won(e.amount) : ''
      }" placeholder="0" autocomplete="off" /><span class="won">원</span></div>
      <div class="quick-amts">
        <button data-act="e-plus" data-v="1000">+1천</button>
        <button data-act="e-plus" data-v="5000">+5천</button>
        <button data-act="e-plus" data-v="10000">+1만</button>
        <button data-act="e-plus" data-v="50000">+5만</button>
      </div>
    </div>

    <div class="fsect">
      <div class="lbl">내용</div>
      <input class="text-input" id="e-name" value="${esc(e.merchant)}" placeholder="예: 스타벅스" autocomplete="off" />
    </div>

    <div class="fsect">
      <div class="lbl">말로 입력 <span class="hint">예: "오늘 이마트 8만7천원 삼성카드"</span></div>
      <div class="voice-row">
        <button class="btn-ghost ${S.voice && S.voice.on ? 'on' : ''}" id="e-voice-btn" data-act="e-voice" aria-pressed="${
          S.voice && S.voice.on ? 'true' : 'false'
        }">${S.voice && S.voice.on ? '⏹ 듣는 중…' : '🎤 말로 입력'}</button>
        <input class="text-input" id="e-voice-text" placeholder="문장을 직접 입력해도 돼요" autocomplete="off" />
        <button class="btn-ghost" data-act="e-voice-go">넣기</button>
      </div>
    </div>

    ${receiptHTML()}

    <div class="fsect">
      <div class="lbl">날짜</div>
      <input type="date" class="date-input" id="e-date" value="${dateVal}" />
    </div>

    <div class="fsect">
      <div class="lbl">분류 <span class="hint">자주 쓰는 분류</span></div>
      <div class="chips">${frequent
        .map(
          ([c, s]) =>
            `<button class="chip ${e.category === c && e.subcategory === s ? 'on' : ''}" data-act="e-quick" data-cat="${esc(
              c
            )}" data-sub="${esc(s)}">${catOf(c).i} ${esc(s)}</button>`
        )
        .join('')}</div>
    </div>

    <div class="fsect">
      <div class="lbl">대분류 <span class="hint autocat" id="e-autocat" style="display:${e.autoCat ? 'inline-flex' : 'none'}">✨ 자동 분류</span></div>
      <div class="chips strong">${CATS.map(
        (c) => `<button class="chip plain ${e.category === c.n ? 'on' : ''}" data-act="e-cat" data-v="${esc(c.n)}">${c.i} ${esc(c.n)}</button>`
      ).join('')}</div>
    </div>

    <div class="fsect">
      <div class="lbl">세부 분류 <span class="hint" id="e-sub-hint">${esc(cat.n)}</span></div>
      <div class="chips" id="e-sub-chips">${cat.subs
        .map(
          (s) => `<button class="chip plain ${e.subcategory === s ? 'on' : ''}" data-act="e-sub" data-v="${esc(s)}">${esc(s)}</button>`
        )
        .join('')}</div>
    </div>

    <div class="fsect">
      <div class="lbl">결제수단 · 사용자</div>
      <div class="paysel">
        <div class="pay-cell">
          <select id="e-pay">${pays.map((p) => `<option ${p === e.payment ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
          <button class="pay-add" data-act="e-pay-add" aria-label="결제수단 추가" title="새 카드·결제수단 추가">+</button>
        </div>
        <input id="e-memo" value="${esc(e.memo)}" placeholder="메모 (선택)" />
      </div>
      ${S.payAddOpen
        ? `<div class="pay-new-row">
            <input class="text-input" id="e-pay-new" placeholder="새 카드·결제수단 이름 (예: 삼성카드)" autocomplete="off" />
            <button class="btn-primary" data-act="e-pay-save">추가</button>
          </div>`
        : ''}
      <div class="own-pick" style="margin-top:8px">
        ${['아내', '남편', '공동']
          .map(
            (o) =>
              `<button data-act="e-owner" data-v="${o}" class="${e.owner === o ? 'on' : ''}">${avatar(o, 'sm')} ${esc(myName(o))}</button>`
          )
          .join('')}
      </div>
    </div>
  </div>
  <div class="sheet-foot">
    <div class="lead">${e.amount ? won(e.amount) + '원' : '금액을 입력해 주세요'} · ${esc(cat.n)}${
    e.subcategory ? ' › ' + esc(e.subcategory) : ''
  }${e.id ? ' · 수정' : ''}</div>
    <div style="display:flex;gap:8px">
      ${e.id ? `<button class="btn-ghost danger" style="height:48px;padding:0 16px;border-radius:14px" data-act="e-delete">삭제</button>` : ''}
      <button class="btn-primary full" style="flex:1" data-act="e-save">저장하기</button>
    </div>
  </div>`;
}

function openEntry(tx) {
  S.payAddOpen = false;
  S.receipt = freshReceiptState();
  S.entry = tx
    ? {
        id: tx.id,
        date: tx.date,
        type: tx.type,
        amount: String(tx.amount),
        merchant: tx.merchant,
        category: tx.category,
        subcategory: tx.subcategory,
        payment: tx.payment,
        owner: tx.owner,
        memo: tx.memo || '',
        manualCat: true,
        autoCat: false
      }
    : defaultEntry();
  openModal(entryHTML());
  setTimeout(() => {
    const a = $('#e-amount');
    if (a && !S.entry.id) a.focus();
  }, 60);
}

function syncEntryFromDOM() {
  const e = S.entry;
  if (!e) return;
  const a = $('#e-amount');
  const n = $('#e-name');
  const d = $('#e-date');
  const p = $('#e-pay');
  const m = $('#e-memo');
  if (a) e.amount = String(num(a.value));
  if (n) e.merchant = n.value;
  if (d && d.value) e.date = d.value;
  if (p) e.payment = p.value;
  if (m) e.memo = m.value;
}

function rerenderEntry() {
  syncEntryFromDOM();
  const sheet = $('#modalRoot .sheet');
  if (!sheet) return;
  const body = sheet.querySelector('.sheet-body');
  const top = body ? body.scrollTop : 0;
  sheet.innerHTML = entryHTML();
  const next = sheet.querySelector('.sheet-body');
  if (next) next.scrollTop = top;
}

function updateEntryLead() {
  const lead = $('#modalRoot .sheet-foot .lead');
  if (!lead || !S.entry) return;
  syncEntryFromDOM();
  const e = S.entry;
  const c = catOf(e.category);
  lead.innerHTML = `${e.amount ? won(e.amount) + '원' : '금액을 입력해 주세요'} · ${esc(c.n)}${
    e.subcategory ? ' › ' + esc(e.subcategory) : ''
  }${e.id ? ' · 수정' : ''}`;
}

function saveEntry() {
  syncEntryFromDOM();
  const e = S.entry;
  const amount = num(e.amount);
  if (!amount) {
    toast('금액을 입력해 주세요', 'err');
    const a = $('#e-amount');
    if (a) a.focus();
    return;
  }
  const tx = {
    id: e.id || undefined,
    date: e.date,
    type: e.type,
    merchant: e.merchant.trim() || e.subcategory || e.category,
    amount,
    category: e.category,
    subcategory: e.subcategory,
    payment: e.payment,
    owner: e.owner,
    memo: e.memo || ''
  };
  const editing = !!e.id;
  closeModal();
  act({ action: editing ? 'update_tx' : 'add_tx', tx: normTx(tx) });
  toast(editing ? '수정했어요' : amount ? won(amount) + '원 기록했어요' : '저장했어요', 'ok');
}

/* =============================================================================
   설정 시트
   ============================================================================= */
function settingsHTML() {
  const link = (() => {
    if (!S.api) return '';
    const u = new URL(location.href);
    u.searchParams.set('api', S.api);
    return u.toString();
  })();
  return `<div class="sheet-grip"></div>
  <div class="sheet-head"><h2>더보기 · 설정</h2><button class="close" data-act="close-modal">닫기</button></div>
  <div class="sheet-body">
    ${syncBarHTML()}

    <div class="fsect">
      <div class="lbl">바로 가기</div>
      <div class="chips">${Object.keys(TABS)
        .map((k) => `<button class="chip plain ${S.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${TABS[k]}</button>`)
        .join('')}</div>
    </div>

    <div class="fsect">
      <div class="lbl">구글시트 연결 <span class="hint">Apps Script 웹앱 URL</span></div>
      <input class="text-input" id="s-api" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(S.api)}" />
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button class="btn-primary" style="height:36px;font-size:12.5px" data-act="save-api">저장하고 연결</button>
        <button class="btn-ghost" data-act="sync">지금 새로고침</button>
        <button class="btn-ghost" data-act="test-api">연결 테스트</button>
        ${S.api ? `<button class="btn-ghost danger" data-act="clear-api">연결 해제</button>` : ''}
      </div>
      ${S.api ? `<div class="field" style="margin-top:12px"><label>신랑분께 보낼 링크 (이 주소를 열면 자동 연결)</label>
        <div style="display:flex;gap:6px"><input class="text-input" id="s-link" readonly value="${esc(link)}" style="flex:1;font-size:11px" />
        <button class="btn-ghost" data-act="copy-link" style="flex:none">복사</button></div></div>` : ''}
    </div>

    <details class="help" open>
      <summary>구글시트 준비 순서 (한 번만)</summary>
      <ol>
        <li>구글시트를 열고 <b>확장 프로그램 → Apps Script</b>를 눌러요.</li>
        <li>받은 <b>apps-script-Code.gs</b> 내용을 통째로 붙여 넣고 저장해요.</li>
        <li>오른쪽 위 <b>배포 → 새 배포</b>, 유형은 <b>웹 앱</b>.</li>
        <li>실행 계정은 내 계정, 액세스 권한은 <b>모든 사용자</b>로 두고 배포해요.</li>
        <li>나오는 <b>웹 앱 URL</b>(/exec로 끝남)을 위 칸에 붙여 넣고 저장해요.</li>
        <li>처음 한 번 권한 승인 창이 뜨면 허용해 주세요.</li>
      </ol>
    </details>

    <div class="fsect">
      <div class="lbl">데이터</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn-ghost" data-act="csv-export">CSV 내보내기</button>
        <label class="btn-ghost" style="cursor:pointer">CSV 가져오기<input type="file" id="csvFile2" accept=".csv,text/csv" hidden /></label>
        <button class="btn-ghost" data-act="seed-demo">예시 데이터 보기</button>
        <button class="btn-ghost danger" data-act="reset-all">전부 지우기</button>
      </div>
      <div class="hint" style="margin-top:8px">${S.demo ? '지금은 예시 데이터(로컬 전용)로 보고 있어요.' : '예시 데이터는 이 기기에만 들어가고 구글시트로는 가지 않아요.'}</div>
    </div>

    <div class="fsect">
      <div class="lbl">이번 달</div>
      <div class="field"><label>보고 있는 달</label>
        <button class="btn-ghost" style="height:40px;justify-content:space-between;width:100%" data-act="month-pick">
          <span>${ymLabel(S.month)}</span><span style="color:var(--ink-3)">바꾸기 ›</span></button></div>
    </div>

    <div class="card-foot-note" style="margin-top:18px;padding-top:12px;border-top:1px solid var(--line-2)">
      우리집 가계부 v${VERSION} · ${S.data.txs.length}건 · ${S.data.fixed.length}개 고정지출 ·
      ${S.api ? (S.status === 'online' ? '구글시트 연결됨' : '구글시트 연결 대기') : '이 기기에만 저장'}
    </div>
  </div>
  <div class="sheet-foot"><div style="display:flex;gap:8px">
    <button class="btn-ghost" style="flex:1;height:46px;border-radius:12px" data-act="close-modal">닫기</button>
  </div></div>`;
}

function openSettings() {
  openModal(settingsHTML());
}

/* =============================================================================
   폼: 고정지출 · 계좌 · 월 선택 · CSV
   ============================================================================= */
function fixedFormHTML(f) {
  const isNew = !f || !f.id;
  const fem = f || { name: '', amount: '', day: 1, payment: paymentsList()[0] || '현금', category: '주거비', subcategory: '관리비', owner: '공동', active: true };
  const cat = catOf(fem.category);
  return `<div class="sheet-grip"></div>
  <div class="sheet-head"><h2>${isNew ? '고정지출 추가' : '고정지출 수정'}</h2><button class="close" data-act="close-modal">닫기</button></div>
  <div class="sheet-body">
    <input type="hidden" id="f-id" value="${esc(fem.id || '')}" />
    <div class="field"><label>이름</label><input id="f-name" value="${esc(fem.name)}" placeholder="예: 관리비" /></div>
    <div class="field-row">
      <div class="field"><label>금액</label><input id="f-amount" class="num" inputmode="numeric" value="${num(fem.amount) || ''}" placeholder="0" /></div>
      <div class="field"><label>결제일</label><input id="f-day" class="num" inputmode="numeric" value="${fem.day || 1}" /></div>
    </div>
    <div class="field"><label>결제수단</label>
      <select id="f-pay">${paymentsList().map((p) => `<option ${p === fem.payment ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>
    <div class="field-row">
      <div class="field"><label>대분류</label><select id="f-cat">${CATS.map(
        (c) => `<option ${c.n === fem.category ? 'selected' : ''}>${esc(c.n)}</option>`
      ).join('')}</select></div>
      <div class="field"><label>세부</label><select id="f-sub">${cat.subs
        .map((s) => `<option ${s === fem.subcategory ? 'selected' : ''}>${esc(s)}</option>`)
        .join('')}</select></div>
    </div>
    <div class="field"><label>담당</label>
      <select id="f-owner">${['아내', '남편', '공동'].map((o) => `<option value="${o}" ${o === fem.owner ? 'selected' : ''}>${esc(myName(o))}</option>`).join('')}</select></div>
    <div class="field"><label style="display:flex;align-items:center;gap:8px">사용
      <button class="switch ${fem.active ? 'on' : ''}" id="f-active" type="button"></button></label></div>
  </div>
  <div class="sheet-foot"><div style="display:flex;gap:8px">
    ${!isNew ? '<button class="btn-ghost danger" style="height:48px;border-radius:14px;padding:0 16px" data-act="del-fixed" data-id="' + esc(fem.id) + '">삭제</button>' : ''}
    <button class="btn-primary full" style="flex:1" data-act="save-fixed">저장</button>
  </div></div>`;
}

function openFixedForm(f) {
  openModal(fixedFormHTML(f));
}

function accFormHTML(a) {
  const isNew = !a || !a.id;
  const m = a || { name: '', type: '카드', owner: '공동', target_amount: '', note: '' };
  return `<div class="sheet-grip"></div>
  <div class="sheet-head"><h2>${isNew ? '카드·계좌 추가' : '카드·계좌 수정'}</h2><button class="close" data-act="close-modal">닫기</button></div>
  <div class="sheet-body">
    <input type="hidden" id="a-id" value="${esc(m.id || '')}" />
    <div class="field"><label>이름 (결제수단과 같게)</label><input id="a-name" value="${esc(m.name)}" placeholder="예: 하나카드" /></div>
    <div class="field-row">
      <div class="field"><label>종류</label><select id="a-type">${['카드', '계좌', '페이']
        .map((t) => `<option ${t === m.type ? 'selected' : ''}>${t}</option>`)
        .join('')}</select></div>
      <div class="field"><label>사용자</label><select id="a-owner">${['아내', '남편', '공동']
        .map((o) => `<option value="${o}" ${o === m.owner ? 'selected' : ''}>${esc(myName(o))}</option>`)
        .join('')}</select></div>
    </div>
    <div class="field"><label>최소실적 목표 (카드만)</label><input id="a-target" class="num" inputmode="numeric" value="${
      num(m.target_amount) || ''
    }" placeholder="예: 700000" /><span class="hint">비워 두면 목표 없이 사용액만 보여 줘요.</span></div>
    <div class="field"><label>메모</label><input id="a-note" value="${esc(m.note)}" placeholder="예: 생활비 전용" /></div>
  </div>
  <div class="sheet-foot"><div style="display:flex;gap:8px">
    ${!isNew ? '<button class="btn-ghost danger" style="height:48px;border-radius:14px;padding:0 16px" data-act="del-acc" data-id="' + esc(m.id) + '">삭제</button>' : ''}
    <button class="btn-primary full" style="flex:1" data-act="save-acc">저장</button>
  </div></div>`;
}

function openAccForm(a) {
  openModal(accFormHTML(a));
}

function openMonthPicker() {
  const { y, m } = monthInfo(S.month);
  const years = [y - 1, y, y + 1];
  openModal(
    `<div class="sheet-head" style="padding-top:16px"><h2>어느 달을 볼까요</h2><button class="close" data-act="close-modal">닫기</button></div>
    <div class="sheet-body">
      <div class="chips" style="margin-bottom:14px">${years
        .map((yy) => `<button class="chip ${yy === y ? 'on' : ''}" data-act="pick-year" data-v="${yy}">${yy}년</button>`)
        .join('')}</div>
      <div class="chips strong">${Array.from({ length: 12 }, (_, i) => i + 1)
        .map((mm) => `<button class="chip plain ${mm === m ? 'on' : ''}" data-act="pick-month" data-v="${y}-${pad(mm)}">${mm}월</button>`)
        .join('')}</div>
    </div>`,
    { wide: false }
  );
}

function openShareEditor(owner) {
  const isW = owner === '아내';
  const v = num(st(isW ? 'wife_share' : 'husband_share'));
  openModal(
    `<div class="sheet-head" style="padding-top:16px"><h2>${esc(myName(owner))} 생활비</h2><button class="close" data-act="close-modal">닫기</button></div>
    <div class="sheet-body">
      <div class="field"><label>매달 1일 넣는 금액</label>
        <input id="sh-amount" class="num" inputmode="numeric" value="${v || ''}" placeholder="예: 2000000" /></div>
      <div class="hint">홈의 '${esc(myName(owner))}' 분담액이 바뀌어요.</div>
    </div>
    <div class="sheet-foot"><button class="btn-primary full" data-act="save-share" data-owner="${owner}">저장</button></div>`,
    { wide: false }
  );
  setTimeout(() => $('#sh-amount') && $('#sh-amount').focus(), 50);
}

/* ---------------------------------- CSV ---------------------------------- */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',' || c === '\t') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else if (c === '\r') {
      /* skip */
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

function csvToTxs(text) {
  const rows = parseCSV(text);
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const find = (...names) => {
    for (const n of names) {
      const i = head.indexOf(n.toLowerCase());
      if (i >= 0) return i;
    }
    return -1;
  };
  const hasHeader = find('date', '날짜') >= 0;
  const idx = hasHeader
    ? {
        date: find('date', '날짜'),
        merchant: find('merchant', 'name', '내용', '가맹점'),
        amount: find('amount', '금액'),
        type: find('type', '구분'),
        category: find('category', '대분류', '카테고리'),
        sub: find('subcategory', '중분류', '세부'),
        payment: find('payment', '결제수단'),
        owner: find('owner', '사용자', '담당'),
        memo: find('memo', '비고', '메모')
      }
    : { date: 0, merchant: 1, amount: 2, category: 3, sub: 4, payment: 5, owner: 6, memo: 7 };
  const out = [];
  rows.slice(hasHeader ? 1 : 0).forEach((r) => {
    const get = (i) => (i >= 0 && r[i] != null ? String(r[i]).trim() : '');
    let date = get(idx.date).replace(/[./]/g, '-');
    const dm = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(date);
    if (dm) date = `${dm[1]}-${pad(dm[2])}-${pad(dm[3])}`;
    else if (/^\d{1,2}-\d{1,2}$/.test(date)) date = `${todayYM}-${pad(date.split('-')[1])}`;
    const amount = num(get(idx.amount));
    if (!amount) return;
    const typeRaw = get(idx.type);
    out.push(
      normTx({
        date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayStr,
        type: /수입|income/i.test(typeRaw) || amount < 0 ? 'income' : 'expense',
        merchant: get(idx.merchant),
        amount: Math.abs(amount),
        category: get(idx.category) || '기타',
        subcategory: get(idx.sub) || '기타',
        payment: get(idx.payment),
        owner: OWNERS.includes(get(idx.owner)) ? get(idx.owner) : '공동',
        memo: get(idx.memo)
      })
    );
  });
  return out;
}

function downloadCSV() {
  const head = ['date', 'type', 'merchant', 'amount', 'category', 'subcategory', 'payment', 'owner', 'memo'];
  const esc2 = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [head.join(',')].concat(
    S.data.txs
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((t) => [t.date, t.type, t.merchant, t.amount, t.category, t.subcategory, t.payment, t.owner, t.memo].map(esc2).join(','))
  );
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `우리집가계부_${S.month}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

function handleCSVFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const txs = csvToTxs(String(reader.result || ''));
      if (!txs.length) {
        toast('가져올 줄을 찾지 못했어요. 날짜·내용·금액 열을 확인해 주세요.', 'err');
        return;
      }
      closeModal();
      act({ action: 'bulk_add_tx', txs });
      toast(txs.length + '건을 가져왔어요', 'ok');
    } catch (e) {
      toast('CSV를 읽지 못했어요', 'err');
    }
  };
  reader.readAsText(file, 'utf-8');
}

/* =============================================================================
   예시 데이터
   ============================================================================= */
function seedDemo() {
  const M = S.month;
  const months = [shiftMonth(M, -3), shiftMonth(M, -2), shiftMonth(M, -1)];
  const txs = [];

  const mk = (date, merchant, amount, category, subcategory, payment, owner, memo) =>
    txs.push(
      normTx({
        date,
        type: 'expense',
        merchant,
        amount,
        category,
        subcategory,
        payment,
        owner,
        memo: memo || ''
      })
    );

  months.forEach((ym, idx) => {
    const d = (n) => `${ym}-${pad(n)}`;
    mk(d(1), '10월 관리비', 358100 + idx * 2000, '주거비', '관리비', '하나카드', '공동', '고정지출');
    mk(d(1), '대출 원리금', 1870000, '주거비', '대출이자', '남편 카드', '공동', '고정지출');
    mk(d(3), '이마트 장보기', 132000 + idx * 4000, '식비', '시장/마트', '하나카드', '아내');
    mk(d(5), '넷플릭스', 15300, '문화생활비', '구독/멤버십', '하나카드', '아내', '고정지출');
    mk(d(6), '배달의민족', 46800, '식비', '외식/배달', '남편 카드', '남편');
    mk(d(8), '동네 정육점', 71000, '식비', '시장/마트', '하나카드', '아내');
    mk(d(9), '스타벅스', 12300, '식비', '카페/커피', '하나카드', '아내');
    mk(d(11), '쿠팡', 38900, '생활용품비', '기타 생활용품', '하나카드', '아내');
    mk(d(12), '유튜브 프리미엄', 14900, '문화생활비', '구독/멤버십', '하나카드', '아내', '고정지출');
    mk(d(14), 'SK브로드밴드', 62900, '주거비', '인터넷/통신', '남편 카드', '공동');
    mk(d(16), '온누리약국', 13800, '의료비', '병원/약국', '하나카드', '아내');
    mk(d(18), 'GS칼텍스', 72000, '교통/주유', '주유/충전', '남편 카드', '남편');
    mk(d(19), '이마트', 94600, '식비', '시장/마트', '하나카드', '아내');
    mk(d(21), '배달의민족', 51200, '식비', '외식/배달', '남편 카드', '남편');
    mk(d(22), '도시가스', 65000, '주거비', '도시가스', '하나카드', '공동', '고정지출');
    mk(d(23), '다이소', 24800, '생활용품비', '주방/욕실', '하나카드', '아내');
    mk(d(24), '쿠팡이츠', 38200, '식비', '외식/배달', '남편 카드', '남편');
    mk(d(25), '쿠팡 로켓와우', 7890, '문화생활비', '구독/멤버십', '국민카드', '공동', '고정지출');
    mk(d(26), '어린이집', 525000, '교육/육아', '어린이집', '국민카드', '공동', '고정지출');
    mk(d(27), '동네 정육점', 64500, '식비', '시장/마트', '하나카드', '아내');
  });

  const t = (date, merchant, amount, category, subcategory, payment, owner, memo) =>
    txs.push(normTx({ date, type: 'expense', merchant, amount, category, subcategory, payment, owner, memo }));

  /* 이번 달: 참고 디자인과 같은 결 */
  t(`${M}-01`, '10월 관리비', 362100, '주거비', '관리비', '하나카드', '공동', '고정지출');
  t(`${M}-01`, 'GS칼텍스', 37000, '교통/주유', '주유/충전', '남편 카드', '남편');
  t(`${M}-02`, '쿠팡이츠', 24200, '식비', '외식/배달', '남편 카드', '남편');
  t(`${M}-02`, '배달의민족', 22900, '식비', '외식/배달', '남편 카드', '남편');
  t(`${M}-02`, '메가커피', 12300, '식비', '카페/커피', '하나카드', '아내');
  t(`${M}-02`, '쿠팡', 15000, '생활용품비', '주방/욕실', '하나카드', '아내');
  t(`${M}-03`, '쿠팡', 34200, '생활용품비', '기타 생활용품', '하나카드', '아내');
  t(`${M}-04`, '동네 정육점', 71000, '식비', '시장/마트', '하나카드', '아내');
  t(`${M}-04`, '파스타집', 60800, '식비', '외식/배달', '남편 카드', '남편');
  t(`${M}-05`, '배달의민족', 51200, '식비', '외식/배달', '남편 카드', '남편');
  t(`${M}-06`, '쿠팡 로켓배송', 56000, '식비', '시장/마트', '하나카드', '아내');
  t(`${M}-06`, '다이소', 45600, '생활용품비', '기타 생활용품', '하나카드', '아내');
  t(`${M}-06`, 'SK브로드밴드', 62900, '주거비', '인터넷/통신', '남편 카드', '공동');
  t(`${M}-08`, '이마트 성수점', 70300, '식비', '시장/마트', '하나카드', '아내');
  t(`${M}-09`, '배달의민족', 29300, '식비', '외식/배달', '남편 카드', '남편');
  t(`${M}-10`, '쿠팡이츠', 41200, '식비', '외식/배달', '남편 카드', '남편');
  t(`${M}-10`, '넷플릭스', 15300, '문화생활비', '구독/멤버십', '하나카드', '아내', '고정지출');
  t(`${M}-10`, '온누리약국', 12000, '의료비', '병원/약국', '하나카드', '아내');

  const fixed = [
    { name: '유튜브 프리미엄', amount: 14900, day: 12, payment: '하나카드', category: '문화생활비', subcategory: '구독/멤버십', owner: '아내', active: true, last_recorded_ym: shiftMonth(M, -1) },
    { name: '관리비', amount: 362100, day: 1, payment: '하나카드', category: '주거비', subcategory: '관리비', owner: '공동', active: true, last_recorded_ym: M },
    { name: '넷플릭스', amount: 15300, day: 10, payment: '하나카드', category: '문화생활비', subcategory: '구독/멤버십', owner: '아내', active: true, last_recorded_ym: M },
    { name: '대출 원리금', amount: 1870000, day: 25, payment: '남편 카드', category: '주거비', subcategory: '대출이자', owner: '공동', active: true, last_recorded_ym: shiftMonth(M, -1) },
    { name: '도시가스', amount: 65000, day: 22, payment: '하나카드', category: '주거비', subcategory: '도시가스', owner: '공동', active: true, last_recorded_ym: shiftMonth(M, -1) },
    { name: '쿠팡 로켓와우', amount: 7890, day: 25, payment: '국민카드', category: '문화생활비', subcategory: '구독/멤버십', owner: '공동', active: true, last_recorded_ym: shiftMonth(M, -1) },
    { name: '어린이집', amount: 525000, day: 5, payment: '국민카드', category: '교육/육아', subcategory: '어린이집', owner: '공동', active: true, last_recorded_ym: M }
  ].map(normFixed);

  const accounts = [
    { name: '하나카드', type: '카드', owner: '아내', target_amount: 700000, note: '생활비 전용' },
    { name: '남편 카드', type: '카드', owner: '남편', target_amount: 0, note: '' },
    { name: '국민카드', type: '카드', owner: '공동', target_amount: 500000, note: '고정지출' },
    { name: '공동 통장', type: '계좌', owner: '공동', target_amount: 0, note: '생활비 입금' },
    { name: '네이버페이', type: '페이', owner: '아내', target_amount: 0, note: '' }
  ].map(normAccount);

  const settings = {
    wife_name: '언이',
    husband_name: '호야',
    monthly_budget: '4000000',
    wife_share: '2000000',
    husband_share: '2000000',
    wife_salary: '4800000',
    husband_salary: '5200000',
    'budget:식비': '900000',
    'budget:주거비': '2320000',
    'budget:생활용품비': '300000',
    'budget:문화생활비': '150000'
  };

  S.data = { txs, fixed, settings, accounts };
  S.demo = true;
  LS.setRaw('hb.demo', '1');
  saveData();
  render();
}

/* =============================================================================
   이벤트
   ============================================================================= */
function isTyping(el) {
  if (!el) return false;
  const t = (el.tagName || '').toLowerCase();
  return t === 'input' || t === 'select' || t === 'textarea' || el.isContentEditable;
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act_ = el.dataset.act;

  /* 공통 */
  if (act_ === 'tab') {
    if ($('#modalRoot .sheet')) closeModal();
    S.tab = el.dataset.tab || 'home';
    if (S.tab === 'stats') S.statYear = Number(S.month.slice(0, 4));
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (act_ === 'prev-month' || act_ === 'next-month') {
    S.month = shiftMonth(S.month, act_ === 'prev-month' ? -1 : 1);
    if (S.tab === 'stats') S.statYear = Number(S.month.slice(0, 4));
    render();
    return;
  }
  if (act_ === 'month-pick') return openMonthPicker();
  if (act_ === 'pick-month') {
    S.month = el.dataset.v;
    if (S.tab === 'stats') S.statYear = Number(S.month.slice(0, 4));
    closeModal();
    render();
    return;
  }
  if (act_ === 'pick-year') {
    const y = el.dataset.v;
    S.month = `${y}-${S.month.slice(5)}`;
    if (S.tab === 'stats') S.statYear = Number(y);
    closeModal();
    render();
    return;
  }
  if (act_ === 'add') return openEntry(null);
  if (act_ === 'edit') {
    const tx = S.data.txs.find((t) => t.id === el.dataset.id);
    if (tx) openEntry(tx);
    return;
  }
  if (act_ === 'sync') return refresh(false);
  if (act_ === 'settings') return openSettings();
  if (act_ === 'close-modal') return closeModal();
  if (act_ === 'confirm-ok') {
    const fn = S.confirmFn;
    S.confirmFn = null;
    closeModal();
    if (fn) fn();
    return;
  }

  /* 입력 시트 */
  if (act_ === 'e-type') {
    S.entry.type = el.dataset.v;
    rerenderEntry();
    return;
  }
  if (act_ === 'e-plus') {
    syncEntryFromDOM();
    const nextAmt = num(S.entry.amount) + num(el.dataset.v);
    S.entry.amount = String(nextAmt);
    const amtEl = $('#e-amount');
    if (amtEl) amtEl.value = nextAmt ? won(nextAmt) : '';
    updateEntryLead();
    return;
  }
  if (act_ === 'e-quick') {
    syncEntryFromDOM();
    S.entry.category = el.dataset.cat;
    S.entry.subcategory = el.dataset.sub;
    S.entry.manualCat = true;
    S.entry.autoCat = false;
    rerenderEntry();
    return;
  }
  if (act_ === 'e-cat') {
    syncEntryFromDOM();
    S.entry.category = el.dataset.v;
    S.entry.subcategory = (catOf(el.dataset.v).subs || ['기타'])[0];
    S.entry.manualCat = true;
    S.entry.autoCat = false;
    rerenderEntry();
    return;
  }
  if (act_ === 'e-sub') {
    syncEntryFromDOM();
    S.entry.subcategory = el.dataset.v;
    S.entry.manualCat = true;
    S.entry.autoCat = false;
    rerenderEntry();
    return;
  }
  if (act_ === 'e-owner') {
    syncEntryFromDOM();
    S.entry.owner = el.dataset.v;
    rerenderEntry();
    return;
  }
  if (act_ === 'e-save') return saveEntry();
  if (act_ === 'e-voice') return startVoice('entry');
  if (act_ === 'e-voice-go') {
    const t = $('#e-voice-text');
    const v = t ? t.value : '';
    if (t) t.value = '';
    return handleVoiceText(v, 'entry');
  }
  if (act_ === 'e-receipt-apply') {
    const t = $('#e-receipt-text');
    const text = t ? t.value : S.receipt.text;
    S.receipt.text = text;
    if (!String(text || '').trim()) {
      toast('고칠 글자가 비어 있어요', 'err');
      return;
    }
    const p = parseReceiptText(text, S.receipt.hints || null);
    S.receipt.parsed = p;
    S.receipt.summary = p.summary;
    S.receipt.error = p.ok ? '' : '이 글자에서는 금액·가게를 찾지 못했어요';
    applyReceiptToEntry(p);
    rerenderEntry();
    toast(p.ok ? '읽은 내용으로 다시 채웠어요' : '금액·가게를 찾지 못했어요', p.ok ? 'ok' : 'err');
    return;
  }
  if (act_ === 'e-pay-add') {
    syncEntryFromDOM();
    S.payAddOpen = true;
    rerenderEntry();
    setTimeout(() => {
      const el = $('#e-pay-new');
      if (el) el.focus();
    }, 60);
    return;
  }
  if (act_ === 'e-pay-save') {
    const input = $('#e-pay-new');
    const name = input ? input.value.trim() : '';
    if (!name) {
      toast('카드·결제수단 이름을 입력해 주세요', 'err');
      if (input) input.focus();
      return;
    }
    syncEntryFromDOM();
    const exists = S.data.accounts.find((a) => a.name === name);
    if (!exists) {
      act({ action: 'save_account', account: normAccount({ name, type: /페이/.test(name) ? '페이' : '카드', owner: '공동' }) });
    }
    S.payAddOpen = false;
    if (S.entry) {
      S.entry.payment = name;
      openModal(entryHTML());
    }
    toast(name + ' 결제수단을 추가했어요', 'ok');
    return;
  }
  if (act_ === 'qa-voice') {
    const qi = $('#qa-name');
    const visible = qi && (qi.offsetWidth || qi.offsetHeight || qi.getClientRects().length);
    if (visible) {
      startVoice('quick');
    } else {
      openEntry(null);
      setTimeout(() => startVoice('entry'), 140);
    }
    return;
  }
  if (act_ === 'e-delete') {
    const id = S.entry && S.entry.id;
    closeModal();
    confirmModal({
      title: '이 기록을 지울까요?',
      body: '지우면 되돌릴 수 없어요.',
      okText: '지우기',
      danger: true,
      onOk: () => {
        act({ action: 'delete_tx', id });
        toast('지웠어요', 'ok');
      }
    });
    return;
  }

  /* 빠른 입력 */
  if (act_ === 'quick-add') return quickAdd();
  if (act_ === 'ftype') {
    S.type = el.dataset.v;
    render();
    return;
  }
  if (act_ === 'toggle-search') {
    S.search = !S.search;
    render();
    if (S.search) setTimeout(() => $('#searchbox') && $('#searchbox').focus(), 30);
    return;
  }
  if (act_ === 'record-fixed') {
    const id = el.dataset.id;
    recordFixed(id, el);
    return;
  }

  /* 설정 */
  if (act_ === 'save-settings') {
    const settings = {};
    $$('[data-setting]').forEach((inp) => {
      const k = inp.dataset.setting;
      const v = inp.value.trim();
      settings[k] = /(salary|share|budget)/.test(k) ? String(num(v)) : v;
    });
    act({ action: 'save_settings', settings });
    toast('설정을 저장했어요', 'ok');
    return;
  }
  if (act_ === 'set-share') return openShareEditor(el.dataset.owner);
  if (act_ === 'save-share') {
    const owner = el.dataset.owner;
    const v = num($('#sh-amount').value);
    closeModal();
    act({ action: 'save_settings', settings: { [owner === '아내' ? 'wife_share' : 'husband_share']: String(v) } });
    toast('분담액을 바꿨어요', 'ok');
    return;
  }
  if (act_ === 'add-fixed') return openFixedForm(null);
  if (act_ === 'edit-fixed') {
    const f = S.data.fixed.find((x) => x.id === el.dataset.id);
    if (f) openFixedForm(f);
    return;
  }
  if (act_ === 'toggle-fixed') {
    const f = S.data.fixed.find((x) => x.id === el.dataset.id);
    if (!f) return;
    act({ action: 'save_fixed', fixed: Object.assign({}, f, { active: !f.active }) });
    return;
  }
  if (act_ === 'del-fixed') {
    const id = el.dataset.id || ($('#f-id') && $('#f-id').value);
    closeModal();
    confirmModal({
      title: '고정지출을 지울까요?',
      body: '이미 기록된 지출은 그대로 남아요.',
      okText: '지우기',
      danger: true,
      onOk: () => {
        act({ action: 'delete_fixed', id });
        toast('지웠어요', 'ok');
      }
    });
    return;
  }
  if (act_ === 'save-fixed') {
    const active = $('#f-active').classList.contains('on');
    const f = {
      id: $('#f-id').value || undefined,
      name: $('#f-name').value.trim(),
      amount: num($('#f-amount').value),
      day: num($('#f-day').value) || 1,
      payment: $('#f-pay').value,
      category: $('#f-cat').value,
      subcategory: $('#f-sub').value,
      owner: $('#f-owner').value,
      active
    };
    if (!f.name || !f.amount) {
      toast('이름과 금액을 넣어 주세요', 'err');
      return;
    }
    const prev = S.data.fixed.find((x) => x.id === f.id);
    if (prev) f.last_recorded_ym = prev.last_recorded_ym;
    closeModal();
    act({ action: 'save_fixed', fixed: normFixed(f) });
    toast('고정지출을 저장했어요', 'ok');
    return;
  }
  if (act_ === 'add-acc') return openAccForm(null);
  if (act_ === 'edit-acc') {
    const a = S.data.accounts.find((x) => x.id === el.dataset.id);
    if (a) openAccForm(a);
    return;
  }
  if (act_ === 'del-acc') {
    const id = el.dataset.id || ($('#a-id') && $('#a-id').value);
    closeModal();
    confirmModal({
      title: '이 카드·계좌를 지울까요?',
      body: '기록된 지출은 그대로 남아요.',
      okText: '지우기',
      danger: true,
      onOk: () => {
        act({ action: 'delete_account', id });
        toast('지웠어요', 'ok');
      }
    });
    return;
  }
  if (act_ === 'save-acc') {
    const a = {
      id: $('#a-id').value || undefined,
      name: $('#a-name').value.trim(),
      type: $('#a-type').value,
      owner: $('#a-owner').value,
      target_amount: num($('#a-target').value),
      note: $('#a-note').value.trim()
    };
    if (!a.name) {
      toast('이름을 넣어 주세요', 'err');
      return;
    }
    closeModal();
    act({ action: 'save_account', account: normAccount(a) });
    toast('저장했어요', 'ok');
    return;
  }

  /* 설정 시트 */
  if (act_ === 'save-api') {
    const v = $('#s-api').value.trim();
    if (!/^https?:\/\//.test(v)) {
      toast('https://로 시작하는 웹앱 URL을 넣어 주세요', 'err');
      return;
    }
    S.api = v;
    LS.setRaw('hb.api', v);
    S.pending = [];
    LS.set('hb.pending', []);
    closeModal();
    toast('연결했어요. 구글시트에서 받아올게요', 'ok');
    refresh(true).then(() => {
      if (S.status === 'online') toast('구글시트와 연결됐어요 ✓', 'ok');
    });
    return;
  }
  if (act_ === 'clear-api') {
    S.api = '';
    LS.del('hb.api');
    setStatus('local');
    closeModal();
    render();
    toast('연결을 해제했어요 (이 기기 저장은 그대로)', 'ok');
    return;
  }
  if (act_ === 'test-api') {
    const v = $('#s-api').value.trim();
    if (!v) return toast('주소를 먼저 넣어 주세요', 'err');
    toast('확인 중…');
    fetch(v + (v.includes('?') ? '&' : '?') + 't=' + Date.now())
      .then((r) => r.json())
      .then((j) => {
        if (j && j.ok !== false) toast('연결 좋아요 · 기록 ' + ((j.data && j.data.txs && j.data.txs.length) || 0) + '건', 'ok');
        else toast('응답이 이상해요: ' + (j && j.error), 'err');
      })
      .catch((e) => toast('연결하지 못했어요 · ' + e.message, 'err'));
    return;
  }
  if (act_ === 'copy-link') {
    const inp = $('#s-link');
    inp.select();
    if (navigator.clipboard) navigator.clipboard.writeText(inp.value).then(() => toast('링크를 복사했어요', 'ok'), () => toast('복사가 안 되면 길게 눌러 복사해 주세요', 'err'));
    else toast('길게 눌러 복사해 주세요');
    return;
  }
  if (act_ === 'csv-export') {
    downloadCSV();
    toast('CSV로 내보냈어요', 'ok');
    return;
  }
  if (act_ === 'seed-demo') {
    confirmModal({
      title: '예시 데이터를 넣을까요?',
      body: '지금 이 기기에 있는 기록은 <b>예시 데이터로 바뀝니다</b>. 구글시트에는 아무것도 보내지 않아요.<br />진짜 기록이 있다면 먼저 CSV로 내보내 두세요.',
      okText: '예시 넣기',
      onOk: () => {
        seedDemo();
        closeModal();
        toast('예시 데이터로 채웠어요', 'ok');
      }
    });
    return;
  }
  if (act_ === 'reset-all') {
    confirmModal({
      title: '전부 지울까요?',
      body: '이 기기의 기록·설정이 모두 지워져요. 구글시트는 그대로 남아요.',
      okText: '전부 지우기',
      danger: true,
      onOk: () => {
        S.data = emptyData();
        S.demo = false;
        LS.del('hb.demo');
        saveData();
        render();
        toast('지웠어요', 'ok');
      }
    });
    return;
  }

  /* 통계 */
  if (act_ === 'stat-view') {
    S.statView = el.dataset.v;
    render();
    return;
  }
  if (act_ === 'stat-owner') {
    S.statOwner = el.dataset.v;
    render();
    return;
  }
  if (act_ === 'year-prev' || act_ === 'year-next') {
    S.statYear += act_ === 'year-prev' ? -1 : 1;
    render();
    return;
  }
  if (act_ === 'flow') {
    S.flow = el.dataset.v;
    render();
    return;
  }
});

/* 빠른 입력 */
function bindQuickBar() {
  const cat = $('#qa-cat');
  const name = $('#qa-name');
  if (name && !name.value) S.qaManual = false;
  if (cat) {
    cat.addEventListener('change', () => {
      S.qaManual = true;
      const subs = catOf(cat.value).subs;
      $('#qa-sub').innerHTML = subs.map((s) => `<option>${esc(s)}</option>`).join('');
    });
    const sub = $('#qa-sub');
    if (sub) sub.addEventListener('change', () => (S.qaManual = true));
    ['qa-name', 'qa-amt'].forEach((id) => {
      const el = $('#' + id);
      if (el)
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            quickAdd(true);
          }
          if (e.key === 'Escape') {
            $('#qa-name').value = '';
            $('#qa-amt').value = '';
          }
        });
    });
    const amt = $('#qa-amt');
    if (amt)
      amt.addEventListener('input', () => {
        const raw = num(amt.value);
        amt.value = raw ? won(raw) : '';
      });
  }
  const search = $('#searchbox');
  if (search) {
    let timer;
    search.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        S.q = search.value;
        S.refocus = '#searchbox';
        render();
      }, 220);
    });
  }
  ['csvFile', 'csvFile2'].forEach((id) => {
    const f = $('#' + id);
    if (f) f.addEventListener('change', () => handleCSVFile(f.files && f.files[0]));
  });
}

function quickAdd(keep) {
  const date = $('#qa-date').value || todayStr;
  const name = ($('#qa-name').value || '').trim();
  const amount = num($('#qa-amt').value);
  const category = $('#qa-cat').value;
  const subcategory = $('#qa-sub').value;
  const payment = $('#qa-pay').value;
  if (!amount) {
    toast('금액을 입력해 주세요', 'err');
    $('#qa-amt').focus();
    return;
  }  const tx = normTx({
    date,
    type: S.type === 'income' ? 'income' : 'expense',
    merchant: name || subcategory,
    amount,
    category,
    subcategory,
    payment,
    owner: '공동',
    memo: ''
  });
  act({ action: 'add_tx', tx });
  toast(won(amount) + '원 기록했어요', 'ok');
  S.qaManual = false;
  if (keep) {
    S.refocus = '#qa-name';
    render();
    const n = $('#qa-name');
    if (n) n.value = '';
    const a = $('#qa-amt');
    if (a) a.value = '';
  }
}

function recordFixed(id, el) {
  const input = el && el.parentElement ? el.parentElement.querySelector('[data-fx="' + id + '"]') : null;
  const f = S.data.fixed.find((x) => x.id === id);
  if (!f) return;
  const amount = input ? num(input.value) : f.amount;
  act({ action: 'record_fixed', id, ym: S.month, amount });
  toast(f.name + ' ' + won(amount) + '원 기록했어요', 'ok');
}

/* 입력칸 숫자 콤마 */
document.addEventListener(
  'input',
  (e) => {
    const t = e.target;
    if (t && t.classList && t.classList.contains('todo-input')) {
      const v = num(t.value);
      t.value = v ? won(v) : '';
    }
    if (t && t.id === 'e-amount') {
      const raw = num(t.value);
      const pos = t.value.length;
      t.value = raw ? won(raw) : '';
      if (pos <= t.value.length) t.setSelectionRange(t.value.length, t.value.length);
      updateEntryLead();
    }
  },
  true
);

/* 내용 입력 → 대분류·세부 분류 자동 분류 (입력 시트 · 빠른 입력) */
document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t) return;
  if (t.id === 'e-name') autoCatEntry(t.value);
  else if (t.id === 'qa-name') qaAutoCat();
});
document.addEventListener(
  'compositionend',
  (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'e-name') autoCatEntry(t.value);
    else if (t.id === 'qa-name') qaAutoCat();
  },
  true
);

/* 영수증 사진 고르기 · 읽은 글자 고치기 */
document.addEventListener(
  'change',
  (e) => {
    const t = e.target;
    if (!t || t.id !== 'e-receipt-file') return;
    const f = t.files && t.files[0];
    if (!f) return;
    try {
      t.value = '';
    } catch (err) {}
    handleReceiptFile(f);
  },
  true
);
document.addEventListener(
  'toggle',
  (e) => {
    const t = e.target;
    if (t && t.id === 'e-receipt-view') S.receipt.open = !!t.open;
  },
  true
);
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t && t.id === 'e-receipt-text') S.receipt.text = t.value;
});

/* 말로 입력: 문장 직접 입력칸에서 Enter */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const t = e.target;
  if (!t) return;
  if (t.id === 'e-receipt-btn') {
    e.preventDefault();
    e.stopPropagation();
    const f = $('#e-receipt-file');
    if (f) f.click();
    return;
  }
  if (t.id === 'e-voice-text') {
    e.preventDefault();
    e.stopPropagation();
    const v = t.value;
    t.value = '';
    handleVoiceText(v, 'entry');
  } else if (t.id === 'e-pay-new') {
    e.preventDefault();
    e.stopPropagation();
    const btn = $('[data-act="e-pay-save"]');
    if (btn) btn.click();
  }
});

/* 바깥 클릭·Esc 닫기 */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('#modalRoot .sheet')) {
      closeModal();
      return;
    }
  }
  if (S.tab !== 'ledger' || isTyping(e.target)) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!S.rows.length) return;
    S.sel = clamp(S.sel + (e.key === 'ArrowDown' ? 1 : -1), 0, S.rows.length - 1);
    render();
    const el = $('.lrow.sel');
    if (el) el.scrollIntoView({ block: 'nearest' });
    return;
  }
  if ((e.key === 'e' || e.key === 'E') && S.sel >= 0) {
    const tx = S.data.txs.find((t) => t.id === S.rows[S.sel]);
    if (tx) openEntry(tx);
    return;
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel >= 0) {
    const id = S.rows[S.sel];
    const tx = S.data.txs.find((t) => t.id === id);
    if (!tx) return;
    confirmModal({
      title: '이 기록을 지울까요?',
      body: esc(tx.merchant) + ' · ' + won(tx.amount) + '원',
      okText: '지우기',
      danger: true,
      onOk: () => {
        act({ action: 'delete_tx', id });
        S.sel = -1;
        toast('지웠어요', 'ok');
      }
    });
  }
});

/* 탭 복귀 시 새로고침 */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && S.api && Date.now() - (S.lastSync || 0) > 1000 * 60 * 3) refresh(true);
});

/* =============================================================================
   시작
   ============================================================================= */
function boot() {
  loadData();
  render();
  if (S.api) refresh(true);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // ?demo=1 로 예시 미리보기
  const params = new URLSearchParams(location.search);
  if (params.get('demo') === '1' && !S.data.txs.length) seedDemo();
}

boot();
