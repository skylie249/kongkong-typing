// 콩콩펫 한글 타자: 하늘에서 내려오는 말랑이의 글자 팻말을 쳐서 구하는 3D 한글 타자 게임
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight,
  Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, PlaneGeometry, CircleGeometry,
  MeshLambertMaterial, MeshBasicMaterial, SRGBColorSpace, CanvasTexture, Sprite, SpriteMaterial, Vector3, MathUtils
} from 'three';
import { PETS, PET_IDS, makePet, box, mat } from './pets.js';
import { compose, keysOf, syl, LAYOUT, CODE, KEY_OF_JAMO } from './hangul.js';

const GAME_VER = '1.0';
const $ = id => document.getElementById(id);
const rand = a => a[Math.floor(Math.random() * a.length)];

// ---------- 저장 ----------
// 저장 규칙: 새 버전이 나와도 진행은 그대로. 저장 형식을 바꾸면 SAVE_V를 올리고 MIGRATE에 바뀐 부분만 고쳐요.
const SAVE_V = 1;
const MIGRATE = {}; // 예: 2: s => { s.best = {}; return '최고 점수'; }
let resetMsg = '';
const S = (function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem('kongType.save')); } catch (e) { s = null; }
  if (!s || typeof s !== 'object') s = { v: SAVE_V };
  const lost = [];
  for (let v = (s.v | 0) + 1; v <= SAVE_V; v++) if (MIGRATE[v]) { const m = MIGRATE[v](s); if (m) lost.push(m); }
  s.v = SAVE_V;
  if (!PETS[s.friend]) s.friend = 'crested';
  if (s.mode !== 'word' && s.mode !== 'rand') s.mode = 'word';
  if (!(s.wc >= 1 && s.wc <= 4)) s.wc = 2;
  if (!s.best || typeof s.best !== 'object') s.best = {};
  s.plays = Math.max(0, s.plays | 0); s.words = Math.max(0, s.words | 0);
  if (lost.length) resetMsg = `새 버전이라 ${lost.join(', ')}만 처음부터 다시 시작해요.`;
  return s;
})();
function save() { try { localStorage.setItem('kongType.save', JSON.stringify(S)); } catch (e) {} }
save();
const OPT = Object.assign({ sound: true, kb: true, vol: 0.4 }, (() => { try { return JSON.parse(localStorage.getItem('kongType.opt')) || {}; } catch (e) { return {}; } })());
const saveOpt = () => { try { localStorage.setItem('kongType.opt', JSON.stringify(OPT)); } catch (e) {} };
const bestKey = () => S.mode + S.wc;

// ---------- 글자 만들기 ----------
const consBasic = ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const vowBasic = ['ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ','ㅐ','ㅔ'];
const finalsBasic = ['ㄱ','ㄴ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ'];
const genSyl = withFinal => syl(rand(consBasic), rand(vowBasic), withFinal && Math.random() < 0.6 ? rand(finalsBasic) : '');
function genRand(n, withFinal) { let s = ''; for (let i = 0; i < n; i++) s += genSyl(withFinal); return s; }
// 진짜 낱말 (받침이 있는지는 저절로 나눠요)
const WORDS = {
  1: '해 소 새 배 코 비 차 오 이 귀 무 개 파 게 아 우 자 나 너 두 바 다 가 꽃 별 달 물 눈 집 책 공 귤 밤 말 곰 뱀 문 손 발 빵 떡 산 강 옷 입 꿈 밥 양 닭 돌 풀 숲 실 김 콩 감 잠 춤 컵 빗 솜 붓',
  2: '사과 포도 우유 과자 나무 구름 바다 토끼 여우 사자 오리 나비 모자 기차 노래 게코 쿠키 아기 하마 고래 피자 두부 치마 바지 소리 가게 거미 매미 제비 머리 다리 주스 시소 그네 미소 하루 오이 ' +
     '딸기 수박 사탕 친구 학교 하늘 거북 우산 양말 연필 가방 그림 별빛 젤리 강물 꽃잎 사랑 마음 여름 겨울 가을 봄비 동생 언니 오빠 엄마 아빠 생일 선물 풍선 인형 공원 놀이 당근 호박 감자 수영 노을 바람 햇살 달빛 산책 낮잠 리본 단추',
  3: '바나나 아기새 코끼리 너구리 오소리 도토리 미나리 개나리 무지개 고구마 기러기 오두막 피아노 라디오 카메라 토마토 ' +
     '고양이 강아지 햄스터 도마뱀 눈사람 자전거 크레용 놀이터 선생님 도서관 초콜릿 부엉이 다람쥐 개구리 할머니 도깨비 별똥별 줄넘기 떡볶이 수영장 눈싸움 손수건 딸기잼 꽃다발 풍선껌 반딧불 소나기 호랑이 옥수수 동물원 운동회 비행기 해파리 무당벌레',
  4: '해바라기 파도소리 코코아차 아기고래 오카리나 하모니카 허수아비 우리나라 코스모스 기러기떼 ' +
     '반짝반짝 말랑말랑 놀이공원 생일파티 미끄럼틀 우주여행 동물병원 고슴도치 무당벌레 할아버지 딸기우유 초코우유 꼬리잡기 레오파드 콩콩펫런 눈썰매장 보물찾기 소풍가방 젤리공장 몽글몽글 폭신폭신 알록달록 데굴데굴 깡충깡충 도토리묵 기차여행',
};
const hasFinal = w => [...w].some(ch => (ch.charCodeAt(0) - 0xAC00) % 28 !== 0);
// 글자 수가 딱 맞고 조합이 되돌아오는 것만 씀. WL[n] = [받침 없는 낱말, 받침 있는 낱말]
const WL = {};
for (const n of [1, 2, 3, 4]) {
  const all = [...new Set(WORDS[n].split(/\s+/))].filter(w => [...w].length === n && /^[가-힣]+$/.test(w) && compose(keysOf(w)) === w);
  WL[n] = [all.filter(w => !hasFinal(w)), all.filter(hasFinal)];
}
function genWord(n, withFinal) {
  const [a, b] = WL[n];
  if (!withFinal) return rand(a.length ? a : b);
  return Math.random() < 0.75 ? rand(b) : rand(a);
}
// 단계: 원래 게임과 같은 속도 비율 (떨어지는 시간 = 360 / speed 초)
const STAGES = [
  { label: '1단계 · 받침 없음', speed: 20, spawn: 1.9, fin: false },
  { label: '2단계 · 받침 포함', speed: 26, spawn: 1.6, fin: true },
  { label: '3단계 · 빠른 속도', speed: 36, spawn: 1.2, fin: true },
  { label: '4단계 · 최고 속도', speed: 48, spawn: 0.95, fin: true },
];
// 글자가 길수록 치는 데 오래 걸리니 조금 천천히
const lenSlow = n => [1, 1, 0.82, 0.7, 0.6][n];
const lenGap = n => [1, 1, 1.25, 1.5, 1.8][n];

// ---------- 소리 ----------
let actx = null;
function ac() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(type, f0, f1, dur, vol, delay) {
  if (!OPT.sound) return; const a = ac(); if (!a) return;
  const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const sTap = () => tone('square', 700 + Math.random() * 200, 0, 0.05, 0.04);
const sBad = () => tone('square', 260, 200, 0.08, 0.05);
const sPop = (c) => { const b = 880 * Math.pow(1.06, Math.min(c, 12)); tone('sine', b, 0, 0.14, 0.08); tone('sine', b * 1.335, 0, 0.16, 0.08, 0.06); };
const sMiss = () => tone('sawtooth', 220, 110, 0.25, 0.08);
const sUp = () => [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, 0, 0.18, 0.08, i * 0.09));
const sHeart = () => [784, 988, 1318].forEach((f, i) => tone('sine', f, 0, 0.2, 0.08, i * 0.07));
const sOver = () => [523, 440, 349, 262].forEach((f, i) => tone('triangle', f, 0, 0.25, 0.08, i * 0.15));

// ---------- 3D ----------
const cv = $('cv');
const renderer = new WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = SRGBColorSpace;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new Scene();
scene.background = new Color(0xa8dcff);
scene.fog = new Fog(0xcfeaff, 30, 90);
const camera = new PerspectiveCamera(50, 1, 0.1, 200);
scene.add(new HemisphereLight(0xffffff, 0xb8d89a, 2.3));
const sun = new DirectionalLight(0xffffff, 1.3); sun.position.set(8, 20, 12); scene.add(sun);

// 들판
const ground = new Mesh(new PlaneGeometry(200, 200), new MeshLambertMaterial({ color: 0x9fd77f }));
ground.rotation.x = -Math.PI / 2; scene.add(ground);
const path = new Mesh(new CircleGeometry(4.2, 28), new MeshLambertMaterial({ color: 0xf3dfae }));
path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 3.6); path.scale.y = 0.6; scene.add(path);
function tree(x, z, s) {
  const g = new Group();
  box(0.4, 1.4, 0.4, 0x9c6a3e, 0, 0.7, 0, g);
  const c = [0x6fc46a, 0x86d36f, 0x5db35d][Math.floor(Math.random() * 3)];
  box(1.8, 1.3, 1.8, c, 0, 1.9, 0, g); box(1.2, 0.9, 1.2, c, 0, 2.9, 0, g);
  g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = Math.random() * 3; scene.add(g);
}
function flower(x, z) {
  const g = new Group(), c = rand([0xff8fb1, 0xffd84d, 0xffffff, 0xb48cff, 0xff9f6b]);
  box(0.06, 0.4, 0.06, 0x4f9d4a, 0, 0.2, 0, g);
  box(0.26, 0.1, 0.26, c, 0, 0.42, 0, g); box(0.1, 0.12, 0.1, 0xffe27a, 0, 0.45, 0, g);
  g.position.set(x, 0, z); scene.add(g);
}
for (const [x, z, s] of [[-11, -6, 1.3], [-8, -12, 1.6], [10, -8, 1.4], [13, -2, 1.1], [-14, 1, 1.0], [6, -16, 1.8], [-3, -20, 2], [16, -14, 1.7], [-17, -10, 1.5]]) tree(x, z, s);
for (let i = 0; i < 46; i++) { const x = (Math.random() - 0.5) * 30, z = -Math.random() * 14 + 6; if (Math.abs(x) < 3 && z > 2.5) continue; flower(x, z); }
// 집 (친구가 지키는 곳)
(function house() {
  const g = new Group();
  box(2.6, 1.8, 2.2, 0xfff3d6, 0, 0.9, 0, g);
  const roof = new Mesh(new ConeGeometry(2.2, 1.3, 4), mat(0xff7fa8)); roof.position.y = 2.45; roof.rotation.y = Math.PI / 4; g.add(roof);
  box(0.7, 1.1, 0.05, 0xc98a55, 0, 0.55, 1.11, g); box(0.5, 0.5, 0.05, 0x9fd8f7, 0.85, 1.15, 1.11, g); box(0.5, 0.5, 0.05, 0x9fd8f7, -0.85, 1.15, 1.11, g);
  g.position.set(-8.5, 0, -2.5); g.rotation.y = 0.6; scene.add(g);
})();
// 구름
const clouds = [], cloudMat = new MeshBasicMaterial({ color: 0xffffff });
for (let i = 0; i < 7; i++) {
  const g = new Group(), w = 2 + Math.random() * 2;
  for (const [cw, ch, cx, cy] of [[w, 0.8, 0, 0], [w * 0.6, 0.7, w * 0.1, 0.6]]) { const m = new Mesh(new BoxGeometry(cw, ch, 1.1), cloudMat); m.position.set(cx, cy, 0); g.add(m); }
  g.position.set((Math.random() - 0.5) * 40, 9 + Math.random() * 6, -14 - Math.random() * 10);
  g.userData.v = 0.3 + Math.random() * 0.4; scene.add(g); clouds.push(g);
}

// 내 친구
let pet = null;
function setPet(id) {
  if (pet) scene.remove(pet);
  pet = makePet(id); pet.position.set(0, 0, 4.6); pet.scale.setScalar(1.15); scene.add(pet);
}
setPet(S.friend);
const petAnim = { jump: 0, throwT: 0, sad: 0, tap: 0, dance: 0 };

// 말랑이 (글자 팻말을 든 동그란 친구)
const BLOB_COL = [0xff9fc0, 0x9fd4ff, 0xb7e88a, 0xffd36b, 0xc9a6ff, 0xffb48a, 0x8fe3d4];
const sphere = new SphereGeometry(0.5, 18, 14);
const eyeGeo = new SphereGeometry(0.07, 8, 6);
const cheekGeo = new CircleGeometry(0.08, 10);
const eyeMat = new MeshBasicMaterial({ color: 0x2b1a10 }), cheekMat = new MeshBasicMaterial({ color: 0xff8fa0 });
const stickGeo = new CylinderGeometry(0.04, 0.04, 0.6, 6);
const blobMats = {};
const blobMat = c => blobMats[c] || (blobMats[c] = new MeshLambertMaterial({ color: c }));
function label(text, gold) {
  const n = [...text].length, w = 128 + n * 104, h = 150;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  const sp = new Sprite(new SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.renderOrder = 10;
  const k = 0.0062; sp.scale.set(w * k, h * k, 1);
  sp.userData = { c, t, text, gold, w, h, n: -1 };
  drawLabel(sp, 0, false);
  return sp;
}
// done: 이미 친 자모 수(앞 글자를 색칠), on: 지금 겨냥하는 말랑이
function drawLabel(sp, done, on) {
  const u = sp.userData; if (u.n === done && u.on === on) return; u.n = done; u.on = on;
  const g = u.c.getContext('2d'), w = u.w, h = u.h;
  g.clearRect(0, 0, w, h);
  const r = 44;
  g.fillStyle = 'rgba(0,0,0,.18)'; rr(g, 8, 14, w - 16, h - 20, r); g.fill();
  g.fillStyle = u.gold ? '#fff4b8' : '#ffffff'; rr(g, 8, 6, w - 16, h - 22, r); g.fill();
  g.lineWidth = 10; g.strokeStyle = on ? '#ff5c93' : (u.gold ? '#ffc21a' : '#ffc2d6'); rr(g, 8, 6, w - 16, h - 22, r); g.stroke();
  g.font = '92px "Jua","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
  g.textBaseline = 'middle';
  const chars = [...u.text], full = g.measureText(u.text).width;
  let x = (w - full) / 2;
  // 친 만큼 앞 글자를 분홍으로
  const ks = u.ks || (u.ks = chars.map(ch => keysOf(ch).length));
  let left = done;
  for (let i = 0; i < chars.length; i++) {
    const k = ks[i], cw = g.measureText(chars[i]).width;
    g.fillStyle = left >= k ? '#ff4f8b' : (left > 0 ? '#e08aaa' : '#3b2414');
    g.fillText(chars[i], x, h / 2 - 4);
    left -= k; x += cw;
  }
  u.t.needsUpdate = true;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function makeBlob(text, gold) {
  const g = new Group();
  const body = new Mesh(sphere, blobMat(gold ? 0xffd84d : rand(BLOB_COL)));
  body.scale.set(1, 0.85, 0.9); g.add(body);
  for (const sx of [-1, 1]) {
    const e = new Mesh(eyeGeo, eyeMat); e.position.set(sx * 0.17, 0.05, 0.42); g.add(e);
    const ch = new Mesh(cheekGeo, cheekMat); ch.position.set(sx * 0.29, -0.08, 0.41); g.add(ch);
  }
  const st = new Mesh(stickGeo, mat(0xc98a55)); st.position.set(0, 0.62, 0.1); g.add(st);
  const sp = label(text, gold); sp.position.set(0, 1.15 + sp.scale.y * 0.3, 0.15); g.add(sp);
  if (gold) { const s = new Mesh(new ConeGeometry(0.16, 0.3, 5), mat(0xffc21a)); s.position.set(0, 0.5, 0); g.add(s); }
  g.userData = { body, sp };
  return g;
}

// 별 던지기와 반짝이 조각
const starGeo = new ConeGeometry(0.22, 0.22, 5);
const shots = [], bits = [];
const bitGeo = new BoxGeometry(0.14, 0.14, 0.14);
function burst(p, col, n) {
  for (let i = 0; i < n; i++) {
    const m = new Mesh(bitGeo, blobMat(i % 3 ? col : 0xffffff));
    m.position.copy(p);
    m.userData = { v: new Vector3((Math.random() - 0.5) * 6, Math.random() * 5 + 1, (Math.random() - 0.5) * 3), t: 0.8 + Math.random() * 0.4 };
    scene.add(m); bits.push(m);
  }
}

// 카메라: 땅~하늘이 화면 위쪽 영역에 다 보이게
let halfW = 5, spawnY = 10.6;
const GROUND_Y = 0.45;
function layout() {
  const kbOn = state === 'play' || state === 'pause';
  document.documentElement.style.setProperty('--kbh', kbOn ? $('kb').offsetHeight + 'px' : '0px');
  const w = innerWidth, h = Math.max(100, innerHeight - (kbOn ? $('kb').offsetHeight : 0));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
  // 좁은 화면이면 뒤로 물러나 양옆이 보이게
  const dist = Math.max(14, 5.2 / (tan * camera.aspect));
  camera.position.set(0, 5, dist);
  camera.lookAt(0, 4.2, 0);
  camera.updateProjectionMatrix();
  halfW = Math.min(7.5, tan * camera.aspect * dist - 1.3);
  const pitch = Math.atan2(4.2 - 5, dist), fovR = MathUtils.degToRad(camera.fov / 2);
  spawnY = 5 + dist * Math.tan(pitch + fovR) - 2.4;
}

// ---------- 화면 자판 ----------
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (!isTouch) document.body.classList.add('pc');
const keyEls = {};
let shift = false;
(function buildKeys() {
  const K = $('keys');
  LAYOUT.forEach((row, ri) => {
    const r = document.createElement('div'); r.className = 'row';
    if (ri === 2) r.appendChild(mkKey('⇧', 'shift k wide', () => { shift = !shift; refreshKeys(); }));
    for (const [code, a, b, en] of row) {
      const el = mkKey('', 'k' + ('ㅛㅕㅑㅐㅔㅗㅓㅏㅣㅠㅜㅡ'.includes(a) ? ' v' : ''), () => { press(shift ? b : a); if (shift) { shift = false; refreshKeys(); } });
      el.dataset.a = a; el.dataset.b = b; el.innerHTML = `${a}<small>${en}</small>`;
      keyEls[code] = el; r.appendChild(el);
    }
    if (ri === 2) r.appendChild(mkKey('⌫', 'k wide', back));
    K.appendChild(r);
  });
  const r = document.createElement('div'); r.className = 'row';
  r.appendChild(mkKey('스페이스 · 확인', 'k space', submit));
  K.appendChild(r);
  keyEls.ShiftLeft = K.querySelector('.shift');
})();
function mkKey(txt, cls, fn) {
  const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.tabIndex = -1;
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (state === 'play') fn(); });
  return b;
}
function refreshKeys() {
  for (const code in keyEls) { const el = keyEls[code]; if (!el.dataset.a) continue; const j = shift ? el.dataset.b : el.dataset.a; el.firstChild.nodeValue = j; }
  keyEls.ShiftLeft.classList.toggle('lock', shift);
}
function flashKey(code) { const el = keyEls[code]; if (!el) return; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 90); }
function applyKbVisible() {
  const show = isTouch || OPT.kb;
  $('keys').style.display = show ? 'flex' : 'none';
  const kb = $('kb');
  kb.style.height = show ? (isTouch ? 'min(44vh,330px)' : 'min(36vh,270px)') : 'auto';
  layout();
}

// ---------- 게임 상태 ----------
let state = 'home';
let G = null; // 한 판
let typed = []; // 누른 자모
function newGame() {
  if (G) for (const f of G.fall) scene.remove(f.g);
  G = { stage: 0, score: 0, lives: 3, fall: [], spawnT: 0.6, time: 0, combo: 0, maxCombo: 0, okKeys: 0, allKeys: 0, badKeys: 0, saved: 0, missed: 0, lastX: [] };
  typed = []; S.plays++; save();
  updHud(); renderTyped();
}
function spawn() {
  const st = STAGES[G.stage], n = S.wc;
  const gold = G.score >= 30 && Math.random() < 0.06 && G.lives < 5;
  let text = '';
  for (let tries = 0; tries < 12; tries++) {
    text = S.mode === 'word' ? genWord(n, st.fin) : genRand(n, st.fin);
    if (!G.fall.some(f => f.text === text)) break;
  }
  // 겹치지 않는 자리
  const wHalf = 0.4 + n * 0.33;
  const lim = Math.max(0.5, halfW - wHalf);
  let x = 0;
  for (let tries = 0; tries < 10; tries++) {
    x = (Math.random() * 2 - 1) * lim;
    if (!G.fall.some(f => f.g.position.y > spawnY - 3 && Math.abs(f.g.position.x - x) < wHalf * 2 + 0.3)) break;
  }
  const g = makeBlob(text, gold);
  const z = (Math.random() - 0.5) * 1.2;
  g.position.set(x, spawnY, z);
  scene.add(g);
  const T = 360 / st.speed / lenSlow(n);
  G.fall.push({ g, text, keys: keysOf(text), gold, v: (spawnY - GROUND_Y) / T, ph: Math.random() * 6, dying: 0 });
  renderTyped();
}
function stageUp() {
  if (G.stage < STAGES.length - 1 && G.score >= (G.stage + 1) * 100) {
    G.stage++; sUp(); say(STAGES[G.stage].label + ' 시작!'); G.spawnT = Math.min(G.spawnT, 1);
    petAnim.dance = 1.2;
  }
}
let msgT = 0;
function say(t, sec) { const m = $('msg'); m.textContent = t; m.classList.add('on'); msgT = sec || 1.6; }
function updHud() {
  if (!G) return;
  $('stage').textContent = STAGES[G.stage].label;
  $('score').textContent = G.score;
  $('hearts').textContent = '❤️'.repeat(Math.max(0, G.lives)) + '🤍'.repeat(Math.max(0, 3 - G.lives));
  $('combo').textContent = G.combo >= 3 ? `연속 ${G.combo}번!` : '';
}

// ---------- 입력 ----------
const prefixOf = (f, ks) => ks.length <= f.keys.length && ks.every((k, i) => f.keys[i] === k);
function live() { return G ? G.fall.filter(f => !f.dying) : []; }
// 지금 겨냥: 친 자모가 앞부분과 같은 말랑이 중 가장 낮은 것. 아무것도 안 쳤으면 가장 낮은 것
function target() {
  const L = live().filter(f => prefixOf(f, typed));
  if (!L.length) return null;
  return L.reduce((a, b) => a.g.position.y < b.g.position.y ? a : b);
}
function press(j) {
  if (state !== 'play') return;
  ac(); sTap();
  typed.push(j); G.allKeys++;
  if (!live().some(f => prefixOf(f, typed))) { G.badKeys++; sBad(); }
  petAnim.tap = 0.15;
  // 다 쳤고 헷갈릴 다른 말랑이가 없으면 바로 맞힘
  const done = live().filter(f => f.keys.length === typed.length && prefixOf(f, typed));
  if (done.length) {
    const longer = live().some(f => f.keys.length > typed.length && prefixOf(f, typed));
    if (!longer) { hit(done.reduce((a, b) => a.g.position.y < b.g.position.y ? a : b)); return; }
  }
  renderTyped();
}
function back() {
  if (state !== 'play' || !typed.length) return;
  typed.pop(); sTap(); renderTyped();
}
function submit() {
  if (state !== 'play') return;
  if (!typed.length) return;
  const word = compose(typed);
  const m = live().filter(f => f.text === word);
  if (m.length) { hit(m.reduce((a, b) => a.g.position.y < b.g.position.y ? a : b)); return; }
  // 틀렸어요: 지우고 다시
  sBad(); G.combo = 0; updHud();
  const el = $('typed'); el.classList.add('bad'); setTimeout(() => el.classList.remove('bad'), 300);
  typed = []; renderTyped();
}
function hit(f) {
  f.dying = 1; G.okKeys += f.keys.length; G.saved++; S.words++;
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
  G.score += 10 + (G.combo >= 5 ? 5 : 0);
  if (f.gold && G.lives < 5) { G.lives++; sHeart(); say('하트 +1 💛', 1.2); }
  sPop(G.combo);
  typed = [];
  // 친구가 별을 던져요
  const s = new Mesh(starGeo, mat(f.gold ? 0xff8fb1 : 0xffd84d));
  s.position.set(pet.position.x + 0.5, 1.9, pet.position.z);
  s.userData = { from: s.position.clone(), f, t: 0 };
  scene.add(s); shots.push(s);
  petAnim.throwT = 0.35; petAnim.jump = Math.max(petAnim.jump, 0.01);
  updHud(); stageUp(); renderTyped();
  const el = $('typed'); el.classList.add('good'); setTimeout(() => el.classList.remove('good'), 200);
}
function renderTyped() {
  $('typed').textContent = compose(typed);
  const tg = target();
  for (const f of live()) drawLabel(f.g.userData.sp, f === tg && typed.length ? typed.length : 0, f === tg);
  // 다음에 누를 자리
  for (const code in keyEls) keyEls[code].classList.remove('next');
  let hint = '';
  if (tg && typed.length < tg.keys.length) {
    const j = tg.keys[typed.length], kk = KEY_OF_JAMO[j];
    if (kk) {
      keyEls[kk[0]].classList.add('next');
      if (kk[1] !== shift) keyEls.ShiftLeft.classList.add('next');
      hint = `다음 <b>${j}</b>`;
    }
  } else if (typed.length && !tg) hint = '⌫ 지우기';
  else if (tg && typed.length === tg.keys.length) hint = '<b>스페이스</b>';
  $('hint').innerHTML = hint;
  $('typed').classList.toggle('bad', typed.length > 0 && !tg);
}
addEventListener('keydown', e => {
  if (state === 'home' || state === 'over') { if (e.code === 'Enter' && !e.repeat && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); if (state === 'over') $('againBtn').click(); else $('startBtn').click(); } return; }
  if (e.code === 'Escape') { e.preventDefault(); if (state === 'play') pause(); else if (state === 'pause') resume(); return; }
  if (state !== 'play') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (CODE[e.code]) { e.preventDefault(); const [a, b] = CODE[e.code]; press(e.shiftKey ? b : a); flashKey(e.code); if (shift) { shift = false; refreshKeys(); } return; }
  if (e.code === 'Backspace') { e.preventDefault(); back(); return; }
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) submit(); }
});

// ---------- 화면 이동 ----------
function show(id) { for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id); }
function start() {
  ac(); newGame(); state = 'play'; document.body.classList.add('playing'); show(null);
  applyKbVisible(); say('1단계 시작!', 1.2);
}
function pause() { if (state !== 'play') return; state = 'pause'; show('pause'); }
function resume() { if (state !== 'pause') return; state = 'play'; show(null); last = performance.now(); }
function goHome() {
  if (G) { for (const f of G.fall) scene.remove(f.g); G.fall = []; }
  state = 'home'; document.body.classList.remove('playing'); show('home'); refreshHome(); layout();
}
function gameOver() {
  state = 'over'; sOver(); petAnim.sad = 1.5;
  const k = bestKey(), old = S.best[k] | 0, isNew = G.score > old;
  if (isNew) S.best[k] = G.score; save();
  $('overTitle').textContent = isNew && G.score > 0 ? '새 최고 점수! 🎉' : '게임 끝!';
  $('oScore').textContent = G.score; $('oBest').textContent = S.best[k] | 0;
  const min = Math.max(G.time, 1) / 60;
  $('oKpm').textContent = Math.round(G.okKeys / min);
  $('oAcc').textContent = G.allKeys ? Math.round(Math.max(0, G.allKeys - G.badKeys) / G.allKeys * 100) + '%' : '0%';
  $('oMore').textContent = `구한 말랑이 ${G.saved}마리 · 최고 연속 ${G.maxCombo}번 · ${STAGES[G.stage].label.split(' · ')[0]}까지`;
  setTimeout(() => { if (state === 'over') show('over'); }, 900);
}
function seg(id, val, fn) {
  const el = $(id);
  const paint = v => { for (const b of el.children) b.classList.toggle('sel', b.dataset.v === String(v)); };
  paint(val);
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fn(b.dataset.v); paint(b.dataset.v); });
}
function refreshHome() {
  const b = S.best[bestKey()] | 0;
  $('bestLine').textContent = `${S.mode === 'word' ? '진짜 낱말' : '아무 글자'} · ${['', '한', '두', '세', '네'][S.wc]} 글자 최고 점수 ${b}점` + (S.words ? ` · 지금까지 구한 말랑이 ${S.words}마리` : '');
}
(function buildPets() {
  const P = $('pets');
  for (const id of PET_IDS) {
    const p = PETS[id], b = document.createElement('button'); b.type = 'button';
    b.innerHTML = `<i style="background:#${p.b.toString(16).padStart(6, '0')}"></i>${p.n}`;
    b.classList.toggle('sel', id === S.friend);
    b.addEventListener('click', () => { S.friend = id; save(); setPet(id); for (const c of P.children) c.classList.toggle('sel', c === b); petAnim.jump = 0.01; });
    P.appendChild(b);
  }
})();
seg('modeSeg', S.mode, v => { S.mode = v; save(); refreshHome(); });
seg('wcSeg', S.wc, v => { S.wc = +v; save(); refreshHome(); });
seg('sndSeg', OPT.sound ? 1 : 0, v => { OPT.sound = v === '1'; saveOpt(); });
seg('kbSeg', OPT.kb ? 1 : 0, v => { OPT.kb = v === '1'; saveOpt(); applyKbVisible(); });
if (isTouch) $('kbSeg').parentElement && ($('kbSeg').previousElementSibling.style.display = 'none', $('kbSeg').style.display = 'none');
$('startBtn').onclick = start;
$('againBtn').onclick = start;
$('homeBtn').onclick = goHome;
$('quitBtn').onclick = goHome;
$('restartBtn').onclick = start;
$('resumeBtn').onclick = resume;
$('pauseBtn').onclick = pause;
$('setBtn').onclick = () => show('set');
$('setClose').onclick = () => show('home');
$('helpBtn').onclick = () => show('help');
$('helpClose').onclick = () => show('home');
$('ver').textContent = '버전 ' + GAME_VER;
if (resetMsg) { $('resetMsg').textContent = resetMsg; $('resetMsg').style.display = 'block'; }
refreshHome();

// 배경음악: 내 기기의 음악 파일 (원래 게임과 같은 방식)
const bgm = $('bgm'), np = $('np'), playBtn = $('playBtn'), vol = $('vol');
vol.value = OPT.vol; bgm.volume = OPT.vol;
vol.addEventListener('input', () => { bgm.volume = +vol.value; OPT.vol = +vol.value; saveOpt(); });
$('musicFile').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  bgm.src = URL.createObjectURL(file); bgm.load();
  np.textContent = '지금 곡: ' + file.name; np.style.color = '';
  bgm.play().then(() => { playBtn.textContent = '멈춤'; }).catch(err => { playBtn.textContent = '재생'; np.textContent = '재생 실패: ' + file.name + ' (재생 단추를 눌러 주세요, ' + err.name + ')'; np.style.color = '#e05a5a'; });
});
playBtn.addEventListener('click', () => {
  if (!bgm.src) { np.textContent = '먼저 음악 파일을 골라 주세요.'; np.style.color = '#e05a5a'; return; }
  if (bgm.paused) bgm.play().then(() => { playBtn.textContent = '멈춤'; }).catch(err => { np.textContent = '재생 실패: ' + err.name; np.style.color = '#e05a5a'; });
  else { bgm.pause(); playBtn.textContent = '재생'; }
});
bgm.addEventListener('error', () => {
  const codes = { 1: '재생이 중단됨', 2: '네트워크 오류', 3: '읽을 수 없는 파일 (지원하지 않는 형식일 수 있어요)', 4: '지원하지 않는 형식' };
  np.textContent = '음악 오류: ' + ((bgm.error && codes[bgm.error.code]) || '알 수 없는 오류'); np.style.color = '#e05a5a';
});

// 화면이 가려지면(눈 쉬기 포함) 멈춤
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('resize', layout);
if (window.visualViewport) visualViewport.addEventListener('resize', layout);

// ---------- 매 프레임 ----------
let last = performance.now(), clock = 0;
const tmp = new Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('on'); }
  for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 24) c.position.x = -24; }
  if (state === 'play') step(dt);
  // 말랑이 움직임 (멈춤 중에도 살랑살랑)
  if (G) for (let i = G.fall.length - 1; i >= 0; i--) {
    const f = G.fall[i], b = f.g.userData.body;
    if (f.dying > 0 && f.popT != null) {
      f.popT += dt; const k = f.popT / 0.35;
      f.g.scale.setScalar(Math.max(0.01, 1 + k * 0.4 - k * k * 1.4)); f.g.position.y += dt * 3;
      if (k >= 1) { scene.remove(f.g); disposeBlob(f); G.fall.splice(i, 1); }
    } else if (f.dying < 0) {
      f.splat += dt; const k = f.splat / 0.6;
      b.scale.set(1 + k * 0.6, Math.max(0.15, 0.85 - k), 0.9 + k * 0.5);
      f.g.userData.sp.material.opacity = 1 - k;
      if (k >= 1) { scene.remove(f.g); disposeBlob(f); G.fall.splice(i, 1); }
    } else {
      f.g.rotation.z = Math.sin(clock * 2 + f.ph) * 0.12;
      b.scale.y = 0.85 + Math.sin(clock * 5 + f.ph) * 0.04;
    }
  }
  // 별
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], u = s.userData; u.t += dt / 0.25;
    const to = u.f.g.position; tmp.copy(u.from).lerp(to, Math.min(1, u.t)); tmp.y += Math.sin(Math.min(1, u.t) * Math.PI) * 1.2;
    s.position.copy(tmp); s.rotation.z += dt * 18; s.rotation.x += dt * 9;
    if (u.t >= 1) { scene.remove(s); shots.splice(i, 1); u.f.popT = 0; burst(u.f.g.position, u.f.g.userData.body.material.color.getHex(), u.f.gold ? 22 : 12); }
  }
  for (let i = bits.length - 1; i >= 0; i--) {
    const m = bits[i], u = m.userData; u.t -= dt;
    u.v.y -= 12 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += dt * 8; m.rotation.y += dt * 6;
    if (m.position.y < 0.07) { m.position.y = 0.07; u.v.multiplyScalar(0.5); u.v.y = Math.abs(u.v.y) * 0.4; }
    m.scale.setScalar(Math.max(0.01, Math.min(1, u.t * 2)));
    if (u.t <= 0) { scene.remove(m); bits.splice(i, 1); }
  }
  animPet(dt);
  renderer.render(scene, camera);
}
function disposeBlob(f) { const sp = f.g.userData.sp; sp.material.map.dispose(); sp.material.dispose(); }
function step(dt) {
  G.time += dt;
  const st = STAGES[G.stage];
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    // 화면에 너무 많으면 잠깐 기다려요
    if (live().length < 3 + G.stage * 2) spawn();
    G.spawnT = st.spawn * lenGap(S.wc);
  }
  let changed = false;
  for (const f of G.fall) {
    if (f.dying) continue;
    f.g.position.y -= f.v * dt;
    if (f.g.position.y <= GROUND_Y) {
      f.g.position.y = GROUND_Y; f.dying = -1; f.splat = 0; changed = true;
      G.lives--; G.missed++; G.combo = 0; sMiss(); petAnim.sad = 0.8;
      burst(f.g.position, 0xffffff, 6);
      if (typed.length && prefixOf(f, typed) && !live().some(o => prefixOf(o, typed))) typed = [];
      updHud();
      if (G.lives <= 0) { gameOver(); break; }
    }
  }
  if (changed) renderTyped();
}
function animPet(dt) {
  if (!pet) return;
  const u = pet.userData, a = petAnim;
  const tg = state === 'play' && G ? target() : null;
  // 겨냥하는 말랑이 쪽을 봐요
  const ry = tg ? MathUtils.clamp(Math.atan2(tg.g.position.x - pet.position.x, 6) * 0.6, -0.6, 0.6) : Math.sin(clock * 0.7) * 0.15;
  pet.rotation.y += (ry - pet.rotation.y) * Math.min(1, dt * 6);
  u.head.rotation.x += ((tg ? -0.35 : -0.1) - u.head.rotation.x) * Math.min(1, dt * 5);
  let y = 0;
  if (a.jump > 0) { a.jump += dt; const k = a.jump / 0.45; y = Math.sin(Math.min(1, k) * Math.PI) * 0.6; if (k >= 1) a.jump = 0; }
  if (a.dance > 0) { a.dance -= dt; y += Math.abs(Math.sin(a.dance * 10)) * 0.35; u.armL.rotation.z = -2.5; u.armR.rotation.z = 2.5; }
  pet.position.y = y;
  if (a.throwT > 0) { a.throwT -= dt; u.armR.rotation.x = -2.6 * (a.throwT / 0.35); }
  else u.armR.rotation.x *= 0.8;
  if (a.dance <= 0) { u.armL.rotation.z *= 0.85; u.armR.rotation.z *= 0.85; }
  if (a.tap > 0) { a.tap -= dt; u.armL.rotation.x = -0.5 * Math.sin(a.tap * 40); }
  else u.armL.rotation.x *= 0.8;
  if (a.sad > 0) { a.sad -= dt; u.head.rotation.y = Math.sin(a.sad * 18) * 0.35; } else u.head.rotation.y *= 0.85;
  const idle = state !== 'play' ? Math.sin(clock * 3) * 0.04 : 0;
  u.body.position.y = idle;
}

// 서비스 워커: 새 버전이 오면 처음 화면에서 바로 새로고침
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded && state === 'home' && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
}

// 검사용
window.__kt = { S, get G() { return G; }, start, press, submit, keysOf, compose, WL, get state() { return state; } };
applyKbVisible();
layout();
requestAnimationFrame(frame);
