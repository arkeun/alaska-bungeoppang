// 알래스카 붕어빵 공장: game rules and simulation (no drawing here).
// Runs in the browser (window.ABF) and in node tests (module.exports).
(function (root) {
'use strict';

// ---------- numbers (one place to tune) ----------
const CFG = {
  WORK_LEN: 120,           // [확정] 오전 9시~오후 6시: 낮 근무 2분
  EVE_LEN: 120,            // [확정] 오후 6시~9시: 저녁 2분 (동물마다 잠·식사·놀이·훈련 고르기)
  DAY_LEN: 240,            // game seconds per day (낮 + 저녁)
  QUEUE_CAP: 5,            // 한 단계에서 벨트 위에 올라가 있을 수 있는 쟁반 수 (가는 중 + 기다리는 중)
  HOLD_MAX: 3,             // 다음 벨트가 밀려 있으면 만든 쟁반을 자기 앞에 이만큼까지 쌓아 두고, 더 쌓이면 손을 멈춰요
  TRAV_IN: { cat: [0, 0, 0, 0], ham: [0.2, 0.8, 1.4, 2], capy: [0.2, 0.9, 1.6, 2.3], corgi: [0.4, 1.1, 1.8, 2.5] },   // 쌓인 곳에서 자리까지 벨트로 가는 시간 (game.js가 실제 길이로 다시 채워요)
  TRAV_OUT: { cat: [2.4, 1.9, 1.4, 0.9], ham: [3.6, 3, 2.4, 1.8], capy: [5, 4.3, 3.6, 2.9], corgi: [3.1, 2.4, 1.7, 1] },  // 자리에서 다음 쌓이는 곳(강아지는 진열대)까지
  SHELF: [6, 10], SHELF_UP: 900, SHELF_LV: 3,                 // 진열대 칸, 넓히는 값
  LEAGUE_TOP: [7, 36, 66, 300, 600, 900, 2500], NB_GROW: 0.012, LIKE_START: 0, LIKE_RATE: [0.22, 0.0032, 0.62],   // 수정19: 리그 1등 기준과 이웃 가게 크는 빠르기
  LINE_CAP: 40, LINE_FRONT: 4, LINE_WAIT: 45, CUST_WALK: 6.43, CUST_PAY: 0.6, PATIENCE: 18, BACK_RATE: +(typeof process !== 'undefined' && process.env && process.env.BACK_RATE || 0.35), BACK_FLOOR: 0.5, CUST_K: +(typeof process !== 'undefined' && process.env && process.env.CUST_K || 0.6313),
  WANT_QTY: [0.45, 0.15], WANT_AVG: 1.6, BOX_PAY: 0.6, SUB_WAIT: 5,   // 손님 한 명이 1~3상자 (2번째 상자 45%, 3번째 15%), 상자당 계산 시간, 원하는 게 없으면 다른 종류로 받기까지
   // 손님 줄, 걸어오는 시간, 계산 시간, 기다려 주는 시간
  LIKE_P: 1.3,   // 좋아요 확률 = 맛 점수 × 이 값
  EARLY_CUST: [0.45, 0.8, 0.9],   // 맛집 단계별 손님 줄임 (처음엔 만드는 양의 60~70%만)
  CUST_BASE: 0.26, CUST_DAY: 0.01,               // 손님이 오는 빠르기 (초당 명)
  AD: { flyer: { cost: 80, mult: 1.8 }, paper: { cost: 300, mult: 1.6, days: 3 }, video: { len: 27, mult: 2.5, perDay: 1 } }, AD_RUSH_PER_DAY: 3,   // [임의] 영상 홍보: 1시간 30분 ×1.3, 하루 3번 · 광고 급구 하루 3번   // 전단지: 3시간, 신문 광고: 다음 날 하루 종일
  CLEAR: 0.5, DONATE_PER: 0.05, DONATE_MAX: 0.5, // 떨이는 반값, 기부 상자 하나에 다음 날 손님 +5% (최대 +50%)
  START_COINS: 300,
  BASE_TIME: { cat: 3.862, ham: 3.862, capy: 3.862, corgi: 3.862 },   // 수정19: 견습 1레벨 약 15초   // 수정19: 손 옮기는 시간까지 합쳐 견습(순발력 20)이 넷 다 약 5초
  BASE_TIME_OLD: { cat: 5.8, ham: 1.2, capy: 1.7, corgi: 1.6 },   // 수정19: 고양이 6.4 → 5.8 (속도 공식이 바뀌어도 하루 만드는 수가 크게 줄지 않게)   // seconds of real work per item at speed 1
  HAND_IN: { cat: 1.2, ham: 0.57, capy: 0.6, corgi: 0.71 },   // 수정19: 동작 70% 속도 (예전 0.9/0.4/1.2/0.75)    // 붕어빵이 자리로 들어오는 시간 (고양이: 반죽 기계가 반죽을 내보내고 잘라서 넣기, 카피바라: 틀 닫기, 강아지: 상자에 넣기)
  HAND_OUT: { cat: 0.25, ham: 0.43, capy: 0.4, corgi: 0.29 },   // 수정19: 동작 70% 속도    // 다 만든 뒤 내려놓는 시간 (틀 열기 포함)
  SLIDE: 0.4,                                                   // 벨트에서 자리까지 미끄러져 오는 시간
  FAT_PER_SEC: 0.17,   // 수정19: 쉬지 않고 일하면 낮 120초에 약 38
  FATIGUE_PER_ITEM: { cat: 1.9, ham: 1.9, capy: 1.9, corgi: 1.9 },   // 수정19: 하루 만드는 수가 같아져서 피곤함도 같게   // [임의] 낮이 짧아진 만큼 하루 피곤함이 비슷하게 쌓이도록
  FUN_PER_ITEM: 0.35,
  BOOST_T: 25, BOOST: 1.2,              // [임의] 저녁에 침대에서 잔 동물은 다음 날 아침 25초 동안 1.2배 빨라요
  SPARK_P: 0.03, SPARK_SKILL_P: 0.06,   // [임의] 한 단계를 마칠 때 붕어빵이 반짝일 확률
  CHEER_AT: 60, CHEER_REC: 35, TAP: { CD: 9999, DUR: 10, BOOST: 1.3, REC: 5 },   // 수정19: 톡 응원은 동물마다 하루 한 번, 10초 1.3배, 피곤함 -5
           // [임의] 피곤함 60 이상이면 땀방울, 응원하면 35 회복 (하루 한 번)
  RUSH: 1.3, AUTO_COST: 1500,           // [임의] 낮에 급히 사는 1포대는 1.3배, 자동 구매는 1500코인
  TIP: 2,                                        // [임의] 원하던 맛을 받으면 남기는 팁
  SPECIAL_P: 0.1, SPECIAL_N: 3, SPECIAL_BONUS: 40, SPECIAL_TTL: 10,   // [임의] 특별 손님
  EVE_FX: {                             // [임의] 저녁 할 일 (초당, 가구 성능을 곱해요)
    bed:   { fat: -0.55 },
    floor: { fat: -0.3 },
    food:  { fat: -0.12 },             // 수정19: 식사는 내일 하루 든든해요 (회복은 놀이와 같은 정도만)
    play:  { fat: -0.12, fun: 0.45 },
    train: { fat: 0.12, exp: 0.12 },   // 수정19: 훈련은 경험치를 더 많이
  },
  QUALITY: ['따끈', '노릇', '바삭', '꿀빛', '황금'],
  QMULT: [1.0, 1.2, 1.4, 1.7, 2.2],
  FLOUR_BAG: 50, FLOUR_PRICE: 60,     // 50개분 60코인
  FILL_BAG: 30,
  SLOT_MAX: { cat: 3, ham: 3, capy: 3, corgi: 3 },   // 수정19: 종류마다 3자리
  SLOT_COST: { cat: [0, 0, 450, 900], ham: [0, 550, 1100, 1650], capy: [0, 700, 1400, 2100], corgi: [0, 500, 1000, 1500] },
  ROSTER_MAX: 3,   // 수정19: 종류마다 최대 3마리 (보리 포함)             // [확정] 단계마다 최대 6마리
  WAGE: [0, 17, 27, 50, 76, 101],   // 수정19 (Dec 27): 일당의 약 70%          // 직원 하루 급여 (수정19: 맛 점수 가격에 맞춰 낮춤)
  HIRE: [0, 60, 105, 340, 1200, 2400],              // 직원 계약금 (수정19 맛 점수판에 맞춤)
  EVEN: {                                          // 수정19 고르게
    WANT_BY_LV: [[1, 2], [1, 2], [1, 3], [3, 5], [4, 8], [6, 10], [8, 12]],   // 리그별 손님 한 명이 사는 개수 (최소, 최대)
    BOX_MORE: 0.15,
    ASIDE: 3,
    TWO: true,                                     // 둘째 손님도 같이 받기
    BELT_EXTRA: 3,                                 // 진열대가 차도 벨트 위에 더 실어 둘 수 있는 봉지
    WALK: 1.4,                                      // 손님 걷는 빠르기 배율                                      // 기다리는 맨 앞 손님이 뒤 손님에게 순서를 양보하는 최대 횟수                                // 같은 손님의 두 번째부터는 봉지에 더 담기만 (초)
    PITY: [0, 0, 0, 10, 20, 45],                   // 이 날수 동안 그 등급이 한 번도 안 오면 다음 날 꼭 와요 (종마다)
  },
  TASTE: {                                         // 수정19 맛 점수 (한 단계 최대 25%, 네 단계 합 100%)
    BASE: 0.2, GRADE: 0.17, GROW: 0.12, SKILL: 0.08,  // 견습 0.2 → 전설 0.88, 손재주가 다 자라면 +0.12, '맛' 특기 +0.08 (×25%)
    SPARK: 5, LO: 20, MAXMULT: 4,                     // 반짝이 톡 +5%, 20%에서 지금 값, 100%면 4배
    LEAGUE_CUST: 0.6,                                 // 리그 한 단계마다 손님 +30%
    LEAGUE_K: [1, 1.6, 2.2, 2.8, 3.4, 4.0, 4.6],      // 맛집 단계별 손님 배수
  },
  JOB: {                                           // 수정19 하루 알바 / 직원 (바꾸기 쉽게 여기 한곳에)
    DAY_PAY: [0, 24, 38, 72, 108, 144],   // 수정19 (Dec 27): 1.2배           // 하루 알바 하루 값 (견습~전설, 전설은 견습의 24배)
    NEED: [0, 3, 4, 5, 6, 7],   // 수정19: 견습 3일 ~ 전설 7일                      // 직원이 되기까지 함께 일한 날 (견습 2번 ~ 전설 6번)
    COME: [0, 1, 0.5, 0.25, 0.1, 0.05],           // 하루에 그 등급이 종마다 알바숲에 올 확률 (견습은 매일)
    STICK: 0.7,
    HIGH: [0.82, 0.17, 0.01], HIGH_LV: [-0.035, 0.03, 0.005],   // 숙련 이상 칸: 숙련·장인·전설 비율, 맛집 단계마다 바뀌는 양                                    // 그 등급이 왔을 때 함께 일한 날이 많은 친구가 올 확률
    START_EXTRA: 150,                              // 첫날 하루 알바 셋 값에 더 얹어 주는 시작 돈
  },
  ORDER_BONUS_PER: 1, SHEET_BONUS: 60,
  UP_MAX: 10,                                    // [제안] 설비 강화 단계
  UP_BASE: { cat: 160, ham: 140, capy: 150, corgi: 140, sign: 260 },
  UP_GROW: 2.0,
  FURN_BASE: 80, FURN_GROW: 2.0,
  DAILY_BONUS: 40,                              // 하루 임무 셋을 다 하면 받는 상자
  ATTEND: [{ coins: 100 }, { flour: 1 }, { coins: 150 }, { fill: 1 }, { coins: 250 }, { flour: 2 }, { coins: 500 }],
};
const UP_NAME = { cat: '반죽 작업대', ham: '속 채우기 작업대', capy: '붕어빵 틀', corgi: '포장대', sign: '가게 간판' };
const UP_DESC = { cat: '고양이 반죽 속도', ham: '햄스터 속 채우기 속도', capy: '카피바라 굽기 속도', corgi: '강아지 포장 속도', sign: '붕어빵 판매가' };

const SPECIES = ['cat', 'ham', 'capy', 'corgi'];
const SP_NAME = { cat: '고양이', ham: '햄스터', capy: '카피바라', corgi: '강아지' };
const STAGE_NAME = { cat: '반죽', ham: '속 채우기', capy: '굽기', corgi: '포장·배달' };
const SPEC_NAME = { cat: '손재주', ham: '손재주', capy: '손재주', corgi: '손재주' };
const NEXT = { cat: 'ham', ham: 'capy', capy: 'corgi', corgi: null };

const MENUS = [
  { id: 'pat',  name: '팥붕',     fill: '팥',     price: 14,  fillCost: 2.0, sheets: 0,  coins: 0 },
  { id: 'chou', name: '슈붕',     fill: '슈크림', price: 17, fillCost: 3.0, sheets: 3,  coins: 600 },
  { id: 'goguma', name: '고구마붕', fill: '고구마', price: 21, fillCost: 3.6, sheets: 6,  coins: 1200 },
  { id: 'pumpkin', name: '단호박붕', fill: '단호박', price: 23, fillCost: 4.0, sheets: 10, coins: 2000 },
  { id: 'cheese', name: '치즈붕',   fill: '치즈',   price: 27, fillCost: 5.0, sheets: 15, coins: 3200 },
  { id: 'apple', name: '딸기붕',    fill: '딸기',   price: 29, fillCost: 5.4, sheets: 21, coins: 5000 },
];
const MENU = Object.fromEntries(MENUS.map(m => [m.id, m]));

// ---------- characters: 4 species x 5 grades x 3 = 60 ----------
// looks: actor sprite index (old-game art, 6 per species). Same grade shares a look (limit, see README).
const LOOKS = { cat: [0, 1, 2, 3, 4, 5], ham: [6, 7, 8, 9, 10, 11], capy: [12, 13, 14, 15, 16, 17], corgi: [19, 21, 22, 18, 20, 23] };
const NAMES = {
  cat:   ['보리', '콩떡', '모찌', '나비', '호박', '두부', '치즈', '먼지', '단추', '오레오', '구름', '라떼', '여름', '별사탕', '마루', '은하'],
  ham:   ['도토리', '깨순', '땅콩', '쌀알', '밤톨', '찹쌀', '해바라기', '쿠키', '볼빵', '호두', '꿀떡', '마카롱', '솜뭉치', '아몬드', '눈송이', '별빛'],
  capy:  ['느긋', '갈대', '모카', '유자', '풀잎', '보름', '감귤', '온천', '노을', '참깨', '단풍', '연두', '무지개', '바위', '해님', '샛별'],
  corgi: ['식빵', '꼬마', '짱구', '토리', '바둑', '만두', '썰매', '눈꽃', '레오', '하루', '코코', '별님', '대장', '번개', '오로라', '북극성'],
};
const SKILLS = {
  cat:   [{ id: 'spd', name: '꾹꾹 장인', d: '속도 +12%' }, { id: 'q', name: '반죽 마술사', d: '품질 +2%' }, { id: 'fat', name: '낮잠 고수', d: '피곤함 -25%' }, { id: 'save', name: '밀가루 알뜰이', d: '밀가루 -12%' }, { id: 'spark', name: '반짝 손끝', d: '반짝 확률 증가' }],
  ham:   [{ id: 'save', name: '볼주머니', d: '속재료 -12%' }, { id: 'q', name: '딱 한 숟갈', d: '품질 +2%' }, { id: 'fat', name: '쳇바퀴 체력', d: '피곤함 -25%' }, { id: 'spd', name: '숟가락 번개', d: '속도 +12%' }, { id: 'spark', name: '반짝 눈썰미', d: '반짝 확률 증가' }],
  capy:  [{ id: 'fat', name: '온천 여유', d: '피곤함 -25%' }, { id: 'q', name: '노릇노릇 불맛', d: '품질 +2%' }, { id: 'spd', name: '양손 뒤집개', d: '속도 +12%' }, { id: 'fun', name: '느긋한 마음', d: '기분 감소 -50%' }, { id: 'spark', name: '황금빛 감각', d: '반짝 확률 증가' }],
  corgi: [{ id: 'spd', name: '번개 포장', d: '속도 +12%' }, { id: 'price', name: '리본 포장', d: '판매가 +6%' }, { id: 'fat', name: '튼튼 네 발', d: '피곤함 -25%' }, { id: 'fun', name: '살랑 꼬리', d: '기분 감소 -50%' }, { id: 'q', name: '꼼꼼 리본', d: '품질 +2%' }],
};
const SKILL_COUNT = [0, 1, 1, 2, 2, 3];
const GRADE_NAME = ['', '견습', '일반', '숙련', '장인', '전설'];

function charDef(sp, idx) {          // idx 0..14, 15는 넷째 전설 (수정19)
  const grade = idx >= 15 ? 5 : Math.floor(idx / 3) + 1;
  const looks = LOOKS[sp];
  const look = grade === 5 ? looks[4 + (idx % 2)] : looks[grade - 1];
  const r = mulberry(hashStr(sp + idx));
  const base = 10 + grade * 20;   // 수정19: 가운데 견습 30 · 일반 50 · 숙련 70 · 장인 90 · 전설 110, ±10
  const pool = SKILLS[sp].slice();
  const skills = [];
  for (let i = 0; i < SKILL_COUNT[grade]; i++) skills.push(pool.splice(Math.floor(r() * pool.length), 1)[0].id);
  return { sp, idx, name: NAMES[sp][idx], grade, look,
    hp: Math.round(base - 10 + r() * 20), agi: Math.round(base - 10 + r() * 20), spec: Math.round(base - 10 + r() * 20), skills };   // 수정19: 같은 등급이면 순발력이 비슷하게 (견습 16~20)
}

// ---------- furniture: 4 species x 4 kinds x 10 ----------
const FKINDS = ['bed', 'food', 'play', 'train'];
const FKIND_NAME = { bed: '잠', food: '식사', play: '놀이', train: '작업 훈련' };
const FBASE = {
  cat:   { bed: '숨숨 침대', food: '생선 식탁', play: '나무 캣타워', train: '꾹꾹 반죽대' },
  ham:   { bed: '도토리 굴 침대', food: '씨앗 식탁', play: '4칸 쳇바퀴', train: '속 채우기 연습대' },
  capy:  { bed: '볏짚 침대', food: '풀잎 급식대', play: '물놀이터', train: '틀 뒤집기 연습대' },
  corgi: { bed: '썰매 모양 침대', food: '사료 식탁', play: '줄다리기 놀이대', train: '썰매 끌기 연습대' },
};
const FPRE = ['낡은', '작은', '소박한', '나무', '포근한', '튼튼한', '알록달록', '고급', '반짝이는', '전설의'];
const FTIER = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2];          // 저렴 4, 중간 3, 비싼 3
const FTIER_NAME = ['저렴', '중간', '비싼'];
const FCAP = [2, 3, 4];
const FGEAR = { cat: 0, ham: 4, capy: 8, corgi: 12 };    // gear-xx sprite = FGEAR[sp] + kind index
function furn(sp, kind, lv) {     // lv 0..9
  const tier = FTIER[lv];
  const power = 1 + lv * 0.35;
  const eff = { bed: '피곤함 회복', food: '내일 하루 속도 +10%', play: '기분 회복', train: '쉬는 동안 경험치' }[kind];
  return { sp, kind, lv, tier, name: FPRE[lv] + ' ' + FBASE[sp][kind], cap: FCAP[tier], power,
    cost: Math.round(CFG.FURN_BASE * Math.pow(CFG.FURN_GROW, lv) / 10) * 10, desc: ({ bed: '피곤 −' + Math.round(100 * (0.3 + 0.7 * lv / 9)), food: '내일 속도 +10%', play: '기분 +' + Math.round(100 * (0.3 + 0.7 * lv / 9)), train: '경험치 +' + Math.round(25 * (0.3 + 0.7 * lv / 9)) })[kind] + ' · ' + FCAP[tier] + '마리' };
}

// ---------- news (random each day, never a fixed order) ----------
function rollNews(rng, unlocked) {
  const m = unlocked[Math.floor(rng() * unlocked.length)];
  const fillMenu = MENU[m];
  const list = [
    { w: 3, t: 'calm', text: '눈 내리는 평범한 하루예요.' },
    { w: 2, t: 'trend', menu: m, text: fillMenu.name + '이 유행이에요. 판매가 1.3배!' },
    { w: 1, t: 'promo', text: '마을 축제 홍보 중이에요. 모든 판매가 1.1배.' },
    { w: 2, t: 'short', menu: m, text: fillMenu.fill + ' 공급이 부족해요. ' + fillMenu.fill + ' 값 1.5배.' },
    { w: 1, t: 'flourbad', text: '밀 농사가 망했어요. 밀가루 값 1.6배.' },
    { w: 1, t: 'harvest', menu: m, text: fillMenu.fill + ' 풍년이에요. ' + fillMenu.fill + ' 값 0.7배.' },
  ];
  let tot = list.reduce((a, b) => a + b.w, 0), x = rng() * tot;
  for (const n of list) { if ((x -= n.w) < 0) return n; }
  return list[0];
}

// ---------- rng ----------
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rngOf(s) { const r = mulberry(s.seed); const v = r(); s.seed = (s.seed + 0x9E3779B1) >>> 0; return v; }

// ---------- state ----------
let uid = 1;
function makeAnimal(sp, idx, own) {
  const d = charDef(sp, idx);
  return { id: 'a' + (uid++) + '_' + Math.floor(Math.random() * 1e6).toString(36), sp, idx, name: d.name, grade: d.grade, look: d.look,
    hp: d.hp, agi: d.agi, spec: d.spec, skills: d.skills, lvl: 1, exp: 0, fatigue: 10, fun: 80,
    own: !!own, wage: own ? 0 : wageOf({ sp, idx, grade: d.grade }), items: 0 };
}

function newGame(seed) {
  uid = 1;
  const s = {
    v: 2, seed: (seed >>> 0) || 12345, day: 1, t: 0, speed: 1, paused: false,
    coins: CFG.START_COINS, flour: 60, fill: { pat: 40, chou: 0, goguma: 0, pumpkin: 0, cheese: 0, apple: 0 },
    autoBuy: false, autoMenu: true, menu: 'pat', unlocked: ['pat'],
    roster: [], slots: { cat: [null, null, null, null], ham: [null, null, null, null], capy: [null, null, null, null], corgi: [null, null, null, null] },
    open: { cat: 2, ham: 1, capy: 1, corgi: 1 },
    work: {}, queue: { ham: [], capy: [], corgi: [] },
    orders: null, sheets: 0, news: null, market: [], marketDay: 0,
    furniture: {}, quests: [], log: [], stats: { sold: 0, earned: 0, days: 0, byMenu: {} },
    settings: { bgm: true, sfx: true }, lastSave: 0, tutorial: 0,
    up: { cat: 0, ham: 0, capy: 0, corgi: 0, sign: 0, auto: 0 }, daily: null, att: { n: 0, last: '' }, today: newToday(1),
    clk: 0, shelf: [], toShelf: [], shelfCap: CFG.SHELF[0], line: [], cid: 0, custT: 1.5, ad: { flyer: 0, paper: 0 }, rep: null,
  };
  for (const sp of SPECIES) { s.work[sp] = s.slots[sp].map(() => blankWork()); }
  s.hold = blankHold();
  for (const sp of SPECIES) for (const k of FKINDS) s.furniture[sp + '.' + k] = k === 'bed' ? 0 : -1;   // every shelter starts with a plain bed
  // 처음엔 내 고양이 보리 혼자예요. 견습 알바생 셋을 데려올 계약금과 첫날 급여만큼 코인을 갖고 시작해요
  const own = makeAnimal('cat', 0, true); own.name = '보리';
  s.roster.push(own); s.slots.cat[0] = own.id;
  s.coins = 3 * CFG.JOB.DAY_PAY[1] + CFG.JOB.START_EXTRA; s.jobDays = {}; s.statFix2 = s.statFix3 = s.statFix4 = s.statFix5 = s.agiFix = 1;   // 첫날 하루 알바 셋 값 + 조금
  s.tut = 1;
  s.news = { t: 'calm', text: '첫날이에요. 천천히 시작해 봐요.' };
  newOrders(s); refreshMarket(s); tutMarket(s); makeQuests(s); makeDaily(s);
  return s;
}
function demoFull(s) {          // 보여 주기용: 종류마다 4자리를 다 열고 4마리씩 채워요
  for (const sp of SPECIES) {
    s.open[sp] = CFG.SLOT_MAX[sp];
    for (let i = 0; i < s.open[sp]; i++) {
      if (s.slots[sp][i]) continue;
      const free = s.roster.find(a => a.sp === sp && !assignedSlot(s, a.id));
      const a = free || makeAnimal(sp, 3 + i * 3);
      if (!free) s.roster.push(a);
      a.hold = false; a.fatigue = 10; s.slots[sp][i] = a.id; s.work[sp][i] = blankWork();
    }
  }
  s.coins = Math.max(s.coins, 3000); s.flour = Math.max(s.flour, 300);
  s.shelfCap = CFG.SHELF[1]; s.shelfBase = CFG.SHELF[1]; s.ad.paper = s.day;     // 진열대도 넓히고, 오늘 신문 광고를 낸 상태로 보여 줘요
  for (const m of s.unlocked) s.fill[m] = Math.max(s.fill[m], 300);
  s.demoFull = 1;
}
function newToday(d) { return { day: d, sold: 0, earned: 0, perfect: 0, cust: 0, miss: 0, donated: 0, cleared: 0 }; }
function blankHold() { const h = {}; for (const sp of SPECIES) h[sp] = [[], [], [], []]; return h; }
function blankWork() { return { active: false, p: 0, item: null, done: false, why: '', sleep: false, taps: 0, inT: 0, outT: 0 }; }

function animal(s, id) { return s.roster.find(a => a.id === id) || null; }
function assignedSlot(s, id) { for (const sp of SPECIES) { const i = s.slots[sp].indexOf(id); if (i >= 0) return { sp, i }; } return null; }

// ---------- prices ----------
function flourPrice(s) { return Math.round(CFG.FLOUR_PRICE * (s.news && s.news.t === 'flourbad' ? 1.6 : 1) * pxMul(s, 'flour')); }
// ---------- 수정41: 재료값 흐름과 누리의 예측 ----------
const PX_KEYS = () => ['flour'].concat(MENUS.map(m => m.id));
function pxMul(s, k) { return s.px && s.px[k] ? s.px[k].m : 1; }
function pxStep(r, m) { return Math.max(0.72, Math.min(1.4, m + 0.3 * (1 - m) + (r() - 0.5) * 0.18)); }   // 제자리로 돌아오려는 흔들림
function pxPrice(s, k) { return k === 'flour' ? flourPrice(s) : fillPrice(s, k); }
function pxInit(s, d0) {
  if (!s.px) s.px = {}; const r = () => rngOf(s);
  for (const k of PX_KEYS()) { if (s.px[k]) continue; const P = s.px[k] = { m: 1, plan: [], hist: [] }; let x = 1; for (let i = 0; i < 3; i++) { x = pxStep(r, x); P.plan.push(Math.round(x * 1000) / 1000); } P.hist.push({ d: d0 === undefined ? s.day : d0, p: pxPrice(s, k) }); }
  if (!s.owl) s.owl = { asks: 0, rec: [], pend: [], q: {}, half: {} };
  return s.px;
}
function pxDay(s) {   // 새 날 아침: 계획대로 값이 바뀌고, 어제 예측을 채점해요
  pxInit(s, s.day - 1); const r = () => rngOf(s);
  for (const k of PX_KEYS()) { const P = s.px[k]; P.m = P.plan.length ? P.plan.shift() : pxStep(r, P.m); P.plan.push(Math.round(pxStep(r, P.plan.length ? P.plan[P.plan.length - 1] : P.m) * 1000) / 1000);
    P.hist.push({ d: s.day, p: pxPrice(s, k) }); if (P.hist.length > 30) P.hist.splice(0, P.hist.length - 30); }
  const o = s.owl; o.q = {};
  o.pend = o.pend.filter(x => { if (x.day !== s.day) return x.day > s.day; const H = s.px[x.k].hist, a = H[H.length - 1], b = H[H.length - 2]; const ch = b ? (a.p - b.p) / b.p : 0, dir = ch > 0.02 ? 1 : ch < -0.02 ? -1 : 0, hit = dir === x.dir;
    o.rec.push({ k: x.k, hit, day: s.day }); if (o.rec.length > 10) o.rec.shift(); if (!hit) o.half[x.k] = s.day; return false; });
}
function pxChange(s, k) { pxInit(s); const H = s.px[k].hist, a = H[H.length - 1], b = H[H.length - 2]; return b && b.d === a.d - 1 ? Math.round((a.p - b.p) / b.p * 100) : 0; }
function owlCost(s, k) { pxInit(s); let c = 12; if (s.owl.half[k] === s.day) c = 6; if (s.owl.asks >= 5) c = Math.round(c * 0.8); return c; }
function owlAsk(s, k) {
  pxInit(s); const o = s.owl; if (o.q[k]) return { ok: false, why: '오늘은 벌써 물어봤어요.' };
  const cost = owlCost(s, k); if (s.coins < cost) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= cost; spendLog(s, 'owl', cost); o.asks++;
  const P = s.px[k], r = () => rngOf(s), sure = r() < 0.6, d1 = (P.plan[0] - P.m) / P.m, d3 = (P.plan[2] - P.m) / P.m;
  const dirOf = d => d > 0.02 ? 1 : d < -0.02 ? -1 : 0, other = d => { const L = [1, 0, -1].filter(x => x !== d); return L[Math.floor(r() * L.length)]; };
  const ok1 = r() < (sure ? 0.85 : 0.55), ok3 = r() < (sure ? 0.75 : 0.5);
  const t1 = dirOf(d1), t3 = dirOf(d3), dir = ok1 ? t1 : other(t1), trend = ok3 ? t3 : other(t3);
  const pct = ok1 ? Math.round(d1 * 100) : dir === 0 ? 0 : dir * (3 + Math.floor(r() * 8));
  const q = o.q[k] = { day: s.day, dir, pct, trend, sure, cost, warm: o.asks > 5 };
  o.pend.push({ k, day: s.day + 1, dir }); return { ok: true, q };
}

function fillPrice(s, m) {
  let k = pxMul(s, m);   // 수정41: 날마다 오르내림 if (s.news && s.news.menu === m) { if (s.news.t === 'short') k = 1.5; if (s.news.t === 'harvest') k = 0.7; }
  return Math.round(MENU[m].fillCost * CFG.FILL_BAG * k);
}
function sellPrice(s, item, corgiAnimal) {
  let p = MENU[item.menu].price * tasteMult(item) * (API.priceMult && s ? API.priceMult(s, item) : 1);
  if (s.news && s.news.t === 'trend' && s.news.menu === item.menu) p *= 1.3;
  if (s.news && s.news.t === 'promo') p *= 1.1;
  if (item.rib || (corgiAnimal && corgiAnimal.skills.includes('price'))) p *= 1.06;
  p *= upMult(s, 'sign');
  return Math.max(1, Math.round(p));
}

// ---------- animal derived numbers ----------
const SPD_P = { cat: 1, ham: 1, capy: 1, corgi: 1 };   // 수정19: 넷 다 같은 비율로 빨라져요   // 순발력이 속도를 얼마나 크게 바꾸는지 (고양이는 붕어빵 만드는 수를 정하는 자리라 덜)
function fatSlow(a) { const f = Math.max(0, Math.min(90, (a && a.fatigue) || 0)); return 1.1 - 0.6 * Math.pow(f / 90, 1.5); }   // 수정19: 0이면 1.1배, 50이면 0.85배, 90부터 0.5배
function speedMult(a) {
  const agi = a.agi != null ? a.agi : 30;   // 수정19: 순발력 숫자 하나로 (18이면 견습 보통, 6 오를 때마다 1.3배)
  let m = SPD_M0 * Math.pow(1.268, (agi - 30) / 45);   // 수정19: 45점에 1.268배 (1점에 약 0.53%), 견습 처음 30 기준
  if ((a.skills || []).includes('spd')) m *= 1.12;
  // 수정19: 튜토리얼 2배 속도 없앰 (보리도 원래 속도)   // 첫날 보리 혼자 반죽하는 튜토리얼은 두 배 빠르게
  if (API.spdMult) m *= API.spdMult(a, API._s);
  m *= fatSlow(a);
  return Math.max(0.05, m);
}
const SPD_M0 = +(typeof process !== 'undefined' && process.env && process.env.SPD_M0 || 0.295);
function handK(a) { return Math.max(0.03, Math.min(4, 1.48 * (20 / 44) / speedMult(a))); }   // 수정19: 견습(순발력 20) 기준
function speedTier(a) { const m = speedMult(Object.assign({}, a, { fatigue: 0, fun: 100 })); return m < 0.42 ? 0 : m < 0.7 ? 1 : 2; }
function upMult(s, k) { return 1 + (k === 'sign' ? 0.06 : 0.1) * ((s && s.up && s.up[k]) || 0); }
function boosted(a, s) { return !!(a && s && a.boostDay === s.day && s.t < CFG.BOOST_T); }
function tapOn(a, s) { return !!(a && s && a.tapDay === s.day && s.t >= a.tapT && s.t < a.tapT + CFG.TAP.DUR); }
function itemTime(a, s) { return CFG.BASE_TIME[a.sp] / speedMult(a) / upMult(s, a.sp) / (boosted(a, s) ? CFG.BOOST : 1) / (tapOn(a, s) ? CFG.TAP.BOOST : 1) / (s && a.fullDay === s.day ? 1.1 : 1); }
function cycleParts(a, s) { const now = cycleTime(a, s), S0 = API._s; API._s = null; const sm = speedMult(a); API._s = S0;
  const base = (CFG.HAND_IN[a.sp] + CFG.HAND_OUT[a.sp]) * Math.max(0.03, Math.min(4, 1.48 * (20 / 44) / sm)) + CFG.BASE_TIME[a.sp] / sm / upMult(s, a.sp), why = [];
  if (boosted(a, s)) why.push('푹 잔 아침'); if (tapOn(a, s)) why.push('응원'); if (s && a.fullDay === s.day) why.push('든든해요');
  if (API.spdMult && API.spdMult(a, s) > (a.pair ? 1.05 : 1)) why.push('특별 효과');
  return { base, now, up: upMult(s, a.sp), why: Math.abs(now - base) > 0.05 ? why : [] }; }
function cycleTime(a, s) { return (CFG.HAND_IN[a.sp] + CFG.HAND_OUT[a.sp]) * handK(a) + itemTime(a, s); }   // 손 옮기는 시간까지 붕어빵 하나 (게임 속도는 안 넣어요)
function tasteOf(a) {   // 이 친구가 붕어빵 하나에 보태는 맛 점수 (0~25%)
  const T = CFG.TASTE, b = baseOf(a), g = Math.max(0, Math.min(1, (a.spec - b.spec) / STAT_GROW));
  return 25 * Math.max(0.05, Math.min(1, T.BASE + (a.spec - 30) * (T.GRADE / 52) + ((a.skills || []).includes('q') ? T.SKILL : 0)));   // 수정19: 손재주 숫자 하나로
}
function qOf(sc) { return sc >= 85 ? 4 : sc >= 60 ? 3 : sc >= 45 ? 2 : sc >= 30 ? 1 : 0; }   // 예전 품질 칸(퀘스트·도전과제용)
function scOf(item) { return item.sc != null ? item.sc : 20 + 15 * (item.q || 0); }            // 예전 저장 붕어빵
function tasteMult(item) { const T = CFG.TASTE; return Math.max(0.8, 1 + (T.MAXMULT - 1) * (scOf(item) - T.LO) / (100 - T.LO)); }
function qualityChance(a) { return 0.03 * (a.grade - 1) + (a.spec - 14) * 0.003 + (a.skills.includes('q') ? 0.08 : 0); }
function expNeed(a) { return 22 + (a.lvl - 1) * 3; }   // 수정19: Lv30까지 약 50일
function spendLog(s, k, c) { const t = today(s); t.sp = t.sp || {}; t.sp[k] = (t.sp[k] || 0) + c; }   // 수정19: 정산 영수증용
function gainExp(s, a, n) { a.expP = (a.expP || 0) + n; }   // 수정19: 경험치는 쌓아 두고 저녁 정산에서 레벨업
function applyExp(s) {
  const L = [];
  for (const a of s.roster) { const n = a.expP || 0; a.expP = 0; if (!n) continue; const o = { lv: a.lvl, agi: a.agi, spec: a.spec, hp: a.hp, e: a.exp }; s._qLv = 1; gainExpNow(s, a, n); s._qLv = 0;
    L.push({ id: a.id, name: a.name, n, lv0: o.lv, lv1: a.lvl, e0: Math.floor(o.e), e1: Math.floor(a.exp), dA: a.agi - o.agi, dS: a.spec - o.spec, dH: a.hp - o.hp }); }
  today(s).grow = L; return L;
}
function payEve(s) {   // 수정19: 직원 급여는 그날 저녁에
  let w = 0; const left = [];
  for (const a of s.roster) if (!a.own && !a.day && a.wage) { s.coins -= a.wage; w += a.wage; }
  if (w) spendLog(s, 'wage', w);
  if (s.coins < 0) { const cand = s.roster.filter(a => !a.own && !a.day && a.wage && s.roster.filter(b => b.sp === a.sp).length > 1).sort((x, y) => y.wage - x.wage); if (cand.length) { left.push(cand[0].name); dismiss(s, cand[0].id); } }
  const t = today(s); t.wages = w; t.left = left; return w;
}
function gainExpNow(s, a, n) {
  a.exp += n;
  while (a.exp >= expNeed(a) && a.lvl < 30) { a.exp -= expNeed(a); a.lvl++; if (!s._qLv) ev(s, { t: 'lvl', id: a.id, lvl: a.lvl });
    { const b = baseOf(a), tg = Math.round(growCap(a) * Math.sqrt((a.lvl - 1) / 29)); ['hp', 'agi', 'spec'].forEach(k => { if (a[k] < b[k] + tg) a[k] = b[k] + tg; }); }   // 수정19: 레벨 30까지 등급별 +5~+9   // 수정19: 레벨 2마다 셋 다 +1
    if (a.own && a.lvl >= 30 && a.grade < 5) {   // 보리: 끝까지 자라면 다음 등급, 끝이 다시 +15, 레벨은 1부터
      a.grade++; a.base0 = { hp: a.hp, agi: a.agi, spec: a.spec }; a.lvl = 1; a.exp = 0;
      if (!s.gUp || s.gUp.day !== s.day) s.gUp = { day: s.day, list: [] }; s.gUp.list.push({ id: a.id, name: a.name, g: a.grade }); ev(s, { t: 'gradeUp', id: a.id, name: a.name, g: a.grade });
      const pool = SKILLS[a.sp].filter(k => !a.skills.includes(k.id)); if (a.skills.length < SKILL_MAX[a.grade] && pool.length) a.skills.push(pool[Math.floor(rngOf(s) * pool.length)].id);
    }
  }
}

// ---------- orders: 6 per sheet, each icon = one order ----------
function newOrders(s) {
  const list = [];
  for (let i = 0; i < 6; i++) {
    const m = s.unlocked[Math.floor(rngOf(s) * s.unlocked.length)];
    list.push({ menu: m, qty: 6 + Math.floor(rngOf(s) * 5), got: 0 });
  }
  s.orders = list;
}
function currentOrder(s) { return s.orders.find(o => o.got < o.qty) || null; }
function ordersDone(s) { return s.orders.filter(o => o.got >= o.qty).length; }

// ---------- quests (상점 주인 의뢰) ----------
const QUEST_TPL = [
  { npc: 'hani', make: (s, r) => { const m = s.unlocked[Math.floor(r * s.unlocked.length)]; return { kind: 'sell', menu: m, n: 5, text: MENU[m].name + ' 다섯 개만 팔아 봐요.', reward: 40 }; } },
  { npc: 'danmok', make: () => ({ kind: 'buyFill', n: 1, text: '속재료 한 번만 사 가요. 단골 되면 좋잖아요.', reward: 25 }) },
  { npc: 'aru', make: () => ({ kind: 'furn', n: 1, text: '꼬리하우스에 가구 하나 들여 봐. 애들이 좋아할걸.', reward: 50 }) },
  { npc: 'hani', make: () => ({ kind: 'sheet', n: 1, text: '주문표 한 장을 다 채워 봐요.', reward: 70 }) },
  { npc: 'hani', make: () => ({ kind: 'hire', n: 1, text: '알바 한 명을 데려와 볼래요?', reward: 60 }) },
];
function makeQuests(s) {
  if (API.ST) { s.quests = []; return; }
  const r = rngOf(s);
  const pick = [QUEST_TPL[Math.floor(r * QUEST_TPL.length)], QUEST_TPL[(Math.floor(r * QUEST_TPL.length) + 2) % QUEST_TPL.length]];
  s.quests = pick.map((t, i) => Object.assign({ id: 'q' + s.day + '_' + i, npc: t.npc, prog: 0, claimed: false }, t.make(s, rngOf(s))));
}
function questTick(s, kind, data) {
  if (API.hook && kind !== 'sell') API.hook(s, kind, data || {});
  const all = s.quests.concat(s.daily ? s.daily.list : []);
  for (const q of all) {
    if (q.claimed || q.prog >= q.n || q.kind !== kind) continue;
    if (kind === 'sell' && q.menu && data.menu !== q.menu) continue;
    q.prog++;
  }
}
function claimQuest(s, id) {
  const q = s.quests.concat(s.daily ? s.daily.list : []).find(x => x.id === id);
  if (!q || q.claimed || q.prog < q.n) return false;
  q.claimed = true; s.coins += q.reward; today(s).bonus = (today(s).bonus || 0) + q.reward; ev(s, { t: 'coin', n: q.reward, why: 'quest' }); return true;
}

// ---------- daily missions (오늘의 임무), station upgrades, attendance ----------
const DAILY_TPL = [
  s => ({ kind: 'sell', n: Math.max(5, Math.round(((s.st && s.st.capEst) || 18) * 0.7)), text: '붕어빵 팔기', reward: 40 }),
  () => ({ kind: 'spark', n: 3, text: '반짝이 붕어빵 누르기', reward: 40 }),
  () => ({ kind: 'regFav', n: 1, text: '단골에게 좋아하는 맛 주기', reward: 40 }),
  () => ({ kind: 'pet', n: 1, text: '저녁에 동물 쓰다듬기', reward: 30 }),
  () => ({ kind: 'buy', n: 1, text: '눈송이마켓에서 재료 사기', reward: 30 }),
  () => ({ kind: 'review', n: 1, text: '가게 페이지에서 리뷰 읽기', reward: 30 }),
];
function makeDaily(s) {
  const r = rngOf(s); const k0 = Math.floor(r * 3);
  const pick = [DAILY_TPL[0], DAILY_TPL[1 + (k0 % 2)], DAILY_TPL[3 + Math.floor(rngOf(s) * 3)]];   // 붕어빵 팔기 + (반짝이·단골) + (쓰다듬기·재료·리뷰)
  const nD = s.day < 4 ? 0 : s.day === 4 ? 1 : s.day === 5 ? 2 : 3;
  s.daily = { day: s.day, bonus: false, list: pick.slice(0, nD).map((f, i) => Object.assign({ id: 'd' + s.day + '_' + i, npc: 'daily', prog: 0, claimed: false }, f(s))) };
}
function dailyLeft(s) { return s.daily ? s.daily.list.filter(q => !q.claimed).length : 0; }
function claimDailyBonus(s) {
  if (!s.daily || !s.daily.list.length || s.daily.bonus || dailyLeft(s) > 0) return false;
  s.daily.bonus = true; s.coins += CFG.DAILY_BONUS; today(s).bonus = (today(s).bonus || 0) + CFG.DAILY_BONUS; ev(s, { t: 'coin', n: CFG.DAILY_BONUS, why: 'quest' }); return true;
}
function upCost(s, k) { return Math.round(CFG.UP_BASE[k] * Math.pow(CFG.UP_GROW, s.up[k]) / 10) * 10; }
function upgrade(s, k) {
  if (!s.up) s.up = { cat: 0, ham: 0, capy: 0, corgi: 0, sign: 0, auto: 0 };
  if (!s.hold) s.hold = blankHold();
  if (s.up[k] >= CFG.UP_MAX) return { ok: false, why: '이미 최고 단계예요.' };
  const c = upCost(s, k); if (s.coins < c) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= c; spendLog(s, 'shop', c); s.up[k]++; questTick(s, 'up', {}); return { ok: true, lvl: s.up[k] };
}
function canAttend(s, today) { return s.att.last !== today; }
function attend(s, today) {
  if (!canAttend(s, today)) return null;
  const r = CFG.ATTEND[s.att.n % CFG.ATTEND.length];
  if (r.coins) s.coins += r.coins;
  if (r.flour) s.flour += CFG.FLOUR_BAG * r.flour;
  if (r.fill) s.fill[s.menu] += CFG.FILL_BAG * r.fill;
  s.att.n++; s.att.last = today; return r;
}

// ---------- market (파견 시장) ----------
function jobKey(sp, idx) { return sp + idx; }
const PK_AVG = {};
function priceK(sp, idx) { if (idx == null) return 1; const d = charDef(sp, idx), g = d.grade;
  if (!PK_AVG[g]) { let n = 0, t = 0; for (const p of SPECIES) for (let i = 0; i < 16; i++) { const e = charDef(p, i); if (e.grade === g) { t += e.hp + e.agi + e.spec; n++; } } PK_AVG[g] = t / n; }
  const r = mulberry(hashStr('pk' + sp + idx))(), k = 1 + 2.2 * (d.hp + d.agi + d.spec - PK_AVG[g]) / PK_AVG[g] + (r - 0.5) * 0.1; return Math.max(0.75, Math.min(1.25, k)); }
const r5 = v => Math.max(5, Math.round(v / 5) * 5);
const lvK = lv => 1 + 0.2 * (Math.min(30, lv || 1) - 1) / 29;   // 레벨 30이면 1.2배
function wageOf(a) { return a.own ? 0 : Math.round(r5(CFG.WAGE[a.grade] * priceK(a.sp, a.idx)) * lvK(a.lvl)); }
function dayPayOf(s, sp, idx) { const d = charDef(sp, idx), L = (s.jobLv || {})[jobKey(sp, idx)]; return Math.round(r5(CFG.JOB.DAY_PAY[d.grade] * priceK(sp, idx)) * lvK(L && L.lvl)); }
function viaAlba(s, sp, idx) { const d = charDef(sp, idx), left = Math.max(0, CFG.JOB.NEED[d.grade] - ((s.jobDays || {})[jobKey(sp, idx)] || 0)); return { days: left, coins: left * dayPayOf(s, sp, idx) + r5(CFG.HIRE[d.grade] * priceK(sp, idx) * (API.hireMult ? API.hireMult(s) : 1)) }; }
function jobDays(s, a) { return (s.jobDays || {})[jobKey(a.sp, a.idx)] || 0; }
function jobNeed(a) { return CFG.JOB.NEED[a.grade]; }
function canStay(s, a) { return !!(a && a.day && jobDays(s, a) + 1 >= jobNeed(a)); }   // 오늘까지 치면 날수가 찼어요
function stayFee(s, a) { return r5(directFee(s, a.grade, priceK(a.sp, a.idx)) * 0.6); }   // 수정19: 바로 고용값의 60%
function directFee(s, g, k) { return Math.round((CFG.HIRE[g] + CFG.JOB.NEED[g] * CFG.JOB.DAY_PAY[g]) * 2 * (k || 1) * (API.hireMult ? API.hireMult(s) : 1) / 10) * 10; }   // 수정19: 알바로 채우는 돈의 2배
function directStaff(s, ref) {
  ref = String(ref); let a = null;
  if (ref[0] === 'n') { const c = (s.staffMkt || [])[+ref.slice(1)]; if (!c || c.sold) return { ok: false, why: '이미 데려왔어요.' }; if (s.roster.filter(b => b.sp === c.sp).length >= CFG.ROSTER_MAX) return { ok: false, why: SP_NAME[c.sp] + '는 최대 ' + CFG.ROSTER_MAX + '마리까지예요.' }; const fee = directFee(s, c.grade, priceK(c.sp, c.idx)); if (s.coins < fee) return { ok: false, why: '코인이 모자라요.' }; s.coins -= fee; c.sold = true; (s.market || []).forEach(m => { if (m.sp === c.sp && m.idx === c.idx) m.sold = true; }); a = makeAnimal(c.sp, c.idx); s.roster.push(a); const sl = s.slots[c.sp]; for (let i = 0; i < s.open[c.sp]; i++) if (!sl[i]) { sl[i] = a.id; s.work[c.sp][i] = blankWork(); break; } questTick(s, 'hire', {}); }
  else if (ref[0] === 'm') {
    const c = ref[0] === 'n' ? null : s.market[+ref.slice(1)]; if (!c || c.sold) return { ok: false, why: '이미 데려왔어요.' };
    if (c.tut) return { ok: false, why: '첫 장사는 일당으로 시작해요.' };
    if (s.roster.filter(b => b.sp === c.sp).length >= CFG.ROSTER_MAX) return { ok: false, why: SP_NAME[c.sp] + '는 최대 ' + CFG.ROSTER_MAX + '마리까지예요.' };
    const fee = directFee(s, c.grade, priceK(c.sp, c.idx)); if (s.coins < fee) return { ok: false, why: '코인이 모자라요.' };
    s.coins -= fee; spendLog(s, 'contract', fee); c.sold = true; c.direct = true;
    a = makeAnimal(c.sp, c.idx); s.roster.push(a);
    const sl = s.slots[c.sp]; for (let i = 0; i < s.open[c.sp]; i++) if (!sl[i]) { sl[i] = a.id; s.work[c.sp][i] = blankWork(); break; }
    questTick(s, 'hire', {});
  } else {
    a = animal(s, ref.slice(1)); if (!a || !a.day) return { ok: false, why: '이미 직원이에요.' };
    if (canStay(s, a)) return makeStaff(s, a.id);
    const fee = directFee(s, a.grade, priceK(a.sp, a.idx)); if (s.coins < fee) return { ok: false, why: '코인이 모자라요.' };
    s.coins -= fee; spendLog(s, 'contract', fee);
  }
  a.day = false; a.wage = wageOf(a); a.staffDay = s.day;
  if (s.jobDays) delete s.jobDays[jobKey(a.sp, a.idx)];
  ev(s, { t: 'staff', id: a.id });
  return { ok: true, a, fee: directFee(s, a.grade, priceK(a.sp, a.idx)) };
}
function makeStaff(s, id) {
  const a = animal(s, id);
  if (!a || !a.day) return { ok: false, why: '이미 직원이에요.' };
  if (!canStay(s, a)) return { ok: false, why: '아직 알바 일수가 모자라요.' };
  const fee = stayFee(s, a); if (s.coins < fee) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= fee; spendLog(s, 'contract', fee); a.day = false; a.wage = wageOf(a); a.staffDay = s.day;
  delete s.jobDays[jobKey(a.sp, a.idx)];
  if (s.st && s.st.buff && s.st.buff.hire) s.st.buff.hire = 0;
  ev(s, { t: 'staff', id: a.id });
  return { ok: true, a, fee };
}
function refreshMarket(s) {
  if (!s.jobDays) s.jobDays = {};
  const taken = new Set(s.roster.map(a => jobKey(a.sp, a.idx)));
  const out = [], J = CFG.JOB;
  for (const sp of SPECIES) {
    for (let g = 5; g >= 1; g--) {
      const free = [0, 1, 2].map(k => (g - 1) * 3 + k).concat(g === 5 ? [15] : []).filter(idx => !taken.has(jobKey(sp, idx)));
      if (!free.length) continue;
      if (g === 1) { free.forEach(idx => out.push(idx)); continue; }
      const lk = sp + ':' + g; if (!s.jobSeen) s.jobSeen = {}; if (s.jobSeen[lk] == null) s.jobSeen[lk] = s.day;
      const pity = CFG.EVEN.PITY[g] && s.day - s.jobSeen[lk] >= CFG.EVEN.PITY[g];
      if (!pity && rngOf(s) >= J.COME[g]) continue;
      s.jobSeen[lk] = s.day;
      const best = free.slice().sort((x, y) => (s.jobDays[jobKey(sp, y)] || 0) - (s.jobDays[jobKey(sp, x)] || 0))[0];
      const idx = (s.jobDays[jobKey(sp, best)] || 0) > 0 && rngOf(s) < J.STICK ? best : free[Math.floor(rngOf(s) * free.length)];
      out.push(idx);
    }
    if (!out.some(x => typeof x === 'number' && x >= 6)) { const lv = s.league ? s.league.lv : 0, W = CFG.JOB.HIGH.map((w, i) => Math.max(0, w + CFG.JOB.HIGH_LV[i] * lv)), r = rngOf(s) * (W[0] + W[1] + W[2]); let g = r < W[0] ? 3 : r < W[0] + W[1] ? 4 : 5;
      for (; g >= 3; g--) { const fr = [0, 1, 2].map(k => (g - 1) * 3 + k).concat(g === 5 ? [15] : []).filter(idx => !taken.has(jobKey(sp, idx)) && !out.includes(idx)); if (fr.length) { const best = fr.slice().sort((x, y) => (s.jobDays[jobKey(sp, y)] || 0) - (s.jobDays[jobKey(sp, x)] || 0))[0]; out.push((s.jobDays[jobKey(sp, best)] || 0) > 0 && rngOf(s) < CFG.JOB.STICK ? best : fr[Math.floor(rngOf(s) * fr.length)]); if (g === 5) { if (!s.jobSeen) s.jobSeen = {}; s.jobSeen[sp + ':5'] = s.day; } break; } } }
    for (let k = out.length - 1; k >= 0; k--) if (typeof out[k] === 'number') { const idx = out[k], d = charDef(sp, idx); out[k] = { sp, idx, grade: d.grade, hire: dayPayOf(s, sp, idx), wage: 0, day: true, sold: false }; }
    // 코인이 거의 없고 이 종에 일할 친구가 하나도 없으면, 견습 하나는 오늘만 무료로 와요 (공장이 멈추지 않게)
    if (!s.roster.some(a => a.sp === sp) && s.coins < J.DAY_PAY[1] * 2) { const c = out.filter(c => c.sp === sp && c.grade === 1)[0]; if (c) { c.hire = 0; c.free = true; } }
    { const n = out.filter(c => c.sp === sp).length, used = new Set(out.filter(c => c.sp === sp).map(c => c.idx)); const fr = L => L.filter(idx => !taken.has(jobKey(sp, idx)) && !used.has(idx)); let g2 = fr([0, 1, 2]).concat(fr([3, 4, 5])); for (let k = n; k < 5; k++) { if (!g2.length) g2 = fr([6, 7, 8]); if (!g2.length) break; const idx = g2.splice(Math.floor(rngOf(s) * g2.length), 1)[0], d = charDef(sp, idx); used.add(idx); out.push({ sp, idx, grade: d.grade, hire: dayPayOf(s, sp, idx), wage: 0, day: true, sold: false }); } }   // 수정19: 동물마다 다섯 마리 이상
  }
  out.sort((x, y) => (x.sp === y.sp ? y.grade - x.grade : 0)); s.market = out; s.marketDay = s.day; makeStaffMkt(s);
}
// 직원 탭 "오늘 온 친구": 알바 탭과 겹치지 않게 동물마다 둘, 등급은 드물게 (전설 3%)
function makeStaffMkt(s) {
  const taken = new Set(s.roster.map(a => jobKey(a.sp, a.idx))), inM = new Set((s.market || []).map(c => jobKey(c.sp, c.idx))), out = [];
  for (const sp of SPECIES) for (let n = 0; n < 5; n++) {
    const x = rngOf(s); let g = x < 0.012 ? 5 : x < 0.032 ? 4 : x < 0.08 ? 3 : x < 0.2 ? 2 : 1;
    const ord = []; for (let k = g; k >= 1; k--) ord.push(k); for (let k = g + 1; k <= Math.min(5, g + 2); k++) ord.push(k);   // 아래 등급부터, 없으면 두 단계 위까지
    for (const g of ord) { const free = [0, 1, 2].map(k => (g - 1) * 3 + k).concat(g === 5 ? [15] : []).filter(idx => !taken.has(jobKey(sp, idx)) && !out.some(c => c.sp === sp && c.idx === idx)); if (free.length) { const idx = free[Math.floor(rngOf(s) * free.length)]; out.push({ sp, idx, grade: g, hire: CFG.JOB.DAY_PAY[g], sold: false }); break; } }
    if (!out.some(c => c.sp === sp && c.grade === 1)) { const f1 = [0, 1, 2].filter(idx => !taken.has(jobKey(sp, idx)) && !out.some(c => c.sp === sp && c.idx === idx)); if (f1.length) out.push({ sp, idx: f1[Math.floor(rngOf(s) * f1.length)], grade: 1, hire: CFG.JOB.DAY_PAY[1], sold: false }); }
  }
  s.staffMkt = out; s.staffMktDay = s.day;
}
function refreshMarketOld(s) {
  const owned = new Set(s.roster.map(a => a.sp + a.idx));
  const out = [];
  const gradePick = () => { const x = rngOf(s); return x < 0.42 ? 1 : x < 0.72 ? 2 : x < 0.9 ? 3 : x < 0.97 ? 4 : 5; };
  const sps = SPECIES.slice();
  while (sps.length < 6) sps.push(SPECIES[Math.floor(rngOf(s) * 4)]);
  for (let k = 0; k < sps.length; k++) {
    const sp = sps[k]; let tries = 0, idx;
    do { const g = k < 4 && k === 0 ? 1 : gradePick(); idx = (g - 1) * 3 + Math.floor(rngOf(s) * 3); tries++; } while (owned.has(sp + idx) && tries < 20);
    if (owned.has(sp + idx)) continue;
    owned.add(sp + idx);
    const d = charDef(sp, idx);
    out.push({ sp, idx, grade: d.grade, hire: CFG.HIRE[d.grade] + Math.floor(rngOf(s) * 5) * 10, wage: CFG.WAGE[d.grade], sold: false });
  }
  // safety net: a species with nobody left always gets a free 견습 so the line can restart
  for (const sp of SPECIES) {
    if (s.roster.some(a => a.sp === sp)) continue;
    let idx = Math.floor(rngOf(s) * 3); if (owned.has(sp + idx)) idx = (idx + 1) % 3;
    out.unshift({ sp, idx, grade: 1, hire: 0, wage: CFG.WAGE[1], sold: false, free: true });
  }
  s.market = out.slice(0, 8); s.marketDay = s.day;
}
// 첫날 알바숲: 빈 세 단계의 견습이 한 마리씩 꼭 나와요 (랜덤 아님)
function tutMarket(s) {
  s.market = ['ham', 'capy', 'corgi'].map(sp => ({ sp, idx: 0, grade: 1, hire: CFG.JOB.DAY_PAY[1], wage: 0, day: true, sold: false, tut: true }));
  s.marketDay = s.day;
}
function tutOn(s) { return !!(s && s.tut && s.tut < 4); }
function freeHire(s, c) { return !!c && !c.sold && (c.free || (c.grade === 1 && c.hire > s.coins && !s.roster.some(a => a.sp === c.sp))); }   // 수정19: 그 동물이 한 마리도 없고 돈이 모자라면 견습 하루 공짜
function hire(s, k) {
  const c = s.market[k];
  if (!c || c.sold) return { ok: false, why: '이미 데려왔어요.' };
  if (s.roster.filter(a => a.sp === c.sp).length >= CFG.ROSTER_MAX) return { ok: false, why: SP_NAME[c.sp] + '는 최대 ' + CFG.ROSTER_MAX + '마리까지예요.' };
  const cost = freeHire(s, c) ? 0 : c.hire;   // 하루 알바 값 (계약금 할인은 직원 될 때)
  if (cost > 0 && s.coins < cost) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= cost; spendLog(s, 'alba', cost); c.sold = true; (s.staffMkt || []).forEach(m => { if (m.sp === c.sp && m.idx === c.idx) m.sold = true; });
  const a = makeAnimal(c.sp, c.idx); { const L = (s.jobLv || {})[jobKey(c.sp, c.idx)]; if (L) { a.lvl = L.lvl; a.exp = L.exp; } } a.wage = 0; a.pay = cost; a.day = true; a.dayOf = s.day; s.roster.push(a);
  // put to work if a free open slot exists
  const sl = s.slots[c.sp]; for (let i = 0; i < s.open[c.sp]; i++) if (!sl[i]) { sl[i] = a.id; s.work[c.sp][i] = blankWork(); break; }
  questTick(s, 'hire', {});
  ev(s, { t: 'hire', id: a.id });
  if (s.tut && s.tut < 3 && ['ham', 'capy', 'corgi'].every(sp => s.roster.some(b => b.sp === sp))) { s.tut = 3; ev(s, { t: 'tut', n: 3 }); }
  return { ok: true, a };
}
function packSlots(s) {   // 빈칸 없이 앞자리부터 
  for (const sp of SPECIES) { const n = s.open[sp], sl = s.slots[sp], W = s.work[sp], H = s.hold && s.hold[sp];
    const keep = []; for (let i = 0; i < sl.length; i++) if (sl[i] && i < n) keep.push({ id: sl[i], w: W[i], h: H ? H[i] : null });
    for (let i = 0; i < sl.length; i++) { const k = keep[i]; if (i < n && k) { sl[i] = k.id; W[i] = k.w; if (H) H[i] = k.h || []; } else if (i < n) { sl[i] = null; W[i] = blankWork(); if (H) H[i] = []; } } } }
function freeSlot(s, sp) { const sl = s.slots[sp]; for (let i = 0; i < s.open[sp]; i++) if (!sl[i]) return i; return -1; }
function dismiss(s, id) {
  const a = animal(s, id); if (!a || a.own) return false;
  const at = assignedSlot(s, id); if (at) unassign(s, at.sp, at.i);
  s.roster = s.roster.filter(x => x.id !== id); return true;
}
function unassign(s, sp, i) {
  const w = s.work[sp][i];
  // an unfinished item is put back so nothing is lost
  if (w.item && w.active) { w.item._p = w.p; w.item._paid = true; if (sp !== 'cat') s.queue[sp].unshift(w.item); else (s.carryCat = s.carryCat || []).push(w.item); }
  else if (w.item && sp !== 'cat') s.queue[sp].unshift(w.item);
  else if (w.item && sp === 'cat') s.flour += 1;
  s.slots[sp][i] = null; s.work[sp][i] = blankWork();
}
function assign(s, sp, i, id) {
  if (i >= s.open[sp]) return false;
  const a = animal(s, id); if (!a || a.sp !== sp) return false;
  const at = assignedSlot(s, id); if (at) unassign(s, at.sp, at.i);
  if (s.slots[sp][i]) unassign(s, sp, i);
  a.hold = false; s.slots[sp][i] = id; s.work[sp][i] = blankWork(); return true;
}
function sendRest(s, id) { const a = animal(s, id); const at = assignedSlot(s, id); if (!a || !at) return false; unassign(s, at.sp, at.i); a.hold = true; return true; }
function openSlot(s, sp) {
  const i = s.open[sp]; if (i >= CFG.SLOT_MAX[sp]) return { ok: false, why: '더 늘릴 자리가 없어요.' };
  const c = CFG.SLOT_COST[sp][i]; if (s.coins < c) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= c; spendLog(s, 'shop', c); s.open[sp]++;
  // the new seat takes the most rested friend from the lodge, so it never sits empty by surprise
  const mate = s.roster.filter(a => a.sp === sp && !a.hold && !assignedSlot(s, a.id) && a.fatigue < 70).sort((x, y) => x.fatigue - y.fatigue)[0];
  if (mate) { s.slots[sp][i] = mate.id; s.work[sp][i] = blankWork(); }
  return { ok: true, i, a: mate || null };
}

// ---------- shop ----------
function buyFlour(s, bags) { const c = flourPrice(s) * bags; if (s.coins < c) return false; s.coins -= c; spendLog(s, 'ing', c); s.flour += CFG.FLOUR_BAG * bags; questTick(s, 'buy', {}); return true; }
function buyFill(s, m, bags) { const c = fillPrice(s, m) * bags; if (s.coins < c || !s.unlocked.includes(m)) return false; s.coins -= c; spendLog(s, 'ing', c); s.fill[m] += CFG.FILL_BAG * bags; questTick(s, 'buyFill', {}); questTick(s, 'buy', {}); return true; }
function buyFurn(s, sp, kind, lv) {
  const key = sp + '.' + kind; if (s.furniture[key] >= lv) return { ok: false, why: '이미 더 좋은 걸 쓰고 있어요.' };
  const f = furn(sp, kind, lv); f.cost = Math.round(f.cost * (API.furnMult ? API.furnMult(s) : 1)); if (s.coins < f.cost) return { ok: false, why: '코인이 모자라요.' }; if (API.ST) API.ST.furnUsed(s);
  s.coins -= f.cost; spendLog(s, 'furn', f.cost); s.furniture[key] = lv; questTick(s, 'furn', {}); ev(s, { t: 'furn', sp, kind }); return { ok: true };
}
function unlockMenu(s, m) {
  const d = MENU[m]; if (s.unlocked.includes(m)) return { ok: false, why: '이미 열렸어요.' };
  return { ok: false, why: '새 메뉴는 맛집 단계가 오르면 가게 주인이 레시피를 가져와요.' };
  if (s.coins < d.coins) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= d.coins; spendLog(s, 'shop', d.coins); s.unlocked.push(m);
  // the new menu shows up at once: the last untouched order on this sheet becomes one for it
  let k = -1; for (let j = s.orders.length - 1; j >= 0; j--) if (s.orders[j].got === 0 && s.orders[j] !== currentOrder(s)) { k = j; break; }
  if (k >= 0) s.orders[k].menu = m;
  return { ok: true, order: k >= 0 };
}
function targetMenu(s) {           // 자동 맞춤: 줄 선 손님이 기다리는 맛 중 진열대에 모자란 것부터
  if (!s.autoMenu || s.unlocked.length < 2) return s.unlocked.includes(s.menu) ? s.menu : 'pat';
  const need = {}; s.unlocked.forEach(m => need[m] = 0);
  s.line.forEach(c => (c.want || []).forEach(w => { if (w.menu && need[w.menu] != null) need[w.menu] += w.n; }));
  s.shelf.forEach(it => { if (need[it.menu] != null) need[it.menu] -= 1; });
  (s.toShelf || []).forEach(it => { if (it && need[it.menu] != null) need[it.menu] -= 1; });
  const sub = it => { if (it && need[it.menu] != null) need[it.menu] -= 1; };   // 수정19: 만드는 중인 것도 세요
  SPECIES.forEach(sp => { (s.queue[sp] || []).forEach(sub); (s.hold[sp] || []).forEach(h => (h || []).forEach(sub)); (s.work[sp] || []).forEach(w => w && w.active && sub(w.item)); });
  const h0 = s.line[0]; if (h0) (h0.want || []).forEach(w => { if (w.menu && need[w.menu] != null && w.n > 0) need[w.menu] += 0.5; });
  const can = m => (s.fill[m] || 0) >= 1 || s.coins >= fillPrice(s, m);
  const L = s.unlocked.filter(can).sort((a, b) => need[b] - need[a]);
  if (L.length && need[L[0]] > 0) return L[0];
  return s.unlocked.includes(s.menu) && can(s.menu) ? s.menu : (L[0] || 'pat');
}
function setMenu(s, m) { if (!s.unlocked.includes(m)) return false; s.menu = m; return true; }
function careAll(s) {           // [제안] 돌봄은 한 번에: 쉬는 동물 모두 간식 (재미 +15), 비용은 마리당 4
  const rest = s.roster.filter(a => !assignedSlot(s, a.id));
  const cost = rest.length * 4; if (!rest.length) return { ok: false, why: '쉬고 있는 동물이 없어요.' };
  if (s.coins < cost) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= cost; spendLog(s, 'care', cost); rest.forEach(a => { a.fun = Math.min(100, a.fun + 15); }); questTick(s, 'care', {}); return { ok: true, n: rest.length, cost };
}

// ---------- events for the drawing layer ----------
function ev(s, e) { if (s._ev) s._ev.push(e); }

// ---------- 지친 동물 응원 (땀방울이 보일 때만, 하루 한 번) ----------
function sweaty(s, a) {
  if (!a || isEve(s) || a.fatigue < CFG.CHEER_AT || a.tapDay === s.day) return false;
  const at = assignedSlot(s, a.id); if (at) { const w0 = s.work[at.sp][at.i]; if (w0 && w0.sleep && !(w0.napT > 0)) return false; }
  return !!at;
}
function cheer(s, sp, i) {
  const a = animal(s, s.slots[sp][i]); if (!a || isEve(s)) return 'none';
  if (a.tapDay === s.day) return 'used';
  { const w0 = s.work[sp][i]; if (w0 && w0.sleep && !(w0.napT > 0)) return 'none'; }   // 하루 내내 조는 동물은 톡으로 안 깨요
  if (a.fatigue < CFG.CHEER_AT) return 'none';
  a.fatigue = Math.max(0, a.fatigue - CFG.TAP.REC); a.tapDay = s.day; a.tapT = s.t;
  const w = s.work[sp][i]; if (w && w.sleep && w.napT > 0) { w.sleep = false; w.napT = 0; w.why = ''; }
  questTick(s, 'cheer', {}); return 'cheer';
}
// ---------- 반짝이 줍기: 벨트 위 반짝이는 붕어빵을 누르면 한 단계 좋아져요 ----------
function pickSpark(s, item) {
  if (!item || !item.spk) return false;
  item.spk = false; item.sc = Math.min(100, Math.round(scOf(item) + CFG.TASTE.SPARK)); item.q = qOf(item.sc);
  questTick(s, 'spark', {}); const td = today(s); td.perfect = (td.perfect || 0) + 1;
  return true;
}
// ---------- 낮에 재료가 떨어지면: 그림 말풍선을 눌러 1포대씩 조금 비싸게 ----------
function rushPrice(s, k) { return Math.round((k === 'flour' ? flourPrice(s) : fillPrice(s, k)) * CFG.RUSH); }
function rushBuy(s, k) {
  if (k !== 'flour' && (!MENU[k] || !s.unlocked.includes(k))) return { ok: false, why: '없는 재료예요.' };
  const c = rushPrice(s, k); if (s.coins < c) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= c; spendLog(s, 'ing', c);
  if (k === 'flour') s.flour += CFG.FLOUR_BAG; else { s.fill[k] += CFG.FILL_BAG; questTick(s, 'buyFill', {}); }
  questTick(s, 'buy', {}); return { ok: true, c };
}
function shortage(s) {
  if (isEve(s)) return [];
  const L = [];
  if (s.flour < 1) L.push('flour');
  const need = new Set([targetMenu(s)]);
  for (const sp of ['ham']) for (let i = 0; i < s.open[sp]; i++) if (s.work[sp][i].why === 'fill' && s.queue.ham[0]) need.add(s.queue.ham[0].menu);
  for (const m of need) if (s.unlocked.includes(m) && s.fill[m] < 1) L.push(m);
  return L;
}
function buyAuto(s) {
  if (!s.up) s.up = {};
  if (s.up.auto) return { ok: false, why: '이미 샀어요.' };
  if (s.coins < CFG.AUTO_COST) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= CFG.AUTO_COST; spendLog(s, 'shop', CFG.AUTO_COST); s.up.auto = 1; s.autoBuy = true; questTick(s, 'up', {}); return { ok: true };
}
// ---------- 저녁 할 일: 잠·식사·놀이·훈련 (가구 정원만큼) ----------
function furnOf(s, sp, k) { const lv = s.furniture[sp + '.' + k]; return lv >= 0 ? furn(sp, k, lv) : null; }
function eveCap(s, sp, k) { const f = furnOf(s, sp, k); return f ? f.cap : 0; }
function eveUsers(s, sp, k) { return s.roster.filter(a => a.sp === sp && !a.day && (a.eveK || 'bed') === k); }
function setEve(s, id, k) {
  const a = animal(s, id); if (!a || FKINDS.indexOf(k) < 0) return { ok: false, why: '고를 수 없어요.' };
  if ((a.eveK || 'bed') === k) return { ok: true };
  if (k !== 'bed') {
    const f = furnOf(s, a.sp, k);
    if (!f) return { ok: false, why: FKIND_NAME[k] + ' 가구가 없어요. 상점에서 살 수 있어요.' };
    if (eveUsers(s, a.sp, k).length >= f.cap) return { ok: false, why: f.name + ' 자리가 꽉 찼어요 (' + f.cap + '마리).' };
  }
  a.eveK = k; return { ok: true };
}
function eveSpot(s, a) {
  const k = a.eveK || 'bed';
  const f = furnOf(s, a.sp, k); if (!f) return 'floor';
  return eveUsers(s, a.sp, k).indexOf(a) < f.cap ? k : 'floor';
}
function eveQ(f) { return f ? 0.3 + 0.7 * Math.min(9, f.lv) / 9 : 0.3; }   // 가구 0레벨 30% … 9레벨 100%
function eveTick(s, dt) {
  for (const a of s.roster) {
    if (a.day) continue;   // 일당 알바는 집에서 쉬어요
    const spot = eveSpot(s, a), fx = CFG.EVE_FX[spot] || CFG.EVE_FX.floor;
    const f = spot === 'floor' ? null : furnOf(s, a.sp, spot), EL = CFG.EVE_LEN, q = eveQ(f);
    const dF = spot === 'floor' ? -10 : spot === 'bed' ? -100 * q : spot === 'train' ? 5 : -5;
    a.fatigue = Math.min(100, Math.max(0, a.fatigue + dF * dt / EL));
    if (spot === 'play') a.fun = Math.min(100, a.fun + 100 * q * dt / EL);
    if (spot === 'train') { a._tx = (a._tx || 0) + 65 * q * dt / EL; while (a._tx >= 1) { a._tx -= 1; gainExp(s, a, 1); } }
    if (spot === 'bed') a.boostDay = s.day + 1;
    if (spot === 'food') a.fullDay = s.day + 1;
    if (a.hold && a.fatigue <= 20) a.hold = false;
  }
}

// ---------- main step ----------
function step(s, dt, opts) {
  opts = opts || {}; API._s = s;
  if (s.paused && !opts.force) return;
  s.t += dt;
  if (tutOn(s)) s.t -= dt;      // 튜토리얼 동안은 시계가 멈춰 있어요 (가게 문을 열어야 하루가 흘러요)
  { const miss = !tutOn(s) && !isEve(s) && s.t <= dt + 1e-6 ? SPECIES.find(sp => !s.slots[sp].slice(0, s.open[sp]).some(Boolean) && !s.roster.some(b => b.sp === sp && !b.hold && !assignedSlot(s, b.id) && b.fatigue < 70)) : null;   // 수정19: 빈 단계가 있으면 아침에서 멈춰요
    s.amHold = miss || null; if (miss) { s.t -= dt; return; } }
  if (isEve(s)) {                 // 저녁: 가게 문 닫고 모두 숙소에서 쉬어요
    if (s.eveDay !== s.day) { s.eveDay = s.day; applyExp(s); payEve(s); s.fEnd = { day: s.day, f: {} }; s.roster.forEach(a => { s.fEnd.f[a.id] = Math.round(a.fatigue); }); const cur = {}; s.roster.forEach(a => { cur[a.id] = { agi: a.agi, spec: a.spec, hp: a.hp, g: a.grade, lv: a.lvl }; }); s.snap = { day: s.day, st: (s.snapEve && s.snapEve.st) || {} }; s.snapEve = { st: cur }; s.roster.forEach(a => { if (!a.eveK || (a.eveK !== 'bed' && eveSpot(s, a) === 'floor')) a.eveK = 'bed'; }); ev(s, { t: 'eve', day: s.day }); }
    restTick(s, dt);
    if (s.line.length) { s.line.forEach(c => ev(s, { t: 'cleave', cid: c.id })); s.line = []; }   // 문 닫았어요: 줄 선 손님도 돌아가요
    if (s.t >= CFG.DAY_LEN) { s.t -= CFG.DAY_LEN; endDay(s); }
    return;
  }
  s.clk = (s.clk || 0) + dt;      // 벨트 시계: 일하는 시간에만 흘러요 (벨트도 그때만 움직여요)
  // 자동 구매: 강화로 산 뒤에만 (껐다 켤 수 있어요)
  if (s.up && s.up.auto && s.autoBuy) {
    if (s.flour < 10 && s.coins >= flourPrice(s) + 20) buyFlour(s, 1);
    const tm = targetMenu(s); if (s.fill[tm] < 8 && s.coins >= fillPrice(s, tm) + 20) buyFill(s, tm, 1);
  }
  // safety net: 단목 gives one bag on credit per day when broke and empty (no dead end)
  if (s.creditDay !== s.day) {
    const tm2 = targetMenu(s), brokeF = s.flour < 1 && s.coins < flourPrice(s), brokeM = s.fill[tm2] < 1 && s.coins < fillPrice(s, tm2);
    if (brokeF || brokeM) {
      if (brokeF) s.flour += CFG.FLOUR_BAG; if (brokeM) s.fill[tm2] += CFG.FILL_BAG;
      s.creditDay = s.day; ev(s, { t: 'credit' });
    }
  }
  const order = ['corgi', 'capy', 'ham', 'cat'];      // downstream first frees room
  if (!s.hold) s.hold = blankHold();
  for (const sp of order) {
    // trays piled in front of an animal leave first, oldest first, as soon as the next belt has room
    const nx0 = NEXT[sp];
    for (let i = 0; i < s.hold[sp].length; i++) {
      const H = s.hold[sp][i]; if (!H.length) continue;
      const room = nx0 ? s.queue[nx0].filter(q => arrived(s, q)).length < CFG.QUEUE_CAP : s.shelf.length + s.toShelf.length < s.shelfCap + CFG.EVEN.BELT_EXTRA;
      if (!room) continue;
      const it = H.shift(); it.arr = s.clk + trav(CFG.TRAV_OUT, sp, i);
      putByArr(nx0 ? s.queue[nx0] : s.toShelf, it);
      ev(s, { t: 'out', sp, i, to: nx0 || 'shelf', q: it.q, menu: it.menu, item: it, held: true });
    }
    for (let i = 0; i < s.open[sp]; i++) {
      let id = s.slots[sp][i]; const w = s.work[sp][i];
      if (!id) {   // empty open seat: the most rested free teammate sits down (not ones sent to rest by hand)
        const mate = s.roster.filter(b => b.sp === sp && !b.hold && !assignedSlot(s, b.id) && b.fatigue < 70).sort((x, y) => x.fatigue - y.fatigue)[0];
        if (!mate) continue;
        s.slots[sp][i] = id = mate.id; s.work[sp][i] = blankWork(); ev(s, { t: 'seat', sp, i, id });
        continue;
      }
      const a = animal(s, id); if (!a) { s.slots[sp][i] = null; continue; }
      // sleeping at the station: recover until 55
      if (w.sleep) {
        if (w.napT > 0) { w.napT -= dt; if (w.napT > 0) continue; w.sleep = false; w.why = ''; }
        else if (w.sleepDay !== s.day) { w.sleep = false; w.why = ''; }
        else { a.fatigue = Math.max(0, a.fatigue - 1.6 * dt); if (a.fatigue > 60) continue; w.sleep = false; w.why = ''; w.sleepDay = -1; ev(s, { t: 'wake', sp, i, id: a.id }); }   // 수정19: 자리에서 자고 60까지 내려가면 다시 일해요
      }
      if (a.fatigue >= 85 && a.fatigue < 100 && rngOf(s) < dt * (0.01 + 0.06 * Math.pow((a.fatigue - 85) / 15, 2))) { w.sleep = true; w.napT = 2 + rngOf(s); w.why = 'sleep'; a.napDay = s.day; continue; }
      if (a.fatigue >= 100) {
        // auto swap with a rested teammate if any
        const mate = s.roster.find(b => b.sp === sp && !assignedSlot(s, b.id) && b.fatigue < 40);
        if (mate) { assign(s, sp, i, mate.id); ev(s, { t: 'swap', sp, i, out: a.id, in: mate.id }); continue; }
        w.sleep = true; w.napT = 0; w.sleepDay = s.day; w.why = 'sleep'; a.dozeDay = s.day; continue;
      }
      if (API.blocked && API.blocked(s, sp)) { w.why = 'off'; continue; }
      const held = s.hold[sp][i];
      if (!w.active && held.length >= CFG.HOLD_MAX) { w.why = 'full'; continue; }   // 앞에 쌓인 쟁반이 꽉 차서 손을 멈춰요
      if (!w.active) {
        // try to start
        if (sp === 'cat') {
          if (s.carryCat && s.carryCat.length) w.item = s.carryCat.shift(); else {
          if (s.flour < 1) { w.why = 'flour'; continue; }
          const save = a.skills.includes('save') && rngOf(s) < 0.12;
          if (!save) s.flour -= 1;
          const td0 = today(s); td0.dough = (td0.dough || 0) + 1;
          w.item = { menu: targetMenu(s), q: 0, sc: 0 }; }
        } else {
          const q = s.queue[sp]; if (!q.length || !arrived(s, q[0])) { w.why = 'wait'; continue; }   // 붕어빵이 벨트를 타고 쌓인 곳까지 와야 집어요
          if (sp === 'ham' && !q[0]._paid) {
            const m = q[0].menu; if (s.fill[m] < 1) { w.why = 'fill'; continue; }
            const save = a.skills.includes('save') && rngOf(s) < 0.12; if (!save) s.fill[m] -= 1;
          }
          w.item = q.shift(); ev(s, { t: 'take', sp, i });
        }
        // 쌓인 곳에서 자리까지 벨트 속도 그대로 가는 시간 + 받아 드는 시간
        w.active = true; w.p = 0; if (w.item && w.item._p != null) { w.p = w.item._p; delete w.item._p; } if (w.item) delete w.item._paid; w.done = false; w.why = ''; w.oops = false; w.hk = handK(a); w.inT = CFG.HAND_IN[sp] * w.hk; w.outT = 0;
      }
      if (w.inT > 0) { w.inT = Math.max(0, w.inT - dt); continue; }    // 붕어빵이 아직 들어오는 중
      if (!w.done) {
        w.p += dt / itemTime(a, s);
        if (w.p >= 1 && false) {   // 재미가 낮으면 가끔 실수해서 다시 해요
          w.p = 0.5; w.oops = true; ev(s, { t: 'oops', sp, i });
        } else if (w.p >= 1) {
          w.p = 1; w.done = true; w.outT = CFG.HAND_OUT[sp] * (w.hk || handK(a));
          w.item.sc = Math.min(100, Math.round((w.item.sc || 0) + tasteOf(a))); w.item.q = qOf(w.item.sc); (w.item.ss = w.item.ss || {})[sp] = tasteOf(a);   // 맛 점수를 보태요
          if (!w.item.spk && w.item.sc < 100 && rngOf(s) < (a.skills.includes('spark') ? CFG.SPARK_SKILL_P : CFG.SPARK_P) * (1 + Math.max(0, Math.min(100, a.fun)) / 100)) { w.item.spk = true; ev(s, { t: 'spark', sp, i, item: w.item, mood: a.fun >= 70 }); }
          const fk = (a.skills.includes('fat') ? 0.75 : 1) * (1 - 0.35 * Math.max(0, Math.min(1, (a.hp - ((a.base0 && a.base0.hp) || a.hp)) / growCap(a))));
          a.fatigue = Math.min(100, a.fatigue + CFG.FAT_PER_SEC * cycleTime(a, s) * fk); if (a.fatigue >= CFG.CHEER_AT) a.sweatDay = s.day;
          a.fun = Math.max(0, a.fun - CFG.FUN_PER_ITEM * (a.skills.includes('fun') ? 0.5 : 1));
          a.items++; gainExp(s, a, 1);
        }
      }
      if (w.done && w.outT > 0) { w.outT = Math.max(0, w.outT - dt); if (w.outT > 0) continue; }   // 내려놓는 중
      if (w.done) {
        const nx = NEXT[sp];
        const into = nx ? s.queue[nx] : s.toShelf;
        const room = nx ? s.queue[nx].filter(q => arrived(s, q)).length < CFG.QUEUE_CAP : s.shelf.length + s.toShelf.length < s.shelfCap + CFG.EVEN.BELT_EXTRA;
        if (!nx) w.item.rib = a.skills.includes('price');
        if (room && !held.length) {
          w.item.arr = s.clk + trav(CFG.TRAV_OUT, sp, i);     // 벨트 위에서 다음 자리까지 가는 동안도 시간이에요
          putByArr(into, w.item);
          ev(s, { t: 'out', sp, i, to: nx || 'shelf', q: w.item.q, menu: w.item.menu, item: w.item }); w.active = false; w.item = null; w.why = '';
        } else if (held.length < CFG.HOLD_MAX) {             // 다음 벨트가 밀려 있어요: 자기 앞에 쌓아 두고 다음 걸 만들어요
          held.push(w.item); ev(s, { t: 'hold', sp, i, item: w.item, n: held.length }); w.active = false; w.item = null; w.why = '';
        } else w.why = 'full';
      }
    }
  }
  // boxes that reached the end of the belt go onto the display shelf
  while (s.toShelf.length && arrived(s, s.toShelf[0])) { const it = s.toShelf.shift(); delete it.arr; it.spk = false; s.shelf.push(it); ev(s, { t: 'shelf', n: s.shelf.length }); if (API.hook) API.hook(s, 'made', {}); if (s.tut === 3) { s.tut = 4; ev(s, { t: 'tut', n: 4 }); } }
  if (s.tut === 1 && s.queue.ham.some(q => arrived(s, q) && (s.clk || 0) >= (q.arr || 0) + 1.5)) { s.tut = 2; ev(s, { t: 'tut', n: 2 }); }   // 반죽만 쌓여요
  if (!tutOn(s)) custTick(s, dt);
  if (API.hook) API.hook(s, 'step', { dt });
  // resting animals (in the lodge)
  restTick(s, dt);
  if (s.t >= CFG.DAY_LEN) { s.t -= CFG.DAY_LEN; endDay(s); }
}
function arrived(s, it) { return !(it.arr > (s.clk || 0) + 1e-9); }
function trav(T, sp, i) { const L = T && T[sp]; return Math.max(0, (L && L[Math.min(i, L.length - 1)]) || 0); }
function putByArr(L, it) { let k = L.length; while (k > 0 && (L[k - 1].arr || 0) > it.arr) k--; L.splice(k, 0, it); }
// ---------- customers: come in, line up, take a box from the shelf, pay, leave ----------
// ---------- 좋아요 · 이웃 가게 랭킹 · 리뷰 ----------
const LEAGUES = ['길모퉁이 노점', '골목 포장마차', '시장 명물', '동네 단골집', '알래스카 명물', '전국 명물', '세계 명물'];
const LEAGUE_TOP = new Proxy([], { get: (t, k) => CFG.LEAGUE_TOP[k] });   // [임의] 아래 리그는 금방 1등, 위로 갈수록 천천히
const NB_NAMES = ['눈송이 붕어빵', '곰발바닥 분식', '오로라 붕어빵', '펭귄네 포차', '바삭바삭 붕붕', '달콤 오두막', '북극곰 제과', '썰매 간식집', '얼음꽃 붕어빵', '꼬마 순록 분식', '하얀 여우 빵집', '털모자 붕어빵', '별빛 포장마차', '눈사람 간식', '모닥불 붕어빵', '솜사탕 오두막', '고드름 분식', '따끈 붕어빵'];
function makeNeighbors(s, lv, from) {
  const top = lv ? Math.max(LEAGUE_TOP[lv], Math.ceil(from * (lv >= 5 ? 1.2 : 1.35)) + 9) : LEAGUE_TOP[0], lo = from + 2, names = NB_NAMES.slice();
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(rngOf(s) * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  return names.slice(0, 9).map((name, k) => ({ name, likes: Math.round(lo + (top - lo) * k / 8 + (k && k < 8 ? (rngOf(s) - 0.5) * 3 : 0)) }));
}
function syncShelf(s) { if (s.shelfBase == null) s.shelfBase = s.shelfCap >= CFG.SHELF[1] ? CFG.SHELF[1] : CFG.SHELF[0]; s.shelfCap = s.shelfBase + CFG.SHELF_LV * Math.max(0, ((s.league && s.league.lv) || 0) - 2); }
function ensureSys(s) {
  if (s.likes === undefined) s.likes = CFG.LIKE_START;   // 수정19: 새 게임은 0에서 (예전 저장은 그대로)
  if (!s.league) s.league = { lv: 0, nb: makeNeighbors(s, 0, s.likes) };
  if (!s.reviews) s.reviews = [];
  syncShelf(s);
}
function ranking(s) {
  ensureSys(s);
  const L = s.league.nb.map(n => ({ name: n.name, likes: n.likes })).concat([{ name: (s.name || '알래스카 붕어빵').trim(), likes: s.likes, me: true }]);
  L.sort((a, b) => b.likes - a.likes || (a.me ? 1 : b.me ? -1 : 0)); L.forEach((r, i) => { r.rank = i + 1; }); return L;
}
function myRank(s) { return ranking(s).find(r => r.me).rank; }
function likeAdd(s, n, cid) { ensureSys(s); if (n > 0 && API.likeMult) n *= API.likeMult(s); if (API.hook) API.hook(s, 'like', { n }); const t = today(s); s.likes = Math.max(0, s.likes + n); t.likes = (t.likes || 0) + n; ev(s, { t: n > 0 ? 'like' : 'unlike', cid, n }); }
function lackAdd(s, want) { const t = today(s); t.lack = t.lack || {}; (want || []).forEach(w => { if (w.n > 0 && w.menu) t.lack[w.menu] = (t.lack[w.menu] || 0) + w.n; }); }
function likeRate(s) { ensureSys(s); const R = CFG.LIKE_RATE; return Math.min(R[2], R[0] + R[1] * s.likes); }   // [임의] 손님 수는 날짜 대신 좋아요로
const REV_GOOD = ['{m} 겉바속촉 그 자체 ♥', '{m} 따끈해서 손이 녹아요', '줄 설 만해요! {m} 최고', '단골 될 것 같아요 ☺', '봉지 스티커까지 귀여워요', '{m} 속이 꽉 찼어요!'];   // 수정19: 한 줄에 다 보이게 짧게
const REV_LACK = ['{m} 다 떨어졌어요 ㅠㅠ', '{m} 기다리다 팥붕 샀어요', '{m} 없어서 아쉬워요', '{m} 언제 다시 나와요?'];
const REV_SAD = ['기다리다 그냥 나왔어요', '줄이 너무 안 줄어요 ㅠ'];
// 수정19: 맛 점수 → 별 (반 개 단위). 20%대 반 개 … 90%대 4개 반, 98% 위 5개
function starExp(s) { return 21 + 8 * ((s && s.league && s.league.lv) || 0); }
function starsOf(sc, s) { const v = sc / 20; return Math.max(0.5, Math.min(5, Math.round(v * 2) / 2)); }
function starsOfOld(sc) { return sc >= 98 ? 5 : sc >= 90 ? 4.5 : sc >= 80 ? 4 : sc >= 70 ? 3.5 : sc >= 60 ? 3 : sc >= 50 ? 2.5 : sc >= 40 ? 1.5 : sc >= 30 ? 1 : 0.5; }
function shopStars(s) { const R = (s.reviews || []).filter(r => !r.reg).slice(0, 20); return R.length ? Math.round(R.reduce((a, r) => a + r.stars, 0) / R.length * 10) / 10 : 0; }   // 단골·이야기 이름 리뷰는 빼요
const REV_MID = ['{m} 괜찮은데 {st}', '따끈한데 {st}', '무난해요. 또 올게요'];
const REV_LOW = ['{st}. 좀 아쉬워요', '그냥 그랬어요. {st}', '{m} 맛이 밍밍해요'];
const REV_TINY = ['{st}. 또 올지 몰라요', '줄 서서 샀는데 실망 ㅠ'];
const ST_SAY = { cat: '반죽이 질겨요', ham: '속이 적어요', capy: '덜 구워졌어요', corgi: '포장이 엉성해요' };
function dayReviews(s) {
  ensureSys(s); const t = today(s); if (t.revs) return t.revs;
  { const N = Object.values(t.scN || {}).reduce((a, b) => a + b, 0), avg = N ? Object.values(t.scS || {}).reduce((a, b) => a + b, 0) / N : 20, base = t.stN ? Math.max(0.5, Math.round(t.stS / t.stN * 2) / 2) : starsOf(avg, s);
    const weak = t.ssN ? SPECIES.slice().sort((x, y) => (t.ssS[x] || 0) - (t.ssS[y] || 0))[0] : 'cat';
    const pick = a => a[Math.floor(rngOf(s) * a.length)], shop = (s.name || '알래스카 붕어빵').trim();
    const fill = (tx, m) => tx.replace('{m}', m ? MENU[m].name : '붕어빵').replace('{shop}', shop).replace('{st}', ST_SAY[weak]);
    const say = (st, m) => fill(pick(st >= 4.5 ? REV_GOOD : st >= 3 ? REV_MID : st >= 1 ? REV_LOW : REV_TINY), m);
    const L = [], lack = Object.entries(t.lack || {}).sort((a, b) => b[1] - a[1]), best = Object.entries(t.happyMenu || {}).sort((a, b) => b[1] - a[1]);
    const mst = m => t.scN && t.scN[m] ? starsOf(t.scS[m] / t.scN[m], s) : base;
    if (best.length) { const st = mst(best[0][0]); L.push({ stars: st, text: say(st, best[0][0]) }); }
    if (lack.length) L.push({ stars: Math.max(0.5, base - 0.5), text: fill(pick(REV_LACK), lack[0][0]), menu: lack[0][0] });
    if (best.length > 1) { const st = mst(best[1][0]); L.push({ stars: st, text: say(st, best[1][0]) }); }
    else if ((t.sad || 0) > 0) L.push({ stars: Math.max(0.5, base - 0.5), text: pick(REV_SAD) });
    else if (best.length && (t.happyN || 0) > 6) L.push({ stars: base, text: say(base, best[0][0]) });
    if (!L.length) L.push({ stars: base, text: '조용했어요. 친구랑 또 올게요' });
    t.starPrev = shopStars(s); t.revs = L.slice(0, 3); t.revs.forEach((r, i) => { r.lk = (s.day * 7 + i * 5) % 12; r.nk = (s.day * 3 + i) % 4; }); { const good = t.revs.filter(r => r.stars >= 4).length; if (good) s.roster.forEach(a => { a.fun = Math.min(100, a.fun + 4 * good); }); } t.revs.forEach(r => { r.day = s.day; }); s.reviews = t.revs.concat(s.reviews).slice(0, 40); return t.revs; }
  const pick = a => a[Math.floor(rngOf(s) * a.length)], nm = m => MENU[m].name, shop = (s.name || '알래스카 붕어빵').trim();
  const fill = (tx, m) => tx.replace('{m}', m ? nm(m) : '붕어빵').replace('{shop}', shop);
  const L = [], lack = Object.entries(t.lack || {}).sort((a, b) => b[1] - a[1]), best = Object.entries(t.happyMenu || {}).sort((a, b) => b[1] - a[1]);
  if (best.length) L.push({ stars: 5, text: fill(pick(REV_GOOD), best[0][0]) });
  if (lack.length) L.push({ stars: 2 + Math.floor(rngOf(s) * 2), text: fill(pick(REV_LACK), lack[0][0]), menu: lack[0][0] });
  if (best.length > 1 || (best.length && (t.happyN || 0) > 6)) L.push({ stars: 4 + Math.floor(rngOf(s) * 2), text: fill(pick(REV_GOOD), (best[1] || best[0])[0]) });
  else if (lack.length > 1) L.push({ stars: 3, text: fill(pick(REV_LACK), lack[1][0]), menu: lack[1][0] });
  else if ((t.sad || 0) > 0) L.push({ stars: 2, text: pick(REV_SAD) });
  if (!L.length) L.push({ stars: 4, text: '조용했어요. 친구랑 또 올게요' });
  t.revs = L.slice(0, 3); t.revs.forEach((r, i) => { r.day = s.day; r.lk = (s.day * 7 + i * 5) % 12; r.nk = (s.day * 3 + i) % 4; }); s.reviews = t.revs.concat(s.reviews).slice(0, 40); return t.revs;
}
function leagueDay(s) {          // 하루 끝: 이웃 가게도 조금씩 크고, 내가 1등이면 다음 리그로 (다시 10등부터)
  ensureSys(s); const lv = s.league.lv, top = LEAGUE_TOP[lv];
  const r = myRank(s); s.league.last = { day: s.day, rank: r, lv }; s.league.prev = {}; ranking(s).forEach(x => { s.league.prev[x.me ? '__me' : x.name] = x.rank; });
  if (r === 1 && lv < LEAGUES.length - 1) { s.league.lv = lv + 1; s.league.nb = makeNeighbors(s, lv + 1, s.likes); s.league.up = { day: s.day + 1, lv: lv + 1 }; s.league.prev = null; syncShelf(s); ev(s, { t: 'league', lv: lv + 1 }); return; }
  s.league.nb.forEach((n, k) => { const g = Math.round(rngOf(s) * top * CFG.NB_GROW * (lv >= 5 ? 0.6 : 1) * 1.25 * (0.4 + k / 8)); if (rngOf(s) < 0.2) n.likes = Math.max(0, n.likes - Math.round(rngOf(s) * g * 0.5)); else n.likes += g; });
}
function starK(s) { const R = (s.reviews || []).filter(r => !r.reg).slice(0, 12); const v = R.length ? R.reduce((a, r) => a + r.stars, 0) / R.length : 1; return Math.max(0.6, Math.min(1.3, 0.55 + 0.15 * v)); }
function custRate(s) { return CFG.CUST_K * CUST_MUL * (CFG.EARLY_CUST[s.league ? s.league.lv : 0] ?? 1) * starK(s) * custParts(s).reduce((m, p) => m * p.k, likeRate(s)) / CFG.WANT_AVG; }
const CUST_MUL = +(typeof process !== 'undefined' && process.env && process.env.CUST_MUL || 1);
function wantAvg(s) { ensureSys(s); const R = CFG.EVEN.WANT_BY_LV[Math.min(CFG.EVEN.WANT_BY_LV.length - 1, s.league.lv)]; return (R[0] + R[1]) / 2; }   // 한 명이 여러 개 사니까 오는 사람 수는 그만큼 줄여요
// 손님 주문: 1~3상자, 대부분 지금 만드는 종류, 가끔 다른 주문 종류 (Papa's 시리즈 주문표처럼 종류별 개수)
function newWant(s) {
  ensureSys(s); const R = CFG.EVEN.WANT_BY_LV[Math.min(CFG.EVEN.WANT_BY_LV.length - 1, s.league.lv)], n = R[0] + Math.floor(rngOf(s) * (R[1] - R[0] + 1));   // 수정19: 리그가 오를수록 봉지로 많이
  ensureSys(s); const pool = s.unlocked.slice(0, 2 + s.league.lv);   // 연 맛이면 재료가 없어도 원할 수 있어요. 리그가 오를수록 찾는 맛이 늘어요
  const main = s.shelf.length && (s.shelf.length >= s.shelfCap || rngOf(s) < 0.85) ? s.shelf[Math.floor(rngOf(s) * s.shelf.length)].menu : targetMenu(s), W = {};
  const avail = [...new Set(s.shelf.map(it => it.menu))].filter(m => pool.includes(m));   // 수정19
  for (let k = 0; k < n; k++) { const m = pool.length > 1 && rngOf(s) < 0.3 ? (avail.length && rngOf(s) < 0.8 ? avail[Math.floor(rngOf(s) * avail.length)] : pool[Math.floor(rngOf(s) * pool.length)]) : main; W[m] = (W[m] || 0) + 1; }
  return Object.entries(W).map(([menu, n]) => ({ menu, n }));
}
function wantLeft(c) { return c.want ? c.want.reduce((t, w) => t + w.n, 0) : (c.got ? 0 : 1); }
function custParts(s) {          // what is bringing customers today, for the 시세 screen
  const L = [];
  if (s.news && s.news.t === 'promo') L.push({ k: 1.2, name: '마을 축제' });
  if (s.news && s.news.t === 'trend') L.push({ k: 1.15, name: '붕어빵 유행' });
  if (s.up && s.up.sign) L.push({ k: 1 + 0.05 * s.up.sign, name: '가게 간판 Lv' + s.up.sign });
  if (paperOn(s)) L.push({ k: CFG.AD.paper.mult, name: '신문 광고' });
  if (s.ad && s.ad.flyerDay === s.day) L.push({ k: CFG.AD.flyer.mult, name: '전단지' });
  if (s.ad && s.ad.video > (s.clk || 0)) L.push({ k: CFG.AD.video.mult, name: '영상 홍보' });
  if (s.rep && s.rep.day === s.day && s.rep.n) L.push({ k: 1 + Math.min(CFG.DONATE_MAX, CFG.DONATE_PER * s.rep.n), name: '어제 나눈 봉지 소문' });
  if (s.league && s.league.lv) L.push({ k: CFG.TASTE.LEAGUE_K[Math.min(CFG.TASTE.LEAGUE_K.length - 1, s.league.lv)], name: LEAGUES[s.league.lv] + ' 맛집' });   // 수정19: 리그는 손님 수만
  if (API.parts) API.parts(s, L);
  return L;
}
function custTick(s, dt) {
  const td = today(s);
  s.custT -= dt;
  if (s.custT <= 0) {
    const r = custRate(s); s.custT = (0.55 + 0.9 * rngOf(s)) / r;
    if (s.line.length < CFG.LINE_CAP) {
      const c = { id: ++s.cid, lk: Math.floor(rngOf(s) * 15), walk: CFG.CUST_WALK_AT ? CFG.CUST_WALK_AT[Math.min(s.line.length, CFG.CUST_WALK_AT.length - 1)] : CFG.CUST_WALK, pat: CFG.PATIENCE, pay: 0, want: newWant(s), got: 0, wrong: 0 }; c.pat0 = c.pat;
      if (s.day > 1 && !s.line.some(x => x.special) && rngOf(s) < CFG.SPECIAL_P) { c.special = true; c.want = [{ menu: targetMenu(s), n: CFG.SPECIAL_N }]; c.pat = c.pat0 = CFG.PATIENCE * 2; }
      { const R0 = ensureRegs(s).filter(r => r.day !== s.day && !s.line.some(x => x.reg === r.id)); if (!c.special && R0.length && rngOf(s) < 0.1 + 0.01 * R0.reduce((t, r) => t + r.hearts, 0)) {
        const r = R0[Math.floor(rngOf(s) * R0.length)]; r.day = s.day; r.visits++; c.reg = r.id; c.lk = regDef(r.id).lk; c.want = [{ menu: regFav(s, r.id), n: 1 + (rngOf(s) < 0.5 ? 1 : 0) }]; c.pat = c.pat0 = CFG.PATIENCE * 1.3; } }
      if (API.hook) API.hook(s, 'custNew', { c });
      s.line.push(c); td.cust++; ev(s, { t: 'cust', cid: c.id, lk: c.lk, special: !!c.special, reg: c.reg || null, story: c.story, tour: c.tour });
    }
    else td.miss++;           // 줄이 꽉 차서 그냥 지나갔어요
  }
  s.line.forEach(c => { c.walk = Math.max(0, c.walk - dt); });
  s.line.forEach((c, i) => { if (i >= CFG.LINE_FRONT) { c.pat = c.pat0 || CFG.PATIENCE; if (c.walk <= 0) c.lw = (c.lw || 0) + dt; } else if (i > 0 && c.walk <= 0 && !(c.bonusT > 0)) c.pat = Math.max((c.pat0 || CFG.PATIENCE) * CFG.BACK_FLOOR, c.pat - dt * CFG.BACK_RATE); });   // 뒤에서 기다리는 손님 (수정19: 앞 네 명만 시간이 줄어요)
  { const gone = s.line.filter((c, i) => i >= CFG.LINE_FRONT && (c.lw || 0) > CFG.LINE_WAIT && !c.got); if (gone.length) { s.line = s.line.filter(c => !gone.includes(c)); gone.forEach(c => { td.walkoff = (td.walkoff || 0) + 1; ev(s, { t: 'cleave', cid: c.id, paid: false, quiet: true }); }); } }   // 너무 오래 기다린 뒷줄 손님은 조용히 떠나요 (좋아요 그대로)
  { const h = s.line[0], g = s.line[1];   // 수정19: 둘째 손님도 같이 받아요
    if (CFG.EVEN.TWO && h && g && h.walk <= 0 && g.walk <= 0 && !(g.bonusT > 0) && g.want) {
      if (g.pay > 0) g.pay -= dt;
      else if (wantLeft(g) > 0) {
        const left = {}; let any = 0; (h.want || []).forEach(w => { if (w.n > 0) { if (w.menu === null) any += w.n; else left[w.menu] = (left[w.menu] || 0) + w.n; } });
        const cnt = {}; s.shelf.forEach(it => cnt[it.menu] = (cnt[it.menu] || 0) + 1);
        let free = s.shelf.length - any - Object.keys(left).reduce((a, m) => a + Math.min(cnt[m] || 0, left[m]), 0);
        const k = free > 0 ? s.shelf.findIndex(it => (cnt[it.menu] || 0) > (left[it.menu] || 0) && g.want.some(w => w.n > 0 && (w.menu === null || w.menu === it.menu))) : -1;
        if (k >= 0) { const it = s.shelf.splice(k, 1)[0]; const w = g.want.find(x => x.n > 0 && (x.menu === null || x.menu === it.menu));
          w.n--; g.got = (g.got || 0) + 1; g.wrong = 0; g.pay = g.got > 1 ? CFG.EVEN.BOX_MORE : CFG.BOX_PAY; g.scS = (g.scS || 0) + scOf(it); sell(s, it, g.id);
          if (!g.sub) { const t = today(s); t.happyMenu = t.happyMenu || {}; t.happyMenu[it.menu] = (t.happyMenu[it.menu] || 0) + 1; t.happyN = (t.happyN || 0) + 1; }
          if (!g.sub && CFG.TIP) { const tp = CFG.TIP * (API.tipMult ? API.tipMult(s) : 1); s.coins += tp; s.stats.earned += tp; today(s).earned += tp; ev(s, { t: 'tip', cid: g.id, n: tp }); } } } } }
  const f = s.line[0]; if (!f || f.walk > 0) return;
  if (!f.want) f.want = [{ menu: null, n: f.got ? 0 : 1 }];   // 예전 저장: 아무거나 하나
  const done = (paid) => { if (API.hook) API.hook(s, 'custDone', { f, paid }); if (paid && f.got > 0 && !f.sub) { const sc = (f.scS || 20 * f.got) / f.got, st = Math.max(0.5, Math.min(5, Math.round((sc / 20 + (rngOf(s) - 0.5) * 0.5) * 2) / 2)), td = today(s); td.stS = (td.stS || 0) + st; td.stN = (td.stN || 0) + 1; f.stars = st;
    if (rngOf(s) < sc / 100 * CFG.LIKE_P) likeAdd(s, 1, f.id); if (f.reg) regHeart(s, f); } else if (!f.got) { likeAdd(s, -1, f.id); lackAdd(s, f.want); today(s).sad = (today(s).sad || 0) + 1; } s.line.shift(); ev(s, { t: 'cleave', cid: f.id, paid, sad: !paid }); if (s.line[0]) s.line[0].walk = Math.max(s.line[0].walk, CFG.CUST_PAY); };
  if (f.bonusT > 0) { f.bonusT -= dt; if (f.bonusT <= 0) { ev(s, { t: 'bonusGone', cid: f.id }); done(true); } return; }   // 선물을 들고 기다려요
  const fin = () => { if (f.special && !f.sub && wantLeft(f) <= 0) { f.bonusT = CFG.SPECIAL_TTL; ev(s, { t: 'bonus', cid: f.id }); } else done(true); };
  if (f.pay > 0) { f.pay -= dt; if (f.pay <= 0 && wantLeft(f) <= 0) fin(); return; }
  if (wantLeft(f) <= 0) { fin(); return; }
  // 원하는 종류를 진열대에서 하나씩 집어요
  let k = s.shelf.findIndex(it => f.want.some(w => w.n > 0 && (w.menu === null || w.menu === it.menu)));
  // 반쯤 기다리면 팥붕으로 바꿔요 (팁 없이). 팥도 없으면 끝까지 기다리다 나가요
  const fullish = s.shelf.length + (s.toShelf || []).length >= s.shelfCap * 0.8;   // 수정19: 진열대가 거의 차면 빨리 바꿔요
  if (k < 0 && !f.swapped && f.pat <= (f.pat0 || CFG.PATIENCE) * (fullish ? 0.8 : 0.5) && s.unlocked.includes('pat') && f.want.some(w => w.n > 0 && w.menu !== 'pat')) {
    lackAdd(s, f.want); f.swapped = true; f.sub = true; f.want = [{ menu: 'pat', n: wantLeft(f) }]; ev(s, { t: 'cswap', cid: f.id });
    k = s.shelf.findIndex(it => it.menu === 'pat');
  }
  if (k < 0 && f.swapped && !f.anyOk && fullish && s.shelf.length) { f.anyOk = true; f.want = [{ menu: null, n: wantLeft(f) }]; k = 0; }   // 수정19
  if (k >= 0) {
    const it = s.shelf.splice(k, 1)[0];
    let w = f.want.find(x => x.n > 0 && (x.menu === null || x.menu === it.menu));
    if (!w) { w = f.want.filter(x => x.n > 0).sort((a, b) => b.n - a.n)[0]; f.sub = true; }
    w.n--; f.got = (f.got || 0) + 1; f.wrong = 0;
    f.pay = f.got > 1 ? CFG.EVEN.BOX_MORE : CFG.BOX_PAY; f.scS = (f.scS || 0) + scOf(it); sell(s, it, f.id);
    if (!f.sub) { const t = today(s); t.happyMenu = t.happyMenu || {}; t.happyMenu[it.menu] = (t.happyMenu[it.menu] || 0) + 1; t.happyN = (t.happyN || 0) + 1; }
    if (!f.sub && CFG.TIP) { const tp = CFG.TIP * (API.tipMult ? API.tipMult(s) : 1); s.coins += tp; s.stats.earned += tp; today(s).earned += tp; ev(s, { t: 'tip', cid: f.id, n: tp }); }
    return;
  }
  if (s.line.length > 1 && (f.aside || 0) < CFG.EVEN.ASIDE) { const g = s.line[1];
    if (g.walk <= 0 && !(g.bonusT > 0) && g.want && s.shelf.some(it => g.want.some(w => w.n > 0 && (w.menu === null || w.menu === it.menu)))) { s.line[0] = g; s.line[1] = f; f.aside = (f.aside || 0) + 1; return; } }   // 수정19: 비켜서 기다려요
  f.pat -= dt; if (s.shelf.length >= s.shelfCap && f.pat < (f.pat0 || CFG.PATIENCE) * 0.6 && !f.grp) f.pat = 0;
  if (f.pat <= 0) { if (!f.got) today(s).miss++; done(f.got > 0); }   // 기다리다 지쳤어요: 받은 만큼만 들고 가요
}
function claimBonus(s) {
  const f = s.line[0]; if (!f || !(f.bonusT > 0)) return { ok: false };
  f.bonusT = 0; s.coins += CFG.SPECIAL_BONUS; today(s).earned += CFG.SPECIAL_BONUS; likeAdd(s, 1, f.id);
  s.line.shift(); ev(s, { t: 'cleave', cid: f.id, paid: true }); if (s.line[0]) s.line[0].walk = Math.max(s.line[0].walk, CFG.CUST_PAY);
  ev(s, { t: 'coin', n: CFG.SPECIAL_BONUS, why: 'bonus' }); return { ok: true, n: CFG.SPECIAL_BONUS };
}
function today(s) { if (!s.today || s.today.day !== s.day) { s.today = newToday(s.day); s.today.c0 = s.coins; } if (s.today.c0 == null) s.today.c0 = s.coins; for (const k of ['cust', 'miss', 'donated', 'cleared']) if (!s.today[k]) s.today[k] = 0; return s.today; }
// ---------- ads (Kairosoft 게임처럼 돈을 내고 손님을 더 불러요) ----------
// ---------- 정 · 능력치 자라기 · 단골 손님 ----------
const GROW_G = [0, 58, 95, 135, 165, 180]; function growCap(a) { return GROW_G[Math.max(1, Math.min(5, a.grade || 1))]; }
const STAT_GROW = 15, BOND_MAX = 100, SKILL_MAX = [0, 2, 2, 3, 3, 4];   // [임의] 처음 값 +15까지, 등급별 특기 최대 개수 (견습은 정이 차면 하나 더)
function baseOf(a) { if (!a.base0) { const d = charDef(a.sp, a.idx); a.base0 = { hp: d.hp, agi: d.agi, spec: d.spec }; } return a.base0; }
function bondAdd(s, a, n) {
  a.bond = Math.min(BOND_MAX, (a.bond || 0) + n);
  if (a.grade <= 2 && a.bond >= BOND_MAX && !a.bondSkill && a.skills.length < SKILL_MAX[a.grade]) {
    const pool = SKILLS[a.sp].filter(k => !a.skills.includes(k.id)); if (pool.length) { const k = pool[Math.floor(rngOf(s) * pool.length)]; a.skills.push(k.id); a.bondSkill = k.id; ev(s, { t: 'bondSkill', id: a.id, name: k.name }); }
  }
}
function growNight(s) {          // 밤새 자라요: 순발력=공장 일, 손재주=연습대, 체력=잠이나 쓰다듬기 (하루 하나씩)
  const L = [];
  for (const a of s.roster) {
    const b = baseOf(a), made = a.items - (a._itemsY == null ? a.items : a._itemsY); a._itemsY = a.items;
    const up = (k, why) => { if (a[k] < b[k] + STAT_GROW) { a[k]++; L.push({ id: a.id, name: a.name, k, v: a[k], ten: (a[k] - b[k]) % 10 === 0 }); } };
    if (made > 0) bondAdd(s, a, 4);
  }
  s.grown = { day: s.day + 1, list: L }; return L;
}
const REGS = [{ id: 'peng', name: '펭펭', kind: '펭귄', ic: '🐧', favs: ['pat'], lk: 0, line: '팥붕 없으면 겨울 못 나요!' },
              { id: 'otter', name: '달래', kind: '수달', ic: '🦦', favs: ['chou', 'pat'], lk: 1, line: '슈붕 한 입에 기분 몽글 ♥' },
              { id: 'fox', name: '설이', kind: '북극여우', ic: '🦊', favs: ['goguma', 'pumpkin', 'pat'], lk: 3, line: '고구마붕 냄새 따라 왔어요' }];
function ensureRegs(s) { if (!s.regs) s.regs = REGS.map(r => ({ id: r.id, hearts: 0, visits: 0, day: 0 })); return s.regs; }
function regDef(id) { return REGS.find(r => r.id === id); }
function regFav(s, id) { const d = regDef(id); return d.favs.find(m => s.unlocked.includes(m)) || 'pat'; }
function regHeart(s, c) {
  const r = ensureRegs(s).find(x => x.id === c.reg); if (!r) return; r.hearts = Math.min(10, r.hearts + 1); const d = regDef(r.id);
  ev(s, { t: 'regHeart', cid: c.id, name: d.name, n: r.hearts });
  if ([3, 6, 10].includes(r.hearts)) { ensureSys(s); s.reviews.unshift({ day: s.day, stars: 5, text: d.ic + ' ' + d.name + ': ' + d.line, reg: r.id }); s.reviews = s.reviews.slice(0, 40); }
}
const PET_REC = 12;   // [임의] 쓰다듬으면 피곤함 -12 (하루 한 번)
function pet(s, id) {
  const a = animal(s, id); if (!a) return { ok: false, why: '없는 동물이에요.' };
  if (!isEve(s)) return { ok: false, why: '쓰다듬기는 저녁에 꼬리하우스에서 해요.' };
  if (a.petDay === s.day) return { ok: false, why: '오늘은 이미 쓰다듬었어요.' };
  a.petDay = s.day; questTick(s, 'pet', { id }); const r = Math.round(Math.min(a.fatigue, PET_REC)); a.fatigue -= r; a.fun = Math.min(100, a.fun + 5); bondAdd(s, a, 8);
  return { ok: true, r };
}
function adLeft(s, kind) { s.ad = s.ad || {}; if (s.ad.aday !== s.day) { s.ad.aday = s.day; s.ad.vn = 0; s.ad.rn = 0; } return kind === 'video' ? CFG.AD.video.perDay - s.ad.vn : CFG.AD_RUSH_PER_DAY - s.ad.rn; }
function adReward(s, arg) {
  if (arg === 'video') {
    if (isEve(s)) return { ok: false, why: '가게 문을 닫았어요. 영상 홍보는 내일 아침에 해요.' };
    if (adLeft(s, 'video') <= 0) return { ok: false, why: '오늘 영상 홍보는 다 했어요.' };
    s.ad.vn++; s.ad.video = Math.max(s.ad.video || 0, s.clk || 0) + CFG.AD.video.len; ev(s, { t: 'ad', kind: 'video' });
    return { ok: true, msg: '영상 홍보 시작! 2시간 동안 손님 ×' + CFG.AD.video.mult };
  }
  const k = String(arg).split(':')[1];
  if (k !== 'flour' && (!MENU[k] || !s.unlocked.includes(k))) return { ok: false, why: '없는 재료예요.' };
  if (adLeft(s, 'rush') <= 0) return { ok: false, why: '오늘 광고 급구는 다 썼어요.' };
  s.ad.rn++; if (k === 'flour') s.flour += CFG.FLOUR_BAG; else s.fill[k] += CFG.FILL_BAG;
  return { ok: true, msg: (k === 'flour' ? '밀가루' : MENU[k].fill) + ' 한 포대가 바로 왔어요!' };
}
function buyAd(s, kind) {
  const d = CFG.AD[kind]; if (!d) return { ok: false, why: '없는 광고예요.' };
  if (kind === 'flyer' && isEve(s)) return { ok: false, why: '가게 문을 닫았어요. 전단지는 내일 아침에 돌려요.' };
  if (kind === 'flyer' && s.ad.flyerDay === s.day) return { ok: false, why: '오늘은 이미 전단지를 돌렸어요.' };
  if (kind === 'paper' && s.ad.paper && s.day < s.ad.paper + CFG.AD.paper.days) return { ok: false, why: '신문 광고가 이미 실리고 있어요.' };
  if (s.coins < d.cost) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= d.cost; spendLog(s, 'ad', d.cost);
  if (kind === 'flyer') s.ad.flyerDay = s.day; else s.ad.paper = s.day + 1;
  ev(s, { t: 'ad', kind }); return { ok: true };
}
function flyerLeft(s) { return s.ad && s.ad.flyerDay === s.day ? Math.max(1, CFG.WORK_LEN - (s.clk || 0)) : 0; }
function paperOn(s) { return !!(s.ad && s.ad.paper && s.day >= s.ad.paper && s.day < s.ad.paper + CFG.AD.paper.days); }
// ---------- leftovers on the shelf after 6 PM: give them away or sell them cheap ----------
function donate(s) {
  const n = s.shelf.length; if (!n) return { ok: false, why: '남은 봉지가 없어요.' };
  s.shelf = []; today(s).donated += n;
  const prev = s.rep && s.rep.day === s.day + 1 ? s.rep.n : 0;
  s.rep = { day: s.day + 1, n: prev + n };
  ev(s, { t: 'donate', n }); return { ok: true, n, pct: Math.round(Math.min(CFG.DONATE_MAX, CFG.DONATE_PER * s.rep.n) * 100) };
}
function clearPrice(s) { return s.shelf.reduce((t, it) => t + Math.max(1, Math.round(sellPrice(s, it) * CFG.CLEAR)), 0); }
function clearance(s) {
  const n = s.shelf.length; if (!n) return { ok: false, why: '남은 봉지가 없어요.' };
  const c = clearPrice(s); s.shelf = [];
  const td = today(s); s.coins += c; s.stats.sold += n; s.stats.earned += c; td.sold += n; td.earned += c; td.cleared += n; td.clrC = (td.clrC || 0) + c;
  ev(s, { t: 'clear', n, c }); return { ok: true, n, c };
}
function upgradeShelf(s) {
  syncShelf(s); if (s.shelfBase >= CFG.SHELF[1]) return { ok: false, why: '이미 제일 큰 진열대예요.' };
  if (s.coins < CFG.SHELF_UP) return { ok: false, why: '코인이 모자라요.' };
  s.coins -= CFG.SHELF_UP; spendLog(s, 'shop', CFG.SHELF_UP); s.shelfBase = CFG.SHELF[1]; syncShelf(s); return { ok: true };
}
function endWork(s) { if (isEve(s)) return false; s.t = CFG.WORK_LEN; return true; }   // 오늘 일 끝내기: 바로 오후 6시
function sell(s, item, cid) {
  const p = sellPrice(s, item);
  s.coins += p; s.stats.sold++; s.stats.earned += p;
  today(s);
  s.today.sold++; s.today.earned += p; s.today.rvM = s.today.rvM || {}; s.today.rvM[item.menu] = (s.today.rvM[item.menu] || 0) + p; s.stats.byMenu[item.menu] = (s.stats.byMenu[item.menu] || 0) + 1;
  { const t = s.today, sc = scOf(item); t.scS = t.scS || {}; t.scN = t.scN || {}; t.scS[item.menu] = (t.scS[item.menu] || 0) + sc; t.scN[item.menu] = (t.scN[item.menu] || 0) + 1;   // 수정19: 그날 맛 점수
    t.ssS = t.ssS || {}; t.ssN = (t.ssN || 0) + 1; for (const k of SPECIES) t.ssS[k] = (t.ssS[k] || 0) + ((item.ss || {})[k] || 0); }
  questTick(s, 'sell', { menu: item.menu }); if (API.hook) API.hook(s, 'sell', { menu: item.menu, q: item.q, cid });
  const bonus = 0;
  s.coins += bonus; s.today.earned += bonus;
  ev(s, { t: 'sold', cid, n: p + bonus, q: item.q, sc: Math.round(scOf(item)), menu: item.menu, item });
}
function isEve(s) { return s.t >= CFG.WORK_LEN; }
function restingByKind(s, sp) {
  if (isEve(s)) return s.roster.filter(a => a.sp === sp && !a.day);   // 저녁엔 모두 숙소에서 쉬어요 (수정19: 하루 알바는 집으로)
  return s.roster.filter(a => a.sp === sp && !assignedSlot(s, a.id));
}
function clock(s) {            // 오전 9:00 ~ 오후 9:00 (낮 2분에 9시간, 저녁 2분에 3시간)
  const raw = s.t < CFG.WORK_LEN ? 540 * s.t / CFG.WORK_LEN : 540 + 180 * Math.min(1, (s.t - CFG.WORK_LEN) / CFG.EVE_LEN);
  const mins = Math.floor((9 * 60 + raw) / 10) * 10, h = Math.floor(mins / 60) % 24, m = mins % 60;
  const ap = h < 12 ? '오전' : '오후', h12 = h % 12 === 0 ? 12 : h % 12;
  return ap + ' ' + h12 + ':' + (m < 10 ? '0' : '') + m;
}
function wagesDue(s) { return s.roster.reduce((t, a) => t + (!a.own && a.wage ? a.wage : 0), 0); }
function priceBoard(s) {
  const L = [{ k: 'flour', name: '밀가루', icon: 'flour', now: flourPrice(s), base: CFG.FLOUR_PRICE }];
  for (const m of MENUS) if (s.unlocked.includes(m.id)) L.push({ k: m.id, name: m.fill, icon: m.id, now: fillPrice(s, m.id), base: Math.round(m.fillCost * CFG.FILL_BAG) });
  L.forEach(r => { r.pct = Math.round((r.now / r.base - 1) * 100); });
  return L;
}
function sellBoard(s) {
  return MENUS.filter(m => s.unlocked.includes(m.id)).map(m => {
    let k = 1; if (s.news && s.news.t === 'trend' && s.news.menu === m.id) k *= 1.3; if (s.news && s.news.t === 'promo') k *= 1.1;
    return { k: m.id, name: m.name, base: m.price, pct: Math.round((k - 1) * 100) };
  });
}
function skipToMorning(s) {
  if (!isEve(s)) return false;
  const rem = CFG.DAY_LEN - s.t; let left = rem;
  while (left > 0) { restTick(s, Math.min(1, left)); left -= 1; }
  s.t = 0; endDay(s); return true;
}
function restTick(s, dt) {
  if (isEve(s)) { eveTick(s, dt); return; }
  for (const sp of SPECIES) {
    const rest = restingByKind(s, sp); if (!rest.length) continue;
    const fv = k => { const lv = s.furniture[sp + '.' + k]; return lv >= 0 ? furn(sp, k, lv) : null; };
    const bed = fv('bed'), food = fv('food'), play = fv('play'), train = fv('train');
    rest.forEach((a, j) => {
      let rec = 0.35;
      if (bed && j < bed.cap) rec += 0.35 * bed.power;
      if (food && j < food.cap) { rec += 0.1 * food.power; }
      a.fatigue = Math.max(0, a.fatigue - rec * dt); if (a.hold && a.fatigue <= 0 && a.fun >= 90) a.hold = false;
      a.fun = Math.min(100, a.fun + (0.05 + (play && j < play.cap ? 0.18 * play.power : 0)) * dt);
      if (train && j < train.cap) { a._tx = (a._tx || 0) + 0.02 * train.power * dt; if (a._tx >= 1) { a._tx -= 1; gainExp(s, a, 1); } }
    });
  }
}
function endDay(s) {
  if (API.hook) API.hook(s, 'dayEnd', {});
  leagueDay(s); const snapSt = {}; s.roster.forEach(a => { snapSt[a.id] = { agi: a.agi, spec: a.spec, hp: a.hp, g: a.grade }; }); growNight(s);   // 수정19: 밤에 자라기 전 값
  const auto = s.shelf.length ? clearance(s) : null;     // 정하지 않은 남은 상자는 아침에 떨이로 팔려요
  // wages: always paid (coins may go below zero = 외상). If still below zero,
  // the most expensive 파견 friend leaves, but never the last one of a species.
  let wages = 0; const left = [], gone = [];
  // 하루 알바는 함께 일한 날을 하나 남기고 돌아가요
  if (!s.jobDays) s.jobDays = {};
  for (const a of s.roster.slice()) if (a.day) { const k = jobKey(a.sp, a.idx); s.jobDays[k] = (s.jobDays[k] || 0) + 1; (s.jobLv = s.jobLv || {})[k] = { lvl: a.lvl, exp: a.exp }; gone.push(a.name); dismiss(s, a.id); }
  packSlots(s);
  for (const a of s.roster) { if (!a.own && a.wage) { const nw = wageOf(a); if (nw > a.wage) a.wage = nw; } } wages = (s.today && s.today.wages) || 0;   // 수정19: 급여는 어제 저녁에 냈어요   // 수정19: 레벨이 오르면 다음 날부터 급여가 올라요
  const prev = s.day, td = s.today && s.today.day === prev ? s.today : { sold: 0, earned: 0 };
  s.day++; s.stats.days++;
  s.news = rollNews(() => rngOf(s), s.unlocked);
  pxDay(s);   // 수정41
  refreshMarket(s); makeQuests(s); makeDaily(s);
  s.log.unshift({ day: prev, wages, left, gone, sold: td.sold, earned: td.earned, cust: td.cust || 0, miss: td.miss || 0, dough: td.dough || 0, donated: td.donated || 0, cleared: td.cleared || 0 });
  s.today = newToday(s.day); s.today.c0 = s.coins;
  s.log = s.log.slice(0, 10);
  s.roster.forEach(a => { a.fMorn = Math.round(a.fatigue); });
  if (s.gUp && s.gUp.day === s.day) s.gUp.list.forEach(g => ev(s, { t: 'gradeUp', id: g.id, name: g.name, g: g.g }));
  if (API.hook) API.hook(s, 'dayStart', {});
  ev(s, { t: 'day', day: s.day, wages, left, gone, auto: auto && auto.ok ? auto : null });
}

// ---------- save ----------
function serialize(s) { const c = Object.assign({}, s); delete c._ev; return JSON.stringify(c); }
const SAVE_V = 2;
function deserialize(str) {
  const s = JSON.parse(str); if (!s || typeof s.v !== 'number' || s.v > SAVE_V || s.v < 2) return null; // 더 새 버전 저장은 건드리지 않음
  if (!Array.isArray(s.roster) || !s.slots || !s.work) return null;
  // uid continue
  for (const sp of SPECIES) { while (s.slots[sp].length < CFG.SLOT_MAX[sp]) { s.slots[sp].push(null); s.work[sp].push(blankWork()); } s.slots[sp].length = CFG.SLOT_MAX[sp]; s.work[sp].length = CFG.SLOT_MAX[sp]; s.open[sp] = Math.min(s.open[sp], CFG.SLOT_MAX[sp]); if (s.hold && s.hold[sp] && s.hold[sp].length > CFG.SLOT_MAX[sp]) s.hold[sp].length = CFG.SLOT_MAX[sp]; }   // 수정19: 4번째 자리는 없어졌어요
  if (!s.up) s.up = { cat: 0, ham: 0, capy: 0, corgi: 0, sign: 0 };
  if (s.up.auto === undefined) { s.up.auto = 0; s.autoBuy = false; }
  ensureSys(s);   // 자동 구매는 이제 강화로 사요
  s.roster.forEach(a => { a.skills = (a.skills || []).map(k => k === 'zone' ? 'spark' : k); });
  if (s.t >= CFG.DAY_LEN) s.t = CFG.WORK_LEN;
  if (s.daily && s.daily.list) s.daily.list.forEach(q => { if (q.kind === 'perfect') { q.kind = 'spark'; q.text = '반짝이 붕어빵 누르기'; q.n = 3; } });
  if (!s.att) s.att = { n: 0, last: '' };
  if (!s.today || s.today.day !== s.day) s.today = newToday(s.day);
  const D = { clk: 0, shelf: [], toShelf: [], shelfCap: CFG.SHELF[0], line: [], cid: 0, custT: 1.5, ad: { flyer: 0, paper: 0 }, rep: null };
  for (const k in D) if (s[k] === undefined) s[k] = D[k];
  if (!s.daily || s.daily.day !== s.day) makeDaily(s);
  let mx = 0; s.roster.forEach(a => { const n = parseInt(String(a.id).slice(1)); if (n > mx) mx = n; }); uid = mx + 1;
  // 수정19: 예전 저장에서 데리고 있던 친구는 모두 직원이에요
  if (!s.statFix3) { s.statFix3 = 1; s.roster.forEach(a => { const had = !!a.base0, b = baseOf(a), off = 7 * ((a.grade || 1) - 1); ['hp', 'agi', 'spec'].forEach(k => { if (had) b[k] += off; a[k] += off; }); }); }   // 수정19: 등급 간격 6 → 13
  if (!s.statFix2) { s.statFix2 = 1; s.roster.forEach(a => { const b = baseOf(a), G = [0, 5, 6, 7, 8, 9][Math.max(1, Math.min(5, a.grade || 1))], tg = Math.round(G * Math.sqrt(((a.lvl || 1) - 1) / 29)); ['hp', 'agi', 'spec'].forEach(k => { a[k] = Math.max(b[k] + tg, Math.min(a[k], b[k] + G)); }); }); }   // 수정19: 새 자라는 폭으로 맞춰요
  if (!s.statFix4) { s.statFix4 = 1; const OG = [0, 10, 12, 13, 14, 16]; s.roster.forEach(a => { const g = Math.max(1, Math.min(5, a.grade || 1)), b = baseOf(a), oc = 5 + 13 * g, nc = 15 + 45 * g; ['hp', 'agi', 'spec'].forEach(k => { const gr = Math.max(0, a[k] - b[k]), nb = Math.max(nc - 12, Math.min(nc + 12, Math.round(nc + (b[k] - oc) * 3))); b[k] = nb; a[k] = nb + Math.round(gr * GROW_G[g] / OG[g]); }); }); }   // 수정19: 능력치 약 3배 크기로
  if (!s.statFix5) { s.statFix5 = 1; s.roster.forEach(a => { const g = Math.max(1, Math.min(5, a.grade || 1)), b = baseOf(a), oc = 15 + 45 * g, nc = 10 + 20 * g, tg = Math.round(GROW_G[g] * Math.sqrt(((a.lvl || 1) - 1) / 29)); ['hp', 'agi', 'spec'].forEach(k => { const nb = Math.max(nc - 10, Math.min(nc + 10, Math.round(nc + (b[k] - oc) * 10 / 12))); b[k] = nb; a[k] = nb + tg; }); }); }   // 수정19: 처음 낮게, 레벨업으로 크게
  if (!s.agiFix) { s.agiFix = 1; if (0) s.roster.forEach(a => { if (a.grade !== 1) return; const b = baseOf(a), g = Math.min(STAT_GROW, Math.floor(a.lvl / 2)), nb = Math.max(16, Math.min(20, a.agi - g)); b.agi = nb; a.agi = nb + g; }); }
  if (!s.tasteV) { s.tasteV = 1; s.roster.forEach(a => { if (!a.own && !a.day) a.wage = wageOf(a); }); }   // 맛 점수판 급여로
  if (!s.jobDays) { s.jobDays = {}; s.roster.forEach(a => { if (!a.own && a.day === undefined) a.day = false; }); if (!s.market.length || s.market[0].day === undefined) refreshMarket(s); }
  return s;
}

function josa(w, t) { w = String(w); const c = w.charCodeAt(w.length - 1); const has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; const m = { '을': ['을', '를'], '이': ['이', '가'], '과': ['과', '와'], '은': ['은', '는'] }[t]; return w + (has ? m[0] : m[1]); }
const API = { applyExp, payEve, spendLog, growCap, GROW_G, cycleParts, packSlots, freeSlot, freeHire, starsOf, shopStars, handK, rngOf, questTick, markReview: s => questTick(s, 'review', {}), REGS, ensureRegs, regDef, regFav, baseOf, STAT_GROW, BOND_MAX, SKILL_MAX, pet, adLeft, adReward, LEAGUES, ranking, myRank, dayReviews, ensureSys, likeRate, josa, blankHold, CFG, UP_NAME, UP_DESC, upMult, upCost, upgrade, makeDaily, dailyLeft, claimDailyBonus, canAttend, attend, SPECIES, SP_NAME, STAGE_NAME, SPEC_NAME, NEXT, MENUS, MENU, LOOKS, NAMES, SKILLS, GRADE_NAME, FKINDS, FKIND_NAME, FBASE, FTIER_NAME, FGEAR,
  dayPayOf, viaAlba, wageOf, charDef, tasteOf, tasteMult, scOf, furn, newGame, step, tutOn, tutMarket, sell, hire, dismiss, jobDays, jobNeed, canStay, stayFee, makeStaff, directFee, directStaff, makeStaffMkt, assign, unassign, openSlot, buyFlour, buyFill, buyFurn, unlockMenu, setMenu, careAll,
  claimQuest, targetMenu, currentOrder, ordersDone, animal, assignedSlot, speedMult, speedTier, itemTime, boosted, sweaty, tapOn, cheer, pickSpark, rushPrice, rushBuy, shortage, buyAuto, eveCap, eveUsers, setEve, eveSpot, claimBonus, qualityChance, expNeed, flourPrice, fillPrice, sellPrice,
  pxInit, pxDay, pxChange, pxMul, pxPrice, owlCost, owlAsk, PX_KEYS, restingByKind, demoFull, wantLeft, isEve, custRate, custParts, buyAd, flyerLeft, paperOn, donate, clearance, clearPrice, upgradeShelf, endWork, arrived, clock, wagesDue, priceBoard, sellBoard, skipToMorning, sendRest, serialize, deserialize, endDay, refreshMarket, newOrders };
API.eveQ = eveQ; API.syncShelf = syncShelf; API.starK = starK; API.fatSlow = fatSlow; API.priceK = priceK; API.wageOf = wageOf; API.cycleTime = cycleTime;
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ABF = API;
})(typeof window !== 'undefined' ? window : globalThis);
