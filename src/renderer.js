'use strict';

// ===================== 상수 =====================
const DAY_START = 0;   // 00:00 — 하루 전체 시간 표시
const DAY_END = 24;    // 24:00
const HOUR_HEIGHT = 64; // styles.css --hour-height 와 일치
const DOW_KO = ['월', '화', '수', '목', '금', '토', '일'];

// 카테고리 색 (배경, 글자). 미지정은 팔레트 순환.
const CATEGORY_COLORS = {
  Math: ['#ece8ff', '#5b45c7'],
  Art: ['#e2f0ff', '#2f6bb0'],
  Physics: ['#e5eaff', '#3a4bc7'],
  Sport: ['#ffe6dc', '#c2603a'],
  Computer: ['#dff3e6', '#2f8f5b'],
  Science: ['#e6f7f2', '#1f8f7a'],
  English: ['#fdf0d5', '#b0862f'],
  History: ['#f3e6ff', '#8b45c7'],
};
const PALETTE = [
  ['#ece8ff', '#5b45c7'], ['#e2f0ff', '#2f6bb0'], ['#ffe6dc', '#c2603a'],
  ['#dff3e6', '#2f8f5b'], ['#fdf0d5', '#b0862f'], ['#f3e6ff', '#8b45c7'],
];

// ===================== 상태 =====================
/** @type {Array} */
let events = [];
let todos = [];       // [{id,title,done,createdAt}]
let recurring = [];   // [{id,title,rule,lastDone}]
let ledger = [];      // [{id,date,type,amount,category,memo}]
let subscriptions = []; // 정액제(구독) [{id,name,amount,day,category,active,startYm,postedMonths:{ym:ledgerId}}]
let noteCats = [];    // 메모 분류 [{id,name,color}]
// 작업 관리(마감·커미션·외주 통합): [{id,title,client,contact,platform,type,amount,status,done,due,progress,notes}]
let works = [];
let notes = [];       // [{id,text,updatedAt}]
let habits = [];      // [{id,name,log:{ymd:true}}]
let alarms = [];      // [{id,at:'YYYY-MM-DDTHH:MM',title}] 사용자가 지정한 날짜+시간 알람
let playlist = [];    // [{id,title,url,videoId,listId}]
let banner = '';      // 홈 배너 dataURL
let bannerCfg = { height: 180, zoom: 100 }; // 배너 높이(px)·줌(%)
let stickers = [];    // [{id,view,src,x,y,w}]
let ytCurrent = null; // 현재 재생 중 트랙 id
let ytPlaying = false; // 백그라운드 오디오 재생 상태
let ytDur = 0;         // 현재 곡 전체 길이(초) — 진행바 max/시크 계산용
let ytSeeking = false; // 진행바 드래그 중 — true면 진행 콜백이 슬라이더를 덮어쓰지 않음
let ytSkipTarget = -1; // 이전/다음 연타 디바운스용 대기 인덱스 (-1 = 없음)
let ytSkipTimer = null; // 연타 디바운스 타이머
let ledgerType = 'expense'; // 가계부 입력 구분
let ledgerStatsType = 'expense'; // 통계(이 달 분석) 구분 토글 — 세션 유지, 저장 안 함
let currentView = 'calendar';
let deadlineMonth = ''; // 작업 월 필터 ('' = 전체)
let workFilter = 'month'; // 작업 관리 필터 모드: 'all' | 'week' | 'month'
// UI 설정(테마/색/제목/사이드바접힘/음량/창 셸/알림) — data.json에 저장(origin 무관 영구)
let prefs = {
  theme: 'light', colors: {}, viewColors: {}, appTitle: '하다', sidebarCollapsed: false,
  ytRepeat: 'off', ytVolume: 100,
  windowOpacity: 100, backgroundMaterial: 'none', blurIntensity: 30, uiScale: 100, fontScale: 100,
  windowTransparent: false, // 기본 불투명(솔리드). 켜면 바탕화면 비침
  notifyDeadlines: true,
  deadlineNotifyTime: '09:00', // 마감 알림 시각(HH:MM) — 전날·당일 이 시각에
  hideStickerTools: false, // 켜면 스티커 클릭 시 버튼 툴바(잠금·투명·앞·뒤·×) 안 뜸
  autoLaunch: false, // 켜면 윈도우 부팅 시 앱 자동 실행
  autoCarry: true, // 켜면 미완료 할일을 다음 날 자동으로 오늘로 미룸(끄면 그 날짜에 그대로 둠)
  activeFont: '', // 사용자 지정 앱 글꼴 이름 ('' = 기본 번들 글꼴)
  weekStart: 1, // 주 시작 요일 (1=월요일 기본, 0=일요일)
  manual: { ledger: false, works: false },
  workFilter: 'month', // 작업 관리 필터: 'all' | 'week' | 'month'
  hideDoneWorks: false, // 켜면 작업 관리 목록에서 완료 항목을 숨김(집계는 그대로 유지)
  customPresets: [], // 꾸미기 사용자 프리셋 (최대 9) [{name, colors, stickers, banner, bannerCfg}]
  achieveCollapsed: false, // 투두 '한달기록' 카드 접힘 상태
  catColors: {}, // 일정 카테고리별 사용자 지정 색 { 카테고리명: '#hex' }
};
let miniMonth = new Date(); // 미니 달력이 보는 달
let weekStart = startOfWeek(new Date()); // 현재 보는 주의 월요일
let selectedDay = ymd(new Date()); // 할일이 보여줄 날짜(미니 달력에서 선택). 기본 오늘
let dayCursor = ymd(new Date()); // 자정 넘김 감지용 마지막 처리 날짜
let calMode = 'week'; // 일정 화면 보기: 'week'(이번주 주간표) | 'month'(전체 월 달력)
let catFilter = 'all';
let searchText = '';
let editingId = null; // 모달이 수정 중인 이벤트 id (없으면 신규)
let nowTimer = null;
let firedReminders = {}; // 이미 발송한 알림 { key: 발송시각(ms) } — data.json에 저장돼 재시작에도 중복 방지
let reminderTimer = null;

// ===================== 날짜/시간 유틸 (순수 함수) =====================
function startOfWeek(date, ws) {
  if (ws == null) ws = (prefs && typeof prefs.weekStart === 'number') ? prefs.weekStart : 1; // 미지정 시 설정값(기본 월)
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() - ws + 7) % 7; // 시작 요일 기준 0..6
  d.setDate(d.getDate() - day);
  return d;
}
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
function weekDates(monday) {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function timeToMinutes(t) {
  const [h, m] = String(t).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
function minutesToLabel(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function fmt12(t) {
  const mins = timeToMinutes(t);
  let h = Math.floor(mins / 60);
  const m = mins % 60;
  const ap = h < 12 ? '오전' : '오후';
  h = h % 12 || 12;
  return `${ap} ${h}:${String(m).padStart(2, '0')}`;
}
// 주 범위 라벨 (한국어). 같은 달이면 "2025년 1월 1–7일",
// 달/연도 넘어가면 "2024년 12월 30일 – 2025년 1월 5일"
function weekRangeLabel(monday) {
  const sun = addDays(monday, 6);
  const y1 = monday.getFullYear(), m1 = monday.getMonth() + 1, d1 = monday.getDate();
  const y2 = sun.getFullYear(), m2 = sun.getMonth() + 1, d2 = sun.getDate();
  if (y1 === y2 && m1 === m2) return `${y2}년 ${m2}월 ${d1}–${d2}일`;
  if (y1 === y2) return `${y1}년 ${m1}월 ${d1}일 – ${m2}월 ${d2}일`;
  return `${y1}년 ${m1}월 ${d1}일 – ${y2}년 ${m2}월 ${d2}일`;
}
// 시간(분) → 그리드 top(px)
function minutesToTop(mins) {
  return ((mins - DAY_START * 60) / 60) * HOUR_HEIGHT;
}
function categoryColor(name) {
  // 사용자 지정 색 최우선 (일정 모달에서 카테고리별로 직접 지정)
  if (name && typeof prefs !== 'undefined' && prefs.catColors && prefs.catColors[name]) {
    const bg = prefs.catColors[name];
    return [bg, idealText(bg)];
  }
  if (name && CATEGORY_COLORS[name]) return CATEGORY_COLORS[name];
  if (!name) return ['#eef0f6', '#5a6072'];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
// 일정 색: 일정에 직접 지정한 색(ev.color)이 있으면 그걸 쓰고, 없으면 카테고리색으로 폴백
function eventColors(ev) {
  if (ev && ev.color) return [ev.color, idealText(ev.color)];
  return categoryColor(ev && ev.category);
}
// 달력에 뜨는 투두 칩 색(전체 투두 공통) — 사용자 지정(prefs.todoColor) 없으면 기본 연초록
function todoChipColor() {
  return (typeof prefs !== 'undefined' && prefs.todoColor) ? prefs.todoColor : '#c7f0d2';
}
// 달력에 뜨는 작업(마감) 칩 색(전체 작업 공통) — 사용자 지정(prefs.workColor) 없으면 기본 연분홍
function workChipColor() {
  return (typeof prefs !== 'undefined' && prefs.workColor) ? prefs.workColor : '#ffd6e7';
}
// 구버전 { tasks: [...] } → events 마이그레이션
function migrate(data) {
  if (data && Array.isArray(data.events)) return data.events;
  if (data && Array.isArray(data.tasks)) {
    return data.tasks.map((t) => ({
      id: t.id || (typeof crypto !== 'undefined' ? crypto.randomUUID() : String(Math.random())),
      title: t.title || '(제목 없음)',
      date: t.dueDate || ymd(new Date()),
      start: '09:00',
      end: '10:00',
      category: (t.tags && t.tags[0]) || '',
      confirmed: !!t.done,
      notes: t.notes || '',
      createdAt: t.createdAt || new Date().toISOString(),
      updatedAt: t.updatedAt || new Date().toISOString(),
    }));
  }
  return [];
}

function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
// 배경색이 밝으면 어두운 글자, 어두우면 흰 글자
function idealText(hex) { return luminance(hex) > 0.45 ? '#1d2030' : '#ffffff'; }
// 두 색을 t(0~1) 비율로 섞어 #rrggbb 반환 (t=0이면 a, t=1이면 b)
function mix(a, b, t) {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  const k = Math.max(0, Math.min(1, t));
  const ch = (x, y) => Math.round(x + (y - x) * k);
  const hx = (n) => n.toString(16).padStart(2, '0');
  return `#${hx(ch(ca.r, cb.r))}${hx(ch(ca.g, cb.g))}${hx(ch(ca.b, cb.b))}`;
}

// 파스텔 톤 색 프리셋 (모든 색 피커 공통 — 직접 선택 + 프리셋 둘 다)
const PASTEL_PRESETS = [
  '#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff',
  '#bdb2ff', '#ffc6ff', '#b5ead7', '#ffdac1', '#c7ceea', '#e2f0cb',
];
// 색 input 뒤(좁은 label.field 안이면 그 라벨 바로 뒤, 모달 폭 전체)에 파스텔 스와치 줄을 1회 삽입.
// 스와치 클릭 → onPick(색). 이미 붙어 있으면 아무것도 안 함(중복 삽입 방지).
// anchorEl을 주면 그 요소 바로 뒤에 넣음(예: 폴더 모달 헤더 아래).
function attachPresets(inputEl, onPick, anchorEl) {
  if (!inputEl) return;
  // 명시 anchor > 좁은 라벨(.field) 뒤 > input 뒤
  let anchor = anchorEl;
  if (!anchor) {
    const lbl = inputEl.closest ? inputEl.closest('label.field, .field') : null;
    anchor = (lbl && lbl.parentNode) ? lbl : inputEl;
  }
  const after = anchor.nextElementSibling;
  if (after && after.classList && after.classList.contains('preset-swatches')) return;
  const wrap = document.createElement('div');
  wrap.className = 'preset-swatches';
  for (const c of PASTEL_PRESETS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset-sw';
    b.style.background = c;
    b.title = c;
    b.addEventListener('click', (e) => { e.preventDefault(); onPick(c); });
    wrap.appendChild(b);
  }
  if (anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
}

// ---- 라인 아이콘 (이모지 대체) ----
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2.5H20A1.5 1.5 0 0 1 21.5 9v9A1.5 1.5 0 0 1 20 19.5H4.5A1.5 1.5 0 0 1 3 18Z"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14h2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  note: '<path d="M6 3h9l5 5v13H6z"/><path d="M14 3v6h6M9 13h7M9 17h5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5 11 15l5-5.5"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.2A3.2 3.2 0 0 1 16 11.4M17.5 20a5.5 5.5 0 0 0-2.3-4.5"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  link: '<path d="M9.5 14.5 14.5 9.5"/><path d="M8 12 6 14a3.5 3.5 0 0 0 5 5l2-2"/><path d="M16 12l2-2a3.5 3.5 0 0 0-5-5l-2 2"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.2 7l2.6 1.5M17.2 15.5l2.6 1.5M4.2 17l2.6-1.5M17.2 8.5 19.8 7"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  message: '<path d="M4 5h16v11H9l-4 3.5V16H4z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M13 3v5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevronLeft: '<path d="M15 5l-7 7 7 7"/>',
  chevronRight: '<path d="M9 5l7 7-7 7"/>',
  skipPrev: '<path d="M7 6v12"/><path d="M19 6 10 12l9 6z"/>',
  skipNext: '<path d="M17 6v12"/><path d="M5 6l9 6-9 6z"/>',
  grip: '<path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  sticker: '<path d="M4 4h10a6 6 0 0 1 6 6v0l-10 10H4z"/><path d="M14 20a6 6 0 0 0 6-6h-4a2 2 0 0 0-2 2z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18 2 2 0 0 0 2-2 2 2 0 0 1 2-2h1.5a3.5 3.5 0 0 0 3.5-3.5C21 6.8 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="12" cy="7.5" r="1.1"/><circle cx="16.5" cy="11" r="1.1"/>',
};
function icon(name) {
  const p = ICONS[name];
  if (!p) return '';
  return `<svg class="ic-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}

// 작업 항목 정규화 (순수). 구버전 마감(deadline)·커미션(commission)·이미 병합된 항목 모두 흡수.
// 커미션의 name→title, price→amount, memo→notes, 상태 '진행'→'진행중'으로 통일.
function migrateWork(w) {
  const r = w || {};
  const rawStatus = r.status === '진행' ? '진행중' : r.status;
  const status = rawStatus || (r.done ? '완료' : '대기');
  return {
    id: r.id || (typeof crypto !== 'undefined' ? crypto.randomUUID() : String(Math.random())),
    title: (r.title || r.name || '').trim() || '(제목 없음)',
    client: r.client || '',
    contact: r.contact || '',
    platform: r.platform || '',
    type: r.type || '',
    amount: Number(r.amount != null ? r.amount : r.price) || 0,
    status,
    done: status === '완료',
    due: r.due || '',
    progress: Math.max(0, Math.min(100, Number(r.progress) || 0)),
    notes: (r.notes != null ? r.notes : r.memo) || '',
    paid: !!r.paid,
    ledgerId: r.ledgerId || '',
    // 배치49: 마감별 체크리스트 [{id,text,done}] — 로드/백업 때 보존
    checklist: Array.isArray(r.checklist)
      ? r.checklist.filter((c) => c && typeof c === 'object').map((c) => ({ id: c.id || (typeof crypto !== 'undefined' ? crypto.randomUUID() : String(Math.random())), text: String(c.text || ''), done: !!c.done }))
      : [],
    clCollapsed: !!r.clCollapsed, // 체크리스트 접힘 상태 유지
  };
}
// ---- 작업 진행율 헬퍼 (배치49) ----
function statusForPct(v) { return v >= 100 ? '완료' : v <= 0 ? '대기' : '진행중'; }
// 체크리스트 완료 비율(%) — 항목 없으면 null
function checklistPct(w) {
  const cl = (w && Array.isArray(w.checklist)) ? w.checklist : [];
  if (!cl.length) return null;
  const done = cl.filter((c) => c && c.done).length;
  return Math.round(done / cl.length * 100);
}
// 표시용 단일 진행값 — 체크리스트 있으면 그 비율, 없으면 수동 progress
function workProgress(w) {
  const cp = checklistPct(w);
  return cp != null ? cp : Math.max(0, Math.min(100, Number(w && w.progress) || 0));
}
// data(또는 백업)에서 작업 목록을 만든다. 신형 works 우선, 없으면 구형 deadlines+commissions 1회 병합.
function loadWorks(data) {
  const d = data || {};
  if (Array.isArray(d.works)) return d.works.map(migrateWork);
  const dl = Array.isArray(d.deadlines) ? d.deadlines : [];
  const cm = Array.isArray(d.commissions) ? d.commissions : [];
  return [...dl, ...cm].map(migrateWork);
}

// 평문 텍스트 → 안전한 HTML (escape + 줄바꿈)
function textToHtml(str) {
  const esc = String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return esc.replace(/\n/g, '<br>');
}

// HTML → 평문 (미리보기용): 태그 제거 + 기본 엔티티 디코드 + 공백 정리
function stripHtml(html) {
  return String(html || '')
    .replace(/<(br|BR)\s*\/?>/g, ' ')
    .replace(/<\/(p|div|h1|h2|h3|li)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ').trim();
}

// ---- 유튜브 URL 파싱 (순수) ----
function parseYouTube(url) {
  const out = { videoId: '', listId: '' };
  if (!url) return out;
  const s = String(url);
  let m = s.match(/[?&]list=([a-zA-Z0-9_-]+)/); if (m) out.listId = m[1];
  m = s.match(/[?&]v=([a-zA-Z0-9_-]{11})/); if (m) { out.videoId = m[1]; return out; }
  m = s.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/); if (m) { out.videoId = m[1]; return out; }
  m = s.match(/\/embed\/([a-zA-Z0-9_-]{11})/); if (m) { out.videoId = m[1]; return out; }
  m = s.match(/\/shorts\/([a-zA-Z0-9_-]{11})/); if (m) { out.videoId = m[1]; return out; }
  return out;
}

// ---- 대시보드/가계부/마감/습관 순수 헬퍼 ----
// 월간 달력 그리드: 주 시작요일(ws, 기본 월) 기준 6주(42칸) 날짜 배열
function monthGrid(year, month /* 0-based */, ws) {
  if (ws == null) ws = (prefs && typeof prefs.weekStart === 'number') ? prefs.weekStart : 1;
  const first = new Date(year, month, 1);
  const startDow = (first.getDay() - ws + 7) % 7; // 시작요일 기준 0..6
  const cells = [];
  const startDate = new Date(year, month, 1 - startDow);
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate(), inMonth: d.getMonth() === month });
  }
  return cells;
}
// 요일 헤더(월~일 등)를 주 시작요일에 맞춰 회전해 채움
const DOW_BY_GETDAY = ['일', '월', '화', '수', '목', '금', '토'];
function setDowHeader(el, ws) {
  if (!el) return;
  if (ws == null) ws = (prefs && typeof prefs.weekStart === 'number') ? prefs.weekStart : 1;
  const spans = el.querySelectorAll('span');
  for (let i = 0; i < 7 && i < spans.length; i++) spans[i].textContent = DOW_BY_GETDAY[(ws + i) % 7];
}
// 반복 항목이 특정 날짜에 뜨는지 — 규칙만으로 판정(매일/평일/매주 월요일/매월 1일).
function recurringDueOn(rule, dayYmd) {
  const dow = new Date(dayYmd + 'T00:00:00').getDay(); // 0=일
  switch (rule) {
    case 'daily': return true;
    case 'weekday': return dow >= 1 && dow <= 5;
    case 'weekly': return dow === 1; // 매주 월요일
    case 'monthly': return Number(dayYmd.slice(8, 10)) === 1; // 매월 1일
    default: return true;
  }
}
function formatWon(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? '-' : '';
  return `${sign}₩${Math.abs(v).toLocaleString('ko-KR')}`;
}
// 큰 금액을 짧게(억/조) — 도넛 가운데처럼 좁은 칸에서 숫자가 잘리지 않게. 1억 미만은 그대로.
function formatWonShort(n) {
  const v = Math.round(Number(n) || 0);
  const a = Math.abs(v);
  if (a < 1e8) return formatWon(v); // 1억 미만은 전체 표기(칸에 들어감)
  const sign = v < 0 ? '-' : '';
  const [u, label] = a >= 1e12 ? [1e12, '조'] : [1e8, '억'];
  const val = a / u;
  const str = val >= 100 ? Math.round(val).toLocaleString('ko-KR') : (Math.round(val * 10) / 10).toLocaleString('ko-KR');
  return `${sign}₩${str}${label}`;
}
function monthKey(ymd) { return String(ymd || '').slice(0, 7); } // "2026-07"
// ===== 정액제(구독) =====
function daysInMonthOf(ym) { const p = String(ym || '').split('-').map(Number); return (p[0] && p[1]) ? new Date(p[0], p[1], 0).getDate() : 31; }
function subDueDate(sub, ym) {
  const dim = daysInMonthOf(ym);
  const day = Math.min(Math.max(1, Number(sub.day) || 1), dim); // 그달 일수 넘으면 말일로
  return ym + '-' + String(day).padStart(2, '0');
}
// 순수: 이 달(ym)에 자동 반영해야 하면 결제 날짜 문자열, 아니면 null
function subDueForMonth(sub, ym, todayYmd) {
  if (!sub || !sub.active) return null;
  if (sub.startYm && ym < sub.startYm) return null;            // 시작월 이전은 소급 안 함
  if (sub.postedMonths && sub.postedMonths[ym]) return null;   // 이미 반영한 달
  const date = subDueDate(sub, ym);
  if (todayYmd < date) return null;                            // 결제일 전이면 대기
  return date;
}
// 정액제 → 이번 달 지출로 자동 기록(중복 방지). 과거 달은 건드리지 않음.
function applySubscriptions() {
  if (!Array.isArray(subscriptions) || !subscriptions.length) return;
  const today = ymd(new Date());
  const ym = monthKey(today);
  let changed = false;
  for (const sub of subscriptions) {
    const date = subDueForMonth(sub, ym, today);
    if (!date) continue;
    const id = crypto.randomUUID();
    ledger.push({ id, date, type: 'expense', fromSub: true, amount: Number(sub.amount) || 0, category: (sub.category || '').trim() || '구독', memo: (sub.name || '정액제') + ' (정액제)' });
    if (!sub.postedMonths) sub.postedMonths = {};
    sub.postedMonths[ym] = id;
    changed = true;
  }
  if (changed) scheduleSave();
}
// ----- 정액제 결제 알람(앱 안에서만: 사이드바 배지 + 가계부 안내) -----
// 두 날짜(YYYY-MM-DD) 차이(일수): b - a
function dayDiff(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000); }
// 오늘 기준 다음 결제일 {date, ym} — 이번 달 결제일이 지났으면 다음 달로(월말 넘김 처리는 subDueDate가 함)
function nextSubDue(sub, todayYmd) {
  const ym = monthKey(todayYmd);
  const d = subDueDate(sub, ym);
  if (d >= todayYmd) return { date: d, ym };
  const [y, m] = ym.split('-').map(Number);
  const nym = (m === 12) ? (y + 1) + '-01' : y + '-' + String(m + 1).padStart(2, '0');
  return { date: subDueDate(sub, nym), ym: nym };
}
// 순수: 결제 D-days 이내(기본 3일)이고 아직 이번(해당 달) 반영 안 된 활성 정액제 [{sub,date,diff}]
function upcomingSubs(subs, todayYmd, days) {
  days = (days == null) ? 3 : days;
  const out = [];
  if (!Array.isArray(subs)) return out;
  for (const sub of subs) {
    if (!sub || !sub.active) continue;
    const nd = nextSubDue(sub, todayYmd);
    if (sub.startYm && nd.ym < sub.startYm) continue;          // 시작월 이전은 제외
    if (sub.postedMonths && sub.postedMonths[nd.ym]) continue; // 이미 그 달 반영됨
    const diff = dayDiff(todayYmd, nd.date);
    if (diff >= 0 && diff <= days) out.push({ sub, date: nd.date, diff });
  }
  return out;
}
// 알람 '확인(가계부 열람)' 기록 키 — 정액제별·결제달별 1회
function subAckKey(subId, ym) { return 'suback:' + subId + ':' + ym; }
// 아직 '확인' 안 한 임박 정액제만(배지용). 가계부를 열면(markSubsSeen) 사라짐.
function unseenSubs() {
  const today = ymd(new Date());
  return upcomingSubs(subscriptions, today).filter((u) => !firedReminders[subAckKey(u.sub.id, nextSubDue(u.sub, today).ym)]);
}
// 가계부를 보면 현재 임박분을 '확인함'으로 기록 → 배지 사라짐(다음 결제달엔 다시 뜸)
function markSubsSeen() {
  const today = ymd(new Date());
  const now = Date.now();
  let changed = false;
  for (const u of upcomingSubs(subscriptions, today)) {
    const k = subAckKey(u.sub.id, nextSubDue(u.sub, today).ym);
    if (!firedReminders[k]) { firedReminders[k] = now; changed = true; }
  }
  if (changed) scheduleSave();
}
// 사이드바 '가계부' 버튼 오른쪽 위 배지(아직 확인 안 한 임박 건수)
function updateLedgerAlarmBadge() {
  const li = [...document.querySelectorAll('[data-nav]')].find((n) => n.dataset.target === 'ledger');
  if (!li) return;
  let b = li.querySelector('.nav-badge');
  if (!b) { b = document.createElement('span'); b.className = 'nav-badge'; li.appendChild(b); }
  const n = unseenSubs().length;
  if (n > 0) { b.textContent = n > 9 ? '9+' : String(n); b.hidden = false; }
  else { b.textContent = ''; b.hidden = true; }
}
// 가계부 화면 상단 '곧 결제 예정' 안내(앱 안 알람)
function renderSubAlert() {
  const box = $('#ledger-subalert'); if (!box) return;
  box.innerHTML = '';
  const up = upcomingSubs(subscriptions, ymd(new Date())).sort((a, b) => a.diff - b.diff);
  if (!up.length) { box.hidden = true; return; }
  const head = document.createElement('span'); head.className = 'subalert-head'; head.textContent = '🔔 곧 결제 예정';
  box.appendChild(head);
  for (const { sub, date, diff } of up) {
    const parts = date.split('-');
    const when = diff === 0 ? '오늘' : diff + '일 뒤';
    const chip = document.createElement('span'); chip.className = 'subalert-item';
    chip.textContent = `${sub.name || '정액제'} · ${Number(parts[1])}/${Number(parts[2])} (${when}) · ${formatWon(Number(sub.amount) || 0)}`;
    box.appendChild(chip);
  }
  box.hidden = false;
}
function openSubsModal() { renderSubsList(); const m = $('#subs-modal'); if (m) m.hidden = false; }
function closeSubsModal() { const m = $('#subs-modal'); if (m) m.hidden = true; }
function renderSubsList() {
  const list = $('#subs-list'); if (!list) return;
  updateLedgerAlarmBadge(); renderSubAlert(); // 정액제 변경 즉시 배지·안내 반영
  list.innerHTML = '';
  if (!subscriptions.length) { list.innerHTML = '<div class="empty-hint">등록된 정액제가 없어요.</div>'; return; }
  for (const sub of subscriptions) {
    const li = document.createElement('li'); li.className = 'subs-item' + (sub.active ? '' : ' off');
    const info = document.createElement('div'); info.className = 'subs-info';
    const nm = document.createElement('strong'); nm.textContent = sub.name || '(이름 없음)';
    const meta = document.createElement('span');
    meta.textContent = `매월 ${sub.day}일 · ${formatWon(Number(sub.amount) || 0)}` + (sub.category ? ` · ${sub.category}` : '');
    info.append(nm, meta);
    const actions = document.createElement('div'); actions.className = 'subs-actions';
    const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'soft-btn'; tg.textContent = sub.active ? '켜짐' : '꺼짐';
    tg.addEventListener('click', () => { sub.active = !sub.active; scheduleSave(); renderSubsList(); });
    const del = document.createElement('button'); del.type = 'button'; del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => { subscriptions = subscriptions.filter((s) => s.id !== sub.id); scheduleSave(); renderSubsList(); });
    actions.append(tg, del);
    li.append(info, actions); list.appendChild(li);
  }
}
function addSubscription() {
  const name = ($('#subs-name').value || '').trim();
  const amount = Number($('#subs-amount').value) || 0;
  const day = Math.min(Math.max(1, Number($('#subs-day').value) || 1), 31);
  const category = ($('#subs-cat').value || '').trim();
  if (!name || !amount) { toast('이름과 금액을 입력하세요.'); return; }
  subscriptions.push({ id: crypto.randomUUID(), name, amount, day, category, active: true, startYm: monthKey(ymd(new Date())), postedMonths: {} });
  $('#subs-name').value = ''; $('#subs-amount').value = ''; $('#subs-day').value = ''; $('#subs-cat').value = '';
  scheduleSave();
  applySubscriptions(); // 오늘이 결제일을 이미 지났으면 즉시 이번 달 반영
  renderSubsList();
  if (currentView === 'ledger') renderLedger();
  toast('정액제를 등록했어요.');
}
// 레거시/비표준 가계부 type 정리 — 배치33에서 뺀 '빚'(debt 빌림=들어옴 / repay 상환=나감)이나
// 알 수 없는 type이 저장돼 있으면 집계서 조용히 빠지므로(지출 0으로 보임) 표준 type으로 바꿔 복구.
function migrateLedgerTypes() {
  const valid = ['income', 'expense', 'saving', 'saving_out']; // = LEDGER_TYPES (아직 선언 전일 수 있어 로컬 정의)
  let changed = false;
  for (const it of ledger || []) {
    if (!it || valid.includes(it.type)) continue;
    it.type = (it.type === 'debt') ? 'income' : 'expense'; // 빌림(들어옴)→수입, 상환/기타(나감)→지출
    changed = true;
  }
  return changed;
}
// 깨진 이미지 데이터URL 복구 — 접두사가 'data:'가 아니라 'dataata:' 등으로 망가진 경우 'data:'로 되돌림.
// (이미지 base64 주소만 대상: 멱등, http/기타 URL·빈값·비문자열은 그대로)
function fixDataUrl(s) {
  return (typeof s === 'string') ? s.replace(/^[a-z0-9.+-]*:(image\/[a-z0-9.+-]+;base64,)/i, 'data:$1') : s;
}
// 배너·스티커·메모 속 깨진 이미지 주소를 로드 시 한 번 복구. 변경 있으면 true.
function sanitizeMedia() {
  let changed = false;
  if (typeof banner === 'string') { const f = fixDataUrl(banner); if (f !== banner) { banner = f; changed = true; } }
  for (const s of stickers || []) { if (s && typeof s.src === 'string') { const f = fixDataUrl(s.src); if (f !== s.src) { s.src = f; changed = true; } } }
  for (const nt of notes || []) {
    if (nt && typeof nt.html === 'string' && /<img\b[^>]*?\bsrc=["'][a-z0-9.+-]*:image\//i.test(nt.html)) {
      const h = nt.html.replace(/(<img\b[^>]*?\bsrc=["'])([a-z0-9.+-]*:image\/[a-z0-9.+-]+;base64,)/ig, (m, p, u) => p + u.replace(/^[a-z0-9.+-]*:/, 'data:'));
      if (h !== nt.html) { nt.html = h; changed = true; }
    }
  }
  return changed;
}
function sumLedger(items, ym) {
  let income = 0, expense = 0, saving = 0, savingOut = 0;
  for (const it of items || []) {
    if (ym && monthKey(it.date) !== ym) continue;
    if (it.type === 'income') income += Number(it.amount) || 0;
    else if (it.type === 'expense') expense += Number(it.amount) || 0;
    else if (it.type === 'saving') saving += Number(it.amount) || 0;        // 적금(들어옴)
    else if (it.type === 'saving_out') savingOut += Number(it.amount) || 0; // 적금(나감)
  }
  // 적금은 잔액(수입−지출)에 영향 주지 않고 따로 집계. saving/savingOut 분리해 순적금 계산.
  return { income, expense, saving, savingOut, balance: income - expense };
}
// 한 달(ym="YYYY-MM") 투두 달성도 (순수 함수). date 없는 항목은 제외.
// 반환: { rate(0~100), done, total, doneByDay{ymd:개수}, doneItems[] }
function monthlyAchievement(todos, ym) {
  let total = 0, done = 0;
  const doneByDay = {};
  const doneItems = [];
  const [Y, M] = String(ym || '').split('-').map(Number);
  const daysInMonth = (Y && M) ? new Date(Y, M, 0).getDate() : 0;
  for (const t of todos || []) {
    if (!t) continue;
    if (t.repeat && t.repeat !== 'none') {
      // 반복 투두: 그 달의 '예정일마다' 1건, 완료는 doneDates[그 날짜]
      for (let day = 1; day <= daysInMonth; day++) {
        const ds = `${ym}-${String(day).padStart(2, '0')}`;
        if (!eventRepeatsOn(t, ds)) continue;
        total++;
        if (t.doneDates && t.doneDates[ds]) { done++; doneByDay[ds] = (doneByDay[ds] || 0) + 1; doneItems.push({ id: t.id, title: t.title, date: ds, repeat: t.repeat }); }
      }
    } else {
      const d = t.date;
      if (!d || monthKey(d) !== ym) continue;
      total++;
      if (t.done) { done++; doneByDay[d] = (doneByDay[d] || 0) + 1; doneItems.push(t); }
    }
  }
  const rate = total ? Math.round((done / total) * 100) : 0;
  return { rate, done, total, doneByDay, doneItems };
}
// 그달 내역을 구분(type: 기본 'expense')별·카테고리별로 합산 (내림차순). 빈 카테고리는 '기타'
function sumByCategory(items, ym, type) {
  // 적금(들어옴/나감)은 자기 타입만, 그 외 수입/지출은 기존대로
  const want = (type === 'income' || type === 'saving' || type === 'saving_out') ? type : 'expense';
  const map = new Map();
  for (const it of items || []) {
    const match = (it.type === want);
    if (!match) continue;
    if (ym && monthKey(it.date) !== ym) continue;
    const cat = (it.category && it.category.trim()) || ((it.type === 'saving' || it.type === 'saving_out') ? '적금' : '기타');
    map.set(cat, (map.get(cat) || 0) + (Number(it.amount) || 0));
  }
  return [...map.entries()].map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
}
// 마감까지 남은 일수(정수). 지났으면 음수.
function daysUntil(dueYmd, todayYmd) {
  const a = new Date(dueYmd + 'T00:00:00').getTime();
  const b = new Date(todayYmd + 'T00:00:00').getTime();
  return Math.round((a - b) / 86400000);
}
function ddayLabel(n) {
  if (n === 0) return 'D-DAY';
  return n > 0 ? `D-${n}` : `D+${-n}`;
}
// 그날 달력에 곁들일 투두·작업 (순수) — 투두는 date(없으면 today), 작업은 due 기준
function calSideItems(todos, works, dateStr, today) {
  // 반복 투두는 예정일마다, 날짜 없는 비반복은 오늘에 표시(목록 뷰 todoShowsOn과 동일 규칙)
  const td = (Array.isArray(todos) ? todos : []).filter((t) => t && (todoShowsOn(t, dateStr) || (!t.date && dateStr === today && (!t.repeat || t.repeat === 'none'))));
  const wk = (Array.isArray(works) ? works : []).filter((w) => w && w.due === dateStr);
  return { todos: td, works: wk };
}
// 오늘부터 거꾸로 연속 완료 일수
function computeStreak(logObj, todayYmd) {
  const log = logObj || {};
  let streak = 0;
  let d = new Date(todayYmd + 'T00:00:00');
  // 오늘 안 했으면 어제부터 카운트(연속 유지로 간주)
  const key = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  if (!log[key(d)]) d.setDate(d.getDate() - 1);
  while (log[key(d)]) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

// 숫자를 [min,max] 정수로 클램프, 숫자가 아니면 dflt (순수)
function clampInt(v, min, max, dflt) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return dflt;
  return Math.max(min, Math.min(max, n));
}

// ---- 알림(리마인더) 순수 헬퍼 ----
const DEADLINE_HOUR = 9;               // 마감 알림 시각 (전날/당일 09:00)
const LATE_WINDOW_MS = 60 * 60 * 1000; // 놓친 알림을 1시간까지는 늦게라도 발송

// 중복 방지 키 — 현재 필드로 재계산 (수정/이동 시 새 키). 과거로 바뀐 알림은 disarm으로 무음 처리.
function eventRemindKey(ev) { return `ev:${ev.id}|${ev.date}T${ev.start}|${ev.remindMin}`; }
function workRemindKey(w, slot) { return `dl:${w.id}|${w.due}|${slot}`; }
// 방금 만들거나 수정한 항목의 '이미 지난' 알림을 발송기록에 표시(무음) → 재발송 방지.
// 미래로 재설정하면 새 키가 미표시 상태라 정상적으로 그 시각에 1회 울림.
function disarmPastEventReminder(ev) {
  if (!ev) return;
  const at = eventRemindAt(ev);
  if (at != null && at <= Date.now()) firedReminders[eventRemindKey(ev)] = Date.now();
}
function disarmPastWorkReminders(w) {
  if (!w || !w.due) return;
  const now = Date.now();
  for (const slot of ['D1', 'D0']) {
    const at = deadlineRemindAt(w.due, slot);
    if (Number.isFinite(at) && at <= now) firedReminders[workRemindKey(w, slot)] = now;
  }
}
// 이벤트 알림 시각(epoch ms). remindMin 없으면 null (로컬 시간 기준)
function eventRemindAt(ev) {
  if (ev.remindMin == null || ev.remindMin === '') return null;
  const t = new Date(`${ev.date}T${ev.start}:00`).getTime();
  if (!Number.isFinite(t)) return null;
  return t - Number(ev.remindMin) * 60000;
}
// 마감 알림 시각: slot 'D1'=전날, 'D0'=당일. 시각은 설정(prefs.deadlineNotifyTime, 기본 09:00).
function deadlineRemindAt(due, slot) {
  const d = new Date(`${due}T00:00:00`);
  if (Number.isNaN(d.getTime())) return NaN;
  if (slot === 'D1') d.setDate(d.getDate() - 1);
  const t = /^(\d{1,2}):(\d{2})$/.exec(prefs && prefs.deadlineNotifyTime);
  const h = t ? Math.min(23, Number(t[1])) : DEADLINE_HOUR;
  const m = t ? Math.min(59, Number(t[2])) : 0;
  d.setHours(h, m, 0, 0);
  return d.getTime();
}
// 지금 울려야 할 알림 목록 (순수). silent=true 는 "너무 늦음 → 발송 없이 기록만"
function dueReminders(evs, dls, alrms, fired, now, notifyDl) {
  const out = [];
  const push = (key, at, title, body) => {
    if (!Number.isFinite(at) || fired[key] || now < at) return;
    if (now - at <= LATE_WINDOW_MS) out.push({ key, title, body });
    else out.push({ key, silent: true });
  };
  for (const ev of evs || []) {
    const at = eventRemindAt(ev);
    if (at != null) push(eventRemindKey(ev), at, '일정 알림', `${ev.title} · ${fmt12(ev.start)}`);
  }
  if (notifyDl) {
    for (const dl of dls || []) {
      if (!dl.due || dl.status === '완료') continue;
      push(workRemindKey(dl, 'D1'), deadlineRemindAt(dl.due, 'D1'), '마감 알림', `내일 마감: ${dl.title} (${dl.due})`);
      push(workRemindKey(dl, 'D0'), deadlineRemindAt(dl.due, 'D0'), '마감 알림', `오늘 마감: ${dl.title}`);
    }
  }
  for (const a of alrms || []) {
    if (!a || !a.at) continue;
    push('alarm:' + a.id, new Date(a.at).getTime(), '알람', a.title || '알람');
  }
  return out;
}

// ===================== 아래는 브라우저(Electron)에서만 실행 =====================
const $ = (s) => (typeof document !== 'undefined' ? document.querySelector(s) : null);

// ---- 저장 ----
let saveTimer = null;
let saveRetry = null;
let saveDirty = false; // 예약/미완료 저장이 있으면 true (종료 시 flush 판단용)
let dataLoaded = false; // init에서 로드 '성공'해야 true — 그 전/실패 시엔 저장 금지(빈 데이터로 덮어쓰기 방지)
function snapshot() {
  return { events, todos, recurring, ledger, subscriptions, noteCats, works, notes, habits, alarms, playlist, banner, bannerCfg, stickers, prefs, firedReminders };
}
function scheduleSave() {
  if (!dataLoaded) return; // 로드 완료 전엔 어떤 경로로도 저장 안 함(유실 방지)
  saveDirty = true;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    try {
      await window.api.save(snapshot());
      saveDirty = false;
      if (saveRetry) { clearTimeout(saveRetry); saveRetry = null; }
    } catch (err) {
      console.error('저장 실패:', err);
      toast('저장 실패 — 디스크 공간이나 권한을 확인하세요. 자동 재시도 중…');
      if (!saveRetry) saveRetry = setTimeout(() => { saveRetry = null; scheduleSave(); }, 5000); // 성공할 때까지 재시도
    }
  }, 250);
}

// ---- CRUD ----
function upsertEvent(data) {
  const now = new Date().toISOString();
  let target;
  if (editingId) {
    const ev = events.find((e) => e.id === editingId);
    if (ev) { Object.assign(ev, data, { updatedAt: now }); target = ev; }
  } else {
    target = { id: crypto.randomUUID(), ...data, createdAt: now, updatedAt: now };
    events.push(target);
  }
  disarmPastEventReminder(target); // 과거 시각으로 만든/바꾼 알림은 다시 안 울리게
  scheduleSave();
  render();
}
function deleteEvent(id) {
  events = events.filter((e) => e.id !== id);
  scheduleSave();
  render();
}
// 일정 복사: 같은 날짜에 똑같은 일정 하나 더 생성(새 id)
function duplicateEvent(id) {
  const ev = events.find((e) => e.id === id); if (!ev) return;
  const now = new Date().toISOString();
  events.push({ ...ev, id: crypto.randomUUID(), createdAt: now, updatedAt: now });
  scheduleSave();
  render();
  toast('일정을 복사했어요.');
}

// ---- 필터 ----
function allCategories() {
  return [...new Set(events.map((e) => e.category).filter(Boolean))].sort();
}
// 색 관리: 일정들의 '제목' 목록(중복 제거). 지금 일정은 카테고리 없이 제목만 있어서 제목으로 묶음.
// ym('YYYY-MM')을 주면 그 달에 '뜨는' 일정(반복·연박·예외날 반영)의 제목만 — 한달 기준 색 관리.
function distinctEventTitles(ym) {
  let list = events;
  if (ym) {
    const days = daysInMonthOf(ym);
    list = events.filter((e) => {
      for (let d = 1; d <= days; d++) {
        if (eventCoversDate(e, `${ym}-${String(d).padStart(2, '0')}`)) return true;
      }
      return false;
    });
  }
  return [...new Set(list.map((e) => (e.title || '').trim()).filter(Boolean))].sort();
}
// 지금 달력이 보고 있는 달 키('YYYY-MM') — 월간뷰는 miniMonth, 주간뷰는 보는 주가 속한 달
function currentCalMonthKey() {
  return monthKey(ymd(calMode === 'month' ? miniMonth : weekStart));
}
// 이벤트가 이 날짜에 뜨는지 — 반복이면 규칙대로(시작일 이후), 아니면 그 날짜만.
function eventRepeatsOn(ev, dayYmd) {
  if (ev.exDates && ev.exDates.indexOf(dayYmd) !== -1) return false; // '이 날짜만 삭제'로 제외된 날
  const rep = ev.repeat || 'none';
  if (rep === 'none') return ev.date === dayYmd;
  if (dayYmd < ev.date) return false; // 시작일 이전엔 안 뜸
  const d = new Date(dayYmd + 'T00:00:00'), base = new Date(ev.date + 'T00:00:00');
  switch (rep) {
    case 'daily': return true;
    case 'weekday': { const w = d.getDay(); return w >= 1 && w <= 5; }
    case 'weekly': return d.getDay() === base.getDay();   // 시작일과 같은 요일
    case 'monthly': return d.getDate() === base.getDate(); // 시작일과 같은 날짜
    default: return true;
  }
}
// 연박(종료일) 포함 — 이 날짜에 일정이 걸쳐 있는지. 연박은 시작~종료 매일(예외날짜 제외), 그 외엔 반복규칙.
function eventCoversDate(ev, dayYmd) {
  if (ev.endDate && (!ev.repeat || ev.repeat === 'none')) {
    if (ev.exDates && ev.exDates.indexOf(dayYmd) !== -1) return false;
    return dayYmd >= ev.date && dayYmd <= ev.endDate;
  }
  return eventRepeatsOn(ev, dayYmd);
}
function visibleEventsForDate(dateStr) {
  const q = searchText.trim().toLowerCase();
  return events.filter((e) => {
    if (!eventCoversDate(e, dateStr)) return false;
    if (catFilter !== 'all' && e.category !== catFilter) return false;
    if (q && !`${e.title} ${e.notes}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

// v1.14.5: 기존 '반복 목록'(종일 반복) → 반복 일정으로 1회 이전 (기본 09~10시, 사용자가 편집 가능)
function migrateRecurringToEvents() {
  if (!Array.isArray(recurring) || !recurring.length) return;
  const today = ymd(new Date());
  const now = new Date().toISOString();
  for (const r of recurring) {
    events.push({ id: (r.id || crypto.randomUUID()), title: r.title || '반복', date: today, start: '09:00', end: '10:00', repeat: r.rule || 'daily', createdAt: now, updatedAt: now });
  }
  recurring = [];
  scheduleSave();
}

// ---- 렌더 ----
function render() {
  if (currentView !== 'calendar') return; // 달력이 안 보이면 전체 재빌드 생략(성능) — 탭 전환 시 showView가 다시 render함
  renderCatFilters();
  renderCatDatalist();
  document.querySelectorAll('#cal-mode .seg-btn').forEach((b) => b.classList.toggle('on', b.dataset.mode === calMode));
  const monthMode = (calMode === 'month');
  const calEl = $('#calendar'); if (calEl) calEl.hidden = monthMode;
  const monEl = $('#cal-month'); if (monEl) monEl.hidden = !monthMode;
  if (monthMode) {
    $('#week-label').textContent = `${miniMonth.getFullYear()}년 ${miniMonth.getMonth() + 1}월`;
    renderMonth();
  } else {
    const wk = Math.round((weekStart - startOfWeek(new Date())) / (7 * 864e5));
    const rel = wk === 0 ? '이번주' : wk === 1 ? '다음주' : wk === -1 ? '지난주' : wk > 0 ? `${wk}주 후` : `${-wk}주 전`;
    $('#week-label').textContent = `${rel} · ${weekRangeLabel(weekStart)}`;
    renderHead();
    renderWeekAllDay();
    renderGutter();
    renderDays();
    renderNowLine();
  }
  refreshEventDetail(); // 선택한 일정이 바뀌거나 사라졌으면 상세 패널 갱신/닫기
}

function renderCatFilters() {
  const el = $('#cat-filters');
  const cats = allCategories();
  if (catFilter !== 'all' && !cats.includes(catFilter)) catFilter = 'all';
  el.innerHTML = '';
  const mk = (label, val) => {
    const b = document.createElement('button');
    b.className = 'pill' + (catFilter === val ? ' active' : '');
    b.textContent = val === 'all' ? '전체' : label;
    b.dataset.cat = val;
    b.addEventListener('click', () => { catFilter = val; render(); });
    return b;
  };
  el.appendChild(mk('All', 'all'));
  for (const c of cats) el.appendChild(mk(c, c));
}

// ---- 일정 카테고리 색 관리 모달 ----
function openCatColorModal() {
  const m = $('#catcolor-modal'); if (!m) return;
  renderCatColorList();
  m.hidden = false;
}
function closeCatColorModal() { const m = $('#catcolor-modal'); if (m) m.hidden = true; }
// 한 행(스와치 + 이름 + 파스텔 프리셋 + 직접 색) 만들어 반환. onPick(색) = 적용, swBg() = 현재 색
function makeColorRow(label, initialColor, onPick) {
  const row = document.createElement('div'); row.className = 'catcolor-row';
  const sw = document.createElement('span'); sw.className = 'catcolor-sw';
  const nm = document.createElement('span'); nm.className = 'catcolor-name'; nm.textContent = label;
  const col = document.createElement('input'); col.type = 'color'; col.className = 'cat-color-input';
  const bg = initialColor;
  sw.style.background = bg;
  col.value = /^#[0-9a-fA-F]{6}$/.test(bg) ? bg : '#cccccc';
  const apply = (c) => { sw.style.background = c; onPick(c); };
  // 직접 선택: input(드래그 중)엔 재렌더 없이 라이브 반영(피커 유지)
  col.addEventListener('input', () => apply(col.value));
  row.append(sw, nm, col);
  // 파스텔 프리셋 줄 — 클릭 시 피커 값도 맞추고 적용
  attachPresets(col, (c) => { col.value = c; apply(c); });
  return row;
}
function renderCatColorList() {
  const box = $('#catcolor-list'); if (!box) return;
  box.innerHTML = '';
  // 한달 기준: 지금 달력에서 보고 있는 달의 일정만
  const ym = currentCalMonthKey();
  const [yy, mm] = ym.split('-');
  const monthLabel = `${yy}년 ${Number(mm)}월`;
  const mEl = $('#catcolor-month'); if (mEl) mEl.textContent = monthLabel;
  // 맨 위: 투두리스트 색(전체 투두 공통, 월과 무관하게 항상 표시)
  box.appendChild(makeColorRow('투두리스트', todoChipColor(), (c) => {
    prefs.todoColor = c; scheduleSave(); render();
  }));
  // 투두리스트 바로 아래: 작업 관리 색(전체 작업 공통)
  box.appendChild(makeColorRow('작업 관리', workChipColor(), (c) => {
    prefs.workColor = c; scheduleSave(); render();
  }));
  // 아래: 그 달에 뜨는 일정 제목별
  const titles = distinctEventTitles(ym);
  if (!titles.length) {
    const hint = document.createElement('div'); hint.className = 'empty-hint';
    hint.textContent = `${monthLabel}에 색을 바꿀 일정이 없어요. 달력에서 달을 넘기거나 일정을 추가해보세요.`;
    box.appendChild(hint);
    return;
  }
  // 일정 (제목별): 제목 색을 바꾸면 그 제목의 모든 일정에 반영
  for (const t of titles) {
    const first = events.find((e) => (e.title || '').trim() === t);
    const bg = first ? eventColors(first)[0] : '#cccccc';
    const row = makeColorRow(t, bg, (c) => {
      let n = 0;
      for (const e of events) { if ((e.title || '').trim() === t) { e.color = c; e.updatedAt = new Date().toISOString(); n++; } }
      if (n) { scheduleSave(); render(); }
    });
    box.appendChild(row);
  }
}

// ---- 가계부 색 관리 모달 (종류별: 정액제·수입·지출·적금) ----
function openLedgerColorModal() {
  const m = $('#ledger-color-modal'); if (!m) return;
  renderLedgerColorList();
  m.hidden = false;
}
function closeLedgerColorModal() { const m = $('#ledger-color-modal'); if (m) m.hidden = true; }
function renderLedgerColorList() {
  const box = $('#ledger-color-list'); if (!box) return;
  box.innerHTML = '';
  for (const b of LEDGER_BUCKETS) {
    const row = makeColorRow(b.label, ledgerColor(b.key), (c) => {
      if (!prefs.ledgerColors) prefs.ledgerColors = {};
      prefs.ledgerColors[b.key] = c;
      scheduleSave();
      renderLedger();
    });
    box.appendChild(row);
  }
}

function renderCatDatalist() {
  const el = $('#cat-list');
  el.innerHTML = '';
  for (const c of allCategories()) {
    const o = document.createElement('option');
    o.value = c;
    el.appendChild(o);
  }
}

function renderHead() {
  const calHead = $('#cal-head');
  const today = ymd(new Date());
  calHead.querySelectorAll('.day-head').forEach((n) => n.remove());
  weekDates(weekStart).forEach((d, i) => {
    const el = document.createElement('div');
    el.className = 'day-head' + (ymd(d) === today ? ' today' : '');
    el.textContent = String(d.getDate());
    calHead.appendChild(el);
  });
}

function renderGutter() {
  const timeGutter = $('#time-gutter');
  timeGutter.innerHTML = '';
  const totalH = (DAY_END - DAY_START) * HOUR_HEIGHT;
  timeGutter.style.height = `${totalH}px`;
  for (let h = DAY_START; h <= DAY_END; h++) {
    const lbl = document.createElement('div');
    lbl.className = 'time-label';
    lbl.style.top = `${(h - DAY_START) * HOUR_HEIGHT}px`;
    lbl.textContent = `${String(h).padStart(2, '0')}:00`;
    timeGutter.appendChild(lbl);
  }
}

function renderDays() {
  const dayCols = $('#day-cols');
  const today = ymd(new Date());
  const totalH = (DAY_END - DAY_START) * HOUR_HEIGHT;
  dayCols.innerHTML = '';
  dayCols.style.height = `${totalH}px`;
  const tmpl = $('#event-template');

  weekDates(weekStart).forEach((d) => {
    const dateStr = ymd(d);
    const col = document.createElement('div');
    col.className = 'day-col' + (dateStr === today ? ' today' : '');
    col.dataset.date = dateStr; // 빈칸 우클릭(새 일정 추가)용 날짜

    for (let h = DAY_START; h <= DAY_END; h++) {
      const line = document.createElement('div');
      line.className = 'hour-line';
      line.style.top = `${(h - DAY_START) * HOUR_HEIGHT}px`;
      col.appendChild(line);
    }

    // 빈 곳 클릭 → 새 이벤트 (15분 단위 스냅)
    col.addEventListener('click', (e) => {
      if (e.target !== col && !e.target.classList.contains('hour-line')) return;
      const rect = col.getBoundingClientRect();
      const y = e.clientY - rect.top;
      let mins = DAY_START * 60 + Math.round((y / HOUR_HEIGHT) * 60 / 15) * 15;
      mins = Math.min(Math.max(mins, DAY_START * 60), DAY_END * 60 - 60);
      openModal(null, { date: dateStr, start: minutesToLabel(mins), end: minutesToLabel(mins + 60) });
    });

    for (const ev of visibleEventsForDate(dateStr)) {
      const startM = timeToMinutes(ev.start);
      const endM = Math.max(timeToMinutes(ev.end), startM + 20);
      const top = minutesToTop(startM);
      const height = ((endM - startM) / 60) * HOUR_HEIGHT;
      const [bg, fg] = eventColors(ev);

      const node = tmpl.content.firstElementChild.cloneNode(true);
      node.style.top = `${Math.max(top, 0)}px`;
      node.style.height = `${Math.max(height - 4, 20)}px`;
      node.style.setProperty('--ev-bg', bg);
      node.style.setProperty('--ev-fg', fg);
      if (ev.confirmed) node.classList.add('confirmed');
      if (height < 44) node.classList.add('compact');
      node.querySelector('.event-title').textContent = ev.title;
      node.querySelector('.event-time').textContent = `${fmt12(ev.start)} - ${fmt12(ev.end)}`;
      node.dataset.id = ev.id;
      node.addEventListener('click', (e) => { e.stopPropagation(); showEventDetail(ev.id); });
      const rz = document.createElement('div'); rz.className = 'event-resize'; rz.title = '드래그로 길이 조절'; node.appendChild(rz);
      col.appendChild(node);
    }

    dayCols.appendChild(col);
  });
}

function renderNowLine() {
  const dayCols = $('#day-cols');
  if (!dayCols) return;
  document.querySelectorAll('.now-line').forEach((n) => n.remove());
  const now = new Date();
  const todayStr = ymd(now);
  const cols = dayCols.querySelectorAll('.day-col');
  weekDates(weekStart).forEach((d, i) => {
    if (ymd(d) !== todayStr) return;
    const mins = now.getHours() * 60 + now.getMinutes();
    if (mins < DAY_START * 60 || mins > DAY_END * 60) return;
    const line = document.createElement('div');
    line.className = 'now-line';
    line.dataset.time = minutesToLabel(mins);
    line.style.top = `${minutesToTop(mins)}px`;
    cols[i] && cols[i].appendChild(line);
  });
}

// ---- 월간 달력 (전체 보기) ----
function renderMonth() {
  const grid = $('#cal-month-grid'); if (!grid) return;
  setDowHeader($('#cal-month-dow'), prefs.weekStart);
  const y = miniMonth.getFullYear(), m = miniMonth.getMonth();
  grid.innerHTML = '';
  const today = ymd(new Date());
  for (const c of monthGrid(y, m)) {
    const cellYmd = `${c.y}-${String(c.m + 1).padStart(2, '0')}-${String(c.d).padStart(2, '0')}`;
    const cell = document.createElement('div');
    cell.className = 'cal-cell' + (c.inMonth ? '' : ' out') + (cellYmd === today ? ' today' : '');
    cell.dataset.ymd = cellYmd; // 빈칸 우클릭(새 일정 추가)용 날짜
    const num = document.createElement('div'); num.className = 'cal-cell-num'; num.textContent = c.d;
    cell.appendChild(num);
    const evs = visibleEventsForDate(cellYmd);
    const { todos: ctd, works: cwk } = calSideItems(todos, works, cellYmd, today);
    const CAP = 4;
    let shown = 0;
    for (const ev of evs) {
      if (shown >= CAP) break;
      const [bg, fg] = eventColors(ev);
      const chip = document.createElement('div'); chip.className = 'cal-chip';
      chip.style.background = bg; chip.style.color = fg;
      const multi = ev.endDate && (!ev.repeat || ev.repeat === 'none');
      if (multi) {
        chip.classList.add('cal-span');
        const isStart = cellYmd === ev.date, isEnd = cellYmd === ev.endDate;
        if (isStart) chip.classList.add('is-start');
        if (isEnd) chip.classList.add('is-end');
        if (!isStart && !isEnd) chip.classList.add('is-mid');
        // 제목은 시작일 또는 주 시작 칸에만(이어진 막대 느낌, 나머지는 색 띠)
        const dow = new Date(cellYmd + 'T00:00:00').getDay();
        const showTitle = isStart || dow === (prefs.weekStart === 0 ? 0 : 1);
        chip.textContent = showTitle ? ev.title : ' ';
      } else {
        chip.textContent = ev.title;
      }
      chip.title = `${fmt12(ev.start)} ${ev.title}`;
      chip.dataset.id = ev.id; chip.dataset.kind = 'event';
      chip.addEventListener('click', (e) => { e.stopPropagation(); showEventDetail(ev.id); });
      chip.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); showEventCtxMenu(ev.id, e.clientX, e.clientY, cellYmd); });
      // 월간: 칩을 끌어서 다른 날짜 칸으로 이동 (enableMonthEventDrag가 #cal-month-grid에 위임 처리)
      cell.appendChild(chip); shown++;
    }
    for (const t of ctd) {
      if (shown >= CAP) break;
      const chip = document.createElement('div'); chip.className = 'cal-chip cal-chip-todo' + (todoIsDone(t, cellYmd) ? ' done' : '');
      chip.textContent = '✓ ' + (t.title || '');
      chip.title = '할 일 · ' + (t.title || '');
      chip.style.background = todoChipColor(); chip.style.color = idealText(todoChipColor()); // 투두 색(색 관리에서 변경)
      chip.dataset.id = t.id; chip.dataset.kind = 'todo'; // 끌어서 날짜 이동
      chip.addEventListener('click', (e) => { e.stopPropagation(); selectedDay = cellYmd; activateNavByTarget('todos'); });
      cell.appendChild(chip); shown++;
    }
    for (const w of cwk) {
      if (shown >= CAP) break;
      const dd = w.due ? ' ' + ddayLabel(daysUntil(w.due, today)) : '';
      const chip = document.createElement('div'); chip.className = 'cal-chip cal-chip-work' + (w.done ? ' done' : '');
      chip.textContent = (w.title || '') + dd;
      chip.title = '작업 · ' + (w.title || '');
      chip.style.background = workChipColor(); chip.style.color = idealText(workChipColor()); // 작업 색(색 관리에서 변경)
      chip.dataset.id = w.id; chip.dataset.kind = 'work'; // 끌어서 마감일 이동
      chip.addEventListener('click', (e) => { e.stopPropagation(); activateNavByTarget('deadlines'); });
      cell.appendChild(chip); shown++;
    }
    const total = evs.length + ctd.length + cwk.length;
    if (total > CAP) { const more = document.createElement('div'); more.className = 'cal-more'; more.textContent = `+${total - CAP}개`; cell.appendChild(more); }
    // 날짜칸 클릭 → 그 주로 이동 + 이번주로 전환
    cell.addEventListener('click', () => { selectedDay = cellYmd; weekStart = startOfWeek(new Date(c.y, c.m, c.d)); calMode = 'week'; prefs.calMode = 'week'; scheduleSave(); render(); });
    grid.appendChild(cell);
  }
}

// 주간표 상단 '종일' 줄 — 요일별로 그날의 투두·작업(및 반복)을 칩으로 (없으면 숨김)
function renderWeekAllDay() {
  const strip = $('#cal-allday'); if (!strip) return;
  strip.innerHTML = '';
  const gut = document.createElement('div'); gut.className = 'allday-gutter'; gut.textContent = '종일';
  strip.appendChild(gut);
  const today = ymd(new Date());
  let any = false;
  weekDates(weekStart).forEach((d) => {
    const dateStr = ymd(d);
    const cell = document.createElement('div'); cell.className = 'allday-cell';
    for (const r of recurring) {
      if (!recurringDueOn(r.rule, dateStr)) continue;
      any = true;
      const chip = document.createElement('div'); chip.className = 'allday-chip';
      chip.textContent = r.title; chip.title = '반복';
      cell.appendChild(chip);
    }
    const { todos: td, works: wk } = calSideItems(todos, works, dateStr, today);
    for (const t of td) {
      any = true;
      const chip = document.createElement('div'); chip.className = 'allday-chip allday-todo' + (todoIsDone(t, dateStr) ? ' done' : '');
      chip.textContent = '✓ ' + (t.title || ''); chip.title = '할 일 · ' + (t.title || '');
      chip.style.background = todoChipColor(); chip.style.color = idealText(todoChipColor()); // 투두 색
      chip.addEventListener('click', () => { selectedDay = dateStr; activateNavByTarget('todos'); });
      cell.appendChild(chip);
    }
    for (const w of wk) {
      any = true;
      const dd = w.due ? ' ' + ddayLabel(daysUntil(w.due, today)) : '';
      const chip = document.createElement('div'); chip.className = 'allday-chip allday-work' + (w.done ? ' done' : '');
      chip.textContent = (w.title || '') + dd; chip.title = '작업 · ' + (w.title || '');
      chip.style.background = workChipColor(); chip.style.color = idealText(workChipColor()); // 작업 색
      chip.addEventListener('click', () => { activateNavByTarget('deadlines'); });
      cell.appendChild(chip);
    }
    strip.appendChild(cell);
  });
  strip.hidden = !any;
}

// 일정 모달: 색 스와치. 일정마다 직접 색을 지정하므로 항상 활성(카테고리 없어도 가능).
// 사용자가 색을 직접 고르면(colorTouched) 그 색을 유지, 아니면 카테고리색을 힌트로 보여줌.
let colorTouched = false;
function syncCatColorPicker() {
  const catEl = $('#f-category'), colEl = $('#f-cat-color');
  if (!catEl || !colEl) return;
  colEl.disabled = false;              // 항상 활성
  if (colorTouched) return;            // 직접 고른 색은 카테고리 바꿔도 유지
  const cat = (catEl.value || '').trim();
  const bg = cat ? categoryColor(cat)[0] : '#8a8f98';
  colEl.value = /^#[0-9a-fA-F]{6}$/.test(bg) ? bg : '#8a8f98';
}

// ---- 모달 ----
function openModal(id, prefill) {
  editingId = id || null;
  const ev = id ? events.find((e) => e.id === id) : null;
  $('#modal-title').textContent = ev ? '일정 수정' : '일정 추가';
  $('#delete-event-btn').hidden = !ev;

  $('#f-title').value = ev ? ev.title : '';
  $('#f-date').value = ev ? ev.date : (prefill && prefill.date) || ymd(new Date());
  $('#f-start').value = ev ? ev.start : (prefill && prefill.start) || '09:00';
  $('#f-end').value = ev ? ev.end : (prefill && prefill.end) || '10:00';
  $('#f-category').value = ev ? ev.category : '';
  $('#f-confirmed').checked = ev ? !!ev.confirmed : false;
  $('#f-notes').value = ev ? ev.notes : '';
  const fr = $('#f-remind'); if (fr) fr.value = (ev && ev.remindMin != null) ? String(ev.remindMin) : '';
  const rp = $('#f-repeat'); if (rp) rp.value = (ev && ev.repeat) ? ev.repeat : 'none';
  const fed = $('#f-end-date'); if (fed) fed.value = (ev && ev.endDate) ? ev.endDate : '';
  // 일정 색: 이 일정에 직접 지정한 색이 있으면 그 색으로, 없으면 카테고리색 힌트
  colorTouched = !!(ev && ev.color && /^#[0-9a-fA-F]{6}$/.test(ev.color));
  const fcc = $('#f-cat-color'); if (fcc && colorTouched) fcc.value = ev.color;
  syncCatColorPicker(); // 색 스와치 동기화(colorTouched면 유지)

  renderAlarms();    // 모달 안 알람 목록
  $('#modal').hidden = false;
  setTimeout(() => $('#f-title').focus(), 30);
}
function closeModal() { $('#modal').hidden = true; editingId = null; }

// ---- 일정 클릭 → 옆 상세 패널 (모달 대신 가볍게) ----
let selectedEventId = null;
const REPEAT_LABEL = { none: '안 함', daily: '매일', weekday: '평일', weekly: '매주', monthly: '매월' };
const REMIND_LABEL = { '0': '정각', '5': '5분 전', '10': '10분 전', '30': '30분 전', '60': '1시간 전', '1440': '1일 전' };
function eventDateLabel(s) {
  const p = String(s || '').split('-').map(Number);
  if (p.length !== 3 || !p[0]) return s || '';
  const d = new Date(p[0], p[1] - 1, p[2]);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  return `${p[0]}년 ${p[1]}월 ${p[2]}일 (${wd})`;
}
function showEventDetail(id) {
  const ev = events.find((e) => e.id === id);
  const panel = $('#schedule-detail'); if (!panel) return;
  if (!ev) { closeEventDetail(); return; }
  selectedEventId = id;
  const [bg, fg] = eventColors(ev);
  const row = (label, valueHtml) => `<div class="sd-row"><span class="sd-lab">${label}</span><span class="sd-val">${valueHtml}</span></div>`;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  $('#sd-title').textContent = ev.title || '(제목 없음)';
  const parts = [];
  parts.push(row('날짜', esc(eventDateLabel(ev.date))));
  parts.push(row('시간', `${esc(fmt12(ev.start))} – ${esc(fmt12(ev.end))}`));
  if (ev.category) parts.push(row('분류', `<span class="sd-cat" style="background:${bg};color:${fg}">${esc(ev.category)}</span>`));
  if (ev.repeat && ev.repeat !== 'none') parts.push(row('반복', esc(REPEAT_LABEL[ev.repeat] || ev.repeat)));
  if (ev.remindMin != null && ev.remindMin !== '') parts.push(row('알림', esc(REMIND_LABEL[String(ev.remindMin)] || (ev.remindMin + '분 전'))));
  if (ev.confirmed) parts.push(row('상태', '<span class="sd-confirmed">확정</span>'));
  if (ev.notes) parts.push(`<div class="sd-memo">${esc(ev.notes)}</div>`);
  $('#sd-body').innerHTML = parts.join('');
  panel.hidden = false;
}
function closeEventDetail() {
  selectedEventId = null;
  const panel = $('#schedule-detail'); if (panel) panel.hidden = true;
}
// 재렌더 후 선택된 일정이 사라졌으면 패널 닫기 (삭제/옮기기/날짜변경 대응)
function refreshEventDetail() {
  if (selectedEventId == null) return;
  if (events.some((e) => e.id === selectedEventId)) showEventDetail(selectedEventId);
  else closeEventDetail();
}

// ---- 창 셸 (커스텀 타이틀바 / 투명도 / 블러 / 배율) ----
let materialOk = false; // 이 OS에서 미카/아크릴 지원 여부 (window:getState로 확인)

// 창 투명도·흐림을 CSS 표면 알파로 반영 (창 자체가 transparent라 실제 바탕화면이 비침).
// 페이지(여백)는 더 강하게 비치고(하한 낮음), 표면(사이드바/본문)은 글자 뒤 최소 대비를 위해
// 덜 비치게(하한 높음) 한다. 글자는 여기에 더해 text-shadow로 항상 또렷하게 보호.
function applyGlassCss() {
  const root = document.documentElement;
  // 불투명 모드: 표면을 100% 불투명 + 각진 모서리로 강제(즉시 전환, 창은 계속 투명이지만 완전 솔리드처럼 보임)
  if (!prefs.windowTransparent) {
    root.classList.add('app-opaque');
    root.classList.remove('glass-frost');
    root.style.setProperty('--bg-opaque', '100%');
    root.style.setProperty('--surface-opaque', '100%');
    root.style.setProperty('--glass-blur', '0px');
    return;
  }
  root.classList.remove('app-opaque');
  const r = document.documentElement.style;
  // 뿌연 유리(프로스트): 네이티브 재질 없이 CSS 우윳빛 막 → 바탕 은은히 비침, 깜빡임 없음(재질 안 켬)
  if (prefs.backgroundMaterial === 'frost') {
    root.classList.add('glass-frost');
    const op = clampInt(prefs.windowOpacity, 15, 100, 100);
    const fog = clampInt(prefs.blurIntensity, 0, 100, 30); // 위에 얹는 유리 질감 농도(미카 블러는 고정)
    r.setProperty('--bg-opaque', Math.max(Math.round(op * 0.3), 12) + '%');        // 가볍게 → 네이티브 미카 블러가 비쳐 보임
    r.setProperty('--surface-opaque', Math.max(Math.round(op * 0.6), 45) + '%');
    r.setProperty('--frost-veil', (4 + Math.round(fog * 0.3)) + '%');             // 4~34% 가벼운 유리 질감(미카 위에)
    r.setProperty('--glass-blur', '0px');
    return;
  }
  root.classList.remove('glass-frost');
  // '블러 강도'(0~100)는 재질(미카/아크릴)과 무관하게 항상 적용 — 실제 블러 + 비침을 함께 키움
  const base = clampInt(prefs.windowOpacity, 15, 100, 100);           // 15~100
  const extra = clampInt(prefs.blurIntensity, 0, 100, 30);            // 0~100
  const bg = Math.max(base - extra, 4);                      // 페이지 여백: 하한 4%
  const surface = Math.max(base - Math.round(extra * 0.6), 12); // 표면: 하한 12%(가독성은 text-shadow로 보호)
  r.setProperty('--bg-opaque', bg + '%');
  r.setProperty('--surface-opaque', surface + '%');
  r.setProperty('--glass-blur', Math.round(extra * 0.28) + 'px'); // 0~100 → 0~28px 실제 backdrop 블러
}
// 글씨 크기(%) — 레이아웃은 그대로, 폰트만 배율 (styles.css의 font-size가 전부 calc(Npx * var(--fs)))
function applyFontScale() {
  const v = clampInt(prefs.fontScale, 85, 130, 100);
  document.documentElement.style.setProperty('--fs', String(v / 100));
}
// ---- 사용자 지정 글꼴 ----
let userFontList = []; // [{name, file, dataUrl}] — userData/fonts 목록
let loadedFontNames = new Set(); // 이미 document.fonts에 등록한 글꼴 이름
// 파일 확장자 → @font-face format() 값 (순수)
function fontFormat(file) {
  const e = String(file || '').toLowerCase().split('.').pop();
  return e === 'otf' ? 'opentype' : e === 'woff' ? 'woff' : e === 'woff2' ? 'woff2' : 'truetype';
}
// 번들 손글씨 글꼴 이름 — 드문 한글이 빈 글리프라 입력칸엔 쓰지 않는다.
const MARKER_FONT = 'Hakgyoansim Boardmarker';
// 선택한 글꼴을 --app-font로 적용 ('' = 기본 또렷한 한글 글꼴로 폴백)
function applyFont() {
  const f = prefs.activeFont;
  const root = document.documentElement.style;
  if (f) {
    const q = `'${String(f).replace(/'/g, '')}'`;
    root.setProperty('--app-font', q);
    if (f === MARKER_FONT) {
      // 손글씨는 표시에만 쓰고, 입력칸은 또렷한 글꼴 유지(조합 중/드문 글자 안 보임 방지)
      root.removeProperty('--input-font');
    } else {
      // 그 외 사용자 글꼴은 (한글 지원 글꼴이므로) 입력칸에도 적용
      root.setProperty('--input-font', q);
    }
  } else {
    root.removeProperty('--app-font');
    // 기본으로 복귀 → 표시·입력 모두 CSS 기본 한글 완전지원 글꼴 사용
    root.removeProperty('--input-font');
  }
}
// 사용자 글꼴을 CSS Font Loading API로 로드 (data: URL + format 힌트). 실패 시 토스트로 알림.
async function loadUserFonts() {
  if (window.api.font && window.api.font.list) {
    try { const r = await window.api.font.list(); userFontList = (r && r.ok && Array.isArray(r.fonts)) ? r.fonts : []; }
    catch (_) { userFontList = []; }
  }
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  let addedAny = false;
  for (const f of userFontList) {
    if (!f || !f.dataUrl || loadedFontNames.has(f.name)) continue;
    try {
      const face = await new FontFace(String(f.name), `url(${f.dataUrl}) format('${fontFormat(f.file)}')`).load();
      document.fonts.add(face);
      loadedFontNames.add(f.name);
      addedAny = true;
    } catch (_) { toast('이 글꼴은 불러올 수 없어요: ' + (f.name || '')); }
  }
  if (addedAny) applyFont(); // 새 글꼴 로드됨 → 활성 글꼴이면 재적용(리플로우)
}
// 설정 모달의 글꼴 목록 렌더 (기본 + 사용자 추가분, 추가분엔 삭제 ×)
function renderFontSettings() {
  const list = $('#font-list'); if (!list) return;
  list.innerHTML = '';
  const mk = (name, file) => {
    const row = document.createElement('div');
    row.className = 'font-row' + (((prefs.activeFont || '') === (name || '')) ? ' active' : '');
    const pick = document.createElement('button'); pick.type = 'button'; pick.className = 'font-pick';
    pick.textContent = name ? (name === MARKER_FONT ? '손글씨 (보드마커)' : name) : '기본 글꼴';
    if (name) pick.style.fontFamily = `'${String(name).replace(/'/g, '')}'`;
    pick.addEventListener('click', () => { prefs.activeFont = name || ''; applyFont(); scheduleSave(); renderFontSettings(); });
    row.appendChild(pick);
    if (file) {
      const del = document.createElement('button'); del.type = 'button'; del.className = 'font-del'; del.textContent = '×'; del.title = '글꼴 삭제';
      del.addEventListener('click', async () => {
        if (window.api.font && window.api.font.delete) await window.api.font.delete(file);
        loadedFontNames.delete(name); // 재추가 시 다시 로드되도록 캐시 정리
        try { const rm = []; document.fonts.forEach((ff) => { if (ff.family === name) rm.push(ff); }); rm.forEach((ff) => document.fonts.delete(ff)); } catch (_) {}
        if ((prefs.activeFont || '') === (name || '')) { prefs.activeFont = ''; applyFont(); }
        await loadUserFonts(); scheduleSave(); renderFontSettings();
      });
      row.appendChild(del);
    }
    list.appendChild(row);
  };
  mk('', ''); // 기본(또렷한 한글 글꼴)
  mk(MARKER_FONT, ''); // 번들 손글씨(보드마커) — 삭제 불가(file 없음)
  for (const f of userFontList) mk(f.name, f.file);
}
// 저장된 셸 설정을 네이티브 창에 재적용 (시작 시 main이 적용한 값과 동기화 + 미지원 OS 자가치유)
async function applyShell() {
  if (!(window.api && window.api.win)) return;
  try {
    const st = await window.api.win.getState();
    materialOk = !!(st && st.materialSupported);
    document.body.classList.toggle('is-max', !!(st && st.maximized));
  } catch (_) {}
  // 진짜 배경 블러 = 미카뿐(아크릴은 깜빡임이라 제거). '미카'·'뿌연' 둘 다 네이티브 미카 사용.
  if (prefs.backgroundMaterial === 'mica' || prefs.backgroundMaterial === 'frost') {
    const r = await window.api.win.setMaterial('mica').catch(() => null);
    // 미카 미지원(Win10 등): 순수 '미카'는 none으로 자가치유, '뿌연'은 CSS 질감으로 유지
    if ((!r || !r.ok) && prefs.backgroundMaterial === 'mica') prefs.backgroundMaterial = 'none';
  }
  window.api.win.setUiScale(prefs.uiScale);
  applyGlassCss(); // 투명도는 이제 네이티브가 아니라 CSS로 (win.setOpacity 미사용)
}
// 설정 모달의 창/화면 컨트롤을 현재 prefs와 동기화
function syncShellControls() {
  const tr = $('#w-transparent'); if (tr) tr.checked = !!prefs.windowTransparent;
  const op = $('#w-opacity'), ov = $('#w-opacity-val'), oh = $('#w-opacity-hint');
  if (op) { op.value = String(prefs.windowOpacity); op.disabled = !prefs.windowTransparent; } // 투명 효과 꺼짐 → 투명도 무의미
  if (ov) ov.textContent = prefs.windowOpacity + '%';
  if (oh) oh.hidden = true;
  const gl = $('#w-glass'), gv = $('#w-glass-val');
  if (gl) gl.value = String(prefs.blurIntensity);
  if (gv) gv.textContent = prefs.blurIntensity + '%';
  const sc = $('#w-scale'), sv = $('#w-scale-val');
  if (sc) sc.value = String(prefs.uiScale);
  if (sv) sv.textContent = prefs.uiScale + '%';
  const fsc = $('#w-fontscale'), fsv = $('#w-fontscale-val');
  if (fsc) fsc.value = String(prefs.fontScale);
  if (fsv) fsv.textContent = prefs.fontScale + '%';
  const seg = $('#w-material');
  if (seg) seg.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('on', b.dataset.m === prefs.backgroundMaterial);
    // 미카/아크릴만 네이티브 지원 필요 (없음·뿌연은 CSS라 항상 사용 가능)
    const unsupported = (b.dataset.m === 'mica' || b.dataset.m === 'acrylic') && !materialOk;
    b.disabled = unsupported;
    b.title = unsupported ? 'Windows 11(22H2 이상)에서만 지원돼요.' : '';
  });
  const dn = $('#pref-deadline-notify'); if (dn) dn.checked = prefs.notifyDeadlines !== false;
  const dt = $('#pref-deadline-time'); if (dt) dt.value = prefs.deadlineNotifyTime || '09:00';
  const hst = $('#pref-hide-sticker-tools'); if (hst) hst.checked = !!prefs.hideStickerTools;
  const al = $('#pref-auto-launch'); if (al) al.checked = !!prefs.autoLaunch;
  const ac = $('#pref-todo-autocarry'); if (ac) ac.checked = (prefs.autoCarry !== false);
  const wsSeg = $('#pref-weekstart');
  if (wsSeg) wsSeg.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('on', Number(b.dataset.ws) === (prefs.weekStart === 0 ? 0 : 1)));
}

// ---- 드래그로 순서 바꾸기 (꾹 눌러 롱프레스) ----
// 화면에 보이는(필터된) 항목만 새 순서로 재배열, 화면 밖 항목은 원위치 유지 (순수)
function reorderByIds(arr, orderedVisibleIds) {
  if (!Array.isArray(arr)) return arr;
  const ids = Array.isArray(orderedVisibleIds) ? orderedVisibleIds.filter((id) => arr.some((x) => x.id === id)) : [];
  if (!ids.length) return arr;
  const visible = new Set(ids);
  const byId = new Map(arr.map((x) => [x.id, x]));
  const queue = ids.map((id) => byId.get(id));
  let qi = 0;
  return arr.map((x) => (visible.has(x.id) ? queue[qi++] : x));
}
// 컨테이너에 롱프레스 드래그 재정렬을 1회 바인딩. commit(orderedIds) 호출.
// 우클릭 → 커서 위치에 '삭제' 메뉴 (목록별 onDelete(id) 콜백). 단일 메뉴 노드 재사용.
let _ctxMenuEl = null;
function _ctxOutside(e) { if (_ctxMenuEl && !_ctxMenuEl.contains(e.target)) closeCtxMenu(); }
function _ctxKey(e) { if (e.key === 'Escape') closeCtxMenu(); }
function closeCtxMenu() {
  if (!_ctxMenuEl) return;
  _ctxMenuEl.remove(); _ctxMenuEl = null;
  document.removeEventListener('pointerdown', _ctxOutside, true);
  document.removeEventListener('scroll', closeCtxMenu, true);
  document.removeEventListener('keydown', _ctxKey, true);
}
// actions: 함수(레거시, '삭제' 한 개) 또는 [{label, onClick, danger}] 배열
function showCtxMenu(x, y, actions) {
  closeCtxMenu();
  const list = typeof actions === 'function'
    ? [{ label: '삭제', onClick: actions, danger: true }]
    : (Array.isArray(actions) ? actions : []);
  if (!list.length) return;
  const menu = document.createElement('div'); menu.className = 'ctx-menu';
  for (const a of list) {
    if (!a) continue;
    const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = a.label;
    if (a.danger) btn.classList.add('danger');
    btn.addEventListener('click', () => { closeCtxMenu(); if (a.onClick) a.onClick(); });
    menu.appendChild(btn);
  }
  document.body.appendChild(menu);
  const w = menu.offsetWidth || 90, h = menu.offsetHeight || 40;
  menu.style.left = Math.max(6, Math.min(x, window.innerWidth - w - 6)) + 'px';
  menu.style.top = Math.max(6, Math.min(y, window.innerHeight - h - 6)) + 'px';
  _ctxMenuEl = menu;
  setTimeout(() => {
    document.addEventListener('pointerdown', _ctxOutside, true);
    document.addEventListener('scroll', closeCtxMenu, true);
    document.addEventListener('keydown', _ctxKey, true);
  }, 0);
}
function enableContextDelete(container, itemSel, onDelete) {
  if (!container || container.dataset.ctxDelBound) return;
  container.dataset.ctxDelBound = '1';
  container.addEventListener('contextmenu', (e) => {
    const item = e.target.closest(itemSel);
    if (!item || !container.contains(item)) return;
    const id = item.dataset.id; if (!id) return;
    e.preventDefault();
    showCtxMenu(e.clientX, e.clientY, () => onDelete(id));
  });
}
// 일정(이벤트) 우클릭 메뉴: 편집 / 삭제 (이동은 '꾹 누르기'로 — 주간=드래그, 월간=롱프레스 날짜팝업)
function showEventCtxMenu(id, x, y, occDate) {
  const ev = events.find((e) => e.id === id); if (!ev) return;
  const items = [
    { label: '일정 추가', onClick: () => openModal(null, { date: occDate || ev.date }) },
    { label: '편집', onClick: () => openModal(id) },
    { label: '복사', onClick: () => duplicateEvent(id) },
  ];
  // 반복/연박 일정은 '이 날짜만 삭제'(그 occurrence만 제외) 제공
  const isMulti = (ev.repeat && ev.repeat !== 'none') || ev.endDate;
  if (isMulti && occDate) {
    items.push({ label: '이 날짜만 삭제', onClick: () => deleteEventOccurrence(id, occDate) });
    items.push({ label: '전체 삭제', danger: true, onClick: () => deleteEvent(id) });
  } else {
    items.push({ label: '삭제', danger: true, onClick: () => deleteEvent(id) });
  }
  showCtxMenu(x, y, items);
}
// 반복/연박 일정에서 특정 날짜 하나만 숨김(예외날짜 추가)
function deleteEventOccurrence(id, dayYmd) {
  const ev = events.find((e) => e.id === id); if (!ev || !dayYmd) return;
  if (!Array.isArray(ev.exDates)) ev.exDates = [];
  if (ev.exDates.indexOf(dayYmd) === -1) ev.exDates.push(dayYmd);
  ev.updatedAt = new Date().toISOString();
  scheduleSave();
  render();
}
// 컨테이너에 일정 우클릭 메뉴를 1회 위임 바인딩 (itemSel의 dataset.id 사용)
function enableEventContextMenu(container, itemSel) {
  if (!container || container.dataset.evCtxBound) return;
  container.dataset.evCtxBound = '1';
  container.addEventListener('contextmenu', (e) => {
    const item = e.target.closest(itemSel);
    if (!item || !container.contains(item)) return;
    const id = item.dataset.id; if (!id) return;
    e.preventDefault();
    const cellEl = e.target.closest('[data-ymd]');
    showEventCtxMenu(id, e.clientX, e.clientY, cellEl ? cellEl.dataset.ymd : undefined);
  });
}
function enableReorder(container, itemSel, commit, handleSel, groupOpts) {
  if (!container || container.dataset.reorderBound) return;
  container.dataset.reorderBound = '1';
  const smooth = !!(groupOpts && groupOpts.smooth); // 메모/폴더: 커서 따라오기 + 부드러운 재배치
  let timer = null, dragging = null, startX = 0, startY = 0, didDrag = false, lastDragEnd = 0, groupTarget = null, folderTarget = null, ejectTarget = null;
  let pendingItem = null, pendingPid = null, isMouse = false; // 마우스는 '누르고 바로 끌면' 즉시 드래그
  let grabDX = 0, grabDY = 0; // smooth: 카드 안에서 잡은 지점 오프셋
  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const clearGroup = () => {
    if (groupTarget) { groupTarget.classList.remove(groupOpts && groupOpts.cls || 'drop-onto'); groupTarget = null; }
    if (folderTarget) { folderTarget.classList.remove('note-folder-drop'); folderTarget = null; }
    if (ejectTarget) { ejectTarget.classList.remove('note-eject-drop'); ejectTarget = null; }
  };
  // smooth: 드래그 카드를 커서 위치로 띄움(그 자리 셀은 그대로 둬서 placeholder 역할)
  const applyFollow = (e) => {
    if (!smooth || !dragging) return;
    dragging.style.transition = 'none';
    dragging.style.transform = 'none';
    const r = dragging.getBoundingClientRect(); // transform none 상태의 실제 셀 위치
    const x = e.clientX - r.left - grabDX, y = e.clientY - r.top - grabDY;
    dragging.style.transform = `translate(${x}px, ${y}px) scale(1.04) rotate(-1.2deg)`;
  };
  // smooth: 순서 바뀔 때 형제 카드를 old→new로 부드럽게 슬라이드(FLIP). 드래그 카드는 제외.
  const flipReorder = (ref) => {
    if (ref === dragging || dragging.nextSibling === ref) return; // 이미 그 위치면 skip(떨림 방지)
    const sibs = [...container.querySelectorAll(itemSel)].filter((el) => el !== dragging);
    const first = new Map(sibs.map((el) => [el, el.getBoundingClientRect()]));
    container.insertBefore(dragging, ref);
    for (const el of sibs) {
      const a = first.get(el); if (!a) continue;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) {
        el.style.transition = 'none';
        el.style.transform = `translate(${dx}px, ${dy}px)`;
        requestAnimationFrame(() => { el.style.transition = 'transform .18s cubic-bezier(.2,.7,.3,1)'; el.style.transform = ''; });
      }
    }
  };
  const clearSmooth = () => {
    if (!smooth) return;
    for (const el of container.querySelectorAll(itemSel)) { el.style.transition = ''; el.style.transform = ''; el.style.willChange = ''; }
  };
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const item = e.target.closest(itemSel);
    if (!item || !container.contains(item)) return;
    // 손잡이(handleSel)에서 시작하면 롱프레스 없이 즉시 드래그 시작
    if (handleSel && e.target.closest(handleSel)) {
      startX = e.clientX; startY = e.clientY; didDrag = false;
      clearTimer();
      e.preventDefault();
      startDrag(item, e.pointerId);
      return;
    }
    if (e.target.closest('button, select, input, textarea, a, .note-editor')) return;
    startX = e.clientX; startY = e.clientY; didDrag = false;
    pendingItem = item; pendingPid = e.pointerId; isMouse = (e.pointerType === 'mouse');
    clearTimer();
    timer = setTimeout(() => { startDrag(item, e.pointerId); }, 180); // 터치 등: 롱프레스 후 시작(빠르게)
  };
  const startDrag = (item, pointerId) => {
    dragging = item;
    if (smooth) {
      const r = item.getBoundingClientRect();
      grabDX = startX - r.left; grabDY = startY - r.top;
      item.style.willChange = 'transform';
    }
    item.classList.add('dragging');
    document.body.classList.add('reordering');
    try { item.setPointerCapture(pointerId); } catch (_) {}
  };
  const onMove = (e) => {
    if (!dragging) {
      if (!pendingItem) return;
      const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
      if (dx > 5 || dy > 5) {
        if (isMouse) { clearTimer(); startDrag(pendingItem, pendingPid); } // 마우스: 누르고 바로 끌면 즉시 이동
        else { clearTimer(); return; } // 터치: 롱프레스 전 이동이면 스크롤 허용(취소)
      } else return;
      if (!dragging) return;
    }
    didDrag = true;
    e.preventDefault();
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const target = under && under.closest ? under.closest(itemSel) : null;
    let handled = false;
    // 그룹화 옵션: 다른 카드 '가운데'에 올리면 묶기 대상으로(순서이동 대신)
    if (groupOpts && groupOpts.onDropOnItem && target && target !== dragging && container.contains(target)) {
      const r = target.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      if (cx > r.width * 0.25 && cx < r.width * 0.75 && cy > r.height * 0.25 && cy < r.height * 0.75) {
        if (groupTarget !== target) { clearGroup(); groupTarget = target; target.classList.add(groupOpts.cls || 'drop-onto'); }
        handled = true;
      }
    }
    // 폴더 카드 위에 올리면 그 폴더로 이동 대상
    if (!handled && groupOpts && groupOpts.folderSel && groupOpts.onDropOnFolder) {
      const fol = under && under.closest ? under.closest(groupOpts.folderSel) : null;
      if (fol && container.contains(fol)) {
        if (folderTarget !== fol) { clearGroup(); folderTarget = fol; fol.classList.add('note-folder-drop'); }
        handled = true;
      }
    }
    // 밖으로 빼기 대상(컨테이너 밖도 허용): 버튼(ejectSel closest) 또는 배경 오버레이 직접(ejectSelfSel)
    if (!handled && groupOpts && groupOpts.onEject && (groupOpts.ejectSel || groupOpts.ejectSelfSel)) {
      let ej = (groupOpts.ejectSel && under && under.closest) ? under.closest(groupOpts.ejectSel) : null;
      if (!ej && groupOpts.ejectSelfSel && under && under.matches && under.matches(groupOpts.ejectSelfSel)) ej = under;
      if (ej) {
        if (ejectTarget !== ej) { clearGroup(); ejectTarget = ej; if (ej.classList) ej.classList.add('note-eject-drop'); }
        handled = true;
      }
    }
    if (!handled) {
      clearGroup();
      if (target && target !== dragging && container.contains(target)) {
        const rect = target.getBoundingClientRect();
        const after = (e.clientY - rect.top) > rect.height / 2;
        const ref = after ? target.nextSibling : target;
        if (smooth) flipReorder(ref); else container.insertBefore(dragging, ref);
      }
    }
    if (smooth) applyFollow(e); // 어느 분기든 카드는 커서를 계속 따라옴
  };
  const onUp = () => {
    clearTimer();
    pendingItem = null; pendingPid = null;
    if (dragging) {
      // 밖으로 빼기 드롭이면 eject 콜백
      if (ejectTarget && groupOpts && groupOpts.onEject) {
        const dragId = dragging.dataset.id;
        clearGroup(); clearSmooth();
        dragging.classList.remove('dragging'); document.body.classList.remove('reordering');
        dragging = null; lastDragEnd = Date.now();
        groupOpts.onEject(dragId);
        return;
      }
      // 폴더 카드로 드롭이면 이동 콜백
      if (folderTarget && groupOpts && groupOpts.onDropOnFolder) {
        const dragId = dragging.dataset.id, fId = folderTarget.dataset.folder;
        clearGroup(); clearSmooth();
        dragging.classList.remove('dragging'); document.body.classList.remove('reordering');
        dragging = null; lastDragEnd = Date.now();
        groupOpts.onDropOnFolder(dragId, fId);
        return;
      }
      // 그룹 드롭이면 묶기 콜백 호출(순서 커밋 대신)
      if (groupTarget && groupOpts && groupOpts.onDropOnItem) {
        const dragId = dragging.dataset.id, tId = groupTarget.dataset.id;
        clearGroup(); clearSmooth();
        dragging.classList.remove('dragging'); document.body.classList.remove('reordering');
        dragging = null; lastDragEnd = Date.now();
        groupOpts.onDropOnItem(dragId, tId);
        return;
      }
      clearSmooth();
      dragging.classList.remove('dragging');
      document.body.classList.remove('reordering');
      const ids = [...container.querySelectorAll(itemSel)].map((el) => el.dataset.id).filter(Boolean);
      dragging = null;
      if (didDrag) { lastDragEnd = Date.now(); commit(ids); }
    }
  };
  container.addEventListener('pointerdown', onDown);
  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerup', onUp);
  container.addEventListener('pointercancel', onUp);
  // 드래그 직후 짧은 시간 내 click만 무시 (메모 모달/음악 재생 오작동 방지)
  container.addEventListener('click', (e) => { if (Date.now() - lastDragEnd < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
}

// 메모 폴더(.note-folder) 꾹 눌러 드래그 — 빈 곳/카드 사이=순서 이동, 메모 카드 위=그 메모를 이 폴더로 흡수.
// #notes-grid에 별도 바인딩(노트 enableReorder와 공존; 각자 closest로 자기 대상만 처리).
function enableFolderDrag(container) {
  if (!container || container.dataset.folderDragBound) return;
  container.dataset.folderDragBound = '1';
  let timer = null, dragging = null, startX = 0, startY = 0, didDrag = false, lastEnd = 0;
  let pendingItem = null, pendingPid = null, isMouse = false, noteTarget = null, folderTarget = null, grabDX = 0, grabDY = 0;
  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const clearNoteTarget = () => { if (noteTarget) { noteTarget.classList.remove('note-absorb-drop'); noteTarget = null; } };
  const clearFolderTarget = () => { if (folderTarget) { folderTarget.classList.remove('note-folder-drop'); folderTarget = null; } };
  const applyFollow = (e) => {
    if (!dragging) return;
    dragging.style.transition = 'none'; dragging.style.transform = 'none';
    const r = dragging.getBoundingClientRect();
    dragging.style.transform = `translate(${e.clientX - r.left - grabDX}px, ${e.clientY - r.top - grabDY}px) scale(1.04) rotate(-1.2deg)`;
  };
  const flipReorder = (ref) => {
    if (ref === dragging || dragging.nextSibling === ref) return;
    // 폴더가 움직이면 뒤 메모 카드까지 함께 슬라이드(메모 드래그와 동일한 느낌)
    const sibs = [...container.querySelectorAll('.note-card, .note-folder')].filter((el) => el !== dragging);
    const first = new Map(sibs.map((el) => [el, el.getBoundingClientRect()]));
    container.insertBefore(dragging, ref);
    for (const el of sibs) {
      const a = first.get(el); if (!a) continue;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) {
        el.style.transition = 'none'; el.style.transform = `translate(${dx}px, ${dy}px)`;
        requestAnimationFrame(() => { el.style.transition = 'transform .18s cubic-bezier(.2,.7,.3,1)'; el.style.transform = ''; });
      }
    }
  };
  const clearSmooth = () => { for (const el of container.querySelectorAll('.note-card, .note-folder')) { el.style.transition = ''; el.style.transform = ''; el.style.willChange = ''; } };
  const startDrag = (item, pid) => {
    dragging = item;
    const r = item.getBoundingClientRect(); grabDX = startX - r.left; grabDY = startY - r.top; item.style.willChange = 'transform';
    item.classList.add('dragging'); document.body.classList.add('reordering');
    try { item.setPointerCapture(pid); } catch (_) {}
  };
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const item = e.target.closest('.note-folder');
    if (!item || !container.contains(item)) return;
    if (e.target.closest('button, select, input, textarea, a')) return;
    startX = e.clientX; startY = e.clientY; didDrag = false;
    pendingItem = item; pendingPid = e.pointerId; isMouse = (e.pointerType === 'mouse');
    clearTimer();
    timer = setTimeout(() => startDrag(item, e.pointerId), 180); // 롱프레스(빠르게)
  };
  const onMove = (e) => {
    if (!dragging) {
      if (!pendingItem) return;
      const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
      if (dx > 5 || dy > 5) {
        if (isMouse) { clearTimer(); startDrag(pendingItem, pendingPid); } // 마우스: 누르고 바로 끌면 즉시
        else { clearTimer(); return; }                                    // 터치: 롱프레스 전이면 스크롤 허용
      } else return;
      if (!dragging) return;
    }
    didDrag = true; e.preventDefault();
    const dragId = dragging.dataset.folder;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const hit = under && under.closest ? under.closest('.note-card, .note-folder') : null;
    // 폴더 위=넓게 '중첩'(가장자리만 빼고), 메모 위=가운데에서만 '흡수'. 그 외엔 자유 재배치.
    let absorb = null, nest = null;
    if (hit && hit !== dragging && container.contains(hit)) {
      const r = hit.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      const isFolder = hit.classList.contains('note-folder');
      // 폴더는 넉넉하게(좌우 12~88%, 상하 10~90%), 메모는 가운데(30~70%)에서만.
      const zx0 = isFolder ? 0.12 : 0.3, zx1 = isFolder ? 0.88 : 0.7;
      const zy0 = isFolder ? 0.1 : 0.3, zy1 = isFolder ? 0.9 : 0.7;
      const inZone = (cx > r.width * zx0 && cx < r.width * zx1 && cy > r.height * zy0 && cy < r.height * zy1);
      if (inZone) {
        if (!isFolder) absorb = hit;
        else if (canNestFolder(noteCats, dragId, hit.dataset.folder)) nest = hit;
      }
    }
    if (absorb) {
      clearFolderTarget();
      if (noteTarget !== absorb) { clearNoteTarget(); noteTarget = absorb; absorb.classList.add('note-absorb-drop'); }
    } else if (nest) {
      clearNoteTarget();
      if (folderTarget !== nest) { clearFolderTarget(); folderTarget = nest; nest.classList.add('note-folder-drop'); }
    } else {
      clearNoteTarget(); clearFolderTarget();
      // 폴더/메모 전체 사이에서 커서 위치대로 연속 재배치(메모 사이로도 자리 잡음)
      const cards = [...container.querySelectorAll('.note-card, .note-folder')].filter((c) => c !== dragging);
      let ref = null; // 기본: 맨 끝
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        const beforeThis = (e.clientY < r.top + r.height / 2 - 0.1) || (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2);
        if (beforeThis) { ref = c; break; }
      }
      flipReorder(ref);
    }
    applyFollow(e); // 폴더 카드가 커서를 따라옴
  };
  const onUp = () => {
    clearTimer(); pendingItem = null; pendingPid = null;
    if (!dragging) return;
    const folderId = dragging.dataset.folder;
    clearSmooth();
    dragging.classList.remove('dragging'); document.body.classList.remove('reordering');
    if (folderTarget) { // 다른 폴더 위에 놓음 → 그 폴더의 하위로 중첩
      const destId = folderTarget.dataset.folder; clearFolderTarget(); clearNoteTarget(); dragging = null; lastEnd = Date.now();
      if (folderId && destId) moveFolderIntoFolder(folderId, destId);
      return;
    }
    if (noteTarget) { // 메모 위에 놓음 → 그 메모를 이 폴더로
      const noteId = noteTarget.dataset.id; clearNoteTarget(); dragging = null; lastEnd = Date.now();
      if (noteId && folderId) moveNoteToFolder(noteId, folderId);
      return;
    }
    dragging = null;
    if (didDrag) { lastEnd = Date.now(); commitRootOrder(container); renderNotes(); } // 폴더·메모 통합 순서로 저장
  };
  container.addEventListener('pointerdown', onDown);
  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerup', onUp);
  container.addEventListener('pointercancel', onUp);
  container.addEventListener('click', (e) => { if (Date.now() - lastEnd < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
}

// 일정 블록을 꾹 눌러(롱프레스) 드래그해 시간/요일을 옮기기. #day-cols에 1회 위임 바인딩.
function enableEventDrag() {
  const host = $('#day-cols');
  if (!host || host.dataset.dragBound) return;
  host.dataset.dragBound = '1';
  let timer = null, node = null, ev = null, dragging = false;
  let startX = 0, startY = 0, grabOffsetY = 0, durationM = 60, didDrag = false, lastDragEnd = 0;
  let dropMins = 0, dropColIdx = 0, activePid = null;
  let resizing = false, startM = 0, dropEndMins = 0; // 아래 가장자리 길이 조절
  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const reset = () => { clearTimer(); node = null; ev = null; dragging = false; didDrag = false; resizing = false; activePid = null; };
  const startDrag = (pid) => {
    if (!node) return;
    dragging = true;
    node.classList.add('event-dragging');
    document.body.classList.add('reordering');
    try { node.setPointerCapture(pid); } catch (_) {}
  };
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const target = e.target.closest('.event');
    if (!target || !host.contains(target)) return;
    const found = events.find((x) => x.id === target.dataset.id);
    if (!found) return;
    node = target; ev = found; dragging = false; didDrag = false;
    // 아래 가장자리 핸들 → 즉시 길이 조절(롱프레스 없이)
    if (e.target.closest('.event-resize')) {
      resizing = true;
      startM = timeToMinutes(ev.start);
      dropEndMins = timeToMinutes(ev.end);
      node.classList.add('event-resizing');
      try { node.setPointerCapture(e.pointerId); } catch (_) {}
      return;
    }
    startX = e.clientX; startY = e.clientY;
    grabOffsetY = e.clientY - target.getBoundingClientRect().top;
    durationM = Math.max(timeToMinutes(ev.end) - timeToMinutes(ev.start), 20);
    dropMins = timeToMinutes(ev.start);
    dropColIdx = [...host.querySelectorAll('.day-col')].indexOf(target.parentElement);
    activePid = e.pointerId;
    clearTimer();
    timer = setTimeout(() => startDrag(activePid), 180); // 가만히 눌러도 시작(보조, 빠르게)
  };
  const onMove = (e) => {
    if (resizing) {
      didDrag = true; e.preventDefault();
      const colRect = node.parentElement.getBoundingClientRect();
      let end = DAY_START * 60 + Math.round(((e.clientY - colRect.top) / HOUR_HEIGHT) * 60 / 15) * 15;
      end = Math.max(startM + 20, Math.min(end, DAY_END * 60)); // 최소 20분, DAY_END 클램프
      node.style.height = `${Math.max((end - startM) / 60 * HOUR_HEIGHT - 4, 20)}px`;
      dropEndMins = end;
      return;
    }
    if (!dragging) {
      // 이벤트를 누른 상태에서 조금만 끌면(>5px) 즉시 드래그 시작 — 누르고 바로 끌기 지원(350ms 대기 불필요)
      if (node && activePid != null) {
        const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (dx > 5 || dy > 5) { clearTimer(); startDrag(activePid); }
      }
      if (!dragging) return; // 아직 시작 전이면 종료, 시작됐으면 아래 이동 로직 진행
    }
    didDrag = true;
    e.preventDefault();
    // 드래그 노드를 잠시 통과시켜 포인터 아래의 요일 열을 판정
    node.style.pointerEvents = 'none';
    const under = document.elementFromPoint(e.clientX, e.clientY);
    node.style.pointerEvents = '';
    const cols = [...host.querySelectorAll('.day-col')];
    let col = under && under.closest ? under.closest('.day-col') : null;
    if (!col || !host.contains(col)) col = node.parentElement;
    const colRect = col.getBoundingClientRect();
    let mins = DAY_START * 60 + Math.round(((e.clientY - grabOffsetY - colRect.top) / HOUR_HEIGHT) * 60 / 15) * 15;
    mins = Math.min(Math.max(mins, DAY_START * 60), DAY_END * 60 - durationM);
    if (node.parentElement !== col) col.appendChild(node);
    node.style.top = `${minutesToTop(mins)}px`;
    dropMins = mins;
    dropColIdx = cols.indexOf(col);
  };
  const onUp = () => {
    clearTimer();
    if (resizing) {
      node.classList.remove('event-resizing');
      if (didDrag && ev) {
        const ne = minutesToLabel(dropEndMins);
        if (ne !== ev.end) {
          ev.end = ne; ev.updatedAt = new Date().toISOString();
          disarmPastEventReminder(ev);
          scheduleSave();
        }
        lastDragEnd = Date.now(); // 리사이즈 직후 click(수정모달) 억제
        render();
      }
      reset(); return;
    }
    if (dragging) {
      node.classList.remove('event-dragging');
      document.body.classList.remove('reordering');
      if (didDrag && ev && dropColIdx >= 0) {
        const newDate = ymd(weekDates(weekStart)[dropColIdx] || new Date());
        const newStart = minutesToLabel(dropMins);
        const newEnd = minutesToLabel(dropMins + durationM);
        if (newDate !== ev.date || newStart !== ev.start || newEnd !== ev.end) {
          ev.date = newDate; ev.start = newStart; ev.end = newEnd;
          ev.updatedAt = new Date().toISOString();
          disarmPastEventReminder(ev); // 과거로 옮긴 알림은 다시 울리지 않게
          scheduleSave();
        }
        lastDragEnd = Date.now();
        render();
      }
    }
    reset();
  };
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onUp);
  // 드래그 직후 뒤따르는 click(=수정 모달)만 무시
  host.addEventListener('click', (e) => { if (Date.now() - lastDragEnd < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
}

// 월간(전체) 달력: 일정 칩을 마우스로 끌어 다른 날짜 칸으로 이동 (#cal-month-grid에 1회 위임)
function enableMonthEventDrag() {
  const grid = $('#cal-month-grid');
  if (!grid || grid.dataset.mdragBound) return;
  grid.dataset.mdragBound = '1';
  let chip = null, dragId = null, dragKind = null, pid = null, sx = 0, sy = 0, dragging = false, ghost = null, lastEnd = 0;
  const clearTargets = () => grid.querySelectorAll('.cal-cell.drop-target').forEach((c) => c.classList.remove('drop-target'));
  const cleanup = () => {
    if (ghost) { ghost.remove(); ghost = null; }
    clearTargets();
    document.body.classList.remove('reordering');
    chip = null; dragId = null; dragKind = null; pid = null; dragging = false;
  };
  grid.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const c = e.target.closest('.cal-chip'); if (!c || !c.dataset.id || !c.dataset.kind) return; // 일정·투두·작업 칩
    chip = c; dragId = c.dataset.id; dragKind = c.dataset.kind; pid = e.pointerId; sx = e.clientX; sy = e.clientY; dragging = false;
  });
  grid.addEventListener('pointermove', (e) => {
    if (!chip) return;
    if (!dragging) {
      if (Math.abs(e.clientX - sx) <= 5 && Math.abs(e.clientY - sy) <= 5) return;
      dragging = true;
      document.body.classList.add('reordering');
      ghost = chip.cloneNode(true);
      ghost.className = 'cal-chip cal-chip-ghost';
      ghost.style.width = chip.offsetWidth + 'px';
      document.body.appendChild(ghost);
      try { grid.setPointerCapture(pid); } catch (_) {}
    }
    e.preventDefault();
    ghost.style.left = (e.clientX + 10) + 'px';
    ghost.style.top = (e.clientY + 8) + 'px';
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const cell = under && under.closest ? under.closest('.cal-cell') : null;
    clearTargets();
    if (cell && cell.dataset.ymd) cell.classList.add('drop-target');
  });
  const up = (e) => {
    if (dragging && dragId) {
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const cell = under && under.closest ? under.closest('.cal-cell') : null;
      const ymd2 = cell && cell.dataset.ymd;
      if (ymd2) {
        let changed = false;
        if (dragKind === 'event') {
          const ev = events.find((x) => x.id === dragId);
          if (ev && ev.date !== ymd2) { ev.date = ymd2; ev.updatedAt = new Date().toISOString(); disarmPastEventReminder(ev); changed = true; }
        } else if (dragKind === 'todo') {
          const t = todos.find((x) => x.id === dragId);
          if (t && t.date !== ymd2) { t.date = ymd2; changed = true; }
        } else if (dragKind === 'work') {
          const w = works.find((x) => x.id === dragId);
          if (w && w.due !== ymd2) { w.due = ymd2; changed = true; }
        }
        if (changed) scheduleSave();
      }
      lastEnd = Date.now();
      cleanup(); render(); return;
    }
    cleanup();
  };
  grid.addEventListener('pointerup', up);
  grid.addEventListener('pointercancel', () => cleanup());
  // 드래그 직후 뒤따르는 click(=상세 패널) 억제
  grid.addEventListener('click', (e) => { if (Date.now() - lastEnd < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
}

// ---- 토스트 / 네비게이션 ----
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  // 강제 리플로우 후 show (transition 적용)
  void el.offsetWidth;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => { el.hidden = true; }, 200);
  }, 1800);
}

// 메인 영역 뷰 전환 ([data-view] 기준)
// 탭(뷰)마다 고유 색 — 활성 탭과 그 페이지 상단이 같은 색으로 켜져 "연결된" 느낌
const VIEW_COLORS = {
  home: '#5b6cff', calendar: '#2f9e6b', ledger: '#e08a1e', deadlines: '#e5484d',
  notes: '#0ea5a4', youtube: '#e5487f',
};
// 설정에서 뷰 색을 노출할 항목 (라벨)
const VIEW_META = [
  { view: 'home', label: '홈' }, { view: 'calendar', label: '일정' },
  { view: 'ledger', label: '가계부' }, { view: 'deadlines', label: '작업 관리' },
  { view: 'notes', label: '메모' },
  { view: 'youtube', label: '음악' },
];
// 뷰 강조색: 사용자 지정(prefs.viewColors) 우선, 없으면 기본 VIEW_COLORS
function viewAccent(view) {
  return (prefs.viewColors && prefs.viewColors[view]) || VIEW_COLORS[view] || cssVar('--primary') || '#5b6cff';
}
function setView(view) {
  currentView = view;
  if (view !== 'calendar') closeEventDetail(); // 달력 벗어나면 상세 패널 닫기
  document.querySelectorAll('[data-view]').forEach((el) => { el.hidden = el.dataset.view !== view; });
  const hdr = document.querySelector('.schedule-header');
  if (hdr) hdr.hidden = view !== 'calendar';
  // 강조색은 모든 탭이 공유(--view-accent = var(--primary), styles.css 기본값) — 탭별 색 통합
  renderSidebarStats();
  renderStickers();
}
// 사이드바 하단 요약(남은 할 일 / 다가오는 마감)
function renderSidebarStats() {
  const today = ymd(new Date());
  const t = $('#sb-stat-todo'); if (t) t.textContent = String(todos.filter((x) => !x.done).length);
  const d = $('#sb-stat-due'); if (d) d.textContent = String(works.filter((w) => w.status !== '완료' && w.due).length);
}
// 상단 검색: 현재 화면 목록을 질의어로 필터 (캘린더는 render()가 searchText를 이미 반영)
const SEARCH_ROW_SEL = '.ledger-row, .deadline-row, .note-card, .yt-row';
function filterCurrentRows() {
  const q = (searchText || '').trim().toLowerCase();
  const section = document.querySelector(`[data-view="${currentView}"]`);
  if (!section) return;
  section.querySelectorAll(SEARCH_ROW_SEL).forEach((row) => {
    const hit = !q || (row.textContent || '').toLowerCase().includes(q);
    row.style.display = hit ? '' : 'none';
  });
}
function applySearch() {
  if (currentView === 'calendar') { render(); return; }
  filterCurrentRows();
}
// 뷰 전환 + 해당 뷰 렌더
function showView(name) {
  setView(name);
  if (name === 'home') renderHome();
  else if (name === 'calendar') render();
  else if (name === 'ledger') renderLedger();
  else if (name === 'deadlines') renderWorks();
  else if (name === 'notes') renderNotes();
  else if (name === 'todos') renderTodos();
  else if (name === 'habits') renderHabits();
  else if (name === 'youtube') renderYouTube();
}
function showCalendar() { setView('calendar'); }
function showPlaceholder(name) {
  setView('placeholder');
  $('#placeholder-icon').innerHTML = icon('panel');
  $('#placeholder-title').textContent = name;
  $('#placeholder-text').textContent = `"${name}" 기능은 아직 준비 중이에요.`;
}
function setActiveNav(li) {
  document.querySelectorAll('[data-nav]').forEach((n) => n.classList.remove('active'));
  li.classList.add('active');
}

// ---- 알림 ----
function notifyToday() {
  const todayStr = ymd(new Date());
  const key = 'today:' + todayStr;
  if (firedReminders[key]) return; // 오늘 이미 요약 알림함 → 재시작/새로고침 시 중복 방지
  const todays = events.filter((e) => e.date === todayStr);
  if (todays.length === 0) return;
  firedReminders[key] = Date.now();
  scheduleSave();
  const first = [...todays].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))[0];
  window.api.notify('오늘 일정', `오늘 ${todays.length}개 · 첫 일정: ${first.title} ${fmt12(first.start)}`);
}

// 30초마다 울릴 알림 확인 — 발송 기록(firedReminders)은 data.json에 저장돼 재시작에도 중복 없음
function checkReminders() {
  const now = Date.now();
  let changed = false;
  for (const h of dueReminders(events, works, alarms, firedReminders, now, prefs.notifyDeadlines !== false)) {
    firedReminders[h.key] = now;
    changed = true;
    if (!h.silent && window.api && window.api.notify) window.api.notify(h.title, h.body);
  }
  // 수정/삭제로 고아가 된 키 정리 (30일 경과)
  for (const k of Object.keys(firedReminders)) {
    if (now - firedReminders[k] > 30 * 86400000) { delete firedReminders[k]; changed = true; }
  }
  if (changed) scheduleSave();
}

// ---- 색상 사용자 지정 ----
const COLOR_PRESETS = [
  { name: '기본(드라이브)', accent: '#1a73e8', sidebar: '#2f66dc' },
  { name: '드라이브 블루', accent: '#1a73e8', sidebar: '#1b64da' },
  { name: '퍼플', accent: '#6b46e5', sidebar: '#f2effe' },
  { name: '그린', accent: '#2f9e6b', sidebar: '#eaf6ef' },
  { name: '핑크', accent: '#e5487f', sidebar: '#fdeef4' },
  { name: '다크', accent: '#5b6cff', sidebar: '#1b1d27' },
];
let colors = {};
function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
function applyColors(c) {
  const root = document.documentElement.style;
  const grad = !c || c.gradient !== false; // 그라데이션 기본 ON (기존 데이터엔 키 없음)
  if (c && c.accent) {
    root.setProperty('--accent', c.accent);
    root.setProperty('--primary', c.accent);
    root.setProperty('--accent-text', idealText(c.accent));
  }
  if (c && c.sidebar) {
    const t = idealText(c.sidebar);
    const { r, g, b } = hexToRgb(t);
    root.setProperty('--sidebar-bg', c.sidebar);
    root.setProperty('--sidebar-text', t);
    root.setProperty('--sidebar-text-dim', `rgba(${r},${g},${b},0.62)`);
    root.setProperty('--sidebar-active-bg', `rgba(${r},${g},${b},0.14)`);
  }
  // 사이드바 끝색: 사용자 지정 > 시작색에서 파생(기존 동작). 그라데이션 끄면 시작색(단색).
  if (c && (c.sidebar || c.sidebar2 || c.gradient === false)) {
    const start = c.sidebar || '#2f66dc'; // :root --sidebar-bg 기본값과 동일해야 함
    root.setProperty('--sidebar-bg-2', !grad ? start : (c.sidebar2 || mix(start, '#000000', 0.10)));
  }
  if (c && c.pageBg) root.setProperty('--page-bg', c.pageBg);
  // 페이지 끝색: 지정 > 시작색에서 파생 — 기존엔 기본 파랑(#295ccb)에 머무는 버그가 있었음(수정)
  if (c && (c.pageBg || c.pageBg2 || c.gradient === false)) {
    const start = c.pageBg || '#2f66dc'; // :root --page-bg 기본값과 동일해야 함
    root.setProperty('--page-bg-2', !grad ? start : (c.pageBg2 || mix(start, '#000000', 0.08)));
  }
  if (c && c.panel) {
    root.setProperty('--panel', c.panel);
    root.setProperty('--panel-2', mix(c.panel, c.pageBg || cssVar('--page-bg') || c.panel, 0.5));
  }
  if (c && c.text) {
    const { r, g, b } = hexToRgb(c.text);
    root.setProperty('--text', c.text);
    root.setProperty('--text-dim', `rgba(${r},${g},${b},0.58)`);
    root.setProperty('--text-mute', `rgba(${r},${g},${b},0.42)`);
  }
}
function saveColors() { prefs.colors = colors; try { localStorage.setItem('colors', JSON.stringify(colors)); } catch (_) {} scheduleSave(); }
function resetColors() {
  colors = {};
  ['--accent', '--primary', '--accent-text', '--sidebar-bg', '--sidebar-bg-2', '--sidebar-text', '--sidebar-text-dim',
    '--sidebar-active-bg', '--page-bg', '--page-bg-2', '--panel', '--panel-2', '--text', '--text-dim', '--text-mute']
    .forEach((v) => document.documentElement.style.removeProperty(v));
  prefs.viewColors = {};
  document.documentElement.style.removeProperty('--view-accent'); // CSS 기본값(var(--primary))으로 — 탭 색 통합
  saveColors();
  openSettingsModal(); // 입력값 갱신
  toast('기본 색상으로 되돌렸어요.');
}
// 탭 강조색 피커 (설정 모달)
function renderViewColorPickers() {
  const wrap = $('#view-color-list'); if (!wrap) return;
  wrap.innerHTML = '';
  for (const m of VIEW_META) {
    const lab = document.createElement('label'); lab.className = 'vc-item';
    const span = document.createElement('span'); span.textContent = m.label;
    const inp = document.createElement('input'); inp.type = 'color'; inp.value = viewAccent(m.view);
    inp.addEventListener('input', () => {
      if (!prefs.viewColors) prefs.viewColors = {};
      prefs.viewColors[m.view] = inp.value;
      if (currentView === m.view) document.documentElement.style.setProperty('--view-accent', inp.value);
      scheduleSave();
    });
    lab.append(span, inp);
    wrap.appendChild(lab);
  }
}
// 내장(기본) 프리셋 적용 — 강조·사이드바만, 페이지/패널/글자 사용자값은 보존
function applyBuiltinPreset(p) {
  colors = { ...colors, accent: p.accent, sidebar: p.sidebar };
  delete colors.sidebar2; // 프리셋의 새 시작색과 안 맞는 옛 끝색 제거 → 파생 그라데이션으로
  applyColors(colors); saveColors();
  const ca = $('#c-accent'); if (ca) ca.value = p.accent;
  const cs = $('#c-sidebar'); if (cs) cs.value = p.sidebar;
}
function renderPresets() {
  // 기본(내장) 프리셋
  const wrap = $('#color-presets');
  if (wrap) {
    wrap.innerHTML = '';
    for (const p of COLOR_PRESETS) {
      const b = document.createElement('button');
      b.className = 'swatch';
      b.style.background = p.accent;
      b.title = p.name;
      b.addEventListener('click', () => applyBuiltinPreset(p));
      wrap.appendChild(b);
    }
  }
  // 저장한 프리셋 (색+스티커+바탕화면 테마 세트) — 클릭=적용, ×=삭제
  const cwrap = $('#custom-presets');
  if (cwrap) {
    cwrap.innerHTML = '';
    const custom = Array.isArray(prefs.customPresets) ? prefs.customPresets : [];
    if (!custom.length) {
      const hint = document.createElement('span'); hint.className = 'lstat-empty'; hint.textContent = '저장한 프리셋이 없어요.';
      cwrap.appendChild(hint);
    }
    for (let i = 0; i < custom.length; i++) {
      const p = custom[i];
      const item = document.createElement('span'); item.className = 'preset-item';
      const b = document.createElement('button');
      b.className = 'swatch'; b.title = p.name || ('내 프리셋 ' + (i + 1));
      const ac = (p.colors && p.colors.accent) || '#888';
      const sb = (p.colors && p.colors.sidebar) || ac;
      b.style.background = `linear-gradient(135deg, ${ac} 0 55%, ${sb} 55% 100%)`; // 강조+사이드바 반반 미리보기
      if (Array.isArray(p.stickers) || typeof p.banner === 'string') b.title += ' · 테마 세트';
      b.addEventListener('click', () => applyCustomPreset(p)); // 색+스티커+바탕화면 전부 교체
      const del = document.createElement('button');
      del.className = 'preset-del'; del.textContent = '×'; del.title = '프리셋 삭제';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        prefs.customPresets.splice(i, 1);
        if (presetCycleIdx >= prefs.customPresets.length) presetCycleIdx = -1; // 순환 인덱스 보정
        scheduleSave(); renderPresets();
      });
      item.append(b, del);
      cwrap.appendChild(item);
    }
  }
  // 상단바: 저장 프리셋 스와치 스트립 — 클릭하면 바로 전환(모달 안 열림). 0개면 숨김.
  const twrap = $('#top-presets');
  if (twrap) {
    twrap.innerHTML = '';
    const custom = Array.isArray(prefs.customPresets) ? prefs.customPresets : [];
    twrap.hidden = !custom.length;
    for (let i = 0; i < custom.length; i++) {
      const p = custom[i];
      const b = document.createElement('button');
      b.className = 'swatch top-swatch'; b.type = 'button';
      b.title = (p.name || ('내 프리셋 ' + (i + 1))) + ' — 클릭해 전환';
      const ac = (p.colors && p.colors.accent) || '#888';
      const sb = (p.colors && p.colors.sidebar) || ac;
      b.style.background = `linear-gradient(135deg, ${ac} 0 55%, ${sb} 55% 100%)`;
      b.addEventListener('click', () => applyCustomPreset(p, { silent: true }));
      twrap.appendChild(b);
    }
  }
}
// (호환용) 저장 프리셋을 차례로 적용 — 모달은 열지 않음
let presetCycleIdx = -1;
function cyclePreset() {
  const custom = Array.isArray(prefs.customPresets) ? prefs.customPresets : [];
  if (!custom.length) { toast('저장된 프리셋이 없어요. 설정 → 꾸미기에서 저장하세요.'); return; }
  presetCycleIdx = wrapIndex(custom.length, presetCycleIdx, 1);
  const p = custom[presetCycleIdx];
  applyCustomPreset(p, { silent: true });
  toast((p && p.name) ? p.name : ('프리셋 ' + (presetCycleIdx + 1)));
}
// 깊은 복사(JSON) — 스티커/배너설정 스냅샷용. 실패 시 빈 값 폴백.
function deepClone(v, fallback) {
  try { return JSON.parse(JSON.stringify(v)); } catch (_) { return fallback; }
}
// 현재 "테마 세트"(색 + 스티커 + 바탕화면)를 사용자 프리셋으로 저장 (최대 9)
function saveCurrentPreset() {
  if (!Array.isArray(prefs.customPresets)) prefs.customPresets = [];
  if (prefs.customPresets.length >= 9) { toast('프리셋은 최대 9개까지 저장돼요.'); return; }
  const snap = { ...colors };
  if (!snap.accent) snap.accent = cssVar('--accent') || '#1a73e8';
  if (!snap.sidebar) snap.sidebar = cssVar('--sidebar-bg') || '#2f66dc';
  prefs.customPresets.push({
    name: '내 프리셋 ' + (prefs.customPresets.length + 1),
    colors: snap,
    stickers: deepClone(stickers, []),            // 스티커(움짤 gif 포함) 통째 스냅샷
    banner: typeof banner === 'string' ? banner : '', // 바탕화면(홈 배너)
    bannerCfg: deepClone(bannerCfg, { height: 180, zoom: 100, posX: 50, posY: 50 }),
  });
  scheduleSave(); renderPresets();
  toast('현재 테마(색·스티커·바탕화면)를 프리셋으로 저장했어요.');
}
// 사용자 프리셋 적용: 색은 항상, 스티커·바탕화면은 그 프리셋에 담겨 있으면 전부 교체.
// opts.silent === true 면 설정 모달을 열지 않음(상단바 순환 전환용).
function applyCustomPreset(p, opts) {
  if (!p) return;
  colors = { ...(p.colors || {}) };
  applyColors(colors); saveColors();
  // 테마 세트(스티커·바탕화면)가 담긴 프리셋이면 현재 것을 통째로 교체
  if (Array.isArray(p.stickers)) {
    stickers = deepClone(p.stickers, []);
    selectedStickerId = null;
    renderStickers();
  }
  if (typeof p.banner === 'string' || p.bannerCfg) {
    banner = typeof p.banner === 'string' ? p.banner : '';
    bannerCfg = deepClone(p.bannerCfg, { height: 180, zoom: 100, posX: 50, posY: 50 });
    renderBanner();
  }
  scheduleSave();
  if (!(opts && opts.silent)) openSettingsModal(); // 설정 입력값 갱신 (순환 전환 땐 생략)
}
function openSettingsModal() {
  $('#c-title').value = loadTitle();
  $('#c-accent').value = colors.accent || cssVar('--accent') || '#14161f';
  $('#c-sidebar').value = colors.sidebar || cssVar('--sidebar-bg') || '#f3f4f8';
  const setColorInput = (sel, key, varName, dflt) => {
    const el = $(sel); if (!el) return;
    let v = colors[key] || cssVar(varName) || '';
    // rgba()/파생값이면 색 입력에 못 넣으므로 기본 hex로
    if (!/^#[0-9a-fA-F]{6}$/.test(v)) v = dflt;
    el.value = v;
  };
  setColorInput('#c-pagebg', 'pageBg', '--page-bg', '#e8e9ee');
  setColorInput('#c-panel', 'panel', '--panel', '#ffffff');
  setColorInput('#c-text', 'text', '--text', '#1d2030');
  setColorInput('#c-pagebg2', 'pageBg2', '--page-bg-2', '#295ccb');
  setColorInput('#c-sidebar2', 'sidebar2', '--sidebar-bg-2', '#2a5ccd');
  const cg = $('#c-gradient'); if (cg) cg.checked = colors.gradient !== false;
  syncShellControls();
  renderFontSettings();
  $('#settings-modal').hidden = false;
}
function closeSettingsModal() { $('#settings-modal').hidden = true; }

// ---- 앱 자체 업데이트 ----
async function manualUpdateCheck() {
  const st = $('#update-status');
  if (!(window.api.update && window.api.update.check)) { if (st) st.textContent = '업데이트를 사용할 수 없어요.'; return; }
  if (st) st.textContent = '확인 중…';
  // 설치본: electron-updater 네이티브 확인(안내창)으로 처리. 폴더 실행이면 packaged:false → 아래 기존 방식.
  if (window.api.update.manual) {
    try {
      const m = await window.api.update.manual();
      if (m && m.packaged) { if (st) st.textContent = '업데이트 확인 중… 새 버전이 있으면 안내창이 떠요. (없으면 "이미 최신")'; return; }
    } catch (_) {}
  }
  try {
    const r = await window.api.update.check();
    if (!r || !r.ok) { if (st) st.textContent = '확인 실패 (인터넷 연결을 확인하세요)'; return; }
    if (r.updateAvailable) {
      if (st) st.textContent = `새 버전 ${r.latest} — 업데이트 중… (곧 재시작)`;
      const a = await window.api.update.apply();
      if (!a.ok && st) st.textContent = '업데이트 실패: ' + a.error;
      // 성공하면 앱이 자동 재시작됨
    } else if (st) {
      st.textContent = `최신 버전이에요 (v${r.current})`;
    }
  } catch (_) { if (st) st.textContent = '확인 실패'; }
}
async function checkUpdateOnStart() {
  if (!(window.api.update && window.api.update.check)) return;
  try {
    const r = await window.api.update.check();
    if (r && r.ok && r.updateAvailable) {
      toast(`새 버전 ${r.latest} 발견 — 업데이트 후 재시작합니다`);
      await window.api.update.apply(); // 성공하면 재시작
    }
  } catch (_) { /* 시작 시엔 조용히 무시 */ }
}

// data-icon 속성을 가진 요소에 SVG 아이콘 주입
function injectIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });
}

// ---- 앱 제목 ----
function applyTitle(str) {
  const t = (str && str.trim()) || '하다';
  const tb = $('#titlebar-title'); if (tb) tb.textContent = t;
  const bt = $('#brand-title'); if (bt) bt.textContent = t;
  const ch = $('#crumb-home'); if (ch) ch.textContent = t;
  const un = $('#user-name'); if (un) un.textContent = t;
  const lg = $('#brand-logo'); if (lg) lg.textContent = [...t][0] || '하';
  prefs.appTitle = t;
  try { localStorage.setItem('appTitle', t); } catch (_) {}
}
function loadTitle() { try { return localStorage.getItem('appTitle') || '하다'; } catch (_) { return '하다'; } }

// ---- 할일 ----
// 날짜 없는 옛 할일에 date를 채움(생성일 기준, 없으면 오늘)
function migrateTodoDates() {
  const today = ymd(new Date());
  for (const t of todos) {
    if (!t.date) t.date = t.createdAt ? ymd(new Date(t.createdAt)) : today;
  }
}
// 미완료이면서 오늘 이전인 할일을 오늘로 이동. 이동한 개수 반환
function rolloverTodos() {
  const today = ymd(new Date());
  // 자동 미룸 꺼짐: 날짜 없는 것만 보정하고 복사하지 않음(과거 미완료 할일은 그 날짜에 그대로)
  if (!prefs.autoCarry) { for (const t of todos) if (!t.date) t.date = today; return 0; }
  let carried = 0;
  // 순회 중 push로 인한 재복사 방지 — 현재 목록만 스냅샷으로 검사
  const snapshot = todos.slice();
  for (const t of snapshot) {
    if (!t.date) { t.date = today; continue; }
    // 미완료 + 지난 날짜 + 아직 복사 안 함 → 오늘로 '복사'(원본은 그 날짜에 미달성으로 남김)
    if (!t.done && (!t.repeat || t.repeat === 'none') && t.date < today && !t.carried) {
      t.carried = true; // 중복 복제 방지 플래그 (원본에 1회만)
      todos.push({
        id: crypto.randomUUID(),
        title: t.title,
        done: false,
        date: today,
        createdAt: new Date().toISOString(),
        carriedFrom: t.id, // 어떤 원본에서 넘어왔는지(추적용)
      });
      carried++;
    }
  }
  return carried;
}
// 오늘에서 한 달 전 날짜 문자열(미룸 보관 창 경계)
function monthAgoStr(today) {
  const [y, m, d] = today.split('-').map(Number);
  return ymd(new Date(y, m - 2, d)); // m은 1~12 → (m-1)이 당월, 한 달 전은 (m-2)
}
// 배치55: 한 달 넘은 '자동 복제본'(carriedFrom)만 정리 → 미룸은 계속 따라오되 용량은 최대 한달치로 제한.
// 완료분·사용자가 직접 만든 원본(carriedFrom 없음)은 보존(유실 0).
function pruneOldCarried() {
  const cut = monthAgoStr(ymd(new Date()));
  const before = todos.length;
  todos = todos.filter((t) => !(t && t.carriedFrom && !t.done && (!t.repeat || t.repeat === 'none') && t.date && t.date < cut));
  return todos.length !== before;
}
// 자정을 넘겼으면 롤오버 + (오늘을 보고 있었으면) 선택일 전진 후 재렌더
function maybeRollDay() {
  const today = ymd(new Date());
  if (today === dayCursor) return;
  const wasOnToday = (selectedDay === dayCursor);
  dayCursor = today;
  const moved = rolloverTodos();
  const pruned = pruneOldCarried(); // 한 달 넘은 복제본 정리(용량 제한)
  if (wasOnToday) selectedDay = today;
  if (moved || pruned) scheduleSave();
  render();
  renderTodos(); // 투두리스트 탭도 자정 롤오버 반영
}
// 할일 카드 상단 날짜 라벨 (오늘이면 '오늘 ·' 접두)
function todoDayLabel(dayStr) {
  const [y, m, d] = dayStr.split('-').map(Number);
  const dow = DOW_KO[(new Date(y, m - 1, d).getDay() + 6) % 7];
  const base = `${m}/${d} (${dow})`;
  const now = new Date();
  const diff = Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  const rel = diff === 0 ? '오늘' : diff === 1 ? '내일' : diff === -1 ? '어제' : '';
  return rel ? `${rel} · ${base}` : base;
}
// 반복 투두 지원: 그 날짜에 뜨는지(eventRepeatsOn 재사용) + 날짜별 완료(doneDates)
function todoShowsOn(t, day) { return eventRepeatsOn(t, day); }
function todoIsDone(t, day) { return (t.repeat && t.repeat !== 'none') ? !!(t.doneDates && t.doneDates[day]) : !!t.done; }
function setTodoDone(t, day, val) {
  if (t.repeat && t.repeat !== 'none') { if (!t.doneDates) t.doneDates = {}; if (val) t.doneDates[day] = true; else delete t.doneDates[day]; }
  else { t.done = val; }
}
// 선택한 날의 투두 개수(미완료/전체)를 상단 카운트에 반영 (목록 재빌드 없이 갱신용)
function updateTodoCount() {
  const dayTodos = todos.filter((t) => todoShowsOn(t, selectedDay));
  const active = dayTodos.filter((t) => !todoIsDone(t, selectedDay)).length;
  const cnt = $('#todo-count'); if (cnt) cnt.textContent = dayTodos.length ? `${active}/${dayTodos.length}` : '';
}
function renderTodos() {
  const list = $('#todo-list'); if (!list) return;
  list.innerHTML = '';
  const today = ymd(new Date());
  const dayTodos = todos.filter((t) => todoShowsOn(t, selectedDay));
  dayTodos.sort((a, b) => {
    const da = todoIsDone(a, selectedDay), db = todoIsDone(b, selectedDay);
    if (da !== db) return da ? 1 : -1; // 완료는 전체 하단(공통)
    const ra = (a.repeat && a.repeat !== 'none') ? 0 : 1, rb = (b.repeat && b.repeat !== 'none') ? 0 : 1;
    return ra - rb; // 미완료 안에서 반복 먼저
  }); // 완료 전체 아래 + 미완료는 반복 먼저(안정정렬)
  updateTodoCount();
  const lbl = $('#todo-day-label'); if (lbl) lbl.textContent = todoDayLabel(selectedDay);
  const tbtn = $('#todo-today'); if (tbtn) tbtn.hidden = (selectedDay === today);
  for (const t of dayTodos) {
    const done = todoIsDone(t, selectedDay);
    const li = document.createElement('li');
    li.className = 'mini-item' + (done ? ' done' : '');
    li.dataset.id = t.id; // 꾹 눌러 순서 변경용
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = done;
    // 체크 토글은 전체 목록 재빌드 대신 해당 항목·카운트·달성도만 갱신 → 즉각 반응(순서는 유지)
    cb.addEventListener('change', () => {
      setTodoDone(t, selectedDay, cb.checked);
      li.classList.toggle('done', cb.checked);
      scheduleSave(); updateTodoCount(); renderAchievement();
    });
    const sp = document.createElement('span'); sp.className = 'mini-item-text'; sp.textContent = t.title;
    sp.addEventListener('click', () => openTodoModal(t.id)); // 클릭 → 수정/날짜이동 모달
    const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => { todos = todos.filter((x) => x.id !== t.id); scheduleSave(); renderTodos(); });
    li.append(cb, sp);
    if (t.repeat && t.repeat !== 'none') { const rb = document.createElement('em'); rb.className = 'todo-rep-badge'; rb.textContent = (RULE_LABEL[t.repeat] || '반복'); li.appendChild(rb); }
    if (t.carriedFrom && !done) { // 미룸으로 넘어온 항목 표시
      const car = document.createElement('em');
      car.style.cssText = 'font-size:11px;opacity:.6;font-style:normal;margin-left:6px;white-space:nowrap';
      car.textContent = '밀림';
      li.appendChild(car);
    }
    li.appendChild(del); list.appendChild(li);
  }
  renderAchievement(); // 선택한 달 기준 달성도 섹션
  renderSidebarStats();
}
// 투두 "한달기록" 카드: 게이지바(완료율) + 완료목록. 선택한 날짜의 달 기준. 헤더 클릭으로 접기/펼치기.
function renderAchievement() {
  const host = $('#todo-achieve'); if (!host) return;
  const ym = monthKey(selectedDay);
  const a = monthlyAchievement(todos, ym);
  host.innerHTML = '';
  if (a.total === 0) { host.hidden = true; return; } // 이번 달 투두가 없으면 숨김
  host.hidden = false;
  host.className = 'todo-achieve ach-card';
  const [yy, mm] = ym.split('-').map(Number);
  const collapsed = !!prefs.achieveCollapsed;

  // 헤더: "한달기록 · YYYY년 M월" + 접기 캐럿 (클릭 토글)
  const head = document.createElement('button'); head.type = 'button';
  head.className = 'ach-card-head' + (collapsed ? ' collapsed' : '');
  const htitle = document.createElement('span'); htitle.className = 'ach-card-title'; htitle.textContent = '한달기록';
  const hsub = document.createElement('span'); hsub.className = 'ach-sub'; hsub.textContent = `${yy}년 ${mm}월`;
  const caret = document.createElement('span'); caret.className = 'ach-caret'; caret.textContent = '▾';
  head.append(htitle, hsub, caret);

  // 본문: 게이지 + 완료목록
  const body = document.createElement('div'); body.className = 'ach-card-body';
  body.hidden = collapsed;

  const bar = document.createElement('div'); bar.className = 'ach-gauge';
  const fill = document.createElement('div'); fill.className = 'ach-gauge-fill'; fill.style.width = a.rate + '%';
  bar.appendChild(fill);
  const pct = document.createElement('div'); pct.className = 'ach-gauge-pct'; pct.textContent = `${a.rate}% · 완료 ${a.done} / ${a.total}`;

  const dhead = document.createElement('div'); dhead.className = 'ach-done-head'; dhead.textContent = `완료한 할 일 · ${a.done}개`;
  const dgrid = document.createElement('div'); dgrid.className = 'ach-done-grid';
  const items = a.doneItems.slice().sort((x, y) => String(y.date).localeCompare(String(x.date)));
  for (const t of items) {
    const row = document.createElement('div'); row.className = 'ach-done-item';
    const dd = document.createElement('span'); dd.className = 'ach-done-date';
    const dp = String(t.date).split('-');
    dd.textContent = dp.length === 3 ? `${Number(dp[1])}/${Number(dp[2])}` : '';
    const tx = document.createElement('span'); tx.className = 'ach-done-text'; tx.textContent = t.title || '';
    row.append(dd, tx); dgrid.appendChild(row);
  }
  body.append(bar, pct, dhead, dgrid);

  head.addEventListener('click', () => {
    prefs.achieveCollapsed = !prefs.achieveCollapsed;
    scheduleSave();
    const c = !!prefs.achieveCollapsed;
    head.classList.toggle('collapsed', c);
    body.hidden = c;
  });

  host.append(head, body);
}
// ---- 투두 수정 모달 (제목 편집 + 날짜 이동) ----
let editingTodoId = null;
function openTodoModal(id) {
  const t = todos.find((x) => x.id === id);
  if (!t) return;
  editingTodoId = id;
  const ti = $('#todo-m-title'); if (ti) ti.value = t.title || '';
  const dt = $('#todo-m-date'); if (dt) dt.value = t.date || ymd(new Date());
  const ov = $('#todo-modal'); if (ov) ov.hidden = false;
  if (ti) setTimeout(() => { try { ti.focus(); ti.select(); } catch (_) {} }, 0);
}
function closeTodoModal() { const ov = $('#todo-modal'); if (ov) ov.hidden = true; editingTodoId = null; }
function saveTodoModal() {
  const t = todos.find((x) => x.id === editingTodoId);
  if (!t) { closeTodoModal(); return; }
  const ti = $('#todo-m-title'); const dt = $('#todo-m-date');
  const title = ti ? ti.value.trim() : '';
  if (title) t.title = title; // 빈 제목은 무시(기존 유지)
  if (dt && /^\d{4}-\d{2}-\d{2}$/.test(dt.value)) t.date = dt.value; // 다른 날짜로 이동
  scheduleSave();
  closeTodoModal();
  renderTodos();
  render(); // 달력 칩(투두 date) 반영
}
function delTodoFromModal() {
  if (editingTodoId) { todos = todos.filter((x) => x.id !== editingTodoId); scheduleSave(); }
  closeTodoModal();
  renderTodos();
  render();
}

// ---- 반복 목록 ----
const RULE_LABEL = { daily: '매일', weekday: '평일', weekly: '매주', monthly: '매월' };
function renderRecurring() {
  const list = $('#recurring-list'); if (!list) return;
  list.innerHTML = '';
  for (const r of recurring) {
    const li = document.createElement('li');
    li.className = 'mini-item';
    li.dataset.id = r.id; // 꾹 눌러 순서 변경 / 우클릭 삭제
    const sp = document.createElement('span'); sp.className = 'mini-item-text'; sp.textContent = r.title;
    const tag = document.createElement('em'); tag.className = 'mini-tag'; tag.textContent = RULE_LABEL[r.rule] || r.rule;
    const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => { recurring = recurring.filter((x) => x.id !== r.id); scheduleSave(); renderRecurring(); render(); });
    li.append(sp, tag, del); list.appendChild(li);
  }
}
// ---- 반복 항목 날짜 달력 모달 ----
let recModalId = null;
let recMonth = new Date();
function openRecurringModal(id) {
  const r = recurring.find((x) => x.id === id);
  if (!r) return;
  recModalId = id;
  recMonth = new Date();
  const t = $('#rec-modal-title'); if (t) t.textContent = r.title || '반복 항목';
  renderRecGrid();
  $('#recurring-modal').hidden = false;
}
function closeRecurringModal() { $('#recurring-modal').hidden = true; recModalId = null; renderRecurring(); }
function renderRecGrid() {
  const r = recurring.find((x) => x.id === recModalId); if (!r) return;
  if (!r.dates || typeof r.dates !== 'object') r.dates = {};
  const map = r.dates; // 완료가 아니라 '이 날짜에 뜨게' 지정 맵
  const grid = $('#rec-grid'); if (!grid) return;
  const y = recMonth.getFullYear(), m = recMonth.getMonth();
  const lbl = $('#rec-label'); if (lbl) lbl.textContent = `${y}년 ${m + 1}월`;
  grid.innerHTML = '';
  const today = ymd(new Date());
  for (const c of monthGrid(y, m)) {
    const cellYmd = `${c.y}-${String(c.m + 1).padStart(2, '0')}-${String(c.d).padStart(2, '0')}`;
    const b = document.createElement('button');
    b.className = 'mini-day' + (c.inMonth ? '' : ' out') + (cellYmd === today ? ' today' : '') + (map[cellYmd] ? ' rec-on' : '');
    b.textContent = c.d;
    b.addEventListener('click', () => {
      if (map[cellYmd]) delete map[cellYmd]; else map[cellYmd] = true;
      scheduleSave(); renderRecGrid();
    });
    grid.appendChild(b);
  }
}

// ---- 알람 (사용자 지정 날짜+시간에 1회 알림) ----
function fmtAlarmAt(at) {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return String(at || '');
  let h = d.getHours(); const min = String(d.getMinutes()).padStart(2, '0');
  const ap = h < 12 ? '오전' : '오후'; h %= 12; if (h === 0) h = 12;
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${ap} ${h}:${min}`;
}
function renderAlarms() {
  const list = $('#alarm-list'); if (!list) return;
  list.innerHTML = '';
  const now = Date.now();
  const sorted = alarms.slice().sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  for (const a of sorted) {
    const past = new Date(a.at).getTime() < now; // 이미 지난(울린) 알람은 흐리게
    const li = document.createElement('li');
    li.className = 'mini-item' + (past ? ' done' : '');
    li.dataset.id = a.id; // 우클릭 삭제용
    const sp = document.createElement('span'); sp.className = 'mini-item-text'; sp.textContent = a.title || '알람';
    const tag = document.createElement('em'); tag.className = 'mini-tag'; tag.textContent = fmtAlarmAt(a.at);
    const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => { alarms = alarms.filter((x) => x.id !== a.id); scheduleSave(); renderAlarms(); });
    li.append(sp, tag, del); list.appendChild(li);
  }
}

// ---- 홈(대시보드) ----
function activateNavByTarget(target) {
  const li = [...document.querySelectorAll('[data-nav]')].find((n) => n.dataset.target === target);
  if (li) li.click();
}
// 배너 스타일(높이/줌/위치)을 홈과 모달 미리보기에 함께 적용
function applyBannerStyle() {
  const h = bannerCfg.height || 180, z = (bannerCfg.zoom || 100) / 100;
  const px = (bannerCfg.posX == null ? 50 : bannerCfg.posX), py = (bannerCfg.posY == null ? 50 : bannerCfg.posY);
  const wrap = $('#home-banner'); if (wrap) wrap.style.height = h + 'px';
  for (const id of ['#home-banner-img', '#banner-preview-img']) {
    const im = $(id);
    if (im) {
      const pan = Math.max(0, z - 1); // 줌으로 생긴 넘침(overflow)만큼 팬 가능
      const tx = (50 - px) * pan, ty = (50 - py) * pan; // 좌우/상하 이동(object-position로 안 되는 가로 보완)
      im.style.transform = `translate(${tx}%, ${ty}%) scale(${z})`;
      im.style.objectPosition = `${px}% ${py}%`;
    }
  }
}
function renderBanner() {
  const img = $('#home-banner-img'); if (!img) return;
  const empty = $('#home-banner-empty');
  const clear = $('#banner-clear');
  applyBannerStyle();
  if (banner) {
    img.src = banner; img.hidden = false;
    if (empty) empty.hidden = true;
    if (clear) clear.hidden = false;
  } else {
    img.hidden = true; img.removeAttribute('src');
    if (empty) empty.hidden = false;
    if (clear) clear.hidden = true;
  }
}
// 배너 편집 모달
function openBannerModal() {
  const pv = $('#banner-preview-img'), pe = $('#banner-preview-empty');
  if (banner) { pv.src = banner; pv.hidden = false; if (pe) pe.hidden = true; }
  else { pv.hidden = true; pv.removeAttribute('src'); if (pe) pe.hidden = false; }
  $('#banner-height').value = String(bannerCfg.height || 180);
  $('#banner-zoom').value = String(bannerCfg.zoom || 100);
  $('#banner-posx').value = String(bannerCfg.posX == null ? 50 : bannerCfg.posX);
  $('#banner-posy').value = String(bannerCfg.posY == null ? 50 : bannerCfg.posY);
  applyBannerStyle();
  $('#banner-modal').hidden = false;
}
function closeBannerModal() { $('#banner-modal').hidden = true; }
function resetBannerCfg() {
  bannerCfg = { height: 180, zoom: 100, posX: 50, posY: 50 };
  openBannerModal(); renderBanner(); scheduleSave();
}
// 홈 카드 선택 인덱스 (1번 클릭=선택, 다시 클릭/더블클릭=진입)
let homeSelectedIdx = -1;
function renderHome() {
  renderBanner();
  const grid = $('#home-grid'); if (!grid) return;
  const today = ymd(new Date());
  const ym = monthKey(today);
  const todayEvents = events.filter((e) => e.date === today).length;
  const activeTodos = todos.filter((t) => !t.done).length;
  const upcoming = works.filter((d) => d.status !== '완료' && d.due).sort((a, b) => a.due.localeCompare(b.due));
  const led = sumLedger(ledger, ym);
  const recentNote = notes.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  const memoPreview = recentNote ? (notePreview(recentNote).slice(0, 24) || '(빈 메모)') : '없음';
  const cards = [
    { ic: 'calendar', label: '오늘 일정', value: `${todayEvents}건`, view: 'calendar' },
    { ic: 'check', label: '남은 할일', value: `${activeTodos}개`, view: 'todos' },
    { ic: 'clock', label: '다가오는 마감', value: upcoming.length ? `${upcoming[0].title} · ${ddayLabel(daysUntil(upcoming[0].due, today))}` : '없음', view: 'deadlines' },
    { ic: 'wallet', label: '이번 달 지출', value: formatWon(led.expense), view: 'ledger' },
    { ic: 'check', label: '진행중 작업', value: works.filter((w) => w.status === '진행중').length + '건', view: 'deadlines' },
    { ic: 'note', label: '메모', value: memoPreview, view: 'notes' },
  ];
  grid.innerHTML = '';
  cards.forEach((c, i) => {
    const el = document.createElement('button');
    el.className = 'home-card' + (i === homeSelectedIdx ? ' selected' : '');
    el.innerHTML = '<div class="hc-icon"></div><div class="hc-label"></div><div class="hc-value"></div>';
    el.querySelector('.hc-icon').innerHTML = icon(c.ic);
    el.querySelector('.hc-label').textContent = c.label;
    el.querySelector('.hc-value').textContent = c.value;
    // 1번 클릭 = 선택(강조), 이미 선택된 카드 다시 클릭 = 진입. 더블클릭 = 항상 진입.
    el.addEventListener('click', () => {
      if (homeSelectedIdx === i) { activateNavByTarget(c.view); return; }
      homeSelectedIdx = i;
      grid.querySelectorAll('.home-card').forEach((n, idx) => n.classList.toggle('selected', idx === homeSelectedIdx));
    });
    el.addEventListener('dblclick', () => activateNavByTarget(c.view));
    grid.appendChild(el);
  });
}

// ---- 가계부 ----
// 가계부 색: 5종류별(정액제·들어옴 일반·들어옴 적금·나감 일반·나감 적금)로 색 지정 (분류별 아님)
const LEDGER_COLOR_DEFAULTS = { sub: '#14b8a6', income: '#2f9e6b', saving: '#7c5cff', expense: '#e5484d', saving_out: '#e8833a' };
const LEDGER_BUCKETS = [
  { key: 'sub', label: '정액제' },
  { key: 'income', label: '들어옴 일반' },
  { key: 'saving', label: '들어옴 적금' },
  { key: 'expense', label: '나감 일반' },
  { key: 'saving_out', label: '나감 적금' },
];
function ledgerColor(key) {
  return (prefs && prefs.ledgerColors && prefs.ledgerColors[key]) || LEDGER_COLOR_DEFAULTS[key] || '#888888';
}
// 정액제(구독) 자동 생성 내역인지 — 새 항목은 fromSub, 레거시는 메모의 '(정액제)'로 감지
function isSubItem(it) { return !!(it && (it.fromSub || /\(정액제\)/.test(it.memo || ''))); }
// 내역 → 5종류 버킷 키
function ledgerBucket(it) {
  const t = it && it.type;
  if (t === 'saving') return 'saving';
  if (t === 'saving_out') return 'saving_out';
  if (t === 'income') return 'income';
  return isSubItem(it) ? 'sub' : 'expense'; // expense(또는 미지정) → 정액제/나감 일반
}
function ledgerItemColor(it) { return ledgerColor(ledgerBucket(it)); }
// 가계부 날짜 그룹 라벨: "7월 14일 · 화"
function ledgerDayLabel(dayStr) {
  const [y, m, d] = String(dayStr).split('-').map(Number);
  const dow = DOW_KO[(new Date(y, m - 1, d).getDay() + 6) % 7];
  return `${m}월 ${d}일 · ${dow}`;
}
// 가계부 카테고리별 수입/지출 통계 (도넛 + 막대). 라이브러리 없이 순수 CSS
// 이 달 분석: 수입 vs 지출 비율을 '단일 도넛'으로. 가운데=잔액, 범례=수입/지출 그룹+카테고리.
function renderLedgerStats(ym) {
  const box = $('#ledger-stats'); if (!box) return;
  const s = sumLedger(ledger, ym); // {income, expense, saving, savingOut, balance}
  const hasFlow = s.income > 0 || s.expense > 0;
  const hasSaving = s.saving > 0 || s.savingOut > 0;
  if (!hasFlow && !hasSaving) { box.innerHTML = ''; box.hidden = true; return; }
  box.hidden = false;
  // 5종류별 색 사용 (분류별 아님)
  const GREEN = ledgerColor('income'), RED = ledgerColor('expense');
  const PURPLE = ledgerColor('saving'), ORANGE = ledgerColor('saving_out'); // 적금 들어옴 / 나감
  // 범례 그룹: 총액·비율% + 하위 소항목(sub = [{label,total,color}]).
  const group = (label, total, subs, dotCol, cls, pct) => {
    if (total <= 0) return '';
    const subRows = (subs || []).filter((x) => x.total > 0).map((x) =>
      `<div class="lstat-cat"><span class="lstat-cat-name"><i class="lstat-dot" style="background:${x.color}"></i>${textToHtml(x.label)}</span>`
      + `<span class="lstat-cat-amt">${formatWon(x.total)}</span></div>`).join('');
    return `<div class="lstat-group ${cls}">`
      + `<div class="lstat-grp-h"><span class="lstat-name"><i class="lstat-dot" style="background:${dotCol}"></i>${label}</span>`
      + `<span class="lstat-amt">${formatWon(total)} <em>${pct}%</em></span></div>`
      + (subRows ? `<div class="lstat-cats">${subRows}</div>` : '')
      + `</div>`;
  };
  // 이 달 정액제 합(지출 중) — 지출 범례를 '나감 일반' vs '정액제'로 나누기 위해
  const subTotal = ledger.filter((it) => monthKey(it.date) === ym && it.type === 'expense' && isSubItem(it))
    .reduce((a, it) => a + (Number(it.amount) || 0), 0);
  // 도넛 두 조각 생성기(a=첫색, b=둘째색) + 사이 간격
  const donut = (amtA, colA, amtB, colB) => {
    const flow = amtA + amtB; const both = amtA > 0 && amtB > 0;
    let acc = 0; const stops = [];
    const pushArc = (amt, col) => {
      if (amt <= 0) return;
      const start = (acc / flow) * 360; acc += amt; const end = (acc / flow) * 360;
      const gEnd = Math.max(start, both ? end - 1.5 : end);
      stops.push(`${col} ${start}deg ${gEnd}deg`);
      if (gEnd < end) stops.push(`var(--surface-2) ${gEnd}deg ${end}deg`);
    };
    pushArc(amtA, colA); pushArc(amtB, colB);
    return stops.length ? stops.join(', ') : 'var(--surface-2) 0deg 360deg';
  };
  // 패널 1: 수입 vs 지출 (잔액)
  let panels = '';
  if (hasFlow) {
    const segs = donut(s.income, GREEN, s.expense, RED);
    const balCls = s.balance >= 0 ? 'pos' : 'neg';
    const flow = s.income + s.expense;
    const incPct = flow > 0 ? Math.round((s.income / flow) * 100) : 0;
    const expPct = (s.income > 0 && s.expense > 0) ? (100 - incPct) : (flow > 0 ? Math.round((s.expense / flow) * 100) : 0);
    panels += `<div class="lstat-panel"><div class="lstat-sub">수입·지출</div><div class="lstat-body">`
      + `<div class="lstat-donut" style="background:conic-gradient(${segs})"><div class="lstat-hole"><span>잔액</span><strong class="${balCls}" title="${formatWon(s.balance)}">${formatWonShort(s.balance)}</strong></div></div>`
      + `<div class="lstat-rows">`
      + group('수입', s.income, [], GREEN, 'income', incPct)
      + group('지출', s.expense, (subTotal > 0 ? [{ label: '나감 일반', total: s.expense - subTotal, color: RED }, { label: '정액제', total: subTotal, color: ledgerColor('sub') }] : []), RED, 'expense', expPct)
      + `</div></div></div>`;
  }
  // 패널 2: 적금 분석 (들어온 적금 vs 나간 적금, 가운데 순적금) — 옆에
  if (hasSaving) {
    const segs = donut(s.saving, PURPLE, s.savingOut, ORANGE);
    const net = s.saving - s.savingOut;
    const netCls = net >= 0 ? 'pos' : 'neg';
    const sflow = s.saving + s.savingOut;
    const inPct = sflow > 0 ? Math.round((s.saving / sflow) * 100) : 0;
    const outPct = (s.saving > 0 && s.savingOut > 0) ? (100 - inPct) : (sflow > 0 ? Math.round((s.savingOut / sflow) * 100) : 0);
    panels += `<div class="lstat-panel"><div class="lstat-sub">적금</div><div class="lstat-body">`
      + `<div class="lstat-donut" style="background:conic-gradient(${segs})"><div class="lstat-hole"><span>순적금</span><strong class="${netCls}" title="${formatWon(net)}">${formatWonShort(net)}</strong></div></div>`
      + `<div class="lstat-rows">`
      + group('들어옴', s.saving, [], PURPLE, 'saving', inPct)
      + group('나감', s.savingOut, [], ORANGE, 'saving_out', outPct)
      + `</div></div></div>`;
  }
  box.innerHTML = `<div class="lstat-head"><span>이 달 분석</span></div><div class="lstat-panels">${panels}</div>`;
}
function renderLedger() {
  applySubscriptions(); // 정액제 → 이번 달 지출 자동 반영(중복 방지)
  renderSubAlert();   // 가계부 화면엔 임박분 안내(전체)는 계속 보여줌
  markSubsSeen();     // 가계부를 봤으니 '확인' 처리 → 배지 사라짐
  updateLedgerAlarmBadge();
  const monthEl = $('#ledger-month');
  if (monthEl && !monthEl.value) monthEl.value = monthKey(ymd(new Date()));
  const ym = (monthEl && monthEl.value) || monthKey(ymd(new Date()));
  const s = sumLedger(ledger, ym);
  $('#ledger-summary').innerHTML =
    `<div class="lsum income"><span>수입</span><strong>${formatWon(s.income)}</strong></div>` +
    `<div class="lsum expense"><span>지출</span><strong>${formatWon(s.expense)}</strong></div>` +
    ((s.saving > 0 || s.savingOut > 0) ? `<div class="lsum saving"><span>적금</span><strong>${formatWon(s.saving - s.savingOut)}</strong></div>` : '') +
    `<div class="lsum balance ${s.balance >= 0 ? 'pos' : 'neg'}"><span>잔액</span><strong>${formatWon(s.balance)}</strong></div>`;
  renderLedgerStats(ym);
  const list = $('#ledger-list'); list.innerHTML = '';
  let items = ledger.filter((it) => monthKey(it.date) === ym);
  if (!prefs.manual.ledger) items = items.sort((a, b) => b.date.localeCompare(a.date));
  if (!items.length) { list.innerHTML = '<div class="empty-hint">이 달 내역이 없어요.</div>'; return; }
  // 날짜별 순합계(그룹 헤더에 표시) — 적금은 잔액에 영향 없으므로 날짜 합계에서도 제외(0)
  const cashSign = (t) => (t === 'income') ? 1 : (t === 'saving' || t === 'saving_out') ? 0 : -1;
  // 목록 행에 보일 부호: 적금은 방향대로(들어옴 적금 +, 나감 적금 −)
  const rowSign = (t) => (t === 'income' || t === 'saving') ? 1 : -1;
  const dayNet = {};
  for (const it of items) dayNet[it.date] = (dayNet[it.date] || 0) + cashSign(it.type) * (Number(it.amount) || 0);
  let curDate = null;
  for (const it of items) {
    // 날짜가 바뀌면 그룹 헤더 삽입 (반복 MM-DD 대신)
    if (it.date !== curDate) {
      curDate = it.date;
      const net = dayNet[it.date] || 0;
      const grp = document.createElement('div'); grp.className = 'ledger-daygrp';
      const lab = document.createElement('span'); lab.className = 'ldg-label'; lab.textContent = ledgerDayLabel(it.date);
      const ns = document.createElement('span'); ns.className = 'ldg-net ' + (net >= 0 ? 'pos' : 'neg');
      ns.textContent = (net >= 0 ? '+' : '-') + formatWon(Math.abs(net));
      grp.append(lab, ns);
      list.appendChild(grp);
    }
    const row = document.createElement('div');
    row.className = 'ledger-row ' + it.type;
    row.dataset.id = it.id;
    // 5종류별 색 (분류별 아님): 버킷색으로 칩·악센트·금액을 통일
    const bColor = ledgerItemColor(it);
    row.style.setProperty('--lr-accent', bColor);
    const bucketLabel = { sub: '정액제', income: '수입', saving: '적금', expense: '지출', saving_out: '적금' };
    const catName = it.category || bucketLabel[ledgerBucket(it)] || '지출';
    const cat = document.createElement('span'); cat.className = 'lr-cat'; cat.textContent = catName;
    cat.style.background = bColor; cat.style.color = idealText(bColor);
    const memo = document.createElement('span'); memo.className = 'lr-memo'; memo.textContent = it.memo || '';
    const amt = document.createElement('span'); amt.className = 'lr-amt'; amt.textContent = (rowSign(it.type) > 0 ? '+' : '-') + formatWon(it.amount);
    amt.style.color = bColor;
    const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', (e) => { e.stopPropagation(); ledger = ledger.filter((x) => x.id !== it.id); scheduleSave(); renderLedger(); });
    row.classList.add('lr-clickable');
    row.addEventListener('click', () => openLedgerModal(it.id)); // 행 클릭 → 수정 모달 (작업관리처럼)
    row.append(cat, memo, amt, del);
    list.appendChild(row);
  }
  filterCurrentRows();
}

// ---- 가계부 내역 추가/수정 모달 (작업 모달과 같은 패턴) ----
let editingLedgerId = null;
const LEDGER_TYPES = ['income', 'expense', 'saving', 'saving_out'];
// 2단 토글 상태: 흐름(in=들어옴/out=나감) × 성격(normal=일반/saving=적금)
let ledgerFlow = 'out';     // 기본 지출
let ledgerNature = 'normal';
// 흐름+성격 → 내부 type
function computeLedgerType() {
  if (ledgerNature === 'saving') return ledgerFlow === 'in' ? 'saving' : 'saving_out'; // 적금: 들어옴/나감 둘 다(잔액엔 영향 없이 따로 집계)
  return ledgerFlow === 'in' ? 'income' : 'expense';                                   // 수입 / 지출
}
// type → 흐름/성격 (모달 열 때 역매핑)
function typeToFlowNature(t) {
  switch (t) {
    case 'income': return ['in', 'normal'];
    case 'saving': return ['in', 'saving'];        // 적금 들어옴
    case 'saving_out': return ['out', 'saving'];   // 적금 나감
    default: return ['out', 'normal']; // expense
  }
}
// 두 토글 버튼의 선택 표시 갱신
function refreshLedgerToggles() {
  const ft = $('#lm-flow-toggle');
  if (ft) ft.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x.dataset.flow === ledgerFlow));
  const nt = $('#lm-nature-toggle');
  if (nt) nt.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x.dataset.nature === ledgerNature));
}
function setLedgerModalType(t) {
  const type = LEDGER_TYPES.includes(t) ? t : 'expense';
  [ledgerFlow, ledgerNature] = typeToFlowNature(type);
  ledgerType = type;
  refreshLedgerToggles();
}
function openLedgerModal(id) {
  const it = id ? ledger.find((x) => x.id === id) : null;
  editingLedgerId = it ? it.id : null;
  const isNew = !it;
  const mt = $('#ledger-modal-title'); if (mt) mt.textContent = isNew ? '내역 추가' : '내역 수정';
  const dl = $('#lm-del'); if (dl) dl.hidden = isNew;
  setLedgerModalType(it ? it.type : 'expense');
  $('#lm-date').value = it ? it.date : ymd(new Date());
  $('#lm-amount').value = (it && it.amount) ? String(it.amount) : '';
  $('#lm-category').value = it ? (it.category || '') : '';
  $('#lm-memo').value = it ? (it.memo || '') : '';
  $('#ledger-modal').hidden = false;
  setTimeout(() => $('#lm-amount').focus(), 30);
}
function closeLedgerModal() { $('#ledger-modal').hidden = true; editingLedgerId = null; }
function saveLedgerModal() {
  const amount = Number($('#lm-amount').value);
  if (!amount) { toast('금액을 입력하세요.'); return; }
  const date = $('#lm-date').value || ymd(new Date());
  const data = { date, type: ledgerType, amount, category: $('#lm-category').value.trim(), memo: $('#lm-memo').value.trim() };
  if (editingLedgerId) {
    const it = ledger.find((x) => x.id === editingLedgerId);
    if (it) Object.assign(it, data);
  } else {
    ledger.unshift({ id: crypto.randomUUID(), ...data });
  }
  scheduleSave(); renderLedger(); closeLedgerModal();
}

// ---- 작업 관리 (마감·커미션·외주 통합) ----
const WORK_STATUS = ['대기', '진행중', '완료'];
const WORK_ORDER = { 대기: 0, 진행중: 1, 완료: 2 };
function renderWorks() {
  const list = $('#deadline-list'); if (!list) return;
  const today = ymd(new Date());
  const monthEl = $('#deadline-month');
  if (monthEl && monthEl.value !== deadlineMonth) monthEl.value = deadlineMonth;
  document.querySelectorAll('#work-filter .seg-btn').forEach((b) => b.classList.toggle('on', b.dataset.wf === workFilter));
  { const whd = $('#work-hide-done'); if (whd) whd.checked = !!prefs.hideDoneWorks; }

  // 필터 적용: 전체 / 주간(이번 주) / 월(deadlineMonth)
  let scope = works;
  if (workFilter === 'week') {
    const wa = ymd(startOfWeek(new Date())), wb = ymd(addDays(startOfWeek(new Date()), 6));
    scope = works.filter((d) => d.due && d.due >= wa && d.due <= wb);
  } else if (workFilter === 'month' && deadlineMonth) {
    scope = works.filter((d) => monthKey(d.due) === deadlineMonth);
  }

  // 상단 요약: 상태별 건수 + 금액 합계 (필터 범위 기준)
  const cnt = (st) => scope.filter((d) => d.status === st).length;
  const totalAll = scope.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const sum = $('#deadline-summary');
  if (sum) {
    const label = workFilter === 'week' ? weekRangeLabel(startOfWeek(new Date()))
      : (workFilter === 'month' && deadlineMonth) ? deadlineMonth.replace('-', '년 ') + '월' : '전체';
    sum.innerHTML =
      `<div class="lsum"><span>대기</span><strong>${cnt('대기')}건</strong></div>` +
      `<div class="lsum"><span>진행중</span><strong>${cnt('진행중')}건</strong></div>` +
      `<div class="lsum income"><span>완료</span><strong>${cnt('완료')}건</strong></div>` +
      `<div class="lsum"><span>${label} 금액</span><strong>${formatWon(totalAll)}</strong></div>`;
  }

  const items = prefs.manual.works ? [...scope] : [...scope].sort((a, b) =>
    (WORK_ORDER[a.status] - WORK_ORDER[b.status]) || String(a.due || '').localeCompare(String(b.due || '')));
  const shown = prefs.hideDoneWorks ? items.filter((d) => d.status !== '완료') : items;
  list.innerHTML = '';
  if (!items.length) { list.innerHTML = '<div class="empty-hint">등록된 작업이 없어요.</div>'; return; }

  for (const it of shown) {
    const doneStatus = it.status === '완료';
    const n = it.due ? daysUntil(it.due, today) : null;
    let cls = '';
    if (!doneStatus && n !== null) { if (n < 0) cls = 'overdue'; else if (n === 0) cls = 'today'; else if (n <= 3) cls = 'soon'; }
    const stKey = doneStatus ? 'done' : it.status === '진행중' ? 'prog' : 'wait';

    const row = document.createElement('div');
    row.className = 'deadline-row' + (cls ? ' ' + cls : '') + (doneStatus ? ' done' : ''); // 임박(overdue/today/soon)을 행에도 → 왼쪽 색 띠
    row.dataset.id = it.id;

    const body = document.createElement('div'); body.className = 'dl-body dl-clickable';
    // 제목줄: 상태 색점 + 제목
    const titleRow = document.createElement('div'); titleRow.className = 'dl-titlerow';
    const dot = document.createElement('span'); dot.className = 'dl-sdot st-' + stKey; dot.title = it.status || '대기';
    const title = document.createElement('span'); title.className = 'dl-title'; title.textContent = it.title;
    titleRow.append(dot, title);
    // 정보줄: 클라이언트(강조) + 플랫폼/유형 칩 (연락처·메모는 편집 모달에서)
    const sub = document.createElement('div'); sub.className = 'dl-sub';
    if (it.client) { const c = document.createElement('span'); c.className = 'dl-client'; c.textContent = it.client; sub.appendChild(c); }
    if (it.platform) { const p = document.createElement('span'); p.className = 'dl-chip'; p.textContent = it.platform; sub.appendChild(p); }
    if (it.type) { const t = document.createElement('span'); t.className = 'dl-chip'; t.textContent = it.type; sub.appendChild(t); }
    // 진행도 = 게이지 바 하나(드래그 가능, 채움이 곧 진행도). 상태는 값으로 자동 결정.
    const prog = document.createElement('div'); prog.className = 'dl-progress';
    const pct = workProgress(it); // 체크리스트 있으면 그 비율, 없으면 수동 progress
    const stForPct = statusForPct;
    const fillColFor = (st) => st === '완료' ? 'var(--success)' : st === '진행중' ? 'var(--accent)' : 'var(--text-mute)';
    const range = document.createElement('input');
    range.type = 'range'; range.min = '0'; range.max = '100'; range.step = '5'; range.value = String(pct);
    range.className = 'dl-range';
    const applyGauge = (v, st) => { range.style.setProperty('--p', v + '%'); range.style.setProperty('--fillcol', fillColFor(st)); };
    applyGauge(pct, stForPct(pct));
    const pctLabel = document.createElement('span'); pctLabel.className = 'dl-pct'; pctLabel.textContent = pct + '%';
    const statLabel = document.createElement('span'); statLabel.className = 'dl-stat'; statLabel.textContent = stForPct(pct);
    const setDot = (st) => { dot.className = 'dl-sdot st-' + (st === '완료' ? 'done' : st === '진행중' ? 'prog' : 'wait'); dot.title = st; statLabel.textContent = st; };
    let rangeRaf = null;
    range.addEventListener('input', () => { // 드래그 중: 게이지 채움·%·상태 미리보기(저장 X). rAF로 레이아웃 스래싱 방지
      if (rangeRaf) cancelAnimationFrame(rangeRaf);
      rangeRaf = requestAnimationFrame(() => {
        const v = Number(range.value); const st = stForPct(v);
        applyGauge(v, st); pctLabel.textContent = v + '%'; setDot(st);
      });
    });
    range.addEventListener('change', () => { commitWork(it, stForPct(Number(range.value)), Number(range.value)); }); // 놓으면 상태 자동 + 저장/재렌더
    prog.append(range, statLabel, pctLabel);
    // 배치49: 체크리스트가 있으면 슬라이더 아래에 체크 항목 — 체크하면 진행율 자동 반영(슬라이더도 따라감)
    if (Array.isArray(it.checklist) && it.checklist.length) {
      const cl = document.createElement('div'); cl.className = 'dl-checklist';
      const doneN = it.checklist.filter((c) => c && c.done).length;
      const collapsed = !!it.clCollapsed; // 기본 펼침, 접으면 저장됨
      // 제목 줄 = 접기/펼치기 토글(화살표 + 진행 수)
      const head = document.createElement('button'); head.type = 'button'; head.className = 'dl-cl-head' + (collapsed ? ' collapsed' : '');
      const arrow = document.createElement('span'); arrow.className = 'dl-cl-arrow'; arrow.textContent = collapsed ? '▸' : '▾';
      const htx = document.createElement('span'); htx.textContent = `체크리스트 ${doneN}/${it.checklist.length}`;
      head.append(arrow, htx);
      head.addEventListener('click', () => { it.clCollapsed = !collapsed; scheduleSave(); renderWorks(); });
      cl.appendChild(head);
      const itemsWrap = document.createElement('div'); itemsWrap.className = 'dl-cl-items'; if (collapsed) itemsWrap.hidden = true;
      for (const item of it.checklist) {
        const lab = document.createElement('label'); lab.className = 'dl-check' + (item.done ? ' done' : '');
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!item.done;
        cb.addEventListener('change', () => { item.done = cb.checked; const v = checklistPct(it); commitWork(it, statusForPct(v), v); });
        const tx = document.createElement('span'); tx.className = 'dl-check-tx'; tx.textContent = item.text || '';
        lab.append(cb, tx); itemsWrap.appendChild(lab);
      }
      cl.appendChild(itemsWrap);
      prog.appendChild(cl);
    }
    body.append(titleRow, sub, prog);
    // 제목/정보줄 클릭 → 편집 모달 (진행률 슬라이더 영역은 제외)
    body.addEventListener('click', (e) => { if (e.target.closest('.dl-progress')) return; openWorkModal(it.id); });

    // 우측: 금액(우측정렬) + D-day 배지
    const right = document.createElement('div'); right.className = 'dl-right';
    if (Number(it.amount) > 0) { const a = document.createElement('span'); a.className = 'dl-amt'; a.textContent = formatWon(it.amount); right.appendChild(a); }
    // 상태는 슬라이더 옆(dl-stat)에서 표시 → 완료 시 오른쪽 '완료' 배지는 중복이라 생략. 미완료는 D-day만 표시.
    const badge = document.createElement('span'); badge.className = 'dl-badge ' + cls; badge.textContent = doneStatus ? '' : (n === null ? '' : ddayLabel(n));
    if (badge.textContent) right.appendChild(badge);

    const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => deleteWork(it.id));
    row.append(body, right, del); // 진행도=슬라이더 하나로 통합(상태 드롭다운 제거), 완료 상태가 곧 가계부 수입
    list.appendChild(row);
  }
  filterCurrentRows();
  renderSidebarStats();
}

// 작업 입금 상태 토글 + 가계부 '수입' 자동 연동 (ledgerId로 중복 방지)
function setWorkPaid(w, paid) {
  if (!w) return;
  const amt = Number(w.amount) || 0;
  if (paid && amt > 0) {
    const e = w.ledgerId ? ledger.find((x) => x.id === w.ledgerId) : null;
    if (e) { e.amount = amt; e.memo = w.title || ''; } // 이미 연동됨 → 금액/메모 동기화
    else {
      const entry = { id: crypto.randomUUID(), date: ymd(new Date()), type: 'income', amount: amt, category: '작업 입금', memo: w.title || '' };
      ledger.unshift(entry);
      w.ledgerId = entry.id;
    }
  } else if (w.ledgerId) { // 미입금/금액0 → 연동된 수입 제거
    ledger = ledger.filter((x) => x.id !== w.ledgerId);
    w.ledgerId = '';
  }
  w.paid = !!paid;
  scheduleSave(); renderWorks(); renderLedger();
}
// 작업 진행률·상태 통합 커밋: 상태와 수동 슬라이더를 하나로(완료=100, 대기=0, 그외=진행중).
// 완료 상태가 바뀌면 setWorkPaid가 가계부 연동+저장+재렌더, 아니면 직접 저장+재렌더.
function commitWork(it, status, progress) {
  if (!it) return;
  const wasDone = it.status === '완료';
  it.status = status;
  it.progress = Math.max(0, Math.min(100, Number(progress) || 0));
  it.done = status === '완료';
  if ((status === '완료') !== wasDone) setWorkPaid(it, it.done);
  else { scheduleSave(); renderWorks(); }
}

// ---- 작업 항목 편집 모달 (메모 포함 전체 필드) ----
let editingWorkId = null;
let editingChecklist = []; // 작업 모달에서 편집 중인 체크리스트(저장 전 임시)
// 모달 체크리스트 편집 UI 그리기
function renderWorkChecklistEditor() {
  const box = $('#w-checklist'); if (!box) return;
  box.innerHTML = '';
  editingChecklist.forEach((item, i) => {
    const row = document.createElement('div'); row.className = 'wck-row';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!item.done;
    cb.addEventListener('change', () => { item.done = cb.checked; });
    const tx = document.createElement('input'); tx.type = 'text'; tx.className = 'wck-text'; tx.value = item.text || ''; tx.placeholder = '항목 내용';
    tx.addEventListener('input', () => { item.text = tx.value; });
    const del = document.createElement('button'); del.type = 'button'; del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => { editingChecklist.splice(i, 1); renderWorkChecklistEditor(); });
    row.append(cb, tx, del); box.appendChild(row);
  });
}
function openWorkModal(id) {
  const w = id ? works.find((x) => x.id === id) : null;
  editingWorkId = w ? w.id : null;
  const isNew = !w;
  const mt = $('#work-modal-title'); if (mt) mt.textContent = isNew ? '작업 추가' : '작업 수정';
  const wd = $('#work-del'); if (wd) wd.hidden = isNew; // 신규엔 삭제 버튼 없음
  $('#w-title').value = w ? (w.title || '') : '';
  $('#w-client').value = w ? (w.client || '') : '';
  $('#w-contact').value = w ? (w.contact || '') : '';
  $('#w-platform').value = w ? (w.platform || '') : '';
  $('#w-type').value = w ? (w.type || '') : '';
  $('#w-amount').value = (w && w.amount) ? String(w.amount) : '';
  $('#w-status').value = (w && WORK_STATUS.includes(w.status)) ? w.status : '대기';
  $('#w-due').value = w ? (w.due || '') : ymd(new Date()); // 신규 기본 마감 = 오늘
  $('#w-notes').value = w ? (w.notes || '') : '';
  editingChecklist = (w && Array.isArray(w.checklist)) ? w.checklist.map((c) => ({ id: c.id, text: c.text || '', done: !!c.done })) : [];
  renderWorkChecklistEditor();
  $('#work-modal').hidden = false;
  setTimeout(() => $('#w-title').focus(), 30);
}
function closeWorkModal() { $('#work-modal').hidden = true; editingWorkId = null; }
function saveWorkModal() {
  const title = $('#w-title').value.trim(); const due = $('#w-due').value;
  if (!title || !due) { toast('제목과 마감일을 입력하세요.'); return; }
  const status = $('#w-status').value;
  let w = editingWorkId ? works.find((x) => x.id === editingWorkId) : null;
  if (!w) { w = { id: crypto.randomUUID(), progress: 0 }; works.push(w); } // 신규 추가
  Object.assign(w, {
    title, due, status, done: status === '완료',
    client: $('#w-client').value.trim(),
    contact: $('#w-contact').value.trim(),
    platform: $('#w-platform').value.trim(),
    type: $('#w-type').value.trim(),
    amount: Number($('#w-amount').value) || 0,
    notes: $('#w-notes').value.trim(),
  });
  // 체크리스트 저장(빈 항목 제외)
  w.checklist = editingChecklist.filter((c) => (c.text || '').trim()).map((c) => ({ id: c.id || crypto.randomUUID(), text: c.text.trim(), done: !!c.done }));
  // 진행률·상태: 체크리스트 있으면 그 비율로 자동(방금 편집함), 없으면 상태값에 맞춰 보정
  const cp = checklistPct(w);
  if (cp != null) { w.progress = cp; w.status = statusForPct(cp); w.done = cp >= 100; }
  else if (status === '완료') w.progress = 100;
  else if (status === '대기') w.progress = 0;
  else if (!(Number(w.progress) > 0 && Number(w.progress) < 100)) w.progress = 50;
  disarmPastWorkReminders(w); // 과거 마감으로 바꾼 알림은 다시 안 울리게
  setWorkPaid(w, w.status === '완료'); // 완료 = 가계부 수입 자동 기록(해제 시 회수) + 저장/렌더
  closeWorkModal();
}
// 작업 삭제 — 입금 연동으로 만들어진 가계부 수입도 함께 회수(유령 수입 방지)
function deleteWork(id) {
  const w = works.find((x) => x.id === id);
  if (w && w.ledgerId) ledger = ledger.filter((x) => x.id !== w.ledgerId);
  works = works.filter((x) => x.id !== id);
  scheduleSave(); renderWorks(); renderLedger();
}
function deleteWorkModal() {
  if (editingWorkId && confirm('이 작업을 삭제할까요?')) {
    deleteWork(editingWorkId); closeWorkModal();
  }
}

// ---- 메모 (서식 툴바 + contenteditable) ----
const NOTE_TOOLS = [
  { cmd: 'bold', label: 'B', title: '굵게', style: 'font-weight:700' },
  { cmd: 'italic', label: 'I', title: '기울임', style: 'font-style:italic' },
  { cmd: 'underline', label: 'U', title: '밑줄', style: 'text-decoration:underline' },
  { cmd: 'formatBlock', arg: 'H1', label: 'H1', title: '큰 제목' },
  { cmd: 'formatBlock', arg: 'H2', label: 'H2', title: '중간 제목' },
  { cmd: 'formatBlock', arg: 'H3', label: 'H3', title: '작은 제목' },
  { cmd: 'insertUnorderedList', label: '•', title: '글머리 목록' },
  { cmd: 'insertOrderedList', label: '1.', title: '번호 목록' },
];
// 글자색 / 형광펜 프리셋
const NOTE_TEXT_COLORS = ['#1d2030', '#e5484d', '#2f6bb0', '#2f8f5b'];
const NOTE_HILITE_COLORS = ['#fff3a3', '#c7f0d2', '#ffd6e7'];
function noteHtml(nt) {
  if (typeof nt.html === 'string') return nt.html;
  return textToHtml(nt.text || '');
}
// 미리보기 텍스트 (제목 한 줄 + 본문 스니펫)
function notePreview(nt) {
  const txt = stripHtml(noteHtml(nt));
  return txt || '';
}
// 이미지 dataURL 크기 자동 조절 — GIF(움짤)는 원본 유지, 그 외는 긴 변 maxSide 넘으면 축소(용량↓)
function shrinkImageDataUrl(dataUrl, maxSide) {
  return new Promise((resolve) => {
    try {
      if (/^data:image\/gif/i.test(dataUrl)) return resolve(dataUrl); // 움짤 보존
      const max = maxSide || 1400;
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h || Math.max(w, h) <= max) return resolve(dataUrl);
        const s = max / Math.max(w, h);
        const cw = Math.round(w * s), ch = Math.round(h * s);
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
        const isPng = /^data:image\/png/i.test(dataUrl);
        resolve(cv.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.85));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    } catch (_) { resolve(dataUrl); }
  });
}
// ---- 메모 이미지 저장소 (IndexedDB) ----
// 사진을 메모 글(html)에서 빼 별도로 보관 → data.json엔 참조(<img data-img="id">)만 남아 가벼움.
// 저장소를 못 열면(구형/오류) 전부 null 반환 → 호출부는 기존처럼 인라인 base64로 폴백(기능 유지).
let _imgDBP = null;
function imgDB() {
  if (_imgDBP) return _imgDBP;
  _imgDBP = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open('hada', 1);
      req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains('imgs')) db.createObjectStore('imgs', { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) { resolve(null); }
  });
  return _imgDBP;
}
function imgPut(dataUrl, thumb, forceId) {
  return imgDB().then((db) => new Promise((resolve) => {
    if (!db) return resolve(null);
    try {
      const id = forceId || crypto.randomUUID();
      const tx = db.transaction('imgs', 'readwrite');
      tx.objectStore('imgs').put({ id, dataUrl, thumb: thumb || '' });
      tx.oncomplete = () => resolve(id);
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch (_) { resolve(null); }
  }));
}
function imgGet(id) {
  return imgDB().then((db) => new Promise((resolve) => {
    if (!db || !id) return resolve(null);
    try {
      const req = db.transaction('imgs', 'readonly').objectStore('imgs').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (_) { resolve(null); }
  }));
}
function imgDel(id) {
  return imgDB().then((db) => new Promise((resolve) => {
    if (!db || !id) return resolve(false);
    try {
      const tx = db.transaction('imgs', 'readwrite');
      tx.objectStore('imgs').delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) { resolve(false); }
  }));
}
// 읽은 이미지 레코드 캐시(세션 내, 용량 상한 LRU) — 같은 사진 재조회 방지 + RAM 상한.
// 목록 썸네일은 thumb만 보관해(원본 base64를 RAM에 안 남김) 많이 둘러봐도 메모리가 상한 안에서만 쓰임.
const imgRecCache = new Map();
let imgCacheBytes = 0;
const IMG_CACHE_MAX = 24 * 1024 * 1024; // ≈24MB 넘으면 오래된 것부터 버림
function recBytes(rec) { return rec ? ((rec.dataUrl ? rec.dataUrl.length : 0) + (rec.thumb ? rec.thumb.length : 0)) : 0; }
function cacheGet(id) {
  if (!imgRecCache.has(id)) return undefined;
  const rec = imgRecCache.get(id);
  imgRecCache.delete(id); imgRecCache.set(id, rec); // 최근 사용으로 재삽입(LRU)
  return rec;
}
function cacheSet(id, rec) {
  if (imgRecCache.has(id)) { imgCacheBytes -= recBytes(imgRecCache.get(id)); imgRecCache.delete(id); }
  imgRecCache.set(id, rec); imgCacheBytes += recBytes(rec);
  for (const k of imgRecCache.keys()) { // 상한 초과분 제거(방금 넣은 id는 보호)
    if (imgCacheBytes <= IMG_CACHE_MAX) break;
    if (k === id) continue;
    imgCacheBytes -= recBytes(imgRecCache.get(k)); imgRecCache.delete(k);
  }
}
async function resolveImg(id, kind) {
  if (!id) return '';
  let rec = cacheGet(id);
  if (rec === undefined) {
    const full = await imgGet(id);
    if (!full) { cacheSet(id, null); return ''; } // 없는 이미지: 바이트0로 캐시해 재조회 방지
    if (kind === 'thumb' && full.thumb) rec = { thumb: full.thumb, dataUrl: '', _thumbOnly: true }; // 목록: 썸네일만
    else rec = full;                                                                                 // 에디터/열기: 전체
    cacheSet(id, rec);
  } else if (rec && rec._thumbOnly && kind !== 'thumb') {
    const full = await imgGet(id); // full 필요한데 썸네일만 캐시됨 → 전체 재조회(드묾)
    if (full) { rec = full; cacheSet(id, rec); }
  }
  if (!rec) return '';
  return (kind === 'thumb' && rec.thumb) ? rec.thumb : rec.dataUrl;
}
// 사진 1장을 저장소에 넣고 참조 id 반환(썸네일 400px 동반). 실패 시 null → 인라인 폴백.
async function storeNoteImage(fullDataUrl) {
  if (!fullDataUrl) return null;
  const full = await shrinkImageDataUrl(fullDataUrl, 1400);
  let thumb = '';
  try { thumb = await shrinkImageDataUrl(full, 400); } catch (_) { thumb = ''; }
  if (thumb === full) thumb = ''; // 이미 작으면 thumb 생략(full 사용)
  const id = await imgPut(full, thumb);
  if (!id) return null;
  cacheSet(id, { id, dataUrl: full, thumb });
  return id;
}
// 저장용 직렬화: 에디터 html에서 참조이미지(data-img)의 표시용 src를 제거(참조만 남김).
function serializeNoteEditor(editorEl) {
  try {
    const clone = editorEl.cloneNode(true);
    clone.querySelectorAll('img[data-img]').forEach((im) => im.removeAttribute('src'));
    return clone.innerHTML;
  } catch (_) { return editorEl.innerHTML; }
}
// 에디터에 들어온 참조이미지(data-img, src 없음)에 저장소서 꺼낸 src를 채워 보이게.
async function hydrateNoteImages(editorEl) {
  const imgs = editorEl.querySelectorAll('img[data-img]:not([src])');
  for (const im of imgs) {
    const url = await resolveImg(im.getAttribute('data-img'), 'full');
    if (url) im.src = url;
  }
}
// 기존 메모 속 인라인 base64 이미지를 저장소로 이전(1회성). 저장 성공분만 참조로 치환(유실 0).
// 반환: 하나라도 바뀌었으면 true. 저장소 못 열면 아무것도 안 함(인라인 유지).
async function migrateNoteImages() {
  if (!(await imgDB())) return false;
  let changed = false;
  for (const nt of notes) {
    const html = (typeof nt.html === 'string') ? nt.html : '';
    if (!/<img[^>]+src=["']data:image/i.test(html)) continue; // 인라인 base64 있는 메모만
    const tpl = document.createElement('div'); tpl.innerHTML = html;
    let noteChanged = false;
    for (const im of tpl.querySelectorAll('img')) {
      if (im.hasAttribute('data-img')) continue; // 이미 참조
      const src = im.getAttribute('src') || '';
      if (!/^data:image/i.test(src)) continue;
      const id = await storeNoteImage(src);
      if (!id) continue; // 저장 실패 → 인라인 그대로 둠(유실 방지)
      const rec = await imgGet(id); // 읽기 재확인
      if (!rec) continue;
      im.setAttribute('data-img', id); im.removeAttribute('src');
      noteChanged = true;
    }
    if (noteChanged) { nt.html = tpl.innerHTML; changed = true; }
  }
  return changed;
}
// 메모 서식 툴바를 barEl에 구성 (editorEl 대상, nt에 저장)
// 색 문자열(#hex / rgb() / rgba())에서 'r,g,b' 삼원색만 뽑음. 투명/없음이면 null.
function rgbTriplet(str) {
  const s = String(str || '').trim();
  if (!s || s === 'transparent' || s === 'none') return null;
  if (s[0] === '#') { const { r, g, b } = hexToRgb(s); return `${r},${g},${b}`; }
  const m = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) {
    // rgba(...,0) = 투명 → null
    const a = s.match(/rgba?\([^)]*,\s*([0-9.]+)\s*\)/i);
    if (a && Number(a[1]) === 0) return null;
    return `${Number(m[1])},${Number(m[2])},${Number(m[3])}`;
  }
  return null;
}
// 현재 선택(커서) 위치의 조상 요소들을 editor까지 올라가며 실제 배경색(삼원색)을 찾음.
function selectionBgTriplet(editorEl) {
  try {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    let node = sel.anchorNode;
    if (node && node.nodeType === 3) node = node.parentNode; // 텍스트노드 → 부모 요소
    while (node && node !== editorEl && node.nodeType === 1) {
      const bg = getComputedStyle(node).backgroundColor;
      const t = rgbTriplet(bg);
      if (t) return t;
      node = node.parentNode;
    }
  } catch (_) {}
  return null;
}
function buildNoteToolbar(barEl, editorEl, nt) {
  barEl.innerHTML = '';
  const save = () => { nt.html = serializeNoteEditor(editorEl); delete nt.text; nt.updatedAt = new Date().toISOString(); scheduleSave(); };
  const runCmd = (cmd, arg) => {
    editorEl.focus();
    try { document.execCommand('styleWithCSS', false, true); } catch (_) {}
    document.execCommand(cmd, false, arg || null);
    save();
  };
  for (const t of NOTE_TOOLS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nt-btn'; b.title = t.title;
    b.textContent = t.label; if (t.style) b.setAttribute('style', t.style);
    b.addEventListener('mousedown', (e) => { e.preventDefault(); runCmd(t.cmd, t.arg); });
    barEl.appendChild(b);
  }
  for (const col of NOTE_TEXT_COLORS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nt-color'; b.title = '글자색';
    b.style.color = col; b.textContent = 'A';
    b.addEventListener('mousedown', (e) => { e.preventDefault(); runCmd('foreColor', col); });
    barEl.appendChild(b);
  }
  for (const col of NOTE_HILITE_COLORS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nt-hilite'; b.title = '형광펜 (한 번 더 누르면 해제)';
    b.style.background = col;
    b.addEventListener('mousedown', (e) => {
      e.preventDefault();
      editorEl.focus();
      try { document.execCommand('styleWithCSS', false, true); } catch (_) {}
      // 현재 선택이 이 색으로 칠해져 있으면 해제(transparent), 아니면 적용 → 토글.
      // 두 경로로 현재색 확인: (a) queryCommandValue, (b) 선택 위치 조상의 실제 배경색.
      const want = rgbTriplet(col);
      let cur = '';
      try { cur = document.queryCommandValue('hiliteColor') || ''; } catch (_) {}
      if (!cur || cur === 'transparent') { try { cur = document.queryCommandValue('backColor') || ''; } catch (_) {} }
      let on = (rgbTriplet(cur) === want);
      if (!on) on = (selectionBgTriplet(editorEl) === want); // 보강: 실제 배경색까지 확인
      const apply = on ? 'transparent' : col;
      if (!document.execCommand('hiliteColor', false, apply)) document.execCommand('backColor', false, apply);
      save();
    });
    barEl.appendChild(b);
  }
  // 이미지/움짤 삽입
  const imgBtn = document.createElement('button'); imgBtn.type = 'button'; imgBtn.className = 'nt-btn nt-img'; imgBtn.title = '이미지/움짤 삽입'; imgBtn.textContent = '사진';
  imgBtn.addEventListener('mousedown', (e) => e.preventDefault());
  imgBtn.addEventListener('click', async () => {
    if (!(window.api.image && window.api.image.pick)) { toast('업데이트가 필요해요(이미지).'); return; }
    let r; try { r = await window.api.image.pick(); } catch (_) { return; }
    if (!r || !r.ok) { if (r && r.error && r.error !== 'CANCELED') toast('이미지 오류: ' + r.error); return; }
    // 사진을 저장소에 넣고 참조(data-img)만 글에 삽입 → data.json 가벼움. 실패 시 인라인 폴백.
    const id = await storeNoteImage(r.dataUrl);
    editorEl.focus();
    let html;
    if (id) { const url = await resolveImg(id, 'full'); html = `<img data-img="${id}" src="${url}" alt="메모 이미지">`; }
    else { const url = await shrinkImageDataUrl(r.dataUrl, 1400); html = `<img src="${url}" alt="메모 이미지">`; }
    try { document.execCommand('insertHTML', false, html); }
    catch (_) { editorEl.innerHTML += html; }
    save();
  });
  barEl.appendChild(imgBtn);
  // 링크: 적어둔 URL을 클릭 가능한 링크로 (클릭 시 브라우저로 열림)
  const linkBtn = document.createElement('button'); linkBtn.type = 'button'; linkBtn.className = 'nt-btn nt-link'; linkBtn.title = '적어둔 http 주소를 링크로 만들기 (클릭하면 브라우저로 열려요)'; linkBtn.textContent = '링크';
  linkBtn.addEventListener('mousedown', (e) => e.preventDefault());
  linkBtn.addEventListener('click', () => { editorEl.focus(); if (linkifyEditor(editorEl)) save(); else toast('http(s):// 로 시작하는 주소를 적은 뒤 눌러주세요.'); });
  barEl.appendChild(linkBtn);
}
// 메모 글 속 맨 URL(http/https)을 클릭 가능한 <a>로 변환. 이미 링크 안이면 건너뜀. 변경 있으면 true.
function linkifyEditor(el) {
  try {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || !/https?:\/\//i.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        let p = n.parentNode; while (p && p !== el) { if (p.nodeName === 'A') return NodeFilter.FILTER_REJECT; p = p.parentNode; }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const targets = []; let node; while ((node = walker.nextNode())) targets.push(node);
    const re = /https?:\/\/[^\s<>()]+/gi;
    let changed = false;
    for (const t of targets) {
      const txt = t.nodeValue; re.lastIndex = 0;
      if (!re.test(txt)) continue;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = re.exec(txt))) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        const a = document.createElement('a'); a.href = m[0]; a.textContent = m[0]; frag.appendChild(a);
        last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      t.parentNode.replaceChild(frag, t); changed = true;
    }
    return changed;
  } catch (_) { return false; }
}
const NOTE_CAT_PALETTE = ['#ffd6a5', '#caffbf', '#a0c4ff', '#ffc6ff', '#fdffb6', '#9bf6ff', '#ffadad', '#bdb2ff'];
// 메모 미리보기 메타(첫 이미지 + 본문 스니펫) — id+updatedAt로 캐시해 매 렌더 재계산 방지(목록 가벼움)
const noteMetaCache = new Map();
function noteMeta(nt) {
  const key = nt.id + '|' + (nt.updatedAt || '');
  let m = noteMetaCache.get(key);
  if (m) return m;
  const html = noteHtml(nt);
  let img = null;
  const ref = /<img[^>]*\bdata-img=["']([^"']+)["']/i.exec(html); // 참조(저장소) 우선
  if (ref) img = { kind: 'ref', id: ref[1] };
  else { const sm = /<img[^>]+src=["']([^"']+)["']/i.exec(html); if (sm) img = { kind: 'src', src: sm[1] }; } // 인라인 폴백
  m = { preview: stripHtml(html) || '', img };
  noteMetaCache.set(key, m);
  return m;
}
// 첫 이미지 참조 여부 — 카드 미리보기용(참조면 kind 'ref', 인라인이면 'src', 없으면 null)
function firstNoteImage(nt) { return noteMeta(nt).img; }
function makeNoteCard(nt) {
  const card = document.createElement('div'); card.className = 'note-card';
  card.dataset.id = nt.id;
  card.title = '클릭해서 편집 · 꾹 눌러 이동 · 다른 메모 위에 놓으면 폴더';
  if (nt.catId) {
    const c = noteCats.find((x) => x.id === nt.catId);
    if (c && c.color) { card.style.setProperty('--note-cat', c.color); card.classList.add('has-cat'); }
  }
  const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
  del.addEventListener('click', (e) => {
    e.stopPropagation();
    notes = notes.filter((x) => x.id !== nt.id); scheduleSave(); renderNotes();
    if (folderModalId) renderFolderModal();
  });
  card.appendChild(del);
  const meta = noteMeta(nt);
  // 사진/움짤 있으면 카드 위쪽 절반에 썸네일(안 눌러도 보임) — 참조면 작은 썸네일 로드(메모리↓)
  if (meta.img) {
    card.classList.add('has-img');
    const thumb = document.createElement('div'); thumb.className = 'note-card-thumb';
    const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy';
    if (meta.img.kind === 'ref') { resolveImg(meta.img.id, 'thumb').then((u) => { if (u) im.src = u; }); }
    else im.src = meta.img.src;
    thumb.appendChild(im); card.appendChild(thumb);
  }
  const body = document.createElement('div'); body.className = 'note-card-body';
  const titleEl = document.createElement('div'); titleEl.className = 'note-card-title';
  const titleTxt = (nt.title || '').trim();
  if (titleTxt) titleEl.textContent = titleTxt;
  else { titleEl.classList.add('empty'); titleEl.textContent = '제목 없음'; }
  const preview = document.createElement('div'); preview.className = 'note-card-preview';
  const txt = meta.preview;
  if (txt) preview.textContent = txt;
  else { preview.classList.add('empty'); preview.textContent = meta.img ? '' : '빈 메모'; }
  const date = document.createElement('div'); date.className = 'note-card-date';
  date.textContent = nt.updatedAt ? new Date(nt.updatedAt).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  body.append(titleEl, preview, date);
  card.appendChild(body);
  card.addEventListener('click', () => openNoteModal(nt.id));
  return card;
}
// ---- 메모 폴더 (팝업 창 + 하위 폴더 중첩) ----
// 폴더의 직속 항목 수 = 그 폴더 안 메모 + 바로 아래 하위 폴더
function folderChildCount(id) {
  return notes.filter((n) => n.catId === id).length + noteCats.filter((c) => c.parentId === id).length;
}
// 폴더 중첩 가능 여부(순환 방지): dragId를 destId 안으로 넣어도 되는가. destId가 dragId의 자손이면 금지.
function canNestFolder(cats, dragId, destId) {
  if (!dragId || !destId || dragId === destId) return false;
  const list = Array.isArray(cats) ? cats : [];
  const byId = Object.fromEntries(list.map((c) => [c.id, c]));
  if (!byId[dragId] || !byId[destId]) return false;
  let p = byId[destId].parentId, guard = 0; // destId에서 위로 올라가며 dragId 만나면 순환 → 금지
  while (p && guard++ < 1000) { if (p === dragId) return false; p = byId[p] ? byId[p].parentId : null; }
  return true;
}
// 폴더를 다른 폴더의 하위로 이동
function moveFolderIntoFolder(dragId, destId) {
  if (!canNestFolder(noteCats, dragId, destId)) return;
  const c = noteCats.find((x) => x.id === dragId); if (!c) return;
  c.parentId = destId;
  scheduleSave(); renderNotes();
}
// 폴더 카드 — 더블클릭하면 폴더 창(팝업)이 열림
function makeFolderCard(cat) {
  const card = document.createElement('div'); card.className = 'note-folder';
  card.dataset.folder = cat.id; // (루트에서) 메모를 여기로 드롭하면 이동
  if (cat.color) card.style.setProperty('--note-cat', cat.color);
  const icon = document.createElement('div'); icon.className = 'note-folder-icon';
  const nm = document.createElement('div'); nm.className = 'note-folder-name'; nm.textContent = cat.name || '새 폴더';
  const cnt = document.createElement('div'); cnt.className = 'note-folder-count'; cnt.textContent = folderChildCount(cat.id) + '개';
  card.append(icon, nm, cnt);
  card.title = '더블클릭하면 폴더가 열림 · 우클릭하면 삭제';
  card.addEventListener('dblclick', () => openFolderModal(cat.id));
  card.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const items = [];
    if (cat.parentId) { // 다른 폴더 안에 든 폴더면 한 단계 밖으로 빼기
      items.push({ label: '상위로 꺼내기', onClick: () => {
        const parent = noteCats.find((x) => x.id === cat.parentId);
        cat.parentId = (parent && parent.parentId) ? parent.parentId : null;
        scheduleSave(); renderNotes(); if (folderModalId) renderFolderModal();
      } });
    }
    items.push({ label: '폴더 삭제', danger: true, onClick: () => {
      if (confirm('이 폴더를 지울까요? 안의 메모와 하위 폴더는 밖으로 나옵니다.')) deleteFolder(cat.id, false);
    } });
    showCtxMenu(e.clientX, e.clientY, items);
  });
  return card;
}
// 드롭으로 묶기: a(끈 메모)를 b(놓인 메모)와 같은 폴더로. b가 폴더 없으면 새(루트) 폴더 생성.
function groupNotesByDrop(dragId, targetId) {
  if (!dragId || !targetId || dragId === targetId) return;
  const a = notes.find((n) => n.id === dragId), b = notes.find((n) => n.id === targetId);
  if (!a || !b) return;
  let catId = b.catId;
  if (!catId) {
    // 새 폴더는 '놓인 메모 b의 자리(ord)'를 승계 → 만든 그 위치에 생기고, 이후 드래그로 자유 이동
    const c = { id: crypto.randomUUID(), name: '새 폴더', color: NOTE_CAT_PALETTE[noteCats.length % NOTE_CAT_PALETTE.length], parentId: null, ord: (typeof b.ord === 'number' ? b.ord : maxRootOrd() + 1) };
    noteCats.push(c); catId = c.id; b.catId = catId;
  }
  a.catId = catId;
  scheduleSave(); renderNotes();
}
// 메모를 폴더 카드에 떨궈 그 폴더로 이동
function moveNoteToFolder(dragId, folderId) {
  const a = notes.find((n) => n.id === dragId); if (!a || !folderId) return;
  if (!noteCats.some((c) => c.id === folderId)) return;
  a.catId = folderId;
  scheduleSave(); renderNotes();
}
// 루트 폴더 순서 재배치: newIds(루트 폴더 id들의 새 순서)를 앞에, 나머지(하위폴더 등)는 기존 순서 유지
function reorderRootFolders(newIds) {
  const want = (newIds || []).filter((id) => noteCats.some((c) => c.id === id && !c.parentId));
  if (!want.length) return;
  const byId = Object.fromEntries(noteCats.map((c) => [c.id, c]));
  const wantSet = new Set(want);
  const roots = want.map((id) => byId[id]).filter(Boolean);
  const others = noteCats.filter((c) => !wantSet.has(c.id));
  noteCats = [...roots, ...others];
  scheduleSave(); renderNotes();
}
// ── 루트(메모+폴더) 통합 순서(ord) ──
function rootItems() {
  return [...noteCats.filter((c) => !c.parentId), ...notes.filter((n) => !n.catId)];
}
// ord 없는 루트 항목이 있으면 현재 보이는 순서(폴더먼저→메모)대로 0,1,2… 일괄 부여(기존 모습 유지)
function normalizeRootOrder() {
  const items = rootItems();
  if (!items.length) return false;
  if (items.every((x) => typeof x.ord === 'number')) return false;
  items.forEach((x, i) => { x.ord = i; });
  return true;
}
function minRootOrd() { const o = rootItems().map((x) => (typeof x.ord === 'number' ? x.ord : 0)); return o.length ? Math.min(...o) : 0; }
function maxRootOrd() { const o = rootItems().map((x) => (typeof x.ord === 'number' ? x.ord : 0)); return o.length ? Math.max(...o) : 0; }
// grid의 카드 DOM 순서대로 각 폴더/메모에 ord 재부여
function commitRootOrder(grid) {
  if (!grid) return;
  let i = 0;
  for (const el of grid.querySelectorAll('.note-folder, .note-card')) {
    if (el.classList.contains('note-folder')) {
      const c = noteCats.find((x) => x.id === el.dataset.folder); if (c) c.ord = i++;
    } else {
      const n = notes.find((x) => x.id === el.dataset.id); if (n) n.ord = i++;
    }
  }
  scheduleSave();
}
// 루트에 새 폴더
function addFolder() {
  const c = { id: crypto.randomUUID(), name: '새 폴더', color: NOTE_CAT_PALETTE[noteCats.length % NOTE_CAT_PALETTE.length], parentId: null, ord: maxRootOrd() + 1 };
  noteCats.push(c); scheduleSave(); renderNotes();
  toast('폴더를 만들었어요. 더블클릭해서 열고, 메모를 끌어다 넣으세요.');
}
// 루트 화면: 루트 폴더(parentId 없음) + 미분류(루트) 메모만
function renderNotes() {
  const grid = $('#notes-grid'); if (!grid) return;
  grid.innerHTML = '';
  if (!notes.length && !noteCats.length) { grid.innerHTML = '<div class="empty-hint">메모가 없어요. "+ 새 메모"로 시작하세요.</div>'; filterCurrentRows(); return; }
  // 루트 폴더+메모를 통합 순서(ord)로 섞어 렌더 → 폴더를 메모 사이로 옮겨도 그 자리에 남음
  const items = [
    ...noteCats.filter((c) => !c.parentId).map((c) => ({ kind: 'folder', obj: c })),
    ...notes.filter((n) => !n.catId).map((n) => ({ kind: 'note', obj: n })),
  ];
  items.forEach((it, i) => { it._i = i; }); // 안정 정렬용(ord 같으면 원래 순서=폴더먼저)
  items.sort((a, b) => {
    const ao = (typeof a.obj.ord === 'number') ? a.obj.ord : a._i;
    const bo = (typeof b.obj.ord === 'number') ? b.obj.ord : b._i;
    return ao - bo || a._i - b._i;
  });
  for (const it of items) grid.appendChild(it.kind === 'folder' ? makeFolderCard(it.obj) : makeNoteCard(it.obj));
  filterCurrentRows();
}

// ---- 메모 폴더 창(모달) ----
let folderModalId = null;
function closeFolderModal() { const m = $('#folder-modal'); if (m) m.hidden = true; folderModalId = null; renderNotes(); }
function openFolderModal(id) {
  const cat = noteCats.find((c) => c.id === id); if (!cat) return;
  folderModalId = id;
  const modal = $('#folder-modal'); if (!modal) return;
  modal.hidden = false;
  renderFolderModal();
}
function renderFolderModal() {
  const cat = noteCats.find((c) => c.id === folderModalId);
  if (!cat) { closeFolderModal(); return; }
  const modal = $('#folder-modal');
  // 이름
  const nameEl = $('#folder-modal-name');
  if (nameEl) { nameEl.value = cat.name || ''; nameEl.oninput = () => { cat.name = nameEl.value; scheduleSave(); }; }
  // 색: 'input'(드래그 중)엔 라이브 반영만 — 재렌더하면 input이 사라져 '한 번만' 되던 버그라 금지.
  //     'change'(피커 닫힘)에서만 재렌더로 카드·헤더에 완전히 반영.
  const colEl = $('#folder-modal-color');
  if (colEl) {
    colEl.value = /^#[0-9a-fA-F]{6}$/.test(cat.color || '') ? cat.color : '#cccccc';
    colEl.oninput = () => { cat.color = colEl.value; if (modal) modal.style.setProperty('--note-cat', colEl.value); scheduleSave(); };
    colEl.onchange = () => { cat.color = colEl.value; scheduleSave(); renderFolderModal(); renderNotes(); };
    // 파스텔 프리셋 — 헤더 아래에 삽입. 클릭 즉시 폴더 색 적용 + 재렌더(줄은 attachPresets 가드로 1회만 삽입)
    const fhead = modal ? modal.querySelector('.folder-modal-head') : null;
    attachPresets(colEl, (c) => { colEl.value = c; cat.color = c; if (modal) modal.style.setProperty('--note-cat', c); scheduleSave(); renderFolderModal(); renderNotes(); }, fhead);
    // 폴더 창에 들어오면 프리셋은 숨김 — 색 스와치를 눌러(포커스) 조정할 때만 보이게
    const presetRow = modal ? modal.querySelector('.preset-swatches') : null;
    if (presetRow) {
      presetRow.classList.add('preset-collapsed');
      colEl.onfocus = () => presetRow.classList.remove('preset-collapsed');
    }
  }
  if (modal && cat.color) modal.style.setProperty('--note-cat', cat.color);
  // 상위로 버튼: 상위 폴더 있으면 그리로, 없으면 닫기(루트로)
  const back = $('#folder-back');
  if (back) back.textContent = cat.parentId ? '← 상위 폴더' : '← 닫기';
  // 본문: 하위 폴더 + 이 폴더의 메모
  const grid = $('#folder-grid'); if (!grid) return;
  grid.innerHTML = '';
  const subs = noteCats.filter((c) => c.parentId === cat.id);
  const mems = notes.filter((n) => n.catId === cat.id);
  for (const s of subs) grid.appendChild(makeFolderCard(s));
  for (const nt of mems) grid.appendChild(makeNoteCard(nt));
  if (!subs.length && !mems.length) { const e = document.createElement('div'); e.className = 'empty-hint'; e.textContent = '빈 폴더예요. "+ 하위 폴더"나 "+ 새 메모"로 채우세요.'; grid.appendChild(e); }
}
function folderBack() {
  const cat = noteCats.find((c) => c.id === folderModalId);
  if (cat && cat.parentId && noteCats.some((c) => c.id === cat.parentId)) openFolderModal(cat.parentId);
  else closeFolderModal();
}
function addSubfolder() {
  if (!folderModalId) return;
  const c = { id: crypto.randomUUID(), name: '새 폴더', color: NOTE_CAT_PALETTE[noteCats.length % NOTE_CAT_PALETTE.length], parentId: folderModalId };
  noteCats.push(c); scheduleSave(); renderFolderModal();
}
function addNoteInFolder() {
  if (!folderModalId) return;
  const nt = { id: crypto.randomUUID(), title: '', html: '', catId: folderModalId, updatedAt: new Date().toISOString() };
  notes.unshift(nt); scheduleSave(); renderFolderModal();
  openNoteModal(nt.id);
}
// 폴더 창 안 드래그: 메모끼리 묶기 → 이 폴더 아래 새 하위폴더 생성
function groupNotesInFolder(dragId, targetId) {
  if (!folderModalId || !dragId || !targetId || dragId === targetId) return;
  const a = notes.find((n) => n.id === dragId), b = notes.find((n) => n.id === targetId);
  if (!a || !b) return;
  const c = { id: crypto.randomUUID(), name: '새 폴더', color: NOTE_CAT_PALETTE[noteCats.length % NOTE_CAT_PALETTE.length], parentId: folderModalId };
  noteCats.push(c); a.catId = c.id; b.catId = c.id;
  scheduleSave(); renderFolderModal();
}
// 폴더 창 안: 메모를 하위 폴더 카드로 떨궈 그 폴더로 이동
function moveNoteToFolderInModal(dragId, folderId) {
  const a = notes.find((n) => n.id === dragId); if (!a || !folderId) return;
  if (!noteCats.some((c) => c.id === folderId)) return;
  a.catId = folderId;
  scheduleSave(); renderFolderModal(); renderNotes();
}
// 폴더 창 안: 메모를 '← 상위/닫기'로 떨궈 한 단계 위(상위 폴더, 최상위면 루트=바탕)로 빼내기
function ejectNoteFromFolder(dragId) {
  const cat = noteCats.find((c) => c.id === folderModalId);
  const a = notes.find((n) => n.id === dragId);
  if (!cat || !a) return;
  a.catId = cat.parentId || null; // 상위 폴더, 없으면 루트(바탕 메모)
  scheduleSave(); renderFolderModal(); renderNotes();
  toast(cat.parentId ? '상위 폴더로 옮겼어요.' : '바탕(루트)으로 뺐어요.');
}
// 폴더 삭제: 하위 폴더·메모를 상위(없으면 루트)로 옮긴 뒤 제거. navigate=true면 상위 폴더로 이동/닫기(모달 삭제 버튼용)
function deleteFolder(id, navigate) {
  const cat = noteCats.find((c) => c.id === id); if (!cat) return;
  const parent = cat.parentId || null;
  for (const c of noteCats) if (c.parentId === cat.id) c.parentId = parent;
  for (const n of notes) if (n.catId === cat.id) n.catId = parent;
  noteCats = noteCats.filter((c) => c.id !== cat.id);
  scheduleSave();
  if (navigate) {
    if (parent && noteCats.some((c) => c.id === parent)) openFolderModal(parent);
    else closeFolderModal();
  } else {
    renderNotes();
    if (folderModalId && noteCats.some((c) => c.id === folderModalId)) renderFolderModal();
    else if (folderModalId) closeFolderModal();
  }
}
function deleteFolderModal() { deleteFolder(folderModalId, true); }
// ---- 메모 편집 모달 ----
let noteModalId = null;
function openNoteModal(id) {
  const nt = notes.find((x) => x.id === id);
  if (!nt) return;
  noteModalId = id;
  const editor = $('#note-modal-editor');
  const bar = $('#note-modal-bar');
  const modal = $('#note-modal');
  if (!editor || !bar || !modal) return;
  editor.innerHTML = noteHtml(nt);
  hydrateNoteImages(editor); // 참조(data-img) 이미지에 저장소서 꺼낸 src 채워 보이게
  const titleInput = $('#note-modal-title');
  if (titleInput) {
    titleInput.value = nt.title || '';
    titleInput.oninput = () => { nt.title = titleInput.value; nt.updatedAt = new Date().toISOString(); scheduleSave(); };
  }
  editor.oninput = () => { nt.html = serializeNoteEditor(editor); delete nt.text; nt.updatedAt = new Date().toISOString(); scheduleSave(); };
  // 편집창에서 벗어나면 적어둔 URL을 자동으로 링크화(저장)
  editor.onblur = () => { if (linkifyEditor(editor)) { nt.html = serializeNoteEditor(editor); nt.updatedAt = new Date().toISOString(); scheduleSave(); } };
  // 링크 클릭 → 기본 브라우저로 열기(앱 안에서 이동 방지)
  editor.onclick = (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    e.preventDefault();
    const u = a.getAttribute('href') || '';
    if (/^https?:\/\//i.test(u) && window.api.open && window.api.open.external) window.api.open.external(u);
  };
  buildNoteToolbar(bar, editor, nt);
  const del = $('#note-modal-del');
  if (del) del.onclick = () => {
    notes = notes.filter((x) => x.id !== noteModalId); scheduleSave();
    closeNoteModal();
  };
  // 폴더 창이 열려 있으면 잠시 숨김(메모 모달이 겹쳐 뜨는 것 방지) — folderModalId는 유지해 닫을 때 복귀
  const fm = $('#folder-modal'); if (fm && !fm.hidden) fm.hidden = true;
  modal.hidden = false;
  editor.focus();
}
function closeNoteModal() {
  const modal = $('#note-modal');
  if (modal) modal.hidden = true;
  noteModalId = null;
  renderNotes();
  // 폴더 창에서 열었던 거면 폴더 창으로 복귀(다시 보이게) + 내용 갱신(제목·개수 반영)
  if (folderModalId) { const fm = $('#folder-modal'); if (fm) fm.hidden = false; renderFolderModal(); }
}
function addNote() {
  const nt = { id: crypto.randomUUID(), title: '', html: '', updatedAt: new Date().toISOString(), ord: minRootOrd() - 1 };
  notes.unshift(nt);
  scheduleSave(); renderNotes();
  openNoteModal(nt.id);
}

// ---- 습관 ----
function renderHabits() {
  const list = $('#habit-list'); if (!list) return;
  const today = ymd(new Date());
  const last7 = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); last7.push(ymd(d)); }
  list.innerHTML = '';
  if (!habits.length) { list.innerHTML = '<div class="empty-hint">습관을 추가해 매일 체크하세요.</div>'; return; }
  const dowKo = ['일', '월', '화', '수', '목', '금', '토'];
  for (const h of habits) {
    if (!h.log) h.log = {};
    const streak = computeStreak(h.log, today);
    const card = document.createElement('div'); card.className = 'habit-card';
    const head = document.createElement('div'); head.className = 'habit-head';
    const nm = document.createElement('strong'); nm.textContent = h.name;
    const sk = document.createElement('span'); sk.className = 'habit-streak'; sk.textContent = `연속 ${streak}일`;
    const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => { habits = habits.filter((x) => x.id !== h.id); scheduleSave(); renderHabits(); });
    head.append(nm, sk, del);
    const days = document.createElement('div'); days.className = 'habit-days';
    for (const dYmd of last7) {
      const b = document.createElement('button');
      b.className = 'habit-day' + (h.log[dYmd] ? ' on' : '');
      b.innerHTML = `<i>${dowKo[new Date(dYmd + 'T00:00:00').getDay()]}</i><b>${Number(dYmd.slice(8))}</b>`;
      b.addEventListener('click', () => { if (h.log[dYmd]) delete h.log[dYmd]; else h.log[dYmd] = true; scheduleSave(); renderHabits(); });
      days.appendChild(b);
    }
    card.append(head, days);
    list.appendChild(card);
  }
}

// ---- 유튜브 음악 플레이어 ----
// 실제 유튜브 페이지 URL (앱 새 창에서 재생 → 임베드 제약 없음)
function ytWatchUrl(t) {
  // 정확히 이 영상만 재생 (list= 라디오/믹스가 붙으면 다른 곡이 나오므로 제거)
  if (t.videoId) return `https://www.youtube.com/watch?v=${t.videoId}`;
  if (t.listId) return `https://www.youtube.com/playlist?list=${t.listId}`;
  return t.url || '';
}
// 백그라운드 오디오로 재생 (영상 창 없이)
function playTrack(id) {
  const t = playlist.find((x) => x.id === id);
  if (!t) return;
  // 개별 영상 ID가 없는(재생목록 전용) 트랙은 어떤 곡이 나올지 보장 못 함 → 재생 불가
  if (!t.videoId) { toast('재생목록 링크는 재생할 수 없어요. 재생목록 안의 개별 영상 링크로 추가해주세요.'); return; }
  // 직접 재생(행 클릭 등)은 대기 중인 연타 스킵을 취소하고 이 곡을 즉시 재생
  if (ytSkipTimer) { clearTimeout(ytSkipTimer); ytSkipTimer = null; } ytSkipTarget = -1;
  ytCurrent = id;
  // 새 곡 시작 → 진행 표시 리셋 (이전 곡의 위치/길이가 잠깐 남지 않게)
  ytDur = 0; ytSeeking = false;
  const seek = $('#yt-seek'), time = $('#yt-time');
  if (seek) seek.value = '0';
  if (time) time.textContent = '0:00 / 0:00';
  const url = ytWatchUrl(t);
  if (window.api.youtube && window.api.youtube.play) {
    window.api.youtube.play(url);
    ytPlaying = true;
  } else if (window.api.open) {
    window.api.open.external(url); // 구버전 폴백
  }
  renderNowPlaying();
  renderYouTube();
}
function ytToggle() {
  if (!ytCurrent || !(window.api.youtube)) return;
  if (ytPlaying) { window.api.youtube.pause(); ytPlaying = false; }
  else { window.api.youtube.resume(); ytPlaying = true; }
  renderNowPlaying();
}
function ytStop() {
  if (ytSkipTimer) { clearTimeout(ytSkipTimer); ytSkipTimer = null; } ytSkipTarget = -1;
  if (window.api.youtube) window.api.youtube.stop();
  ytPlaying = false; ytCurrent = null;
  renderNowPlaying(); renderYouTube();
}
// 목록에서 curId 다음 트랙 id (없으면 null) — 순서대로 재생 (순수)
function nextTrackId(list, curId) {
  if (!Array.isArray(list)) return null;
  const i = list.findIndex((x) => x.id === curId);
  if (i < 0 || i + 1 >= list.length) return null;
  return list[i + 1].id;
}
// 목록에서 curId 이전 트랙 id (없으면 null) — 이전 곡 버튼용 (순수)
function prevTrackId(list, curId) {
  if (!Array.isArray(list)) return null;
  const i = list.findIndex((x) => x.id === curId);
  if (i <= 0) return null;
  return list[i - 1].id;
}
// 길이 len 목록에서 from 인덱스 기준 delta 이동한 순환 인덱스. 빈 목록이면 -1. (순수)
function wrapIndex(len, from, delta) {
  if (!len || len <= 0) return -1;
  const base = (Number.isFinite(from) && from >= 0) ? from : 0;
  return (((base + delta) % len) + len) % len;
}
// 초 → "m:ss" (1시간 이상이면 "h:mm:ss") — 진행바 시간 라벨 (순수)
function fmtDur(sec) {
  let s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
// 반복 모드 반영해 다음 재생 id 결정 (순수). null이면 정지.
function resolveNextId(list, curId, repeat) {
  if (repeat === 'one') return curId || null;
  const n = nextTrackId(list, curId);
  if (n) return n;
  if (repeat === 'all' && Array.isArray(list) && list.length) return list[0].id;
  return null;
}
// 현재 곡 종료 → 반복 모드에 따라 다음 곡/처음/현재 재생, 아니면 정지
function playNext() {
  const n = resolveNextId(playlist, ytCurrent, prefs.ytRepeat);
  if (n) playTrack(n);
  else ytStop();
}
// 수동 이전/다음 — 목록을 순환(wrap)해 이동. 연타를 모아 마지막 1곡만 로드(낭비 제거) +
// 대상 곡 제목을 즉시 표시해 반응감↑. 실제 재생(playTrack)은 220ms 디바운스 후 1회.
function skipBy(delta) {
  if (!playlist.length) return;
  // 대기 중이면 그 대기 위치에서 누적 이동, 아니면 현재 곡 기준
  const from = (ytSkipTimer != null && ytSkipTarget >= 0)
    ? ytSkipTarget
    : playlist.findIndex((x) => x.id === ytCurrent);
  ytSkipTarget = wrapIndex(playlist.length, from, delta);
  if (ytSkipTarget < 0) return;
  const t = playlist[ytSkipTarget];
  // 제목 즉시 미리 표시 + 진행바 리셋 (실제 로드는 디바운스 후)
  const title = $('#yt-np-title'); if (title && t) title.textContent = t.title || t.url;
  const seek = $('#yt-seek'), time = $('#yt-time');
  if (seek) seek.value = '0';
  if (time) time.textContent = '0:00 / 0:00';
  if (ytSkipTimer) clearTimeout(ytSkipTimer);
  ytSkipTimer = setTimeout(() => {
    ytSkipTimer = null;
    const target = ytSkipTarget; ytSkipTarget = -1;
    if (target >= 0 && playlist[target]) playTrack(playlist[target].id);
  }, 220);
}
function skipPrev() { skipBy(-1); }
function skipNext() { skipBy(1); }
// 재생 진행 콜백 — 메인의 youtube:progress(현재초, 전체초) 수신. 드래그 중이면 슬라이더는 건드리지 않음.
function updateProgress(ct, d) {
  ytDur = Number(d) || 0;
  const seek = $('#yt-seek'), time = $('#yt-time');
  if (!seek) return;
  if (!ytSeeking) {
    seek.value = String(ytDur > 0 ? Math.max(0, Math.min(1000, Math.round((ct / ytDur) * 1000))) : 0);
  }
  if (time) time.textContent = `${fmtDur(ytSeeking ? (Number(seek.value) / 1000) * ytDur : ct)} / ${fmtDur(ytDur)}`;
}
const YT_REPEAT_LABEL = { off: '반복 없음', all: '전체 반복', one: '1곡 반복' };
function cycleRepeat() {
  prefs.ytRepeat = prefs.ytRepeat === 'off' ? 'all' : prefs.ytRepeat === 'all' ? 'one' : 'off';
  scheduleSave();
  renderNowPlaying();
}
function renderNowPlaying() {
  const title = $('#yt-np-title'), toggle = $('#yt-toggle'), stop = $('#yt-stop'), rep = $('#yt-repeat');
  const cur = playlist.find((x) => x.id === ytCurrent);
  if (title) title.textContent = cur ? (cur.title || cur.url) : '재생 중인 곡이 없어요';
  if (toggle) { toggle.textContent = ytPlaying ? '일시정지' : '재생'; toggle.disabled = !cur; }
  if (stop) stop.disabled = !cur;
  if (rep) { rep.textContent = YT_REPEAT_LABEL[prefs.ytRepeat] || '반복 없음'; rep.classList.toggle('active', prefs.ytRepeat !== 'off'); }
  const vol = $('#yt-volume');
  if (vol && Number(vol.value) !== prefs.ytVolume) vol.value = String(prefs.ytVolume);
  // 이전/다음 버튼: 목록에 2곡 이상 있고 재생 중일 때만
  const prev = $('#yt-prev'), next = $('#yt-next');
  const canSkip = !!cur && playlist.length > 1;
  if (prev) prev.disabled = !canSkip;
  if (next) next.disabled = !canSkip;
  // 진행바: 곡 없으면 0으로 리셋 + 비활성
  const seek = $('#yt-seek'), time = $('#yt-time');
  if (seek) seek.disabled = !cur;
  if (!cur) {
    ytDur = 0;
    if (seek && !ytSeeking) seek.value = '0';
    if (time) time.textContent = '0:00 / 0:00';
  }
}
function renderYouTube() {
  renderNowPlaying();
  const list = $('#yt-list'); if (!list) return;
  list.innerHTML = '';
  if (!playlist.length) { list.innerHTML = '<div class="empty-hint">유튜브 링크를 추가해 재생목록을 만들어보세요.</div>'; return; }
  for (const t of playlist) {
    const row = document.createElement('div'); row.className = 'yt-row' + (t.id === ytCurrent ? ' playing' : ''); row.dataset.id = t.id;
    const grip = document.createElement('span'); grip.className = 'yt-drag'; grip.title = '끌어서 순서 변경'; grip.innerHTML = icon('grip');
    const play = document.createElement('button'); play.className = 'yt-play ico'; play.innerHTML = icon('play');
    play.title = '노래 재생 (오디오)';
    play.addEventListener('click', () => playTrack(t.id));
    const name = document.createElement('span'); name.className = 'yt-title'; name.textContent = t.title || t.url;
    name.addEventListener('click', () => playTrack(t.id));
    const del = document.createElement('button'); del.className = 'mini-del'; del.textContent = '×';
    del.addEventListener('click', () => { playlist = playlist.filter((x) => x.id !== t.id); if (ytCurrent === t.id) ytStop(); scheduleSave(); renderYouTube(); });
    row.append(grip, play, name, del);
    list.appendChild(row);
  }
  filterCurrentRows();
}

// ---- 재생목록 펼쳐 넣기 (추가 시 1회) ----
// 재생 경로는 '단일 곡 고정' 가정 위에 있어 재생목록을 직접 틀지 않는다.
// 추가 시점에 곡들로 펼쳐 넣으면 이후엔 손으로 하나씩 넣은 곡과 완전히 동일.
function ytCanExpand() { return !!(window.api.youtube && window.api.youtube.playlist); }
// 곡+재생목록이 함께 있는 링크 → 무엇을 추가할지 묻는 모달
// (index.html 수정 없이 기존 modal-overlay/modal 마크업·클래스를 그대로 재사용해 동적 생성)
let ytChoiceResolve = null;
function ytChoiceDone(v) {
  const m = $('#yt-choice-modal'); if (m) m.hidden = true;
  const r = ytChoiceResolve; ytChoiceResolve = null;
  if (r) r(v);
}
function ensureYtChoiceModal() {
  if ($('#yt-choice-modal')) return;
  const ov = document.createElement('div');
  ov.className = 'modal-overlay'; ov.id = 'yt-choice-modal'; ov.hidden = true;
  ov.innerHTML =
    '<div class="modal">' +
      '<div class="modal-head">' +
        '<h2>재생목록 링크</h2>' +
        '<button type="button" class="icon-btn ghost" id="yt-choice-close" aria-label="닫기">✕</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<p class="hint">링크에 곡 하나와 재생목록이 함께 들어 있어요. 어떻게 추가할까요?</p>' +
        '<div class="modal-actions">' +
          '<span class="spacer"></span>' +
          '<button type="button" class="soft-btn" id="yt-choice-one">이 곡 하나만</button>' +
          '<button type="button" class="add-btn" id="yt-choice-all">재생목록 전체</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', (e) => { if (e.target === ov) ytChoiceDone(null); }); // 배경 클릭 = 취소 (다른 모달과 동일)
  $('#yt-choice-close').addEventListener('click', () => ytChoiceDone(null));
  $('#yt-choice-one').addEventListener('click', () => ytChoiceDone('one'));
  $('#yt-choice-all').addEventListener('click', () => ytChoiceDone('all'));
}
// '이 곡 하나만'|'재생목록 전체'|취소 → 'one'|'all'|null
function askYtChoice() {
  ensureYtChoiceModal();
  return new Promise((resolve) => {
    ytChoiceDone(null); // 혹시 떠 있던 이전 질문은 취소로 정리
    ytChoiceResolve = resolve;
    const m = $('#yt-choice-modal'); if (m) m.hidden = false;
  });
}
// 재생목록의 곡들을 목록에 추가. 추가/건너뜀/잘림을 토스트로 정직하게 보고.
async function addPlaylistTracks(listId) {
  if (!ytCanExpand()) { toast('업데이트가 필요해요(재생목록).'); return; }
  const btn = $('#yt-form button[type="submit"]');
  if (btn) btn.disabled = true; // 숨은 창의 페이지 로드라 몇 초 걸림 — 중복 제출 방지
  toast('재생목록 불러오는 중…');
  try {
    const r = await window.api.youtube.playlist(listId);
    if (!r || !r.ok) {
      if (r && r.reason === 'MIX') toast('유튜브가 자동으로 만드는 믹스/라디오는 목록으로 가져올 수 없어요');
      else if (r && r.reason === 'EMPTY') toast('재생목록에서 곡을 찾지 못했어요 (비공개·빈 목록일 수 있어요)');
      else toast('재생목록을 불러오지 못했어요');
      return;
    }
    const have = new Set(playlist.map((x) => x.videoId).filter(Boolean));
    let added = 0, skipped = 0;
    for (const it of r.items || []) {
      if (!it || !it.videoId) continue;
      if (have.has(it.videoId)) { skipped++; continue; } // 이미 있는 곡(같은 목록 안 중복 포함)은 건너뜀
      have.add(it.videoId);
      const url = 'https://www.youtube.com/watch?v=' + it.videoId; // 곡별 표준 watch URL — 단일 곡 추가와 동일 형태
      playlist.push({ id: crypto.randomUUID(), title: it.title || url, url, videoId: it.videoId, listId });
      added++;
    }
    if (added) { $('#yt-url').value = ''; $('#yt-title-in').value = ''; scheduleSave(); renderYouTube(); }
    let msg;
    if (added) msg = skipped ? `${added}곡 추가 (${skipped}곡은 이미 있어 건너뜀)` : `${added}곡 추가`;
    else msg = skipped ? '모두 이미 있는 곡이라 추가하지 않았어요' : '재생목록에서 곡을 찾지 못했어요';
    if (r.truncated) msg += ' — 앞 100곡만 가져왔어요';
    toast(msg);
  } catch (_) {
    toast('재생목록을 불러오지 못했어요');
  } finally {
    if (btn) btn.disabled = false;
  }
}

// ---- 홈 배너 ----
async function setBanner() {
  if (!(window.api.image && window.api.image.pick)) { toast('업데이트가 필요해요(배너).'); return; }
  const r = await window.api.image.pick();
  if (!r || !r.ok) { if (r && r.error && r.error !== 'CANCELED') toast('이미지 오류: ' + r.error); return; }
  banner = r.dataUrl; scheduleSave(); renderBanner(); refreshBannerPreview();
}
function clearBanner() { banner = ''; scheduleSave(); renderBanner(); refreshBannerPreview(); }
function refreshBannerPreview() {
  const pv = $('#banner-preview-img'), pe = $('#banner-preview-empty');
  if (!pv) return;
  if (banner) { pv.src = banner; pv.hidden = false; if (pe) pe.hidden = true; }
  else { pv.hidden = true; pv.removeAttribute('src'); if (pe) pe.hidden = false; }
  applyBannerStyle();
}

// ---- 스티커 (탭별, 드래그·크기·회전·투명도·앞뒤·잠금) ----
async function addSticker() {
  if (!(window.api.image && window.api.image.pick)) { toast('업데이트가 필요해요(스티커).'); return; }
  const r = await window.api.image.pick();
  if (!r || !r.ok) { if (r && r.error && r.error !== 'CANCELED') toast('이미지 오류: ' + r.error); return; }
  const fx = 0.5, fy = 0.5; // 새 스티커는 레이어(창) 정중앙에 (렌더 시 translate(-50%,-50%) 중심 기준)
  stickers.push({ id: crypto.randomUUID(), view: currentView, src: r.dataUrl, fx, fy, w: 120, rot: 0, opacity: 100, locked: false });
  scheduleSave(); renderStickers();
  toast('스티커를 추가했어요. 드래그로 이동, 모서리로 크기/회전, 위 버튼으로 꾸며요.');
}
let selectedStickerId = null; // 클릭으로 선택된 스티커 → 버튼 툴바 고정 표시
function markStickerSelection() {
  const layer = $('#sticker-layer'); if (!layer) return;
  layer.querySelectorAll('.sticker').forEach((n) => n.classList.toggle('selected', n.dataset.id === selectedStickerId));
}
function renderStickers() {
  const layer = $('#sticker-layer'); if (!layer) return;
  layer.innerHTML = '';
  for (const s of stickers.filter((x) => x.view === currentView)) {
    const rot = Number(s.rot) || 0;
    const opacity = s.opacity == null ? 100 : Number(s.opacity);
    const locked = !!s.locked;
    const el = document.createElement('div');
    el.className = 'sticker' + (locked ? ' locked' : '') + (s.id === selectedStickerId ? ' selected' : '');
    el.dataset.id = s.id;
    el.style.width = (s.w || 120) + 'px';
    el.style.opacity = String(Math.max(0, Math.min(100, opacity)) / 100);
    const hasFrac = (typeof s.fx === 'number' && typeof s.fy === 'number');
    if (hasFrac) {
      // 위치를 레이어의 분수(중심 기준)로 → 창 크기가 바뀌어도 CSS가 상대 위치(가운데면 가운데) 유지
      el.style.left = (s.fx * 100) + '%';
      el.style.top = (s.fy * 100) + '%';
      el.style.transform = 'translate(-50%, -50%) rotate(' + rot + 'deg)';
    } else {
      // 옛 절대 px 스티커: 우선 그대로 그리고 이미지 로드 후 중심 분수로 마이그레이션
      el.style.left = (s.x || 0) + 'px';
      el.style.top = (s.y || 0) + 'px';
      el.style.transform = 'rotate(' + rot + 'deg)';
    }
    const img = document.createElement('img'); img.src = s.src; img.draggable = false; img.alt = '스티커';
    el.appendChild(img);

    // 툴바 (hover 표시)
    const tools = document.createElement('div'); tools.className = 'sticker-tools';
    const mkBtn = (label, title, fn) => {
      const b = document.createElement('button'); b.className = 'st-btn'; b.textContent = label; b.title = title;
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      return b;
    };
    const lockBtn = mkBtn(locked ? '해제' : '잠금', locked ? '잠금 해제' : '고정', () => { s.locked = !locked; scheduleSave(); renderStickers(); });
    tools.appendChild(lockBtn);
    if (!locked) {
      tools.appendChild(mkBtn('투명', '투명도 바꾸기', () => { s.opacity = (opacity <= 40 ? 100 : opacity - 30); scheduleSave(); renderStickers(); }));
      tools.appendChild(mkBtn('앞', '맨 앞으로', () => { stickers = stickers.filter((x) => x.id !== s.id); stickers.push(s); scheduleSave(); renderStickers(); }));
      tools.appendChild(mkBtn('뒤', '맨 뒤로', () => { stickers = stickers.filter((x) => x.id !== s.id); stickers.unshift(s); scheduleSave(); renderStickers(); }));
      tools.appendChild(mkBtn('×', '삭제', () => { stickers = stickers.filter((x) => x.id !== s.id); scheduleSave(); renderStickers(); }));
    }
    el.appendChild(tools);
    // 이미지 로드(높이 확정) 후: 옛 px면 중심 분수로 마이그레이션, 그리고 툴바 위/아래(잘림 방지) 판정
    const onReady = () => {
      if (!el.isConnected) return; // 이전 렌더의 잔류 콜백(분리된 요소) 무시 → 잘못된 좌표(0) 저장 방지
      const lw = layer.clientWidth || 1, lh = layer.clientHeight || 1;
      const lr = layer.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (r.width < 1 || lr.width < 1) return; // 아직 레이아웃 전(뷰 숨김 등) → 다음 렌더에서 재시도
      if (typeof s.fx !== 'number' || typeof s.fy !== 'number') {
        s.fx = Math.max(0, Math.min(1, (r.left + r.width / 2 - lr.left) / lw));
        s.fy = Math.max(0, Math.min(1, (r.top + r.height / 2 - lr.top) / lh));
        el.style.left = (s.fx * 100) + '%';
        el.style.top = (s.fy * 100) + '%';
        el.style.transform = 'translate(-50%, -50%) rotate(' + (Number(s.rot) || 0) + 'deg)';
        scheduleSave();
      }
      tools.classList.toggle('below', (r.top - lr.top) < 40);
    };
    // setTimeout(백그라운드 창에서도 실행 — rAF는 창이 가려지면 멈춰 마이그레이션이 안 됨)
    if (img.complete && img.naturalHeight) setTimeout(onReady, 0);
    else img.addEventListener('load', onReady);

    if (!locked) {
      // 크기 조절 핸들 (우하단)
      const resize = document.createElement('div'); resize.className = 'st-handle st-resize'; resize.title = '드래그로 크기 조절';
      resize.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        selectedStickerId = s.id; markStickerSelection(); // 크기조절 시작 시 툴바·핸들 고정
        const startX = e.clientX, startW = s.w || 120;
        resize.setPointerCapture(e.pointerId);
        const move = (ev) => { s.w = Math.max(40, Math.min(600, startW + (ev.clientX - startX))); el.style.width = s.w + 'px'; };
        const up = () => { resize.removeEventListener('pointermove', move); resize.removeEventListener('pointerup', up); scheduleSave(); };
        resize.addEventListener('pointermove', move); resize.addEventListener('pointerup', up);
      });
      el.appendChild(resize);
      // 회전 핸들 (상단 중앙)
      const rotH = document.createElement('div'); rotH.className = 'st-handle st-rot'; rotH.title = '드래그로 회전 (Shift=15° 스냅)';
      rotH.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        selectedStickerId = s.id; markStickerSelection(); // 회전 시작 시 툴바·핸들 고정
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
        rotH.setPointerCapture(e.pointerId);
        const move = (ev) => {
          let deg = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
          if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
          s.rot = Math.round(deg);
          el.style.transform = (typeof s.fx === 'number' ? 'translate(-50%, -50%) ' : '') + 'rotate(' + s.rot + 'deg)';
        };
        const up = () => { rotH.removeEventListener('pointermove', move); rotH.removeEventListener('pointerup', up); scheduleSave(); };
        rotH.addEventListener('pointermove', move); rotH.addEventListener('pointerup', up);
      });
      el.appendChild(rotH);
    }

    // 클릭 = 선택(버튼 툴바 고정) / 드래그 = 이동. 핸들·툴바(버튼)는 자체 처리라 제외.
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.st-handle, .sticker-tools')) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      let moved = false;
      const layerRect = layer.getBoundingClientRect();
      const lw = layer.clientWidth || 1, lh = layer.clientHeight || 1;
      const rr = el.getBoundingClientRect();
      const cx0 = rr.left + rr.width / 2 - layerRect.left; // 현재 중심(px, 레이어 기준)
      const cy0 = rr.top + rr.height / 2 - layerRect.top;
      const offX = e.clientX - layerRect.left - cx0; // 커서와 중심의 차
      const offY = e.clientY - layerRect.top - cy0;
      el.setPointerCapture(e.pointerId);
      const move = (ev) => {
        if (!moved && Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 4) {
          moved = true;
          selectedStickerId = s.id; markStickerSelection(); // 드래그 시작 즉시 툴바 고정(따라다니게)
        }
        if (locked || !moved) return; // 잠금은 이동 불가; 임계 넘기 전엔 대기(클릭 판정용)
        el.classList.add('dragging');
        // 중심을 레이어의 분수로 저장 → 창 크기 바뀌어도 상대 위치(가운데) 유지
        s.fx = Math.max(0, Math.min(1, (ev.clientX - layerRect.left - offX) / lw));
        s.fy = Math.max(0, Math.min(1, (ev.clientY - layerRect.top - offY) / lh));
        el.style.left = (s.fx * 100) + '%';
        el.style.top = (s.fy * 100) + '%';
        el.style.transform = 'translate(-50%, -50%) rotate(' + (Number(s.rot) || 0) + 'deg)';
        const r2 = el.getBoundingClientRect();
        tools.classList.toggle('below', (r2.top - layerRect.top) < 40); // 위/아래로 끌 때 툴바 위치 실시간 전환
      };
      const up = (ev) => {
        el.classList.remove('dragging');
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        if (moved) { selectedStickerId = s.id; markStickerSelection(); scheduleSave(); return; } // 이동(드래그) 후 선택 유지
        // 클릭(안 움직임): 밑에 사이드바 탭/버튼이 있으면 그걸 우선 실행(탭 우선), 없으면 스티커 선택 토글
        const navEl = document.elementsFromPoint(ev.clientX, ev.clientY)
          .map((n) => (n.closest ? n.closest('[data-nav], #sidebar-collapse, .brand, #sb-foot-title, .sb-stat') : null))
          .find(Boolean);
        if (navEl) { selectedStickerId = null; markStickerSelection(); navEl.click(); } // 탭 우선
        else { selectedStickerId = (selectedStickerId === s.id ? null : s.id); markStickerSelection(); } // 스티커 선택 토글
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
    });
    layer.appendChild(el);
  }
}

// ---- 데이터 백업 ----
async function exportData() {
  if (!(window.api.data && window.api.data.export)) { toast('업데이트가 필요해요(백업 기능).'); return; }
  const payload = { events, todos, recurring, ledger, subscriptions, noteCats, works, notes, habits, alarms, playlist, banner, bannerCfg, stickers, prefs, firedReminders };
  // 사진은 저장소(IndexedDB)에 따로 있으므로 백업 파일엔 쓰인 id만 모아 번들(백업 1파일로 온전)
  const ids = new Set();
  for (const nt of notes) { const h = (typeof nt.html === 'string') ? nt.html : ''; const re = /<img[^>]*\bdata-img=["']([^"']+)["']/gi; let m; while ((m = re.exec(h))) ids.add(m[1]); }
  if (ids.size) { const bundle = {}; for (const id of ids) { const rec = await imgGet(id); if (rec) bundle[id] = { dataUrl: rec.dataUrl, thumb: rec.thumb || '' }; } payload.noteImages = bundle; }
  const r = await window.api.data.export(payload);
  if (r && r.ok) toast('데이터를 저장했어요.');
  else if (r && r.error && r.error !== 'CANCELED') toast('내보내기 실패: ' + r.error);
}
async function importData() {
  if (!(window.api.data && window.api.data.import)) { toast('업데이트가 필요해요(백업 기능).'); return; }
  const r = await window.api.data.import();
  if (!r || !r.ok) { if (r && r.error && r.error !== 'CANCELED') toast('가져오기 실패: ' + r.error); return; }
  const d = r.data || {};
  const arr = (k) => (Array.isArray(d[k]) ? d[k] : []);
  events = Array.isArray(d.events) ? d.events : migrate(d);
  todos = arr('todos'); recurring = arr('recurring'); ledger = arr('ledger');
  migrateTodoDates(); pruneOldCarried(); // 가져온 할일: date 보정 + 한 달 넘은 복제본 정리(용량↓)
  migrateLedgerTypes(); // 가져온 데이터의 레거시 빚/비표준 type → 수입/지출로 복구
  subscriptions = arr('subscriptions'); noteCats = arr('noteCats');
  migrateRecurringToEvents(); // 반복 목록 → 반복 일정 1회 이전
  works = loadWorks(d); // 신형 works 또는 구형 deadlines+commissions 자동 병합
  notes = arr('notes'); habits = arr('habits'); alarms = arr('alarms');
  normalizeRootOrder(); // 메모 루트 통합 순서(ord) 부여
  // 백업 번들 속 사진을 저장소로 복원(id 유지) + 인라인 base64 남아있으면 이전
  if (d.noteImages && typeof d.noteImages === 'object') {
    imgRecCache.clear();
    for (const id of Object.keys(d.noteImages)) { const r2 = d.noteImages[id]; if (r2 && r2.dataUrl) await imgPut(r2.dataUrl, r2.thumb || '', id); }
  }
  try { await migrateNoteImages(); } catch (_) {}
  playlist = arr('playlist');
  banner = typeof d.banner === 'string' ? d.banner : '';
  bannerCfg = (d.bannerCfg && typeof d.bannerCfg === 'object') ? { height: 180, zoom: 100, posX: 50, posY: 50, ...d.bannerCfg } : { height: 180, zoom: 100, posX: 50, posY: 50 };
  stickers = arr('stickers');
  sanitizeMedia(); // 가져온 데이터의 깨진 이미지 주소도 복구
  firedReminders = (d.firedReminders && typeof d.firedReminders === 'object') ? d.firedReminders : {};
  if (d.prefs && typeof d.prefs === 'object') {
    prefs = { theme: 'light', colors: {}, appTitle: '하다', sidebarCollapsed: false, ...d.prefs };
    colors = prefs.colors || {};
    prefs.calMode = (prefs.calMode === 'month') ? 'month' : 'week';
    calMode = prefs.calMode;
    // 가져온 설정 정규화 (범위 밖 값 방지)
    prefs.ytVolume = clampInt(prefs.ytVolume, 0, 100, 100);
    prefs.windowOpacity = clampInt(prefs.windowOpacity, 15, 100, 100);
    if (prefs.backgroundMaterial === 'acrylic') prefs.backgroundMaterial = 'frost'; // 아크릴 제거 → 뿌연으로 전환
    prefs.backgroundMaterial = ['none', 'frost', 'mica'].includes(prefs.backgroundMaterial) ? prefs.backgroundMaterial : 'none';
    prefs.blurIntensity = clampInt(prefs.blurIntensity, 0, 100, 30);
    prefs.uiScale = clampInt(prefs.uiScale, 80, 150, 100);
    prefs.windowTransparent = (typeof prefs.windowTransparent === 'boolean') ? prefs.windowTransparent : false;
    prefs.notifyDeadlines = (typeof prefs.notifyDeadlines === 'boolean') ? prefs.notifyDeadlines : true;
    prefs.hideStickerTools = (typeof prefs.hideStickerTools === 'boolean') ? prefs.hideStickerTools : false;
    prefs.deadlineNotifyTime = /^([01]?\d|2[0-3]):[0-5]\d$/.test(prefs.deadlineNotifyTime) ? prefs.deadlineNotifyTime : '09:00';
    // 수동 정렬 플래그: 구형 deadlines/commissions → works 로 병합
    const m = (prefs.manual && typeof prefs.manual === 'object') ? prefs.manual : {};
    prefs.manual = { ledger: !!m.ledger, works: !!(m.works || m.deadlines || m.commissions) };
    applyColors(colors); applyTitle(prefs.appTitle);
    applyShell();
    document.body.classList.toggle('hide-sticker-tools', !!prefs.hideStickerTools);
    if (window.api.youtube && window.api.youtube.setVolume) window.api.youtube.setVolume(prefs.ytVolume);
  }
  scheduleSave();
  closeSettingsModal();
  render();
  toast('데이터를 가져왔어요.');
}

// ---- 이벤트 바인딩 ----
function bindUI() {
  // 종료·새로고침 직전, 예약된 저장이 남아 있으면 동기적으로 flush (마지막 변경 유실 방지)
  window.addEventListener('beforeunload', () => {
    if (dataLoaded && saveDirty && window.api.saveSync) { try { window.api.saveSync(snapshot()); saveDirty = false; } catch (_) {} }
  });
  const form = $('#event-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const start = $('#f-start').value;
    let end = $('#f-end').value;
    if (timeToMinutes(end) <= timeToMinutes(start)) {
      end = minutesToLabel(timeToMinutes(start) + 60);
    }
    const frv = $('#f-remind') ? $('#f-remind').value : '';
    const date = $('#f-date').value;
    const edv = $('#f-end-date') ? $('#f-end-date').value : '';
    // 종료 날짜: 시작일보다 뒤일 때만 연박으로 저장(아니면 하루짜리 → null)
    const endDate = (edv && edv > date) ? edv : null;
    const data = {
      title: $('#f-title').value.trim(),
      date,
      endDate,
      start, end,
      category: $('#f-category').value.trim(),
      confirmed: $('#f-confirmed').checked,
      notes: $('#f-notes').value,
      remindMin: frv === '' ? null : Number(frv),
      repeat: $('#f-repeat') ? $('#f-repeat').value : 'none',
    };
    // 일정 색: 사용자가 직접 골랐을 때만 저장(카테고리 없어도 지정됨). 안 건드리면 기존 색/카테고리색 유지.
    const fcc = $('#f-cat-color');
    if (colorTouched && fcc && /^#[0-9a-fA-F]{6}$/.test(fcc.value)) data.color = fcc.value;
    upsertEvent(data);
    closeModal();
  });
  // 일정 색: 카테고리 입력 변화 → 스와치 힌트 동기화, 색 직접 변경 → colorTouched 표시(저장은 일정 제출 시 ev.color)
  const fcat = $('#f-category'); if (fcat) fcat.addEventListener('input', syncCatColorPicker);
  const fcol = $('#f-cat-color');
  if (fcol) {
    fcol.addEventListener('input', () => { colorTouched = true; });
    attachPresets(fcol, (c) => { fcol.value = c; colorTouched = true; });
  }
  $('#delete-event-btn').addEventListener('click', () => {
    if (editingId && confirm('이 일정을 삭제할까요?')) { deleteEvent(editingId); closeModal(); }
  });
  $('#cancel-btn').addEventListener('click', closeModal);
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#modal').hidden) closeModal();
    else if ($('#work-modal') && !$('#work-modal').hidden) closeWorkModal();
    else if ($('#subs-modal') && !$('#subs-modal').hidden) closeSubsModal();
    else if ($('#ledger-modal') && !$('#ledger-modal').hidden) closeLedgerModal();
    else if ($('#recurring-modal') && !$('#recurring-modal').hidden) closeRecurringModal();
    else if (!$('#settings-modal').hidden) closeSettingsModal();
    else if (!$('#banner-modal').hidden) closeBannerModal();
    else if ($('#note-modal') && !$('#note-modal').hidden) closeNoteModal();
    else if ($('#folder-modal') && !$('#folder-modal').hidden) closeFolderModal();
    else if ($('#catcolor-modal') && !$('#catcolor-modal').hidden) closeCatColorModal();
    else if ($('#ledger-color-modal') && !$('#ledger-color-modal').hidden) closeLedgerColorModal();
    else if ($('#todo-modal') && !$('#todo-modal').hidden) closeTodoModal();
  });

  // 작업 편집 모달
  const workForm = $('#work-form');
  if (workForm) workForm.addEventListener('submit', (e) => { e.preventDefault(); saveWorkModal(); });
  const wc = $('#work-close'); if (wc) wc.addEventListener('click', closeWorkModal);
  const wcn = $('#work-cancel'); if (wcn) wcn.addEventListener('click', closeWorkModal);
  const wd = $('#work-del'); if (wd) wd.addEventListener('click', deleteWorkModal);
  const wca = $('#w-check-add'); if (wca) wca.addEventListener('click', () => { editingChecklist.push({ id: crypto.randomUUID(), text: '', done: false }); renderWorkChecklistEditor(); const rows = document.querySelectorAll('#w-checklist .wck-row .wck-text'); if (rows.length) rows[rows.length - 1].focus(); });
  const wa = $('#work-add'); if (wa) wa.addEventListener('click', () => openWorkModal(null)); // + 작업 추가 → 모달 신규 모드
  const wm = $('#work-modal'); if (wm) wm.addEventListener('click', (e) => { if (e.target === wm) closeWorkModal(); });

  // 반복 항목 날짜 달력 모달
  const rc = $('#rec-close'); if (rc) rc.addEventListener('click', closeRecurringModal);
  const rdn = $('#rec-done'); if (rdn) rdn.addEventListener('click', closeRecurringModal);
  const rm = $('#recurring-modal'); if (rm) rm.addEventListener('click', (e) => { if (e.target === rm) closeRecurringModal(); });
  const rp = $('#rec-prev'); if (rp) rp.addEventListener('click', () => { recMonth = new Date(recMonth.getFullYear(), recMonth.getMonth() - 1, 1); renderRecGrid(); });
  const rn = $('#rec-next'); if (rn) rn.addEventListener('click', () => { recMonth = new Date(recMonth.getFullYear(), recMonth.getMonth() + 1, 1); renderRecGrid(); });

  // 일정 상세 패널 버튼
  { const c = $('#sd-close'); if (c) c.addEventListener('click', closeEventDetail); }
  { const e = $('#sd-edit'); if (e) e.addEventListener('click', () => { if (selectedEventId != null) openModal(selectedEventId); }); }
  { const d = $('#sd-delete'); if (d) d.addEventListener('click', () => { if (selectedEventId != null && confirm('이 일정을 삭제할까요?')) deleteEvent(selectedEventId); }); }

  $('#add-event-btn').addEventListener('click', () => openModal(null));
  $('#prev-week').addEventListener('click', () => { if (calMode === 'month') miniMonth = new Date(miniMonth.getFullYear(), miniMonth.getMonth() - 1, 1); else weekStart = addDays(weekStart, -7); render(); });
  $('#next-week').addEventListener('click', () => { if (calMode === 'month') miniMonth = new Date(miniMonth.getFullYear(), miniMonth.getMonth() + 1, 1); else weekStart = addDays(weekStart, 7); render(); });
  $('#today-btn').addEventListener('click', () => { weekStart = startOfWeek(new Date()); miniMonth = new Date(); render(); });
  // 카테고리 색 관리 모달
  { const b = $('#catcolor-btn'); if (b) b.addEventListener('click', openCatColorModal); }
  { const b = $('#catcolor-close'); if (b) b.addEventListener('click', closeCatColorModal); }
  { const m = $('#catcolor-modal'); if (m) m.addEventListener('click', (e) => { if (e.target === m) closeCatColorModal(); }); }
  // 전체(월 달력) / 이번주(주간표) 토글
  document.querySelectorAll('#cal-mode .seg-btn').forEach((b) => b.addEventListener('click', () => {
    calMode = (b.dataset.mode === 'month') ? 'month' : 'week';
    prefs.calMode = calMode;
    if (calMode === 'month') miniMonth = new Date(weekStart); // 보던 주가 속한 달로
    scheduleSave(); render();
  }));


  // 사이드바 메뉴 내비게이션 (Schedule=캘린더, 나머지=각 뷰)
  document.querySelectorAll('[data-nav]').forEach((li) => {
    li.addEventListener('click', () => {
      if (li.id === 'nav-settings') { openSettingsModal(); return; }
      const target = li.dataset.target;
      if (!target) return;
      setActiveNav(li);
      const cur = $('#crumb-cur');
      if (cur) cur.textContent = li.textContent.trim();
      showView(target);
    });
  });
  // 오늘 요약: 제목 → 홈(빠른 액세스), 각 줄 → 해당 화면
  $('#sb-foot-title').addEventListener('click', () => activateNavByTarget('home'));
  $('#sb-stat-todo-row').addEventListener('click', () => activateNavByTarget('todos'));
  $('#sb-stat-due-row').addEventListener('click', () => activateNavByTarget('deadlines'));

  // 설정(색상) 모달
  $('#settings-close').addEventListener('click', closeSettingsModal);
  $('#settings-done').addEventListener('click', closeSettingsModal);
  $('#settings-modal').addEventListener('click', (e) => { if (e.target === $('#settings-modal')) closeSettingsModal(); });
  $('#c-accent').addEventListener('input', () => { colors.accent = $('#c-accent').value; applyColors(colors); saveColors(); });
  $('#c-sidebar').addEventListener('input', () => { colors.sidebar = $('#c-sidebar').value; applyColors(colors); saveColors(); });
  const bindColor = (sel, key) => { const el = $(sel); if (el) el.addEventListener('input', () => { colors[key] = el.value; applyColors(colors); saveColors(); }); };
  bindColor('#c-pagebg', 'pageBg');
  bindColor('#c-panel', 'panel');
  bindColor('#c-text', 'text');
  bindColor('#c-pagebg2', 'pageBg2');
  bindColor('#c-sidebar2', 'sidebar2');
  const cGrad = $('#c-gradient');
  if (cGrad) cGrad.addEventListener('change', () => { colors.gradient = cGrad.checked; applyColors(colors); saveColors(); });
  $('#c-reset').addEventListener('click', resetColors);
  { const ps = $('#preset-save'); if (ps) ps.addEventListener('click', saveCurrentPreset); }
  $('#c-title').addEventListener('input', () => { applyTitle($('#c-title').value); scheduleSave(); });
  $('#data-export').addEventListener('click', exportData);
  $('#data-import').addEventListener('click', importData);
  const upBtn = $('#update-check'); if (upBtn) upBtn.addEventListener('click', manualUpdateCheck);
  renderPresets();

  // 창 / 화면 설정 (투명 효과 토글 · 투명도 · 블러 · 배율)
  const wTr = $('#w-transparent');
  if (wTr) wTr.addEventListener('change', () => {
    prefs.windowTransparent = wTr.checked; // 즉시 전환(재시작 불필요)
    // 켤 때 투명도가 사실상 불투명이면 자동으로 낮춰 바로 비치게 (안 그러면 토글만으론 변화 없음)
    if (wTr.checked && prefs.windowOpacity >= 95) prefs.windowOpacity = 80;
    applyGlassCss(); syncShellControls(); scheduleSave();
  });
  const wOp = $('#w-opacity');
  if (wOp) wOp.addEventListener('input', () => {
    prefs.windowOpacity = Number(wOp.value);
    const ov = $('#w-opacity-val'); if (ov) ov.textContent = prefs.windowOpacity + '%';
    applyGlassCss();
    scheduleSave();
  });
  const wMat = $('#w-material');
  if (wMat) wMat.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', async () => {
    if (!window.api.win) return;
    const m = b.dataset.m;
    let nativeM = (m === 'mica' || m === 'frost') ? 'mica' : 'none'; // 뿌연도 진짜 흐림 위해 미카 사용
    let r = await window.api.win.setMaterial(nativeM);
    if ((!r || !r.ok) && m === 'frost') { nativeM = 'none'; r = await window.api.win.setMaterial('none'); } // 미카 미지원(Win10) → 뿌연은 CSS 질감만
    if (!r || !r.ok) {
      toast(r && r.reason === 'UNSUPPORTED' ? '블러는 Windows 11(22H2 이상)에서만 지원돼요.' : '블러를 적용할 수 없어요.');
      return;
    }
    prefs.backgroundMaterial = m;
    // 재질·뿌연 유리는 투명이 켜져 있어야 보임 → 자동 ON
    if (m !== 'none' && !prefs.windowTransparent) prefs.windowTransparent = true;
    applyGlassCss(); syncShellControls(); scheduleSave();
  }));
  const wGl = $('#w-glass');
  if (wGl) wGl.addEventListener('input', () => {
    prefs.blurIntensity = Number(wGl.value);
    const gv = $('#w-glass-val'); if (gv) gv.textContent = prefs.blurIntensity + '%';
    applyGlassCss(); scheduleSave();
  });
  const wSc = $('#w-scale');
  if (wSc) wSc.addEventListener('input', () => {
    prefs.uiScale = Number(wSc.value);
    const sv = $('#w-scale-val'); if (sv) sv.textContent = prefs.uiScale + '%';
    if (window.api.win) window.api.win.setUiScale(prefs.uiScale);
    scheduleSave();
  });
  const wFs = $('#w-fontscale');
  if (wFs) wFs.addEventListener('input', () => {
    prefs.fontScale = Number(wFs.value);
    const fv = $('#w-fontscale-val'); if (fv) fv.textContent = prefs.fontScale + '%';
    applyFontScale();
    scheduleSave();
  });
  // 마감 자동 알림 토글 + 알림 시각
  const dn = $('#pref-deadline-notify');
  if (dn) dn.addEventListener('change', () => { prefs.notifyDeadlines = dn.checked; scheduleSave(); });
  const dt = $('#pref-deadline-time');
  if (dt) dt.addEventListener('change', () => { if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(dt.value)) { prefs.deadlineNotifyTime = dt.value; scheduleSave(); } });
  // 스티커 버튼 툴바 숨기기 토글
  const hst = $('#pref-hide-sticker-tools');
  if (hst) hst.addEventListener('change', () => { prefs.hideStickerTools = hst.checked; document.body.classList.toggle('hide-sticker-tools', hst.checked); scheduleSave(); });
  // 부팅 시 자동 실행 토글
  const al = $('#pref-auto-launch');
  if (al) al.addEventListener('change', () => {
    prefs.autoLaunch = al.checked; scheduleSave();
    if (window.api.app && window.api.app.setAutoLaunch) window.api.app.setAutoLaunch(al.checked);
  });
  // 투두 자동 미룸 토글
  const ac = $('#pref-todo-autocarry');
  if (ac) ac.addEventListener('change', () => {
    prefs.autoCarry = ac.checked; scheduleSave();
    if (ac.checked) { rolloverTodos(); pruneOldCarried(); scheduleSave(); renderTodos(); render(); } // 켜는 순간 밀린 할일 반영
  });
  // 글꼴 추가
  const fontAdd = $('#font-add');
  if (fontAdd) fontAdd.addEventListener('click', async () => {
    if (!(window.api.font && window.api.font.add)) { toast('업데이트가 필요해요(글꼴 기능).'); return; }
    const r = await window.api.font.add();
    if (r && r.ok) {
      await loadUserFonts(); // 실패하면 loadUserFonts가 "불러올 수 없어요" 토스트를 이미 띄움
      if (loadedFontNames.has(r.name)) { // 실제 로드 성공한 경우에만 적용/성공 안내
        prefs.activeFont = r.name; applyFont(); scheduleSave();
        toast('글꼴이 추가됐어요: ' + r.name);
      }
      renderFontSettings();
    } else if (r && r.error && r.error !== 'CANCELED') toast('글꼴 추가 실패: ' + r.error);
  });
  // 주 시작 요일 (월요일/일요일)
  const wsSeg = $('#pref-weekstart');
  if (wsSeg) wsSeg.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
    prefs.weekStart = Number(b.dataset.ws) === 0 ? 0 : 1;
    weekStart = startOfWeek(new Date());
    scheduleSave(); syncShellControls(); render();
  }));

  // 투두리스트 날짜 이동 (미니 달력 제거 → 날짜 스테퍼)
  const todoStep = (delta) => { selectedDay = ymd(addDays(new Date(selectedDay + 'T00:00:00'), delta)); renderTodos(); };
  const tprev = $('#todo-prev'); if (tprev) tprev.addEventListener('click', () => todoStep(-1));
  const tnext = $('#todo-next'); if (tnext) tnext.addEventListener('click', () => todoStep(1));

  // 할일 (보고 있는 날짜에 추가)
  $('#todo-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#todo-input').value.trim(); if (!v) return;
    const repSel = $('#todo-repeat'); const rep = repSel ? repSel.value : 'none';
    const nt = { id: crypto.randomUUID(), title: v, done: false, date: selectedDay, createdAt: new Date().toISOString(), repeat: rep };
    if (rep !== 'none') nt.doneDates = {};
    todos.unshift(nt);
    $('#todo-input').value = ''; scheduleSave(); renderTodos(); // 반복 선택은 유지(연속 추가 편의)
  });
  // 할일 '오늘' 버튼: 오늘로 복귀
  const todoToday = $('#todo-today');
  if (todoToday) todoToday.addEventListener('click', () => { selectedDay = ymd(new Date()); renderTodos(); });
  // 반복은 이제 '일정'의 반복 옵션으로 통합 (일정 추가 시 repeat 선택 → 달력에 여러 날 표시)

  const alarmForm = $('#alarm-form');
  if (alarmForm) alarmForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const when = $('#alarm-when').value; // 'YYYY-MM-DDTHH:MM'
    if (!when) { toast('알람 날짜·시간을 골라주세요.'); return; }
    const title = $('#alarm-input').value.trim();
    alarms.unshift({ id: crypto.randomUUID(), at: when, title });
    $('#alarm-input').value = ''; $('#alarm-when').value = '';
    scheduleSave(); renderAlarms(); checkReminders();
    toast('알람을 추가했어요.');
  });

  // 가계부 — '+ 내역 추가' → 라벨형 모달 (작업관리와 같은 방식)
  const ledgerAdd = $('#ledger-add'); if (ledgerAdd) ledgerAdd.addEventListener('click', () => openLedgerModal(null));
  const lmForm = $('#ledger-modal-form'); if (lmForm) lmForm.addEventListener('submit', (e) => { e.preventDefault(); saveLedgerModal(); });
  const lmClose = $('#ledger-close'); if (lmClose) lmClose.addEventListener('click', closeLedgerModal);
  const lmCancel = $('#lm-cancel'); if (lmCancel) lmCancel.addEventListener('click', closeLedgerModal);
  const lmDel = $('#lm-del'); if (lmDel) lmDel.addEventListener('click', () => { if (editingLedgerId) { ledger = ledger.filter((x) => x.id !== editingLedgerId); scheduleSave(); renderLedger(); } closeLedgerModal(); });
  const lmModal = $('#ledger-modal'); if (lmModal) lmModal.addEventListener('click', (e) => { if (e.target === lmModal) closeLedgerModal(); });
  // 가계부 색 관리(종류별: 정액제·수입·지출·적금) 모달
  const lcBtn = $('#ledger-colors'); if (lcBtn) lcBtn.addEventListener('click', openLedgerColorModal);
  const lcClose = $('#ledger-color-close'); if (lcClose) lcClose.addEventListener('click', closeLedgerColorModal);
  const lcModal = $('#ledger-color-modal'); if (lcModal) lcModal.addEventListener('click', (e) => { if (e.target === lcModal) closeLedgerColorModal(); });
  // 정액제(구독) 관리 모달
  const subsBtn = $('#ledger-subs'); if (subsBtn) subsBtn.addEventListener('click', openSubsModal);
  const subsClose = $('#subs-close'); if (subsClose) subsClose.addEventListener('click', closeSubsModal);
  const subsForm = $('#subs-form'); if (subsForm) subsForm.addEventListener('submit', (e) => { e.preventDefault(); addSubscription(); });
  const subsModal = $('#subs-modal'); if (subsModal) subsModal.addEventListener('click', (e) => { if (e.target === subsModal) closeSubsModal(); });
  // 가계부 2단 토글: 흐름(들어옴/나감) × 성격(일반/빚) → 내부 type 재계산
  const lmFlow = $('#lm-flow-toggle');
  if (lmFlow) lmFlow.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
    ledgerFlow = (b.dataset.flow === 'in') ? 'in' : 'out'; // 적금은 들어옴/나감 둘 다 허용 → 리셋 없음
    ledgerType = computeLedgerType(); refreshLedgerToggles();
  }));
  const lmNature = $('#lm-nature-toggle');
  if (lmNature) lmNature.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
    const n = b.dataset.nature;
    ledgerNature = (n === 'saving') ? 'saving' : 'normal'; // 적금은 현재 흐름(들어옴/나감) 그대로 두고 성격만 적금으로
    ledgerType = computeLedgerType(); refreshLedgerToggles();
  }));
  $('#ledger-month').addEventListener('change', renderLedger);

  // 작업 필터: 월 선택 / 전체·주간 토글
  $('#deadline-month').addEventListener('change', () => { deadlineMonth = $('#deadline-month').value; workFilter = 'month'; prefs.workFilter = 'month'; scheduleSave(); renderWorks(); });
  document.querySelectorAll('#work-filter .seg-btn').forEach((b) => b.addEventListener('click', () => {
    const wf = b.dataset.wf;
    workFilter = (wf === 'week' || wf === 'month') ? wf : 'all';
    if (workFilter === 'month' && !deadlineMonth) { deadlineMonth = monthKey(ymd(new Date())); const me = $('#deadline-month'); if (me) me.value = deadlineMonth; }
    prefs.workFilter = workFilter; scheduleSave(); renderWorks();
  }));
  const whd = $('#work-hide-done');
  if (whd) whd.addEventListener('change', () => { prefs.hideDoneWorks = whd.checked; scheduleSave(); renderWorks(); });

  // 작업 관리: '+ 작업 추가' 버튼이 작업 모달을 신규 모드로 엶 (인라인 폼 제거, 배선은 작업 모달부)

  // 유튜브 — 단일 곡은 즉시 추가, 재생목록 링크는 추가 시점에 곡들로 펼쳐 넣음 (재생 경로는 언제나 단일 곡)
  $('#yt-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = $('#yt-url').value.trim(); if (!url) return;
    const p = parseYouTube(url);
    const isMix = /^RD/i.test(p.listId || ''); // RD…: 유튜브 자동 믹스/라디오 — 유한한 목록이 아니라 펼칠 수 없음
    if (!p.videoId) {
      if (p.listId && isMix) { toast('유튜브가 자동으로 만드는 믹스/라디오는 목록으로 가져올 수 없어요'); return; }
      if (p.listId && ytCanExpand()) { await addPlaylistTracks(p.listId); return; }
      // 구버전 preload(playlist 브리지 없음) 또는 링크 자체가 무효 — 기존 안내 유지
      toast(p.listId ? '재생목록 링크는 지원하지 않아요. 재생목록 안의 개별 영상 링크를 넣어주세요.' : '유효한 유튜브 링크가 아니에요.');
      return;
    }
    // 곡+재생목록이 함께 있는 링크 → 하나만/전체 중 선택 (믹스는 묻지 않고 기존대로 곡 하나만)
    if (p.listId && !isMix && ytCanExpand()) {
      const c = await askYtChoice();
      if (c === null) return; // 취소
      if (c === 'all') { await addPlaylistTracks(p.listId); return; }
    }
    const manual = $('#yt-title-in').value.trim();
    const t = { id: crypto.randomUUID(), title: manual || url, url, videoId: p.videoId, listId: p.listId };
    playlist.push(t);
    $('#yt-url').value = ''; $('#yt-title-in').value = '';
    scheduleSave(); renderYouTube();
    playTrack(t.id);
    // 제목을 비웠으면 실제 영상 제목을 비동기로 채움 (재생은 기다리지 않음)
    if (!manual && window.api.youtube && window.api.youtube.fetchTitle) {
      window.api.youtube.fetchTitle(ytWatchUrl(t)).then((r) => {
        if (r && r.ok && r.title && playlist.some((x) => x.id === t.id)) { t.title = r.title; scheduleSave(); renderYouTube(); }
      }).catch(() => {});
    }
  });
  const ytT = $('#yt-toggle'); if (ytT) ytT.addEventListener('click', ytToggle);
  const ytS = $('#yt-stop'); if (ytS) ytS.addEventListener('click', ytStop);
  const ytR = $('#yt-repeat'); if (ytR) ytR.addEventListener('click', cycleRepeat);
  // 이전/다음 곡 버튼 (수동 — 목록 순환)
  const ytP = $('#yt-prev'); if (ytP) ytP.addEventListener('click', skipPrev);
  const ytN = $('#yt-next'); if (ytN) ytN.addEventListener('click', skipNext);
  // 진행바(시크): input=드래그 미리보기(시간만), change=놓는 순간 그 구간으로 이동
  const ytSeek = $('#yt-seek'), ytTime = $('#yt-time');
  if (ytSeek) {
    ytSeek.addEventListener('input', () => {
      ytSeeking = true;
      if (ytTime && ytDur > 0) ytTime.textContent = `${fmtDur((Number(ytSeek.value) / 1000) * ytDur)} / ${fmtDur(ytDur)}`;
    });
    ytSeek.addEventListener('change', () => {
      const sec = (Number(ytSeek.value) / 1000) * ytDur;
      if (ytDur > 0 && window.api.youtube && window.api.youtube.seek) window.api.youtube.seek(sec);
      ytSeeking = false;
    });
  }
  // 음량 슬라이더 (드래그 중 실시간 반영 — 광고 음소거와 분리돼 광고 후에도 음량 유지)
  const ytV = $('#yt-volume');
  if (ytV) ytV.addEventListener('input', () => {
    prefs.ytVolume = Number(ytV.value);
    if (window.api.youtube && window.api.youtube.setVolume) window.api.youtube.setVolume(prefs.ytVolume);
    scheduleSave();
  });
  // 곡 끝나면 목록 다음 곡 자동 재생
  if (window.api.youtube && window.api.youtube.onEnded) window.api.youtube.onEnded(playNext);
  // 재생 진행 상황 수신 → 진행바/시간 갱신
  if (window.api.youtube && window.api.youtube.onProgress) window.api.youtube.onProgress(updateProgress);
  // 트레이 메뉴 재생 제어
  if (window.api.onTrayControl) window.api.onTrayControl((action) => {
    if (action === 'playpause') ytToggle();
    else if (action === 'next') playNext();
  });

  // 꾹 눌러 드래그로 순서 바꾸기
  enableReorder($('#yt-list'), '.yt-row', (ids) => { playlist = reorderByIds(playlist, ids); scheduleSave(); renderYouTube(); }, '.yt-drag');
  enableReorder($('#notes-grid'), '.note-card', () => { commitRootOrder($('#notes-grid')); renderNotes(); }, null, { cls: 'note-drop-onto', onDropOnItem: groupNotesByDrop, folderSel: '.note-folder', onDropOnFolder: moveNoteToFolder, smooth: true });
  enableFolderDrag($('#notes-grid')); // 폴더 꾹 눌러 순서 이동 + 메모 위에 놓으면 그 메모를 폴더로
  // 폴더 창 안에서도 드래그: 묶어서 하위폴더 / 하위폴더로 이동 / '← 상위·닫기'로 밖으로 빼기
  enableReorder($('#folder-grid'), '.note-card', (ids) => { notes = reorderByIds(notes, ids); scheduleSave(); }, null, { cls: 'note-drop-onto', onDropOnItem: groupNotesInFolder, folderSel: '.note-folder', onDropOnFolder: moveNoteToFolderInModal, ejectSel: '#folder-back', ejectSelfSel: '#folder-modal', onEject: ejectNoteFromFolder, smooth: true });
  enableReorder($('#ledger-list'), '.ledger-row', (ids) => { ledger = reorderByIds(ledger, ids); prefs.manual.ledger = true; scheduleSave(); renderLedger(); });
  enableReorder($('#deadline-list'), '.deadline-row', (ids) => { works = reorderByIds(works, ids); prefs.manual.works = true; scheduleSave(); renderWorks(); });
  enableReorder($('#todo-list'), '.mini-item', (ids) => { todos = reorderByIds(todos, ids); scheduleSave(); renderTodos(); });
  enableReorder($('#recurring-list'), '.mini-item', (ids) => { recurring = reorderByIds(recurring, ids); scheduleSave(); renderRecurring(); });
  enableEventDrag(); // 주간: 일정 블록 끌어서 시간/요일 이동
  enableMonthEventDrag(); // 월간: 일정 칩 끌어서 다른 날짜로 이동
  // 우클릭 → 삭제 (모든 사용자 목록). works/events는 부수효과 있는 전용 삭제 함수 경유.
  enableContextDelete($('#todo-list'), '.mini-item', (id) => { todos = todos.filter((x) => x.id !== id); scheduleSave(); renderTodos(); });
  enableContextDelete($('#recurring-list'), '.mini-item', (id) => { recurring = recurring.filter((x) => x.id !== id); scheduleSave(); renderRecurring(); });
  enableContextDelete($('#alarm-list'), '.mini-item', (id) => { alarms = alarms.filter((x) => x.id !== id); scheduleSave(); renderAlarms(); });
  enableContextDelete($('#ledger-list'), '.ledger-row', (id) => { ledger = ledger.filter((x) => x.id !== id); scheduleSave(); renderLedger(); });
  enableContextDelete($('#deadline-list'), '.deadline-row', (id) => deleteWork(id));
  enableContextDelete($('#notes-grid'), '.note-card', (id) => { notes = notes.filter((x) => x.id !== id); scheduleSave(); renderNotes(); });
  enableContextDelete($('#yt-list'), '.yt-row', (id) => { playlist = playlist.filter((x) => x.id !== id); if (ytCurrent === id) ytStop(); scheduleSave(); renderYouTube(); });
  // 주간 뷰 일정 우클릭 → 편집/삭제 메뉴 (위임 바인딩)
  enableEventContextMenu($('#day-cols'), '.event');
  // 달력 빈 곳 우클릭 → '새 일정 추가' (이벤트 위는 각자 핸들러가 처리)
  const dc = $('#day-cols');
  if (dc && !dc.dataset.emptyCtxBound) {
    dc.dataset.emptyCtxBound = '1';
    dc.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.event')) return; // 이벤트는 enableEventContextMenu가 처리
      const col = e.target.closest('.day-col'); if (!col || !col.dataset.date) return;
      e.preventDefault();
      const d = col.dataset.date;
      showCtxMenu(e.clientX, e.clientY, [{ label: '새 일정 추가', onClick: () => openModal(null, { date: d }) }]);
    });
  }
  const mg = $('#cal-month-grid');
  if (mg && !mg.dataset.emptyCtxBound) {
    mg.dataset.emptyCtxBound = '1';
    mg.addEventListener('contextmenu', (e) => {
      // 이벤트 칩은 자체 핸들러가 stopPropagation → 여기 안 옴. 빈칸/숫자/투두·작업 칩만 처리.
      const cell = e.target.closest('.cal-cell'); if (!cell || !cell.dataset.ymd) return;
      e.preventDefault();
      const d = cell.dataset.ymd;
      showCtxMenu(e.clientX, e.clientY, [{ label: '새 일정 추가', onClick: () => openModal(null, { date: d }) }]);
    });
  }
  // "자동 정렬" 복귀 버튼
  const autoBtn = (sel, key, render) => { const b = $(sel); if (b) b.addEventListener('click', () => { prefs.manual[key] = false; scheduleSave(); render(); }); };
  autoBtn('#ledger-auto', 'ledger', renderLedger);
  autoBtn('#deadline-auto', 'works', renderWorks);

  // 메모
  $('#note-add').addEventListener('click', addNote);
  { const nf = $('#note-add-folder'); if (nf) nf.addEventListener('click', addFolder); }
  $('#note-modal-close').addEventListener('click', closeNoteModal);
  $('#note-modal-done').addEventListener('click', closeNoteModal);
  $('#note-modal').addEventListener('click', (e) => { if (e.target === $('#note-modal')) closeNoteModal(); });
  // 메모 폴더 창(팝업 + 하위 폴더)
  { const b = $('#folder-modal-close'); if (b) b.addEventListener('click', closeFolderModal); }
  { const b = $('#folder-back'); if (b) b.addEventListener('click', folderBack); }
  { const b = $('#folder-add-sub'); if (b) b.addEventListener('click', addSubfolder); }
  { const b = $('#folder-add-note'); if (b) b.addEventListener('click', addNoteInFolder); }
  { const b = $('#folder-del'); if (b) b.addEventListener('click', deleteFolderModal); }
  { const m = $('#folder-modal'); if (m) m.addEventListener('click', (e) => { if (e.target === m) closeFolderModal(); }); }
  // 투두 수정 모달
  const tmClose = $('#todo-modal-close'); if (tmClose) tmClose.addEventListener('click', closeTodoModal);
  const tmSave = $('#todo-m-save'); if (tmSave) tmSave.addEventListener('click', saveTodoModal);
  const tmDel = $('#todo-m-del'); if (tmDel) tmDel.addEventListener('click', delTodoFromModal);
  const tmOv = $('#todo-modal'); if (tmOv) tmOv.addEventListener('click', (e) => { if (e.target === tmOv) closeTodoModal(); });
  const tmTitle = $('#todo-m-title'); if (tmTitle) tmTitle.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveTodoModal(); } });

  // 홈 배너 / 편집 모달 / 스티커
  $('#banner-edit').addEventListener('click', openBannerModal);
  $('#banner-clear').addEventListener('click', clearBanner);
  $('#banner-close').addEventListener('click', closeBannerModal);
  $('#banner-done').addEventListener('click', closeBannerModal);
  $('#banner-modal').addEventListener('click', (e) => { if (e.target === $('#banner-modal')) closeBannerModal(); });
  $('#banner-set').addEventListener('click', setBanner);
  $('#banner-reset').addEventListener('click', resetBannerCfg);
  const bcfg = (key, id) => $('#' + id).addEventListener('input', () => { bannerCfg[key] = Number($('#' + id).value); applyBannerStyle(); scheduleSave(); });
  bcfg('height', 'banner-height'); bcfg('zoom', 'banner-zoom'); bcfg('posX', 'banner-posx'); bcfg('posY', 'banner-posy');
  $('#btn-sticker').addEventListener('click', addSticker);

  // 커스텀 타이틀바: 창 최소화 / 최대화·복원 / 닫기
  if (window.api.win) {
    const tbMin = $('#tb-min'), tbMax = $('#tb-max'), tbClose = $('#tb-close');
    if (tbMin) tbMin.addEventListener('click', () => window.api.win.minimize());
    if (tbMax) tbMax.addEventListener('click', async () => {
      const r = await window.api.win.maximizeToggle();
      document.body.classList.toggle('is-max', !!(r && r.maximized));
    });
    if (tbClose) tbClose.addEventListener('click', () => window.api.win.close());
    window.api.win.onMaximized((v) => document.body.classList.toggle('is-max', v));
  }

  // 상단바: 검색 · 설정 · 사용자 칩
  const ts = $('#top-search');
  if (ts) {
    // 검색 디바운스 — 빠르게 타이핑해도 마지막 입력 후 1회만 반영(매 키 full render 방지, 즉각적인 체감).
    // IME 조합 중 input은 무시(겹받침 끊김 방지), 조합이 끝나면(compositionend) 디바운스로 반영.
    let searchDeb = null;
    const runSearch = () => { searchText = ts.value; applySearch(); };
    const debSearch = () => { if (searchDeb) clearTimeout(searchDeb); searchDeb = setTimeout(runSearch, 120); };
    ts.addEventListener('input', (e) => { if (e.isComposing) return; debSearch(); });
    ts.addEventListener('compositionend', debSearch);
  }
  const bpc = $('#btn-preset-cycle'); if (bpc) bpc.addEventListener('click', cyclePreset);
  const bst = $('#btn-settings-top'); if (bst) bst.addEventListener('click', openSettingsModal);
  const uc = $('#user-chip'); if (uc) uc.addEventListener('click', openSettingsModal);

  // 준비중 패널 → Schedule 복귀
  $('#placeholder-back').addEventListener('click', () => {
    const sched = [...document.querySelectorAll('[data-nav]')]
      .find((n) => n.querySelector('span') && n.querySelector('span').textContent.trim() === '일정');
    if (sched) setActiveNav(sched);
    showCalendar();
  });

  // 사이드바 접기/펼치기 (상태는 db.prefs에 저장)
  const sidebar = document.querySelector('.sidebar');
  if (prefs.sidebarCollapsed) sidebar.classList.add('collapsed');
  const toggleSidebar = () => {
    sidebar.classList.toggle('collapsed');
    prefs.sidebarCollapsed = sidebar.classList.contains('collapsed');
    try { localStorage.setItem('sidebarCollapsed', prefs.sidebarCollapsed ? '1' : '0'); } catch (_) {}
    scheduleSave();
    // 사이드바 폭이 바뀌면 본문(스티커 레이어) 크기도 바뀜 → 전환 후 스티커 재배치/툴바 재판정
    setTimeout(renderStickers, 280);
  };
  $('#sidebar-collapse').addEventListener('click', toggleSidebar);
  document.querySelector('.brand').addEventListener('click', () => {
    if (sidebar.classList.contains('collapsed')) toggleSidebar();
  });

  // 스티커 바깥을 누르면 선택 해제(버튼 툴바 숨김). 스티커/버튼 위 클릭은 유지.
  document.addEventListener('pointerdown', (e) => {
    if (selectedStickerId && !e.target.closest('.sticker')) { selectedStickerId = null; markStickerSelection(); }
  });
  // 홈 빠른 액세스 카드: 카드 바깥을 누르면 선택(강조) 해제
  document.addEventListener('pointerdown', (e) => {
    if (homeSelectedIdx >= 0 && !e.target.closest('.home-card')) {
      homeSelectedIdx = -1;
      document.querySelectorAll('#home-grid .home-card.selected').forEach((n) => n.classList.remove('selected'));
    }
  });
  // 창 크기가 바뀌면 위치는 CSS(%)가 알아서 따라가고, 툴바 위/아래(잘림 방지) 방향만 다시 판정
  let stickerResizeTO = null;
  window.addEventListener('resize', () => {
    clearTimeout(stickerResizeTO);
    stickerResizeTO = setTimeout(() => {
      const layer = $('#sticker-layer'); if (!layer) return;
      const lr = layer.getBoundingClientRect();
      layer.querySelectorAll('.sticker').forEach((el) => {
        const tools = el.querySelector('.sticker-tools'); if (!tools) return;
        const r = el.getBoundingClientRect();
        tools.classList.toggle('below', (r.top - lr.top) < 40);
      });
    }, 150);
  });
}

// ---- 초기화 ----
async function init() {
  // 1) 데이터 먼저 로드 (설정도 여기서 복원 — localStorage는 origin이 바뀌면 초기화됨)
  let data = {};
  try {
    data = await window.api.load();
    dataLoaded = true; // 로드 성공 → 이제부터 저장 허용(마이그레이션 저장 포함). 실패(throw) 시엔 아래 catch로 가 false 유지
    events = migrate(data);
    const arr = (k) => (data && Array.isArray(data[k])) ? data[k] : [];
    todos = arr('todos');
    migrateTodoDates(); // 옛 할일에 date 채움
    if (rolloverTodos()) scheduleSave(); // 미완료 과거 할일을 오늘로 복제(미룸)
    if (pruneOldCarried()) scheduleSave(); // 한 달 넘은 복제본 정리 → 용량 최대 한달치(그동안 쌓인 중복도 여기서 정리)
    recurring = arr('recurring');
    migrateRecurringToEvents(); // 반복 목록 → 반복 일정 1회 이전
    ledger = arr('ledger');
    if (migrateLedgerTypes()) scheduleSave(); // 레거시 빚/비표준 type → 수입/지출로 복구(1회 영구)
    subscriptions = arr('subscriptions'); // 정액제(구독)
    noteCats = arr('noteCats');           // 메모 분류
    works = loadWorks(data); // 신형 works 또는 구형 deadlines+commissions 자동 병합
    notes = arr('notes');
    if (normalizeRootOrder()) scheduleSave(); // 메모 루트 폴더+메모 통합 순서(ord) 1회 부여
    // 기존 메모 속 인라인 사진 → 저장소로 1회 이전(성공분만, 비동기) → data.json 가벼워짐
    migrateNoteImages().then((ch) => { if (ch) { scheduleSave(); renderNotes(); } }).catch(() => {});
    habits = arr('habits');
    alarms = arr('alarms');
    playlist = arr('playlist');
    banner = typeof data.banner === 'string' ? data.banner : '';
    bannerCfg = (data.bannerCfg && typeof data.bannerCfg === 'object') ? { height: 180, zoom: 100, posX: 50, posY: 50, ...data.bannerCfg } : { height: 180, zoom: 100, posX: 50, posY: 50 };
    stickers = arr('stickers');
    if (sanitizeMedia()) scheduleSave(); // 깨진 이미지 주소(dataata: 등) 1회 자동 복구
  } catch (err) {
    console.error('불러오기 실패:', err);
    events = [];
  }
  try { applySubscriptions(); } catch (_) {} // 정액제: 이번 달 결제일 지났으면 로드 시 자동 반영(가계부 안 열어도)

  // 2) 설정 복원: db.prefs 우선, 없으면 구 localStorage에서 마이그레이션
  const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (_) { return d; } };
  const p = (data && data.prefs && typeof data.prefs === 'object') ? data.prefs : {};
  prefs.theme = 'light'; // 다크모드 제거 — 라이트 전용
  try { localStorage.removeItem('theme'); } catch (_) {} // 스테일 다크 값 정리
  try { prefs.colors = p.colors || JSON.parse(lsGet('colors', '{}')) || {}; } catch (_) { prefs.colors = p.colors || {}; }
  prefs.viewColors = (p.viewColors && typeof p.viewColors === 'object') ? p.viewColors : {};
  prefs.ytRepeat = (p.ytRepeat === 'all' || p.ytRepeat === 'one') ? p.ytRepeat : 'off';
  prefs.calMode = (p.calMode === 'month') ? 'month' : 'week';
  calMode = prefs.calMode; // 일정 보기(전체/이번주) 복원
  prefs.workFilter = ['all', 'week', 'month'].includes(p.workFilter) ? p.workFilter : 'month';
  workFilter = prefs.workFilter; // 작업 관리 필터(전체/주간/월) 복원
  // 수동 정렬 플래그: 구형 deadlines/commissions 플래그를 works 하나로 병합
  const pm = (p.manual && typeof p.manual === 'object') ? p.manual : {};
  prefs.manual = { ledger: !!pm.ledger, works: !!(pm.works || pm.deadlines || pm.commissions) };
  prefs.appTitle = p.appTitle || lsGet('appTitle', '하다');
  prefs.sidebarCollapsed = (typeof p.sidebarCollapsed === 'boolean') ? p.sidebarCollapsed : (lsGet('sidebarCollapsed', '0') === '1');
  prefs.ytVolume = clampInt(p.ytVolume, 0, 100, 100);
  prefs.windowOpacity = clampInt(p.windowOpacity, 15, 100, 100);
  const _bm = (p.backgroundMaterial === 'acrylic') ? 'frost' : p.backgroundMaterial; // 아크릴 제거 → 뿌연
  prefs.backgroundMaterial = ['none', 'frost', 'mica'].includes(_bm) ? _bm : 'none';
  prefs.blurIntensity = clampInt(p.blurIntensity, 0, 100, 30);
  prefs.uiScale = clampInt(p.uiScale, 80, 150, 100);
  prefs.fontScale = clampInt(p.fontScale, 85, 130, 100);
  prefs.windowTransparent = (typeof p.windowTransparent === 'boolean') ? p.windowTransparent : false;
  prefs.notifyDeadlines = (typeof p.notifyDeadlines === 'boolean') ? p.notifyDeadlines : true;
  prefs.hideStickerTools = (typeof p.hideStickerTools === 'boolean') ? p.hideStickerTools : false;
  prefs.autoLaunch = (typeof p.autoLaunch === 'boolean') ? p.autoLaunch : false;
  prefs.autoCarry = (typeof p.autoCarry === 'boolean') ? p.autoCarry : true;
  prefs.activeFont = (typeof p.activeFont === 'string') ? p.activeFont : '';
  prefs.weekStart = (p.weekStart === 0) ? 0 : 1;
  prefs.hideDoneWorks = (typeof p.hideDoneWorks === 'boolean') ? p.hideDoneWorks : false;
  prefs.customPresets = Array.isArray(p.customPresets) ? p.customPresets.filter((x) => x && x.colors).slice(0, 9) : [];
  prefs.achieveCollapsed = (typeof p.achieveCollapsed === 'boolean') ? p.achieveCollapsed : false;
  prefs.catColors = (p.catColors && typeof p.catColors === 'object') ? p.catColors : {}; // 일정 카테고리 사용자색
  prefs.ledgerColors = (p.ledgerColors && typeof p.ledgerColors === 'object') ? p.ledgerColors : {}; // 가계부 종류별 색(정액제·수입·지출·적금) — 재시작 복원
  prefs.todoColor = (typeof p.todoColor === 'string') ? p.todoColor : ''; // 달력 투두 칩 색 — 재시작 복원
  prefs.workColor = (typeof p.workColor === 'string') ? p.workColor : ''; // 달력 작업 칩 색 — 재시작 복원
  prefs.deadlineNotifyTime = /^([01]?\d|2[0-3]):[0-5]\d$/.test(p.deadlineNotifyTime) ? p.deadlineNotifyTime : '09:00';
  prefs.uiRevamp = p.uiRevamp || '';
  firedReminders = (data && data.firedReminders && typeof data.firedReminders === 'object') ? data.firedReminders : {};

  // Google Drive 리스킨 1회 적용: 저장된 커스텀 색을 새 기본 룩(:root 블루)으로 교체.
  // 이후 사용자가 다시 색을 지정하면 그 값 유지(플래그로 1회만).
  if (prefs.uiRevamp !== 'drive') {
    prefs.colors = {};
    prefs.uiRevamp = 'drive';
    try { localStorage.removeItem('colors'); } catch (_) {}
    scheduleSave();
  }

  colors = prefs.colors;
  applyColors(colors);
  applyTitle(prefs.appTitle);
  applyGlassCss(); // 불투명/투명 표면 알파를 즉시 반영 (시작 시 깜빡임 방지)
  applyFontScale(); // 저장된 글씨 크기 적용
  applyFont(); loadUserFonts(); // 사용자 지정 글꼴 적용 + @font-face 주입
  weekStart = startOfWeek(new Date()); // 복원된 주 시작요일로 이번 주 재계산
  applyShell(); // 창 배율/재질을 네이티브 창과 동기화 (materialOk 확정 후 재적용)
  document.body.classList.toggle('hide-sticker-tools', !!prefs.hideStickerTools); // 스티커 버튼 툴바 표시 여부
  if (window.api.app && window.api.app.setAutoLaunch) window.api.app.setAutoLaunch(!!prefs.autoLaunch); // OS 자동실행 상태를 설정과 동기화
  injectIcons();

  deadlineMonth = monthKey(ymd(new Date())); // 마감 기본: 이번 달
  bindUI();
  const ld = $('#l-date'); if (ld) ld.value = ymd(new Date()); // 가계부 기본 날짜

  setView('calendar'); // 초기 뷰 색(--view-accent) 적용 + hidden 상태 정합 (스티커도 setView에서 렌더됨)
  render();
  updateLedgerAlarmBadge(); // 시작 시 정액제 결제 임박 배지(어느 뷰든 보이게)

  // 저장된 음량을 메인 프로세스에 전달 (다음 재생부터 적용)
  if (window.api.youtube && window.api.youtube.setVolume) window.api.youtube.setVolume(prefs.ytVolume);

  if (nowTimer) clearInterval(nowTimer);
  nowTimer = setInterval(() => { maybeRollDay(); renderNowLine(); updateLedgerAlarmBadge(); }, 60 * 1000);
  // 일정·마감 알림 스케줄러 (30초 주기)
  if (reminderTimer) clearInterval(reminderTimer);
  reminderTimer = setInterval(checkReminders, 30 * 1000);

  // 현재 시각 근처로 스크롤
  const body = $('.cal-body');
  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  if (body) body.scrollTop = Math.max(minutesToTop(nowMins) - 120, 0);

  // 테마·아이콘·첫 렌더까지 끝남 → main에 알림(이제 창 표시). 구버전 preload면 생략 — 안전망 타임아웃이 표시함
  try { window.api.win && window.api.win.themed && window.api.win.themed(); } catch (_) {}

  // 비핵심 작업(오늘 알림·놓친 알림·업데이트 확인)은 창 표시 후로 미뤄 첫 화면을 더 빨리 띄움
  const _deferInit = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 800 }) : setTimeout(fn, 0));
  _deferInit(() => { notifyToday(); checkReminders(); checkUpdateOnStart(); });
}

// Electron 렌더러에서만 실행
if (typeof window !== 'undefined' && window.api) {
  init();
}

// 유닛테스트용 export (node 환경)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    startOfWeek, addDays, weekDates, ymd, timeToMinutes, minutesToLabel,
    fmt12, weekRangeLabel, minutesToTop, categoryColor, migrate,
    hexToRgb, luminance, idealText,
    monthGrid, recurringDueOn, formatWon, monthKey, sumLedger, sumByCategory,
    daysUntil, ddayLabel, calSideItems, computeStreak, icon, parseYouTube, textToHtml, migrateWork, loadWorks, fontFormat,
    mix, stripHtml, ytWatchUrl, nextTrackId, prevTrackId, resolveNextId, fmtDur, wrapIndex, reorderByIds, VIEW_COLORS, VIEW_META, viewAccent,
    clampInt, eventRemindKey, eventRemindAt, deadlineRemindAt, dueReminders,
    DAY_START, DAY_END, HOUR_HEIGHT,
  };
}
