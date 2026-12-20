// 콩콩펫 친구 (사람 몸 + 콩콩펫 얼굴). 콩콩펫 구름탑에서 가져온 블록 인형
import { Group, Mesh, BufferAttribute, BoxGeometry, MeshLambertMaterial, Color } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// ---------- 친구들 (사람 몸 + 콩콩펫 얼굴) ----------
const PETS = {
  crested: { n: '크레스티드 게코', b: 0xf29a4a, d: 0xc9692a, l: 0xffd99c, kind: 'gecko', shirt: 0xff7fa8, pants: 0x4a6fa5, ui: '#ff6f9f' },
  leopard: { n: '레오파드 게코', b: 0xf5cf4c, d: 0x3b2a1a, l: 0xfff3c8, kind: 'gecko', spots: 1, shirt: 0x5fa8ff, pants: 0x3b4f7a, ui: '#4f9dff' },
  cat: { n: '치즈 고양이', b: 0xf5b26b, d: 0xd9853a, l: 0xfff3e2, kind: 'cat', shirt: 0x7fd47c, pants: 0x6b5a8f, ui: '#3fae6a' },
  dog: { n: '진돗개', b: 0xe0b07a, d: 0x9c6536, l: 0xfff4e6, kind: 'dog', shirt: 0xb48cff, pants: 0x4a4a5a, ui: '#9b6cf0' },
  fattail: { n: '펫테일 게코', b: 0xc98a55, d: 0x6e4325, l: 0xf6e3c8, kind: 'gecko', bands: 1, shirt: 0xffc94a, pants: 0x5a4a3a, ui: '#e0a020' },
  bluecat: { n: '러시안 블루', b: 0x8f9bb0, d: 0x6f7b90, l: 0xc9d2e0, kind: 'cat', shirt: 0xff9f6b, pants: 0x3b4f7a, ui: '#ff8a4c' },
  samoyed: { n: '사모예드', b: 0xfbfbf7, d: 0xe3ddd0, l: 0xffffff, kind: 'dog', up: 1, shirt: 0x4fc9c0, pants: 0x4a6fa5, ui: '#2fb3a8' },
  snake: { n: '콘스네이크', b: 0xf08a4b, d: 0xc0392b, l: 0xfff1d6, kind: 'snake', shirt: 0xd9e86a, pants: 0x4a4a5a, ui: '#a8b82a' },
};
// 컴퓨터 친구 옷 색(겹치지 않게)과 이름
const BOT_SHIRTS = [[0x5fa8ff, '#4f9dff'], [0x7fd47c, '#3fae6a'], [0xb48cff, '#9b6cf0'], [0xffc94a, '#e0a020'], [0xff9f6b, '#ff8a4c'], [0x4fc9c0, '#2fb3a8'], [0xd9e86a, '#a8b82a'], [0xf27373, '#e04848'], [0x8a8fa8, '#6a7088'], [0x6fe0ff, '#28b8e0']];
const BOT_NAMES = ['콩이', '몽이', '나비', '스르르', '방울', '보리', '두부', '호두', '모카', '별이'];
const NB = 10;
const PET_IDS = Object.keys(PETS);
const SKIN = 0xffd9b8, SHOE = 0xffffff, SOLE = 0x8a6a50;
const matCache = {};
function mat(c) { return matCache[c] || (matCache[c] = new MeshLambertMaterial({ color: c })); }
function box(w, h, d, c, x, y, z, parent) {
  const m = new Mesh(new BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z); if (parent) parent.add(m); return m;
}
function lighten(c) { const k = new Color(c); k.lerp(new Color(0xffffff), 0.35); return k.getHex(); }
function makePet(id, shirt, wear) {
  const P = Object.assign({}, PETS[id]); if (shirt) P.shirt = shirt;
  const g = new Group(), body = new Group();
  g.add(body);
  const legL = new Group(), legR = new Group(), armL = new Group(), armR = new Group(), head = new Group();
  // 다리: 바지 + 운동화
  for (const [lg, sx] of [[legL, -1], [legR, 1]]) {
    lg.position.set(sx * 0.15, 0.62, 0);
    box(0.26, 0.5, 0.28, P.pants, 0, -0.25, 0, lg);
    box(0.28, 0.12, 0.36, SHOE, 0, -0.56, 0.04, lg);
    box(0.29, 0.04, 0.37, SOLE, 0, -0.61, 0.04, lg);
    body.add(lg);
  }
  // 몸통: 티셔츠 + 바지 허리
  box(0.6, 0.18, 0.32, P.pants, 0, 0.7, 0, body);
  box(0.62, 0.52, 0.34, P.shirt, 0, 1.04, 0, body);
  box(0.22, 0.22, 0.02, lighten(P.shirt), 0, 1.06, 0.18, body); // 가슴 무늬
  box(0.1, 0.1, 0.02, P.b, 0, 1.06, 0.195, body);
  // 팔: 소매 + 손
  for (const [am, sx] of [[armL, -1], [armR, 1]]) {
    am.position.set(sx * 0.41, 1.26, 0);
    box(0.2, 0.26, 0.24, P.shirt, 0, -0.1, 0, am);
    box(0.17, 0.26, 0.2, SKIN, 0, -0.35, 0, am);
    body.add(am);
  }
  // 머리: 콩콩펫 얼굴
  head.position.set(0, 1.3, 0); body.add(head);
  const H = P.kind === 'gecko' ? 0.6 : 0.64;
  box(0.82, H, 0.7, P.b, 0, H / 2, 0, head);
  const ey = H * 0.55, ez = 0.355;
  for (const sx of [-1, 1]) {
    box(0.17, 0.2, 0.03, 0x2b1a10, sx * 0.2, ey, ez, head);
    box(0.06, 0.06, 0.03, 0xffffff, sx * 0.2 + 0.04, ey + 0.05, ez + 0.01, head);
    box(0.13, 0.07, 0.02, 0xff8fa0, sx * 0.3, ey - 0.17, ez, head);
  }
  box(0.12, 0.04, 0.02, 0x5a3020, 0, ey - 0.16, ez + 0.005, head);
  if (P.kind === 'gecko') {
    box(0.5, 0.1, 0.05, P.l, 0, 0.09, ez, head);
    if (id === 'crested') for (let i = 0; i < 4; i++) box(0.08, 0.1, 0.1, P.d, (i % 2 ? 1 : -1) * 0.27, H + 0.04, 0.2 - i * 0.16, head);
    if (P.bands) for (const z of [0.15, -0.15]) box(0.84, 0.03, 0.12, P.l, 0, H + 0.005, z, head);
    if (P.spots) for (const [x, y, z] of [[-0.2, 0.5, 0.3], [0.25, 0.4, 0.36], [0, 0.61, -0.1], [0.3, 0.61, 0.1], [-0.3, 0.61, -0.2]]) box(0.09, 0.03, 0.09, P.d, x, y, z, head);
  } else if (P.kind === 'cat') {
    for (const sx of [-1, 1]) {
      const e = box(0.24, 0.24, 0.12, P.b, sx * 0.26, H + 0.04, 0.05, head); e.rotation.z = Math.PI / 4;
      const i2 = box(0.12, 0.12, 0.02, 0xffb0b8, sx * 0.26, H + 0.03, 0.115, head); i2.rotation.z = Math.PI / 4;
    }
    for (const x of [-0.18, 0, 0.18]) box(0.08, 0.02, 0.3, P.d, x, H + 0.005, -0.1, head);
  } else if (P.kind === 'snake') {
    box(0.86, 0.12, 0.74, P.d, 0, H - 0.04, 0, head);
    for (const [x, z] of [[-0.2, 0.15], [0.22, -0.1], [-0.05, -0.25]]) box(0.16, 0.04, 0.14, P.l, x, H + 0.03, z, head);
    box(0.05, 0.03, 0.16, 0xe8406a, 0, 0.1, ez + 0.07, head);
    box(0.06, 0.03, 0.05, 0xe8406a, -0.03, 0.1, ez + 0.17, head); box(0.06, 0.03, 0.05, 0xe8406a, 0.03, 0.1, ez + 0.17, head);
  } else if (P.up) {
    for (const sx of [-1, 1]) {
      const e = box(0.2, 0.26, 0.12, P.b, sx * 0.26, H + 0.06, 0, head); e.rotation.z = sx * 0.25;
      box(0.1, 0.14, 0.02, 0xffc0c8, sx * 0.26, H + 0.05, 0.065, head).rotation.z = sx * 0.25;
    }
    box(0.34, 0.2, 0.14, P.l, 0, ey - 0.15, ez + 0.05, head);
    box(0.1, 0.07, 0.04, 0x2b1a10, 0, ey - 0.08, ez + 0.12, head);
  } else {
    for (const sx of [-1, 1]) { const e = box(0.14, 0.36, 0.22, P.d, sx * 0.45, H - 0.18, 0, head); e.rotation.z = sx * 0.15; }
    box(0.34, 0.2, 0.14, P.l, 0, ey - 0.15, ez + 0.05, head);
    box(0.1, 0.07, 0.04, 0x2b1a10, 0, ey - 0.08, ez + 0.12, head);
  }
  g.userData = { legL, legR, armL, armR, head, body };
  for (const part of [body, legL, legR, armL, armR, head]) bake(part);
  return g;
}
// 한 부분의 상자들을 하나로 합쳐(정점 색) 그리기 횟수를 줄임: 친구 11명이어도 가볍게
const vcMat = new MeshLambertMaterial({ vertexColors: true });
function bake(group) {
  const ms = group.children.filter(c => c.isMesh);
  if (!ms.length) return;
  const geos = ms.map(m => {
    m.updateMatrix();
    const g = m.geometry.clone().applyMatrix4(m.matrix), n = g.attributes.position.count, col = new Float32Array(n * 3), c = m.material.color;
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new BufferAttribute(col, 3));
    m.geometry.dispose(); return g;
  });
  for (const m of ms) group.remove(m);
  group.add(new Mesh(mergeGeometries(geos), vcMat));
}
export { PETS, BOT_SHIRTS, BOT_NAMES, PET_IDS, makePet, bake, box, mat, lighten };
