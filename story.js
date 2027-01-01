// 수정17: 이야기 퀘스트 (메인 이야기, 단골 이야기, 가게 주인 부탁, 동물 이야기, 깜짝 단체 손님, 비밀 레시피,
// 라이벌, 계절 메뉴, 손님 사연, 도감, 업적). 수정18: 한 번에 하나씩, 날짜별로 열리고, 새 메뉴는 리그 승급 레시피 퀘스트로 열려요.
// sim.js 다음에 읽어요. 게임 규칙만 다루고 그림은 game.js / ui.js가 그려요.
(function (root) {
'use strict';
const A = (typeof module !== 'undefined' && module.exports) ? require('./sim.js') : root.ABF;
const CFG = A.CFG;
const rnd = s => A.rngOf ? A.rngOf(s) : Math.random();
const hourOf = s => 9 + 9 * Math.min(s.t, CFG.WORK_LEN) / CFG.WORK_LEN;
const tAt = h => (h - 9) / 9 * CFG.WORK_LEN;
const hm = h => (h < 12 ? '오전 ' : '오후 ') + (h % 12 === 0 ? 12 : h % 12) + '시';

// ---------- 말하는 사람 ----------
// art: 그림 키 (game.js가 이 이름으로 읽어요), face: 대화창 그림 주소
const WHO = {
  boru:    { name: '보리', kind: '내 고양이', art: 'st_boru', face: 'assets/story/boru.png?v=b2' },
  hani:    { name: '하늬', kind: '사슴 · 알바숲', art: 'v_hani', face: 'assets/npcvid/hani/still.webp?v=s19b' },
  aru:     { name: '아루', kind: '여우 · 오늘의 숲', art: 'v_aru', face: 'assets/npcvid/aru/still.webp?v=s19b' },
  danmok:  { name: '단목', kind: '비버 · 눈송이마켓', art: 'v_danmok', face: 'assets/npcvid/danmok/still.webp?v=s19b' },
  nuri:    { name: '누리', kind: '흰올빼미 · 신문', art: 'v_nuri', face: 'assets/npcvid/nuri/still.webp?v=s19b' },
  peng:    { name: '펭펭', kind: '펭귄 · 단골', art: 'reg_peng', face: 'assets/reg/reg_peng.png' },
  otter:   { name: '달래', kind: '수달 · 단골', art: 'reg_otter', face: 'assets/reg/reg_otter.png' },
  fox:     { name: '설이', kind: '북극여우 · 단골', art: 'reg_fox', face: 'assets/reg/reg_fox.png' },
  captain: { name: '고래 선장', kind: '크루즈 선장', art: 'st_captain', face: 'assets/story/captain.png' },
  seal:    { name: '물개 선생님', kind: '아기 물개 유치원', art: 'st_seal', face: 'assets/story/seal.png' },
  bunny:   { name: '토끼 응원단장', kind: '눈썰매 응원단', art: 'st_bunny', face: 'assets/story/bunny.png' },
  deer:    { name: '순록 배달부', kind: '산타 순록', art: 'st_deer', face: 'assets/story/deer.png' },
  tourist: { name: '관광객 라쿤', kind: '여행 온 손님', art: 'st_tourist', face: 'assets/story/tourist.png' },
  pd:      { name: '곰 피디', kind: '방송국', art: 'st_pd', face: 'assets/story/pd.png' },
  otfam:   { name: '수달 가족', kind: '달래네 가족', art: 'st_otfam', face: 'assets/story/otfam.png' },
};
// 라이벌 가게 주인 (리그마다 한 명)
const RIVALS = [
  { id: 'r0', name: '깐깐 너구리', shop: '너구리 호떡', art: 'st_r0', face: 'assets/story/r0.png', line: '호떡이 붕어빵보다 맛있다는 거, 이번 주에 보여 줄게!' },
  { id: 'r1', name: '부지런 다람쥐', shop: '다람쥐 군밤', art: 'st_r1', face: 'assets/story/r1.png', line: '군밤은 아침부터 줄 서요. 이번 주는 내가 이길걸?' },
  { id: 'r2', name: '새침 고양이', shop: '냥냥 어묵', art: 'st_r2', face: 'assets/story/r2.png', line: '어묵 국물 앞에선 다들 녹아. 한 주만 겨뤄 봐.' },
  { id: 'r3', name: '느긋 곰', shop: '곰곰 찐빵', art: 'st_r3', face: 'assets/story/r3.png', line: '찐빵은 천천히 쪄도 잘 팔려. 우리 같이 열심히 해 봐.' },
  { id: 'r4', name: '반짝 까치', shop: '까치 붕어빵', art: 'st_r4', face: 'assets/story/r4.png', line: '나도 붕어빵 가게야. 누가 진짜 명물인지 가려 보자!' },
  { id: 'r5', name: '씩씩 늑대', shop: '늑대 핫바', art: 'st_r5', face: 'assets/story/r5.png', line: '전국 방송 탄 핫바 맛, 한번 이겨 봐!' },
  { id: 'r6', name: '우아 백조', shop: '백조 와플', art: 'st_r6', face: 'assets/story/r6.png', line: '세계 손님들은 와플을 더 좋아한대. 정말일까?' },
];

// ---------- 보상 이름 (보이는 것) ----------
const DECO = {
  tent:      { name: '노점 천막 색', ic: '⛺', where: 'shop' },
  roof2:     { name: '포장마차 지붕', ic: '🏮', where: 'shop' },
  banner:    { name: '시장 명물 현수막', ic: '🎌', where: 'shop' },
  photowall: { name: '단골 사진 벽', ic: '🖼️', where: 'shop' },
  umbrella:  { name: '우산 꽂이', ic: '☂️', where: 'shop' },
  flag:      { name: '응원 깃발', ic: '🚩', where: 'shop' },
  letter:    { name: '아기 물개 그림 편지', ic: '💌', where: 'shop' },
  xmas:      { name: '크리스마스 간판', ic: '🎄', where: 'shop' },
  tvframe:   { name: '방송 출연 액자', ic: '📺', where: 'shop' },
  newsphoto: { name: '신문 1면 사진', ic: '📰', where: 'shop' },
  shell:     { name: '달래의 조개 장식', ic: '🐚', where: 'shop' },
  icedeco:   { name: '얼음 조각 장식', ic: '🧊', where: 'lodge' },
  doll:      { name: '펭펭 인형', ic: '🐧', where: 'lodge' },
  painting:  { name: '설이의 벽 그림', ic: '🎨', where: 'lodge' },
  frame:     { name: '꼬리하우스 액자', ic: '🖼️', where: 'lodge' },
  apron:     { name: '보리 전용 앞치마', ic: '🎽', where: 'lodge' },
  dexpage:   { name: '도감 완성 트로피', ic: '🏆', where: 'lodge' },
};
const TENTS = { red: ['빨강', 0xffffff], mint: ['민트', 0xbff0dc], pink: ['분홍', 0xffd0e0], navy: ['남색', 0xb8c4ff] };

// ---------- 장면 (장 마무리) ----------
const SCENES = {
  sign:    { title: '첫 간판', lines: ['보리: 우리 가게 이름이 처음으로 걸렸어!', '보리: 손님 열 명이 웃으면서 갔어. 내일도 와 주겠지?'] },
  stall1:  { title: '첫 승급', lines: ['하늬: 축하해요! 이제 골목 포장마차 맛집이에요.', '하늬: 이웃 가게들이 벌써 소문 듣고 구경 왔어요.'] },
  pojang:  { title: '포장마차로 이사', lines: ['보리: 지붕 있는 포장마차라니, 눈 와도 걱정 없다!', '단목: 시장 쪽에서도 너희 얘기 해. 잘 해 봐.'] },
  news1:   { title: '시장 신문 1면', lines: ['누리: 후후, 이번 호 1면은 너희 가게야.', '누리: "시장 명물 붕어빵, 할머니 수첩의 맛" 어때?'] },
  regs:    { title: '단골들의 축하', lines: ['펭펭: 우리 셋이 같이 축하하러 왔어요!', '설이: …동네에서 제일 따뜻한 가게예요.', '달래: 오늘은 마음이 몽글몽글해.'] },
  aurora:  { title: '오로라 아래 가게', lines: ['보리: 하늘이 초록빛으로 일렁여.', '누리: 후후, 알래스카 명물다운 밤이야.'] },
  tv:      { title: '전국 방송', lines: ['곰 피디: 방송 나가고 전화가 계속 와요!', '보리: 전국에서 손님이 온대. 떨린다!'] },
  ending:  { title: '세계 명물', lines: ['고래 선장: 이 맛이면 바다 건너에서도 줄 서겠어요.', '보리: 길모퉁이 노점에서 여기까지 왔네.', '보리: 앞으로도 매일 따뜻하게 구울게!'] },
  pengnight: { title: '펭펭의 하룻밤', lines: ['펭펭: 꼬리하우스 이불 진짜 폭신해요, 펭!', '펭펭: 오늘 밤은 여기서 잘래요.'] },
  payday:  { title: '첫 월급날', lines: ['보리: 일주일 동안 고생 많았어!', '알바: 저 여기서 계속 일하고 싶어요.'] },
  graduate:{ title: '견습 졸업', lines: ['하늬: 이제 견습이 아니라 일반 알바예요!', '하늬: 특기도 하나 더 생겼어요.'] },
};

// ---------- 퀘스트 ----------
// goal.t: cnt(쌓인 수) · day(오늘 안에) · by(그 시각 전까지) · league · rank · heartsAll · furnN · menus3 · trainDays ·
// shelfWin(그 시간 동안 진열대가 안 빔) · shelfFullAt · daysTarget · record · instant · rival · workDays · grad · pair · petBurn · event
const Q = [];
const add = q => { Q.push(q); return q; };
// 메인 이야기 (리그마다 한 장)
const MAIN = [
  add({ id: 'm1a', kind: 'main', ch: 1, who: 'boru', lv: 0, title: '손님 열 명', goal: { t: 'cnt', k: 'custPaid', n: 10 },
    ask: ['어제 첫 장사, 떨렸다냥.', '손님 열 명한테 더 팔면 간판에 우리 이름을 걸자.'], done: ['열 명 다 웃으면서 갔어!', '이제 진짜 우리 가게 같다냥.'], reward: { coins: 60, scene: 'sign' } }),
  add({ id: 'm1b', kind: 'main', ch: 1, who: 'peng', lv: 0, title: '첫 단골 펭펭', goal: { t: 'cnt', k: 'reg:peng', n: 1 },
    ask: ['안녕하세요, 펭! 저 팥붕 냄새 따라왔어요.', '제가 줄 서면 팥붕 하나만 꼭 주세요, 펭!'], done: ['역시 이 맛이에요, 펭!', '천막 색 바꾸면 더 눈에 잘 띌 거예요.'], reward: { coins: 40, deco: 'tent' } }),
  add({ id: 'm1c', kind: 'main', ch: 1, who: 'hani', lv: 0, title: '길모퉁이 노점 1등', goal: { t: 'league', n: 1 },
    ask: ['이웃 가게 열 곳 중에 1등을 하면 다음 맛집으로 올라가요.', '좋아요를 모으면 순위가 올라요. 응원할게요!'], done: ['1등 축하해요! 이제 골목 포장마차 맛집이에요.'], reward: { coins: 120, scene: 'stall1' } }),
  add({ id: 'm2a', kind: 'main', ch: 2, who: 'hani', lv: 1, title: '꼴찌 벗어나기', goal: { t: 'rank', n: 9 },
    ask: ['새 맛집 단계에선 다시 꼴찌부터 시작이에요.', '한 칸만 올라가 봐요. 순위표를 열어 둘게요.'], done: ['벌써 한 칸 올라갔네요! 가게 페이지에서 순위를 볼 수 있어요.'], reward: { coins: 80, likes: 3 } }),
  add({ id: 'm2b', kind: 'main', ch: 2, who: 'hani', lv: 1, title: '골목 축제 노점', goal: { t: 'day', k: 'sold', n: 0, cap: 0.85 },
    ask: ['골목 축제에 노점 하나가 비었대요!', '하루에 붕어빵을 많이 팔면 축제 노점을 맡을 수 있어요.'], done: ['축제 대성공이에요! 포장마차 지붕을 선물로 드려요.'], reward: { coins: 150, deco: 'roof2' } }),
  add({ id: 'm2c', kind: 'main', ch: 2, who: 'hani', lv: 1, title: '골목 포장마차 1등', goal: { t: 'league', n: 2 },
    ask: ['이번엔 골목에서 1등을 해 봐요.', '1등 하면 진짜 포장마차로 이사할 수 있어요.'], done: ['이사 축하해요!'], reward: { coins: 200, scene: 'pojang' } }),
  add({ id: 'm3a', kind: 'main', ch: 3, who: 'danmok', lv: 2, title: '할머니 수첩', goal: { t: 'instant' },
    ask: ['창고 정리하다 이거 찾았어.', '오래된 붕어빵 수첩. 너희가 가져.'], done: ['고구마붕 비율이 적혀 있더라.', '레시피에서 시험 굽기 해 봐.'], reward: { hint: { goguma: 3 }, coins: 50 } }),
  add({ id: 'm3b', kind: 'main', ch: 3, who: 'danmok', lv: 2, title: '시장 시식회', goal: { t: 'menus3', n: 5 },
    ask: ['상인회 시식회가 열려.', '맛마다 다섯 개씩 팔아 봐. 세 가지까지.'], done: ['다들 놀랐어. 현수막 걸어.'], reward: { coins: 200, deco: 'banner' } }),
  add({ id: 'm3c', kind: 'main', ch: 3, who: 'nuri', lv: 2, title: '시장 명물 1등', goal: { t: 'league', n: 3 },
    ask: ['후후, 시장 명물 맛집 1등이면 1면 기사감이야.'], done: ['후후, 기사 나간다!'], reward: { coins: 260, scene: 'news1' } }),
  add({ id: 'm4a', kind: 'main', ch: 4, who: 'otter', lv: 3, title: '단골이 단골을 데려와요', goal: { t: 'heartsAll', n: 5 },
    ask: ['우리 셋이 다 하트 다섯 개가 되면 사진 찍자.', '마음이 벌써 몽글몽글해.'], done: ['사진 벽에 걸어 줘!'], reward: { coins: 200, deco: 'photowall' } }),
  add({ id: 'm4b', kind: 'main', ch: 4, who: 'otter', lv: 3, title: '비 오는 날 장사', goal: { t: 'event', ev: 'rain', need: 'rainLikes' },
    ask: ['내일 비 온대. 손님이 적을 거야.', '그래도 좋아요를 모아 보면 어때?'], done: ['비 와도 사람들이 웃고 갔어.', '우산 꽂이 하나 놓자.'], reward: { coins: 150, deco: 'umbrella' } }),
  add({ id: 'm4c', kind: 'main', ch: 4, who: 'fox', lv: 3, title: '동네 단골집 1등', goal: { t: 'league', n: 4 },
    ask: ['…동네 단골집 1등 하면, 다 같이 축하하러 올게요.'], done: ['…축하해요. 진짜로요.'], reward: { coins: 300, scene: 'regs' } }),
  add({ id: 'm5a', kind: 'main', ch: 5, who: 'nuri', lv: 4, title: '오로라 축제 사흘', goal: { t: 'daysTarget', days: 3, cap: 0.7 },
    ask: ['후후, 오로라 축제가 열려.', '사흘 동안 매일 목표만큼 팔면 한정 메뉴를 열어 줄게.'], done: ['오로라 붕어빵, 이제 너희 메뉴야.'], reward: { coins: 300, lim: 'aurora' } }),
  add({ id: 'm5b', kind: 'main', ch: 5, who: 'tourist', lv: 4, title: '관광객 손님', goal: { t: 'cnt', k: 'tourist', n: 5 },
    ask: ['알래스카 여행 왔어요! 소문난 붕어빵 맛보러요.', '친구들도 데려올게요. 다섯 명 받아 줄래요?'], done: ['여행 사진에 이 가게가 제일 많아요!'], reward: { coins: 200, likes: 5 } }),
  add({ id: 'm5c', kind: 'main', ch: 5, who: 'nuri', lv: 4, title: '알래스카 명물 1등', goal: { t: 'league', n: 5 },
    ask: ['후후, 알래스카 명물 1등이면 오로라가 축하해 줄걸.'], done: ['하늘 봐!'], reward: { coins: 360, scene: 'aurora' } }),
  add({ id: 'm6a', kind: 'main', ch: 6, who: 'pd', lv: 5, title: '방송 촬영', goal: { t: 'shelfWin', from: 13, to: 15 },
    ask: ['안녕하세요, 방송국 곰 피디예요.', '오후 1시부터 3시까지 촬영해요. 그동안 진열대가 비면 안 돼요!'], done: ['그림 정말 잘 나왔어요! 액자로 드릴게요.'], reward: { coins: 300, deco: 'tvframe' } }),
  add({ id: 'm6b', kind: 'main', ch: 6, who: 'pd', lv: 5, title: '방송 보고 온 손님', goal: { t: 'day', k: 'custPaid', n: 0, cap: 0.7 },
    ask: ['방송 보고 전국에서 손님이 몰려와요!', '오늘 하루 손님을 많이 받아 주세요.'], done: ['전국 손님들이 다 웃으면서 갔대요!'], reward: { coins: 300, likes: 10 } }),
  add({ id: 'm6c', kind: 'main', ch: 6, who: 'pd', lv: 5, title: '전국 명물 1등', goal: { t: 'league', n: 6 },
    ask: ['전국 명물 1등 하면 특집 방송 나가요!'], done: ['특집 방송 확정이에요!'], reward: { coins: 420, scene: 'tv' } }),
  add({ id: 'm7a', kind: 'main', ch: 7, who: 'captain', lv: 6, title: '첫 해외 주문', goal: { t: 'record' },
    ask: ['허허, 크루즈 손님들이 줄을 섰어요.', '오늘 하루 최고 기록을 세워 보시오!'], done: ['허허, 바다 건너까지 소문내겠소.'], reward: { coins: 600, scene: 'ending', likes: 20 } }),
];
// 단골 이야기 (하트 1, 3, 5, 7, 10)
const REGQ = [
  add({ id: 'p1', kind: 'reg', who: 'peng', h: 1, title: '팥붕 없으면 겨울 못 나요', goal: { t: 'cnt', k: 'reg:peng', n: 3 },
    ask: ['팥붕 없으면 겨울 못 나요, 펭!', '제가 올 때마다 팥붕 주세요. 세 개만요!'], done: ['배부르다, 펭! 도감에 제 이름 써 줘요.'], reward: { coins: 40 } }),
  add({ id: 'p3', kind: 'reg', who: 'peng', h: 3, title: '펭펭 동생', goal: { t: 'cnt', k: 'reg:peng', n: 2 },
    ask: ['오늘 동생이 처음 같이 와요, 펭!', '동생 몫까지 두 개 더 부탁해요.'], done: ['동생이 형아 가게 최고래요, 펭!'], reward: { coins: 60, dex: 'pengkid' } }),
  add({ id: 'p5', kind: 'reg', who: 'peng', h: 5, title: '친구 생일', goal: { t: 'day', k: 'sold:pat', n: 5 },
    ask: ['친구 생일이에요, 펭!', '오늘 문 닫기 전까지 팥붕 다섯 개 팔아 주면 다 사 갈게요.'], done: ['친구가 엄청 좋아했어요. 이제 친구도 단골이에요, 펭!'], reward: { coins: 80, dex: 'pengfriend' } }),
  add({ id: 'p7', kind: 'reg', who: 'peng', h: 7, title: '얼음낚시 응원 간식', goal: { t: 'by', k: 'sold', n: 0, cap: 0.3, h: 12 },
    ask: ['얼음낚시 대회 응원 간식이 필요해요, 펭!', '낮 12시 전까지 붕어빵을 넉넉히 팔아 주세요.'], done: ['우리 팀이 이겼어요! 얼음 조각 선물이에요, 펭!'], reward: { deco: 'icedeco' } }),
  add({ id: 'p10', kind: 'reg', who: 'peng', h: 10, title: '펭펭의 하룻밤', goal: { t: 'instant' },
    ask: ['저… 꼬리하우스에서 하룻밤 자 봐도 돼요, 펭?'], done: ['인형 두고 갈게요. 저 보고 싶을 때 봐요, 펭!'], reward: { deco: 'doll', scene: 'pengnight' } }),
  add({ id: 'o1', kind: 'reg', who: 'otter', h: 1, title: '몽글몽글 한 입', goal: { t: 'cnt', k: 'reg:otter', n: 2 },
    ask: ['슈붕 한 입이면 기분이 몽글해져.', '내가 오면 두 개만 줘. 아직 슈붕 없으면 팥붕도 좋아.'], done: ['몽글몽글… 고마워.'], reward: { coins: 40 } }),
  add({ id: 'o3', kind: 'reg', who: 'otter', h: 3, title: '강가에서 주운 조개', goal: { t: 'instant' },
    ask: ['강가에서 예쁜 조개를 주웠어.', '진열대에 놓아 줄래?'], done: ['반짝반짝하다. 잘 어울려.'], reward: { deco: 'shell' } }),
  add({ id: 'o5', kind: 'reg', who: 'otter', h: 5, title: '시험 날 아침', goal: { t: 'by', k: 'reg:otter', n: 1, h: 11 },
    ask: ['내일 시험이라 떨려.', '오전 11시 전에 들를게. 내 몫 하나만 챙겨 줘.'], done: ['시험 잘 봤어! 리뷰에 이름 걸고 쓸게.'], reward: { review: '달래: 붕어빵 덕에 시험 다 맞았어요 ♥' } }),
  add({ id: 'o7', kind: 'reg', who: 'otfam', h: 7, title: '수달 가족 소풍', goal: { t: 'event', ev: 'otfam' },
    ask: ['우리 가족 내일 오후 2시에 소풍 가요.', '가는 길에 붕어빵 여섯 개 사 갈게요!'], done: ['아이들이 붕어빵 꼬리부터 먹었어요. 고마워요!'], reward: { coins: 120 } }),
  add({ id: 'o10', kind: 'reg', who: 'otter', h: 10, title: '하루 알바 달래', goal: { t: 'instant' },
    ask: ['내가 하루 포장 도와줄게!', '오늘 강아지들 손이 조금 빨라질 거야.'], done: ['재밌었어. 또 불러 줘.'], reward: { buff: 'corgi', coins: 100 } }),
  add({ id: 'f1', kind: 'reg', who: 'fox', h: 1, title: '고구마 냄새', goal: { t: 'cnt', k: 'reg:fox', n: 1 },
    ask: ['…고구마붕 냄새 따라왔어요.', '없으면 팥붕도 괜찮아요. 하나만요.'], done: ['…따뜻해요.'], reward: { coins: 40 } }),
  add({ id: 'f3', kind: 'reg', who: 'fox', h: 3, title: '설이의 새 맛 제안', goal: { t: 'instant' },
    ask: ['…단호박을 넣어 보면 어때요?', '할머니가 그렇게 해 주셨어요.'], done: ['…언젠가 단호박붕도 먹어 보고 싶어요.'], reward: { coins: 60, hearts: { fox: 1 } } }),
  add({ id: 'f5', kind: 'reg', who: 'fox', h: 5, title: '할머니 병문안', goal: { t: 'cnt', k: 'reg:fox', n: 3 },
    ask: ['…할머니가 아프세요.', '따뜻한 거 세 개 가져가고 싶어요.'], done: ['…할머니가 웃으셨어요. 고맙습니다.'], reward: { coins: 90 } }),
  add({ id: 'f7', kind: 'reg', who: 'fox', h: 7, title: '눈보라 치는 날', goal: { t: 'event', ev: 'blizzard' },
    ask: ['…내일 눈보라 온대요.', '그래도 문 열면, 저는 꼭 올게요.'], done: ['…역시 열려 있었네요.'], reward: { hearts: { fox: 2 }, coins: 80 } }),
  add({ id: 'f10', kind: 'reg', who: 'fox', h: 10, title: '설이의 벽 그림', goal: { t: 'instant' },
    ask: ['…꼬리하우스 벽에 그림 그려도 돼요?'], done: ['…다 그렸어요. 우리 가게 그림이에요.'], reward: { deco: 'painting', coins: 100 } }),
];
// 가게 주인 부탁 (3일째부터 하루 한 개, 그날 끝나면 사라져요)
const REQ = [
  add({ id: 'rh1', kind: 'req', who: 'hani', title: '새 알바 데려오기', goal: { t: 'day', k: 'hire', n: 1 },
    ask: ['오늘 알바숲에 착한 친구들이 왔어요.', '한 명 데려가 봐요. 다음 직원 계약금은 깎아 줄게요.'], done: ['잘 어울려요! 다음 직원 계약금 30% 할인이에요.'], reward: { disc: 'hire', coins: 20 } }),
  add({ id: 'rh2', kind: 'req', who: 'hani', title: '칭찬받고 싶은 알바', goal: { t: 'day', k: 'pet', n: 1 },
    ask: ['견습 친구들이 칭찬받고 싶대요.', '저녁에 꼬리하우스에서 한 번 쓰다듬어 줘요.'], done: ['쓰다듬어 준 친구 손이 더 야무져졌어요.'], reward: { stat: 1, coins: 30 } }),
  add({ id: 'rh3', kind: 'req', who: 'hani', title: '알바 대회', goal: { t: 'day', k: 'sold', n: 0, cap: 0.6 },
    ask: ['이번 주 알바 대회가 열려요!', '오늘 가게 전체로 많이 팔면 우리 알바들이 1등이에요.'], done: ['1등이에요! 알바숲 후보를 새로 불러올게요.'], reward: { refresh: 1, coins: 40 } }),
  add({ id: 'ra1', kind: 'req', who: 'aru', title: '새 소파 써 보기', goal: { t: 'day', k: 'eve:play', n: 1 },
    ask: ['새 놀이 가구 들어왔어! 써 볼 애 있어?', '오늘 저녁에 한 마리만 놀이로 보내 줘.'], done: ['재밌었대! 가구 할인권 줄게.'], reward: { disc: 'furn', coins: 20 } }),
  add({ id: 'ra2', kind: 'req', who: 'aru', title: '꼬리하우스 사진', goal: { t: 'furnN', n: 3 },
    ask: ['꼬리하우스 사진 찍고 싶어!', '가구 세 개 넘게 들이면 찍어 줄게.'], done: ['찰칵! 액자로 만들어 줬어.'], reward: { deco: 'frame', coins: 40 } }),
  add({ id: 'ra3', kind: 'req', who: 'aru', title: '가구 하나 더', goal: { t: 'day', k: 'furn', n: 1 },
    ask: ['오늘 들어온 거 진짜 예뻐.', '하나만 들여 봐. 덤 줄게.'], done: ['역시 보는 눈 있다!'], reward: { coins: 60 } }),
  add({ id: 'rd1', kind: 'req', who: 'danmok', title: '팥이 넘쳐', goal: { t: 'day', k: 'sold:pat', n: 0, cap: 0.45 },
    ask: ['창고에 팥이 넘쳐.', '오늘 팥붕 많이 팔아. 한 포대 줄게.'], done: ['팥 한 포대. 가져가.'], reward: { fill: { pat: 1 } } }),
  add({ id: 'rd2', kind: 'req', who: 'danmok', title: '신선한 재료', goal: { t: 'day', k: 'buy', n: 1 },
    ask: ['오늘 신선한 거 들어왔어.', '하나만 사 가.'], done: ['내일 시세 미리 알려 줄게. 장바구니 소식 봐.'], reward: { coins: 40, likes: 1 } }),
  add({ id: 'rn1', kind: 'req', who: 'nuri', title: '기삿거리', goal: { t: 'day', k: 'gold', n: 3 },
    ask: ['후후, 기삿거리 없나?', '오늘 품질 60%가 넘는 붕어빵 세 개 팔면 기사 써 줄게.'], done: ['내일 신문에 실린다. 손님 좀 늘걸.'], reward: { news: 1, coins: 30 } }),
  add({ id: 'rn2', kind: 'req', who: 'nuri', title: '독자 투표', goal: { t: 'day', k: 'like', n: 5 },
    ask: ['후후, 독자 투표 중이야.', '오늘 좋아요 다섯 개 받으면 한 표 더 줄게.'], done: ['한 표 추가! 좋아요 +5.'], reward: { likes: 5 } }),
  add({ id: 'rn3', kind: 'req', who: 'nuri', title: '사진 기자', goal: { t: 'shelfFullAt', h: 16 },
    ask: ['후후, 오후 4시에 사진 기자가 지나가.', '그때 진열대가 꽉 차 있으면 1면 사진감이야.'], done: ['찰칵! 1면 사진이야.'], reward: { deco: 'newsphoto', coins: 50 } }),
  add({ id: 'rn4', kind: 'req', who: 'nuri', title: '맛집 제보', goal: { t: 'day', k: 'custPaid', n: 0, cap: 0.5 },
    ask: ['후후, 독자가 너희 가게를 맛집으로 제보했어.', '오늘 손님 많이 받으면 기사로 써 줄게.'], done: ['기사 나간다. 좋아요가 늘 거야.'], reward: { likes: 3, coins: 40 } }),
];
// 동물 이야기
const ANIQ = [
  add({ id: 'a_dream', kind: 'animal', who: 'boru', title: '보리의 꿈', goal: { t: 'trainDays', n: 3 },
    ask: ['나도 굽기 해 보고 싶다냥.', '저녁에 연습대에서 사흘만 연습시켜 줘!'], done: ['손이 빨라졌다냥! 앞치마도 생겼어.'], reward: { deco: 'apron', skill: 'boru' } }),
  add({ id: 'a_pay', kind: 'animal', who: 'boru', title: '첫 월급날', goal: { t: 'workDays', n: 7 },
    ask: ['알바 친구가 곧 일주일째야.', '첫 월급날엔 작은 파티 하자냥.'], done: ['파티 끝! 다들 더 친해졌어.'], reward: { bondAll: 10, scene: 'payday' } }),
  add({ id: 'a_burn', kind: 'animal', who: 'boru', title: '실수한 날', goal: { t: 'petBurn' },
    ask: ['알바 친구가 붕어빵을 하나 태웠어.', '많이 속상해해. 저녁에 꼭 쓰다듬어 줘.'], done: ['기운 차렸대! 내일은 더 빠를 거래.'], reward: { burnFix: 1 } }),
  add({ id: 'a_grad', kind: 'animal', who: 'hani', title: '견습 졸업', goal: { t: 'grad' },
    ask: ['견습 친구가 많이 컸어요.', '레벨 30이 되면 졸업이에요.'], done: ['졸업 축하해요! 이제 일반 알바예요.'], reward: { graduate: 1, scene: 'graduate' } }),
  add({ id: 'a_pair', kind: 'animal', who: 'aru', title: '단짝', goal: { t: 'pair', n: 3 },
    ask: ['같은 저녁 가구에서 사흘 쉬면 단짝이 돼.', '단짝끼리는 일도 조금 빨라!'], done: ['단짝 탄생! 둘 다 5% 빨라졌어.'], reward: { pairUp: 1 } }),
];
// 새 메뉴 레시피 (리그가 오르면 가게 주인이 가져와요. 힌트 셋을 모으면 레시피에서 시험 굽기)
const RCQ = [
  add({ id: 'rc_chou', kind: 'recipe', who: 'danmok', lv: 1, menu: 'chou', title: '슈크림 들어왔어', goal: { t: 'day', k: 'custPaid', n: 0, cap: 0.5 },
    ask: ['골목 포장마차 승급 축하해.', '눈송이마켓에 슈크림이 처음 들어왔어. 오늘 손님 많이 받으면 슈붕 비율 알려 줄게.'], done: ['약속한 비율이야. 받아 적어.', '레시피에서 시험 굽기 해 봐.'], reward: { hint: { chou: 3 } } }),
  add({ id: 'rc_pumpkin', kind: 'recipe', who: 'fox', lv: 3, menu: 'pumpkin', title: '할머니의 단호박', goal: { t: 'cnt', k: 'reg:fox', n: 2 },
    ask: ['…할머니가 단호박을 넣어 주셨어요.', '제가 두 번 더 들르면 그 비율 알려 드릴게요.'], done: ['…이게 할머니 비율이에요.', '레시피에서 시험 굽기 해 봐요.'], reward: { hint: { pumpkin: 3 } } }),
  add({ id: 'rc_cheese', kind: 'recipe', who: 'nuri', lv: 4, menu: 'cheese', title: '치즈붕 취재', goal: { t: 'day', k: 'like', n: 6 },
    ask: ['후후, 치즈붕 맛집 취재 갔다가 비법을 들었어.', '오늘 좋아요 여섯 개 받으면 알려 줄게.'], done: ['비율 받아 적어.', '레시피에서 시험 굽기 해 봐.'], reward: { hint: { cheese: 3 } } }),
  add({ id: 'rc_apple', kind: 'recipe', who: 'aru', lv: 5, menu: 'apple', title: '딸기 농장 선물', goal: { t: 'day', k: 'sold', n: 0, cap: 0.6 },
    ask: ['딸기 농장 친구가 딸기를 잔뜩 보냈어!', '오늘 붕어빵 많이 팔면 딸기붕 비율 알려 줄게.'], done: ['이 비율이면 새콤달콤할 거야.', '레시피에서 시험 굽기 해 봐.'], reward: { hint: { apple: 3 } } }),
  add({ id: 'rc_season', kind: 'recipe', who: 'captain', lv: 6, menu: null, title: '계절 한정 메뉴', goal: { t: 'instant' },
    ask: ['허허, 바다 건너 손님들은 계절 맛을 좋아한다오.', '계절마다 바뀌는 한정 메뉴, 해 보겠소?'], done: ['계절이 바뀔 때마다 새 맛이 열릴 거요.'], reward: { limAll: 1, coins: 200 } }),
];
// 리그마다 열리는 맛: 골목 포장마차 슈붕, 시장 명물 고구마붕(할머니 수첩), 동네 단골집 단호박붕, 알래스카 명물 치즈붕, 전국 명물 딸기붕, 세계 명물 계절 한정
const LV_RECIPE = { 1: 'rc_chou', 2: 'm3a', 3: 'rc_pumpkin', 4: 'rc_cheese', 5: 'rc_apple', 6: 'rc_season' };
const QMAP = Object.fromEntries(Q.map(q => [q.id, q]));

// ---------- 깜짝 단체 손님 / 날씨 ----------
const EVENTS = {
  seal:     { who: 'seal', name: '아기 물개 유치원 소풍', h: 14, menu: 'pat', n: 8, ic: '🦭', reward: { likes: 5, deco: 'letter' }, say: '꼬마들이 팥붕을 기다려요!' },
  cheer:    { who: 'bunny', name: '눈썰매 응원단', h: 11, menu: null, n: 12, ic: '🐰', reward: { deco: 'flag', coins: 80 }, say: '응원 간식 주세요!' },
  santa:    { who: 'deer', name: '산타 순록 배달부', h: 15, menu: null, n: 20, ic: '🦌', season: 'xmas', reward: { deco: 'xmas', coins: 150 }, say: '선물 배달 전에 들렀어요!' },
  otfam:    { who: 'otfam', name: '수달 가족 소풍', h: 14, menu: null, n: 6, ic: '🦦', story: true, reward: {} },
  cruise:   { who: 'captain', name: '크루즈 단체 손님', h: 12, menu: null, n: 16, ic: '🐳', story: true, reward: { coins: 200 } },
  rain:     { name: '비 오는 날', weather: true, ic: '🌧️', say: '손님은 적지만 오는 손님은 팁을 두 배로 줘요.' },
  blizzard: { name: '눈보라 치는 날', weather: true, ic: '🌨️', say: '손님이 아주 적어요. 문만 열어 둬도 단골이 와요.' },
  outage:   { name: '마을 정전', weather: true, ic: '🔌', h: 12, say: '낮 12시부터 1시간 동안 굽기가 멈춰요. 미리 쌓아 둬요!' },
  aurora:   { name: '오로라 뜨는 밤', weather: true, ic: '🌌', say: '오후 5시부터 문 닫을 때까지 좋아요가 두 배예요.' },
};
// ---------- 계절 한정 메뉴 (그 기간에만, 바탕 맛에 토핑) ----------
const LIMITED = {
  aurora: { name: '오로라붕', base: 'pat', col: 0x7ee8c8, mult: 1.25 },
  xmas:   { name: '크리스마스붕', base: 'pat', col: 0xe0403a, mult: 1.2, from: [12, 18], to: [12, 31] },
  rice:   { name: '떡붕어빵', base: 'pat', col: 0xf4f0e6, mult: 1.2, from: [1, 1], to: [1, 15] },
  choco:  { name: '초코붕', base: 'pat', col: 0x6b3f2a, mult: 1.2, from: [2, 7], to: [2, 14] },
  sakura: { name: '벚꽃붕', base: 'pat', col: 0xffb6d0, mult: 1.2, from: [4, 1], to: [4, 15] },
  bingsu: { name: '팥빙수붕', base: 'pat', col: 0xbfe6ff, mult: 1.2, from: [7, 15], to: [8, 20] },
};
// ---------- 손님 사연 30 ----------
const STORIES = ['오늘 첫 출근이에요', '시험 끝났어요!', '이사 온 첫날이에요', '생일인데 혼자예요', '고백하러 가는 길이에요', '면접 보고 왔어요',
  '할머니 댁 가는 길이에요', '야근하고 왔어요', '첫 월급 탔어요', '강아지 산책 중이에요', '눈사람 만들고 왔어요', '오늘 차였어요…',
  '시험 망쳤어요', '친구랑 화해했어요', '여행 마지막 날이에요', '아기가 처음 걸었어요', '퇴사했어요!', '합격했어요!!',
  '감기 다 나았어요', '버스 놓쳤어요', '눈 치우고 왔어요', '이 동네 처음 와 봐요', '알바 끝났어요', '오늘 운이 좋았어요',
  '그림 대회에서 상 받았어요', '엄마 심부름이에요', '스케이트 타다 넘어졌어요', '새 털옷 샀어요', '내일 졸업식이에요', '오랜만에 쉬는 날이에요'];
// ---------- 업적 ----------
const ACH = [
  { id: 'sold100', name: '첫 백 개', title: '꼬마 사장님', test: s => s.stats.sold >= 100 },
  { id: 'sold1000', name: '누적 판매 1,000개', title: '붕어빵 장인', test: s => s.stats.sold >= 1000 },
  { id: 'gold10', name: '품질 60% 붕어빵 10개', title: '반짝 눈썰미', test: s => st(s).c.gold >= 10 },
  { id: 'gold100', name: '품질 60% 붕어빵 100개', title: '황금손', test: s => st(s).c.gold >= 100 },
  { id: 'days7', name: '일주일 장사', title: '일주일 개근', test: s => s.day >= 8 },
  { id: 'days30', name: '30일 장사', title: '한 달 개근', test: s => s.day >= 31 },
  { id: 'likes100', name: '좋아요 100개', title: '동네 인기', test: s => s.likes >= 100 },
  { id: 'likes500', name: '좋아요 500개', title: '알래스카 스타', test: s => s.likes >= 500 },
  { id: 'hire5', name: '알바 다섯 명', title: '알바 대장', test: s => st(s).c.hire >= 5 },
  { id: 'regs10', name: '단골 셋 하트 10', title: '단골 부자', test: s => A.ensureRegs(s).every(r => r.hearts >= 10) },
  { id: 'menus6', name: '여섯 가지 맛', title: '여섯 맛 장인', test: s => s.unlocked.length >= 6 },
  { id: 'league7', name: '세계 명물', title: '세계 명물', test: s => s.league && s.league.lv >= 6 },
];
// ---------- 비밀 레시피 (힌트 셋 모으면 시험 굽기) ----------
const RECIPE = {
  chou:    { opts: ['슈크림 2 : 우유 1', '슈크림 1 : 팥 2', '슈크림 3 : 소금 1'], ok: 0 },
  goguma:  { opts: ['고구마 1 : 치즈 1', '고구마 2 : 꿀 1', '고구마 1 : 딸기 2'], ok: 1 },
  pumpkin: { opts: ['단호박 2 : 크림 1', '단호박 1 : 팥 1', '단호박 3 : 소금 1'], ok: 0 },
  cheese:  { opts: ['치즈 1 : 설탕 2', '치즈 1 : 꿀 1', '치즈 2 : 우유 1'], ok: 2 },
  apple:   { opts: ['딸기 2 : 연유 1', '딸기 1 : 치즈 2', '딸기 1 : 소금 1'], ok: 0 },
};

// ---------- 상태 ----------
function st(s) {
  if (!s.st) s.st = {};
  const o = s.st;
  const D = { v: 1, c: {}, act: {}, offer: [], ready: [], done: {}, req: { day: 0, ids: [] }, ev: null, evLast: 0, evNext: null, rival: null, rivalWins: 0,
    hints: {}, recTry: {}, deco: {}, tent: 'red', dex: { looks: {}, stories: {}, scenes: {}, menus: {}, pages: {}, extra: {} }, ach: {}, title: null,
    lim: null, best: 0, capEst: 18, buff: {}, train: 0, pairCnt: 0, burn: null, seen: {}, dayMade: 0, winSt: {} };
  for (const k in D) if (o[k] === undefined) o[k] = D[k];
  for (const id in o.act) if (QMAP[id] && QMAP[id].kind === 'recipe') delete o.act[id]; if (o.ready) o.ready = o.ready.filter(id => !(QMAP[id] && QMAP[id].kind === 'recipe')); if (o.offer) o.offer = o.offer.filter(id => !(QMAP[id] && QMAP[id].kind === 'recipe'));   // 수정39: 하던 레시피 이야기도 정리
  if (!o.mig17) {   // 예전 저장에 남은 옛말 고치기
    o.mig17 = 1; const fx = x => x.replace(/숙소/g, '꼬리하우스').replace(/꼬리단원/g, '알바').replace(/꼬리단/g, '우리 가게').replace(/용병/g, '알바').replace(/재료상/g, '눈송이마켓').replace(/설비 강화/g, '가게 꾸미기');
    (s.daily && s.daily.list || []).concat(s.quests || []).forEach(q => { if (q && typeof q.text === 'string') q.text = fx(q.text); });
  }
  return o;
}
const bump = (s, k, n) => { const c = st(s).c; c[k] = (c[k] || 0) + (n == null ? 1 : n); };
function capTarget(s, f) { return Math.max(5, Math.round(st(s).capEst * f)); }
function needOf(s, q) {
  const g = q.goal, a = st(s).act[q.id] || {};
  if (g.t === 'menus3') return g.n * Math.max(1, Math.min(3, s.unlocked.length));
  if (g.t === 'daysTarget') return g.days;
  if (g.cap) return a.need || capTarget(s, g.cap);
  if (['cnt', 'day', 'by', 'menus3', 'trainDays'].includes(g.t)) return g.n || 1;
  return 1;   // 됐다/안 됐다로만 재는 목표
}
function curOf(s, q) {
  const o = st(s), g = q.goal, a = o.act[q.id]; if (!a) return 0;
  const C = o.c, base = a.base || {};
  switch (g.t) {
    case 'cnt': return (C[g.k] || 0) - (base[g.k] || 0);
    case 'day': case 'by': return a.day === s.day ? (C[g.k] || 0) - (base[g.k] || 0) : 0;
    case 'league': return s.league && s.league.lv >= g.n ? 1 : 0;
    case 'rank': return A.myRank(s) <= g.n ? 1 : 0;
    case 'heartsAll': return Math.min.apply(null, A.ensureRegs(s).map(r => Math.min(g.n, r.hearts))) >= g.n ? 1 : 0;
    case 'furnN': return Object.keys(s.furniture).filter(k => s.furniture[k] >= (k.endsWith('.bed') ? 1 : 0)).length >= g.n ? 1 : 0;
    case 'menus3': { const ms = s.unlocked.slice(0, 3); return ms.reduce((t, m) => t + Math.min(g.n, (C['sold:' + m] || 0) - (base['sold:' + m] || 0)), 0); }
    case 'trainDays': return o.train - (base.train || 0);
    case 'daysTarget': return a.got || 0;
    case 'shelfWin': case 'shelfFullAt': case 'event': case 'record': case 'petBurn': return a.ok ? 1 : 0;
    case 'instant': return 1;
    case 'workDays': return s.roster.some(x => !x.own && x.hiredDay && s.day - x.hiredDay >= g.n) ? 1 : 0;
    case 'grad': return s.roster.some(x => !x.own && !x.day && x.grade === 1 && x.lvl >= 30) ? 1 : 0;
    case 'pair': return o.pairCnt >= g.n ? 1 : 0;
  }
  return 0;
}
function growth(a) { const b = A.baseOf ? A.baseOf(a) : { hp: a.hp, agi: a.agi, spec: a.spec }; return (a.hp - b.hp) + (a.agi - b.agi) + (a.spec - b.spec); }
function progress(s, id) { const q = QMAP[id]; if (!q) return [0, 1]; const n = needOf(s, q); return [Math.max(0, Math.min(n, curOf(s, q))), n]; }
function goalText(s, q) {
  const g = q.goal, n = needOf(s, q);
  const MN = m => A.MENU[m] ? A.MENU[m].name : '붕어빵';
  switch (g.t) {
    case 'cnt': case 'day': case 'by': {
      const k = g.k, day = g.t === 'day' ? '오늘 ' : g.t === 'by' ? hm(g.h) + ' 전까지 ' : '';
      if (k === 'custPaid') return day + '손님 ' + n + '명에게 팔기';
      if (k === 'sold') return day + '붕어빵 ' + n + '개 팔기';
      if (k.startsWith('sold:')) return day + MN(k.slice(5)) + ' ' + n + '개 팔기';
      if (k.startsWith('reg:')) return day + A.regDef(k.slice(4)).name + '에게 ' + n + '개 주기';
      if (k === 'hire') return day + '알바 ' + n + '명 데려오기';
      if (k === 'pet') return day + '저녁에 ' + n + '번 쓰다듬기';
      if (k === 'eve:play') return day + '저녁 놀이 가구 쓰기';
      if (k === 'furn') return day + '가구 ' + n + '개 들이기';
      if (k === 'buy') return day + '눈송이마켓에서 재료 사기';
      if (k === 'gold') return day + '품질 60% 넘는 붕어빵 ' + n + '개 팔기';
      if (k === 'like') return day + '좋아요 ' + n + '개 받기';
            if (k === 'tourist') return '관광객 손님 ' + n + '명 받기';
      return day + n + '번';
    }
    case 'league': return A.LEAGUES[g.n - 1] + ' 맛집 1등 하기';
    case 'rank': return '이웃 가게 순위 ' + g.n + '등 안으로';
    case 'heartsAll': return '단골 셋 모두 하트 ' + g.n + '개';
    case 'furnN': return '꼬리하우스 가구 ' + g.n + '개 넘게';
    case 'menus3': return '맛마다 ' + g.n + '개씩 팔기 (' + Math.min(3, s.unlocked.length) + '가지)';
    case 'trainDays': return '보리를 저녁 연습대에 ' + g.n + '번 보내기';
    case 'daysTarget': { const a = st(s).act[q.id]; return '사흘 동안 하루 ' + (a && a.tgt || capTarget(s, g.cap)) + '개씩 팔기'; }
    case 'shelfWin': return hm(g.from) + '~' + hm(g.to).replace('오후 ', '') + ' 진열대 안 비우기';
    case 'shelfFullAt': return hm(g.h) + '에 진열대 꽉 채우기';
    case 'event': return g.ev === 'rain' ? '비 오는 날 좋아요 ' + needRain(s) + '개' : g.ev === 'blizzard' ? '눈보라 날 문 열어 두기' : EVENTS[g.ev].name + ' 맞이하기';
    case 'record': return '하루 판매 최고 기록 넘기 (지금 ' + st(s).best + '개)';
    case 'instant': return '받기만 하면 돼요';
    case 'workDays': return '알바 한 명이 ' + g.n + '일 일하기';
    case 'grad': return '견습 직원 레벨 30';
    case 'pair': return '두 동물이 같은 저녁 가구에서 ' + g.n + '일';
    case 'petBurn': return '오늘 저녁 그 알바 쓰다듬기';
  }
  return '';
}
const needRain = s => Math.max(4, Math.min(10, Math.round(st(s).capEst * 0.35)));
function rewardText(s, r) {
  const L = [];
  if (r.coins) L.push('🪙 ' + r.coins); if (r.likes) L.push('♥ 좋아요 ' + r.likes);
  if (r.deco) L.push(DECO[r.deco].ic + ' ' + DECO[r.deco].name); if (r.scene) L.push('🎬 장면 「' + SCENES[r.scene].title + '」');
  if (r.hearts) for (const k in r.hearts) L.push('💗 ' + A.regDef(k).name + ' 하트 +' + r.hearts[k]);
  if (r.hint) for (const k in r.hint) L.push('📜 레시피 힌트' + (k === 'any' ? '' : ' (' + A.MENU[k].name + ')') + ' +' + r.hint[k]);
  if (r.fill) for (const k in r.fill) L.push('🫘 ' + A.MENU[k].fill + ' ' + r.fill[k] + '포대');
  if (r.lim) L.push('✨ 한정 메뉴 ' + LIMITED[r.lim].name); if (r.limAll) L.push('✨ 계절 한정 메뉴 열림'); if (r.disc) L.push('🏷️ ' + (r.disc === 'hire' ? '직원 계약금' : '가구') + ' 30% 할인');
  if (r.news) L.push('📰 내일 손님 +20%'); if (r.refresh) L.push('🔄 알바숲 새 후보'); if (r.stat) L.push('💪 알바 능력치 +1');
  if (r.skill) L.push('✨ 보리 새 특기'); if (r.bondAll) L.push('🤝 모두 정 +' + r.bondAll); if (r.graduate) L.push('🎓 일반 알바로 졸업');
  if (r.pairUp) L.push('👯 단짝 5% 빨라짐'); if (r.buff) L.push('⚡ 오늘 포장 20% 빨라짐'); if (r.review) L.push('⭐ 이름 건 리뷰');
  if (r.dex) L.push('📖 도감 새 칸'); if (r.burnFix) L.push('⚡ 그 알바 순발력 +1');
  return L;
}

// ---------- 받기, 진행, 완료 ----------
function canOffer(s) { return !(A.tutOn && A.tutOn(s)); }
const seenAt = s => { const o = st(s); if (o.vis && o.vis.day === s.day) o.vis.last = s.t; };
function offer(s, id) { const o = st(s); if (o.done[id] || o.act[id] || o.offer.includes(id) || o.ready.includes(id)) return; o.offer.push(id); seenAt(s); ev(s, { t: 'stOffer', id }); }
function accept(s, id) {
  const o = st(s), q = QMAP[id]; if (!q) return { ok: false };
  o.offer = o.offer.filter(x => x !== id); seenAt(s);
  const base = Object.assign({}, o.c, { train: o.train });
  const a = o.act[id] = { day: s.day, base };
  if (q.goal.cap) a.need = capTarget(s, q.goal.cap);
  if (q.goal.t === 'daysTarget') a.tgt = capTarget(s, q.goal.cap), a.got = 0;
  if (q.goal.t === 'record') a.best = o.best;
  if (q.goal.t === 'event') { o.evNext = { id: q.goal.ev, day: s.day + 1, q: id }; }
  if (q.goal.t === 'shelfWin' || q.goal.t === 'shelfFullAt') a.wday = hourOf(s) < (q.goal.from || q.goal.h) ? s.day : s.day + 1;
  ev(s, { t: 'stAccept', id }); check(s); return { ok: true };
}
function finish(s, id) { const o = st(s); if (!o.act[id]) return; delete o.act[id]; if (!o.ready.includes(id)) o.ready.push(id); ev(s, { t: 'stReady', id }); }
function claim(s, id) {
  const o = st(s), q = QMAP[id]; if (!q || !o.ready.includes(id)) return null;
  o.ready = o.ready.filter(x => x !== id); o.done[id] = s.day; seenAt(s); give(s, q.reward || {}, q);
  ev(s, { t: 'stClaim', id }); afterChange(s); return q.reward || {};
}
function give(s, r, q) {
  const o = st(s);
  if (r.coins) { s.coins += r.coins; s.stats.earned += r.coins; if (s.today && s.today.day === s.day) s.today.bonus = (s.today.bonus || 0) + r.coins; }
  if (r.likes) s.likes += r.likes;
  if (r.deco) o.deco[r.deco] = s.day;
  if (r.scene) o.dex.scenes[r.scene] = s.day;
  if (r.hearts) for (const k in r.hearts) { const g = A.ensureRegs(s).find(x => x.id === k); if (g) g.hearts = Math.min(10, g.hearts + r.hearts[k]); }
  if (r.hint) for (const k in r.hint) { const m = k === 'any' ? A.MENUS.map(x => x.id).find(x => !s.unlocked.includes(x) && (o.hints[x] || 0) < 3) : k; if (m) o.hints[m] = Math.min(3, (o.hints[m] || 0) + r.hint[k]); }
  if (r.fill) for (const k in r.fill) { s.fill[k] = (s.fill[k] || 0) + CFG.FILL_BAG * r.fill[k]; }
  if (r.lim) { o.dex.menus[r.lim] = s.day; o.limOwn = o.limOwn || {}; o.limOwn[r.lim] = 1; }
  if (r.limAll) { o.limAll = 1; const se = season(s); if (se) { o.lim = se; o.dex.menus[se] = s.day; } }
  if (r.disc) o.buff[r.disc] = 1;
  if (r.news) o.buff.news = s.day + 1;
  if (r.refresh && A.refreshMarket) A.refreshMarket(s);
  if (r.stat) { const a = s.roster.filter(x => !x.own).sort((x, y) => (y.petDay || 0) - (x.petDay || 0))[0]; if (a) a.spec++; }
  if (r.skill) { const b = s.roster.find(x => x.own); if (b && !b.skills.includes('spd')) b.skills.push('spd'); }
  if (r.bondAll) s.roster.forEach(a => { a.bond = Math.min(100, (a.bond || 0) + r.bondAll); });
  if (r.graduate) { const a = s.roster.find(x => !x.own && !x.day && x.grade === 1 && x.lvl >= 30); if (a) { a.grade = 2; a.base0 = { hp: a.hp, agi: a.agi, spec: a.spec }; a.lvl = 1; a.exp = 0; a.wage = A.wageOf ? A.wageOf(a) : CFG.WAGE[2]; if (a.skills.length < 2) a.skills.push(['spd', 'save', 'spark', 'fat'].find(k => !a.skills.includes(k))); } }
  if (r.pairUp) s.roster.forEach(a => { if (a.pairWith) a.pair = true; });
  if (r.buff) o.buff.corgi = s.day;
  if (r.review) { A.ensureSys(s); s.reviews.unshift({ day: s.day, stars: 5, text: '🦦 ' + r.review, reg: 'otter' }); }
  if (r.dex) o.dex.extra[r.dex] = s.day;
  if (r.burnFix && o.burn) { const a = s.roster.find(x => x.id === o.burn.id); if (a) a.agi++; o.burn = null; }
  ev(s, { t: 'stReward', r, id: q && q.id });
}

// ---------- 매 순간 확인 ----------
function check(s) {
  const o = st(s);
  for (const id of Object.keys(o.act)) { const q = QMAP[id]; if (!q) { delete o.act[id]; continue; } const [c, n] = progress(s, id); if (c >= n) finish(s, id); }
}
// 수정18: 한 번에 한 명만 찾아와요. 메인 이야기(리그 목표, 며칠 걸려요) 하나 + 그 밖의 이야기 하나까지만 진행해요.
// 아침에 문 열자마자 오지 않고, 손님 몇 명을 받은 뒤 줄이 짧을 때 와요. 안 받은 이야기는 그날 저녁에 사라져요.
const isSide = id => QMAP[id] && QMAP[id].kind !== 'main';
function sideBusy(o) { return Object.keys(o.act).some(isSide); }
function mainBusy(o) { return Object.keys(o.act).some(id => QMAP[id] && QMAP[id].kind === 'main'); }
function rivalWaiting(s) { const r = st(s).rival; return !!(r && !r.accepted && !r.result && r.vis === s.day); }
function candMain(s, o, lv) { const q = MAIN.find(x => !o.done[x.id]); return q && q.lv <= lv && !o.act[q.id] ? q.id : null; }
function candSide(s, o, lv) {
  // 리그가 오르면 그 리그의 새 메뉴 레시피가 먼저 와요
  for (let L = 1; L <= lv && false; L++) {   // 수정39: 새 맛 열기(레시피 손님) 없앰
    const id = LV_RECIPE[L], q = QMAP[id]; if (!q || q.kind !== 'recipe' || o.done[id] || o.act[id]) continue;
    if (q.menu && (s.unlocked.includes(q.menu) || (o.hints[q.menu] || 0) >= 3)) { o.done[id] = s.day; continue; }
    return id;
  }
  if (s.day < 3) return null;   // 단골·동물 이야기와 가게 주인 부탁은 3일째부터
  if (o.burn && o.burn.day === s.day && !o.act.a_burn && !o.ready.includes('a_burn')) { delete o.done.a_burn; return 'a_burn'; }
  const C = [];
  for (const q of REGQ) {
    if (o.done[q.id] || o.act[q.id] || o.ready.includes(q.id)) continue;
    const reg = q.who === 'otfam' ? 'otter' : q.who, r = A.ensureRegs(s).find(x => x.id === reg);
    const prev = REGQ.filter(x => (x.who === q.who || (q.who === 'otfam' && x.who === 'otter') || (q.who === 'otter' && x.who === 'otfam')) && x.h < q.h).pop();
    if (r && r.hearts >= q.h && (!prev || o.done[prev.id])) { C.push(q.id); break; }
  }
  const alba = s.roster.filter(a => !a.own), ani = [];
  if (s.day >= 4 && s.furniture['cat.train'] >= 0 && !o.done.a_dream) ani.push('a_dream');
  if (alba.some(a => a.hiredDay && s.day - a.hiredDay >= 5) && !o.done.a_pay) ani.push('a_pay');
  if (s.roster.some(a => !a.own && !a.day && a.grade === 1 && a.lvl >= 25) && !o.done.a_grad) ani.push('a_grad');
  if (s.day >= 6 && !o.done.a_pair) ani.push('a_pair');
  if (ani.length) C.push(ani[0]);
  if (o.req.day !== s.day) C.push('req');   // 가게 주인 부탁은 하루 한 번
  if (!C.length) return null;
  let id = C[Math.floor(rnd(s) * C.length)];
  if (id === 'req') {
    o.req = { day: s.day, ids: [] };
    const w = ['hani', 'aru', 'danmok', 'nuri'][Math.floor(rnd(s) * 4)];
    const pool = REQ.filter(q => q.who === w && q.id !== o.reqLast && (q.id !== 'ra2' || !o.deco.frame) && (q.id !== 'rn3' || !o.deco.newsphoto));
    const q = pool[Math.floor(rnd(s) * pool.length)]; if (!q) return null;
    delete o.done[q.id]; o.req.ids.push(q.id); o.reqLast = q.id; id = q.id;   // 어제와 같은 부탁은 피해요
  }
  return id;
}
const GAP_T = () => tAt(10) - tAt(9);   // 한 손님이 간 뒤 다음 손님까지 1시간
function afterChange(s) {
  if (!canOffer(s) || A.isEve(s) || s.day < 2) return;
  const o = st(s), V = o.vis || (o.vis = { day: 0 });
  if (V.day !== s.day) { V.day = s.day; V.n = 0; V.last = -1e9; V.cust0 = o.c.custPaid || 0; }
  if (o.offer.length || o.ready.length || rivalWaiting(s)) { V.last = s.t; return; }   // 이미 누가 와 있어요
  const h = hourOf(s);
  if (V.n >= 2 || h < 10 || h > 16.5) return;                       // 하루 두 명까지, 오전 10시~오후 4시 반
  if ((o.c.custPaid || 0) - V.cust0 < 3 || s.line.length > 3) return; // 손님 몇 명 받은 뒤, 줄이 꽉 차 있지 않을 때
  if (s.t - V.last < GAP_T()) return;
  const lv = s.league ? s.league.lv : 0;
  let id = mainBusy(o) ? null : candMain(s, o, lv);
  if (!id && !sideBusy(o)) id = candSide(s, o, lv);
  if (id) { offer(s, id); V.n++; return; }
  const r = o.rival;
  if (r && !r.accepted && !r.result && r.vis !== s.day && lv >= 1) { r.vis = s.day; V.n++; ev(s, { t: 'stOffer', id: 'rival' }); }
}
function ev(s, e) { if (s._ev) s._ev.push(e); }

// ---------- 하루 ----------
function dayStart(s) {
  const o = st(s);
  // 안 받은 이야기는 밤사이 사라져요 (내일 다시 올 수 있어요). 그날만 하는 부탁도 끝나요.
  o.offer = [];
  for (const id of Object.keys(o.act)) if (QMAP[id] && QMAP[id].kind === 'req') delete o.act[id];
  // 날마다 이어지는 목표
  for (const id of Object.keys(o.act)) { const q = QMAP[id], a = o.act[id]; if (!q) continue; if (q.goal.t === 'by' || q.goal.t === 'day') { a.day = s.day; a.base = Object.assign({}, o.c, { train: o.train }); } }
  // 깜짝 손님 / 날씨: 이야기로 잡힌 게 먼저, 아니면 3~4일에 한 번
  o.ev = null;
  if (o.evNext && o.evNext.day <= s.day) { o.ev = mkEvent(s, o.evNext.id, o.evNext.q); o.evNext = null; }
  else if (s.day >= 5 && canOffer(s) && s.day - o.evLast >= 3 && rnd(s) < 0.55) {   // 깜짝 손님·날씨는 5일째부터
    const pool = ['seal', 'cheer', 'rain', 'outage'].concat(season(s) === 'xmas' ? ['santa', 'santa'] : []).concat(s.league && s.league.lv >= 3 ? ['aurora'] : []).concat(s.league && s.league.lv >= 6 ? ['cruise'] : []);
    o.ev = mkEvent(s, pool[Math.floor(rnd(s) * pool.length)]);
  }
  if (o.ev) { o.evLast = s.day; ev(s, { t: 'stEvent', id: o.ev.id }); }
  // 계절 한정 메뉴
  const se = o.limAll ? season(s) : null; o.lim = se || (o.limOwn && o.limOwn.aurora ? 'aurora' : null);   // 계절 한정은 세계 명물 레시피 뒤에
  if (o.lim) o.dex.menus[o.lim] = o.dex.menus[o.lim] || s.day;
  // 라이벌: 리그마다 한 명, 일주일 대결
  const lv = s.league ? s.league.lv : 0;
  if (lv >= 1 && canOffer(s) && (!o.rival || o.rival.lv !== lv) && !(o.rivalDone && o.rivalDone[lv])) {
    const R = RIVALS[Math.min(lv, RIVALS.length - 1)];
    o.rival = { lv, id: R.id, start: s.day, base: o.c.sold || 0, target: Math.round(o.capEst * 0.75 * 7), seen: false };
  }
  // 예전 저장: 할머니 수첩을 이미 받았다면 고구마붕 힌트도 받은 걸로
  if (o.done.m3a && !s.unlocked.includes('goguma') && (o.hints.goguma || 0) < 3 && !o.mig18) { o.hints.goguma = 3; }
  o.mig18 = 1;
  // 실수한 날 (가끔)
  const alba = s.roster.filter(a => !a.own && A.assignedSlot(s, a.id));
  if (alba.length && s.day >= 3 && rnd(s) < 0.07) { const a = alba[Math.floor(rnd(s) * alba.length)]; o.burn = { id: a.id, name: a.name, day: s.day, burned: false }; }
}
function mkEvent(s, id, q) {
  const E = EVENTS[id]; const e = { id, day: s.day, q: q || null, warned: false, spawned: false, ok: false, likes0: s.likes, sold0: s.stats.sold };
  if (E.h) e.at = tAt(E.h);
  if (E.n) e.n = Math.max(4, Math.min(E.n, Math.round(st(s).capEst * 0.45)));
  return e;
}
function season(s) {
  const d = new Date(), m = d.getMonth() + 1, dd = d.getDate(), v = m * 100 + dd;
  for (const k in LIMITED) { const L = LIMITED[k]; if (!L.from) continue; if (v >= L.from[0] * 100 + L.from[1] && v <= L.to[0] * 100 + L.to[1]) return k; }
  return null;
}
function dayEnd(s) {
  const o = st(s), td = s.today || {};
  o.capEst = Math.max(8, Math.round(o.capEst * 0.5 + Math.max(o.dayMade || 0, td.sold || 0) * 0.5)); o.dayMade = 0;
  if ((td.sold || 0) > o.best) o.best = td.sold || 0;
  // 저녁 가구 쓴 것
  const boru = s.roster.find(a => a.own); if (boru && (boru.eveK || 'bed') === 'train') o.train++;
  if (s.roster.some(a => (a.eveK || 'bed') === 'play')) bump(s, 'eve:play');
  // 단짝: 같은 저녁 가구를 쓴 두 동물
  const byK = {}; s.roster.forEach(a => { const k = a.sp + '.' + (a.eveK || 'bed'); (byK[k] = byK[k] || []).push(a); });
  const pair = Object.values(byK).find(L => L.length >= 2 && L.some(a => !a.own));
  if (pair) { o.pairCnt++; if (o.pairCnt >= 3) { pair[0].pairWith = pair[1].id; pair[1].pairWith = pair[0].id; } } else o.pairCnt = Math.max(0, o.pairCnt - 1);
  // 실수한 날: 쓰다듬었는지
  check(s);
  if (o.burn && o.burn.day === s.day) { const a = s.roster.find(x => x.id === o.burn.id); if (a && a.petDay === s.day && o.act.a_burn) { o.act.a_burn.ok = true; } else if (o.act.a_burn) { delete o.act.a_burn; o.done.a_burn = s.day; } }
  // 하루 목표
  for (const id of Object.keys(o.act)) {
    const q = QMAP[id], a = o.act[id]; if (!q) continue;
    if (q.goal.t === 'daysTarget' && (td.sold || 0) >= a.tgt) a.got = (a.got || 0) + 1;
    if (q.goal.t === 'record' && (td.sold || 0) > (a.best || 0)) a.ok = true;
    if (q.kind === 'req') { delete o.act[id]; }   // 부탁은 그날만
  }
  // 이벤트 결과
  const e = o.ev;
  if (e && e.day === s.day) {
    const E = EVENTS[e.id];
    if (e.id === 'rain') e.ok = (s.likes - e.likes0) >= needRain(s) || !e.q;
    if (e.id === 'blizzard') e.ok = true;
    if (e.id === 'aurora' || e.id === 'outage') e.ok = e.ok || false;
    if (e.ok && E.reward && !e.paid) { e.paid = true; give(s, E.reward); }
    if (e.q && o.act[e.q]) { if (e.ok) o.act[e.q].ok = true; else { o.evNext = { id: e.id, day: s.day + 1, q: e.q }; } }
  }
  // 라이벌 결과
  const r = o.rival;
  if (r && r.accepted && s.day - r.start >= 6) {
    const mine = (o.c.sold || 0) - r.base, win = mine >= r.target;
    r.result = win ? 'win' : 'lose'; r.mine = mine;
    if (win) { o.rivalDone = o.rivalDone || {}; o.rivalDone[r.lv] = s.day; o.dex.extra['rival_' + r.id] = s.day; give(s, { coins: 150 + 50 * r.lv, likes: 5 }); }
    ev(s, { t: 'stRival', win, mine, target: r.target, name: RIVALS.find(x => x.id === r.id).name });
    o.rival = win ? null : { lv: r.lv, id: r.id, start: s.day + 1, base: o.c.sold || 0, target: r.target, accepted: true, seen: true };
  }
  // 오늘 판 수에 맞춘 다음 날 할 일 목표 (sim.js makeDaily가 읽어요)
  check(s); achCheck(s);
}
// ---------- 시간 따라 ----------
function step(s) {
  const o = st(s); o._ac = (o._ac || 0) + 1; if (o._ac % 20 === 0) { afterChange(s); if (o._ac % 200 === 0 && canOffer(s)) achCheck(s); }
  const e = o.ev; if (!e || e.day !== s.day || A.isEve(s)) { check(s); return; }
  const E = EVENTS[e.id], h = hourOf(s);
  if (E.h && !e.warned && h >= E.h - 0.5) { e.warned = true; ev(s, { t: 'stWarn', id: e.id }); }
  if (E.n && !e.spawned && e.at != null && s.t >= e.at) {
    e.spawned = true;
    const c = { id: ++s.cid, lk: 0, walk: CFG.CUST_WALK, pat: 999, pat0: 999, pay: 0, want: [{ menu: E.menu && s.unlocked.includes(E.menu) ? E.menu : null, n: e.n }], got: 0, wrong: 0, grp: e.id };
    s.line.push(c); e.cid = c.id; ev(s, { t: 'cust', cid: c.id, lk: 0, grp: e.id });
  }
  if (e.id === 'outage' && !e.ok && h >= 13 && !e.chk) { e.chk = true; e.ok = (s.stats.sold - e.sold0) >= 3; }
  if (e.id === 'aurora' && !e.ok && h >= 17) e.ok = true;
  // 진열대 목표 (방송 촬영, 사진 기자)
  for (const id of Object.keys(o.act)) {
    const q = QMAP[id], a = o.act[id]; if (!q) continue;
    if (q.goal.t === 'shelfWin' && a.wday === s.day) { if (h >= q.goal.from && h < q.goal.to && !s.shelf.length && !s.toShelf.length) a.fail = true; if (h >= q.goal.to) { if (!a.fail) a.ok = true; else { a.fail = false; a.wday = s.day + 1; } } }
    if (q.goal.t === 'shelfFullAt' && a.wday === s.day && h >= q.goal.h && !a.ok) { if (s.shelf.length >= s.shelfCap) a.ok = true; else if (h >= q.goal.h + 0.34) a.wday = s.day + 1; }
  }
  check(s);
}
function stepAny(s) { if (!s.st) st(s); }

// ---------- sim.js가 부르는 곳 ----------
function hook(s, kind, d) {
  const o = st(s);
  switch (kind) {
    case 'sell': bump(s, 'sold'); if (d.menu) bump(s, 'sold:' + d.menu); if (d.q >= 3) bump(s, 'gold'); if (o.lim && LIMITED[o.lim].base === d.menu) o.dex.menus[o.lim] = o.dex.menus[o.lim] || s.day; break;
    case 'buy': case 'furn': case 'sheet': case 'spark': bump(s, kind); break;
    case 'hire': bump(s, 'hire'); { const a = s.roster[s.roster.length - 1]; if (a && !a.hiredDay) a.hiredDay = s.day; } break;
    case 'pet': bump(s, 'pet'); break;
    case 'like': if (d.n > 0) bump(s, 'like', d.n); break;
    case 'made': o.dayMade = (o.dayMade || 0) + 1; break;
    case 'custNew': custNew(s, d.c); break;
    case 'custDone': custDone(s, d.f, d.paid); break;
    case 'step': step(s); return;
    case 'dayStart': dayStart(s); return;
    case 'dayEnd': dayEnd(s); return;
  }
  check(s);
}
function custNew(s, c) {
  const o = st(s);
  if (c.special || c.reg || c.grp) return;
  // 단골 이야기 중이면 그 단골이 더 자주 와요
  const want = Object.keys(o.act).map(id => QMAP[id]).filter(q => q && q.goal.k && q.goal.k.startsWith('reg:')).map(q => q.goal.k.slice(4));
  for (const rid of want) { const r = A.ensureRegs(s).find(x => x.id === rid); if (r && r.day !== s.day && rnd(s) < 0.2) { r.day = s.day; r.visits++; c.reg = rid; c.lk = A.regDef(rid).lk; c.want = [{ menu: A.regFav(s, rid), n: 1 + (rnd(s) < 0.5 ? 1 : 0) }]; c.pat = c.pat0 = CFG.PATIENCE * 1.4; return; } }
  // 5장부터 관광객
  if (s.league && s.league.lv >= 4 && rnd(s) < 0.15) { c.tour = 1; const ms = s.unlocked.filter(m => m !== 'pat'); c.want = [{ menu: ms.length ? ms[Math.floor(rnd(s) * ms.length)] : 'pat', n: 1 }]; return; }
  // 손님 사연
  if (s.day >= 2 && rnd(s) < 0.1) { c.story = Math.floor(rnd(s) * STORIES.length); c.want = [{ menu: s.shelf.length && rnd(s) < 0.6 ? s.shelf[Math.floor(rnd(s) * s.shelf.length)].menu : s.unlocked[Math.floor(rnd(s) * s.unlocked.length)], n: 1 }]; }
}
function custDone(s, f, paid) {
  const o = st(s);
  if (paid && f.got > 0) bump(s, 'custPaid');
  if (paid && f.got > 0 && f.reg) { bump(s, 'reg:' + f.reg, f.got); if (A.questTick) A.questTick(s, 'regFav', {}); }
  if (paid && f.got > 0 && f.tour) bump(s, 'tourist');
  if (paid && f.got > 0 && !f.sub && f.story != null) { o.dex.stories[f.story] = s.day; ev(s, { t: 'stStory', i: f.story }); }
  if (f.lk != null && !f.reg && !f.grp) o.dex.looks[f.lk] = 1;
  if (f.grp && o.ev && o.ev.cid === f.id) { o.ev.ok = (f.got || 0) >= (o.ev.n || 1); ev(s, { t: 'stGroup', id: o.ev.id, ok: o.ev.ok }); }
}
// ---------- 효과 ----------
function parts(s, L) {
  const o = s.st; if (!o) return;
  const e = o.ev && o.ev.day === s.day ? o.ev.id : null;
  if (e === 'rain') L.push({ k: 0.6, name: '비 오는 날' });
  if (e === 'blizzard') L.push({ k: 0.35, name: '눈보라' });
  if (o.buff.news === s.day) L.push({ k: 1.2, name: '누리 신문 기사' });
}
function tipMult(s) { const o = s.st; return o && o.ev && o.ev.day === s.day && o.ev.id === 'rain' ? 2 : 1; }
function likeMult(s) { const o = s.st; return o && o.ev && o.ev.day === s.day && o.ev.id === 'aurora' && hourOf(s) >= 17 ? 2 : 1; }
function priceMult(s, item) { const o = s.st; if (!o || !o.lim) return 1; const L = LIMITED[o.lim]; return L.base === item.menu ? L.mult : 1; }
function blocked(s, sp) { const o = s.st; if (!o || !o.ev || o.ev.day !== s.day || o.ev.id !== 'outage') return false; const h = hourOf(s); return sp === 'capy' && h >= 12 && h < 13; }
function hireMult(s) { return s.st && s.st.buff.hire ? 0.7 : 1; }
function furnMult(s) { return s.st && s.st.buff.furn ? 0.7 : 1; }
function spdMult(a, s) { let m = a.pair ? 1.05 : 1; if (s && s.st && s.st.buff.corgi === s.day && a.sp === 'corgi') m *= 1.2; return m; }
function furnUsed(s) { if (s.st && s.st.buff.furn) s.st.buff.furn = 0; }

// ---------- 비밀 레시피 ----------
function recipeTry(s, m, k) {
  const o = st(s); if ((o.hints[m] || 0) < 3 || s.unlocked.includes(m)) return { ok: false, why: '힌트가 모자라요.' };
  if (o.recTry[m] === s.day) return { ok: false, why: '오늘은 한 번만 해 볼 수 있어요. 내일 다시 해 봐요.' };
  if (k !== RECIPE[m].ok) { o.recTry[m] = s.day; return { ok: false, why: '음… 맛이 조금 이상해요. 내일 다른 비율로 해 봐요.' }; }
  s.unlocked.push(m); o.dex.menus[m] = s.day; ev(s, { t: 'stRecipe', m }); return { ok: true };
}
// ---------- 업적 ----------
function achCheck(s) { const o = st(s), got = []; for (const a of ACH) if (!o.ach[a.id] && a.test(s)) { o.ach[a.id] = s.day; got.push(a); ev(s, { t: 'stAch', id: a.id }); } return got; }
function setTitle(s, id) { const o = st(s); if (id && !o.ach[id]) return false; o.title = id || null; return true; }
function titleOf(s) { const o = s.st; if (!o || !o.title) return null; const a = ACH.find(x => x.id === o.title); return a ? a.title : null; }
// ---------- 도감 ----------
function dexPages(s) {
  const o = st(s), R = A.ensureRegs(s);
  return [
    { id: 'regs', name: '단골', have: R.filter(r => r.visits > 0).length + Object.keys(o.dex.extra).filter(k => k.startsWith('peng')).length, all: R.length + 2 },
    { id: 'looks', name: '손님', have: Object.keys(o.dex.looks).length, all: 15 },
    { id: 'menus', name: '메뉴', have: s.unlocked.length + Object.keys(o.dex.menus).filter(k => LIMITED[k]).length, all: 6 + Object.keys(LIMITED).length },
    { id: 'stories', name: '사연', have: Object.keys(o.dex.stories).length, all: STORIES.length },
    { id: 'scenes', name: '장면', have: Object.keys(o.dex.scenes).length, all: Object.keys(SCENES).length },
  ];
}
function dexClaim(s, id) { const o = st(s), p = dexPages(s).find(x => x.id === id); if (!p || p.have < p.all || o.dex.pages[id]) return false; o.dex.pages[id] = s.day; give(s, { coins: 200, deco: 'dexpage' }); return true; }
// ---------- 보여 줄 것 (game.js / ui.js) ----------
// 지금 가게 앞에 와 있는 사람: 다 끝난 퀘스트가 먼저, 다음은 새 부탁
function visitor(s) {
  const o = st(s); if (!canOffer(s) || A.isEve(s)) return null;
  const L = o.later || {}, id = o.ready.find(x => !L[x]) || o.offer.find(x => !L[x]);
  if (id) { const q = QMAP[id]; return { id, who: q.who, done: o.ready.includes(id), q }; }
  const r = o.rival; if (r && !r.accepted && !r.result && r.vis === s.day) { const R = RIVALS.find(x => x.id === r.id); return { id: 'rival', rival: R, who: null, done: false }; }
  return null;
}
function rivalAccept(s) { const o = st(s); seenAt(s); if (o.rival) { o.rival.accepted = true; o.rival.start = s.day; o.rival.base = o.c.sold || 0; ev(s, { t: 'stAccept', id: 'rival' }); } }
function rivalInfo(s) { const o = st(s), r = o.rival; if (!r) return null; const R = RIVALS.find(x => x.id === r.id); return { R, accepted: !!r.accepted, mine: (o.c.sold || 0) - r.base, target: r.target, left: Math.max(0, 7 - (s.day - r.start)), result: r.result }; }
// 왼쪽 위 카드에 보일 이야기 하나
const PRI = { main: 0, recipe: 1, reg: 2, animal: 3, req: 4 };
function focus(s) { const o = st(s); const ids = Object.keys(o.act).filter(id => QMAP[id]).sort((a, b) => PRI[QMAP[a].kind] - PRI[QMAP[b].kind]); return ids[0] || null; }
function lists(s) {
  const o = st(s), all = id => ({ id, q: QMAP[id], st: o.ready.includes(id) ? 'ready' : o.act[id] ? 'act' : 'offer' });
  const ids = [...o.ready, ...Object.keys(o.act), ...o.offer].filter((x, i, a) => QMAP[x] && a.indexOf(x) === i);
  return { story: ids.filter(id => QMAP[id].kind !== 'req').map(all), req: ids.filter(id => QMAP[id].kind === 'req').map(all), done: Object.keys(o.done).filter(id => QMAP[id]).map(id => QMAP[id]) };
}
function evToday(s) { const o = st(s); return o.ev && o.ev.day === s.day ? Object.assign({ def: EVENTS[o.ev.id] }, o.ev) : null; }

const ST = { WHO, RIVALS, DECO, TENTS, SCENES, Q: QMAP, MAIN, REGQ, REQ, ANIQ, RCQ, LV_RECIPE, rivalWaiting, EVENTS, LIMITED, STORIES, ACH, RECIPE,
  st, hook, accept, claim, progress, goalText, rewardText, visitor, focus, lists, evToday, recipeTry, achCheck, setTitle, titleOf,
  dexPages, dexClaim, rivalAccept, rivalInfo, parts, tipMult, likeMult, priceMult, blocked, hireMult, furnMult, spdMult, furnUsed, hourOf, hm, season, afterChange };
A.ST = ST;
A.hook = hook; A.parts = parts; A.tipMult = tipMult; A.likeMult = likeMult; A.priceMult = priceMult; A.blocked = blocked; A.hireMult = hireMult; A.furnMult = furnMult; A.spdMult = spdMult;
if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
