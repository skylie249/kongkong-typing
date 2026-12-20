// 두벌식 한글 조합기: 누른 자모 목록 → 글자. 지우기는 마지막 자모 하나를 빼고 다시 조합해요.
export const CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
export const JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
export const JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const VCOMB = { 'ㅗㅏ':'ㅘ','ㅗㅐ':'ㅙ','ㅗㅣ':'ㅚ','ㅜㅓ':'ㅝ','ㅜㅔ':'ㅞ','ㅜㅣ':'ㅟ','ㅡㅣ':'ㅢ' };
const FCOMB = { 'ㄱㅅ':'ㄳ','ㄴㅈ':'ㄵ','ㄴㅎ':'ㄶ','ㄹㄱ':'ㄺ','ㄹㅁ':'ㄻ','ㄹㅂ':'ㄼ','ㄹㅅ':'ㄽ','ㄹㅌ':'ㄾ','ㄹㅍ':'ㄿ','ㄹㅎ':'ㅀ','ㅂㅅ':'ㅄ' };
const inv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, [...k]]));
const VSPLIT = inv(VCOMB), FSPLIT = inv(FCOMB);
export const isVowel = j => JUNG.includes(j);
export function syl(c, v, f) {
  if (c && v) return String.fromCharCode(0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(f || ''));
  return c || v || '';
}
export function compose(keys) {
  let out = '', c = '', v = '', f = '';
  const flush = () => { out += syl(c, v, f); c = v = f = ''; };
  for (const k of keys) {
    if (isVowel(k)) {
      if (f) { const sp = FSPLIT[f]; let nc; if (sp) { f = sp[0]; nc = sp[1]; } else { nc = f; f = ''; } flush(); c = nc; v = k; }
      else if (v) { const m = VCOMB[v + k]; if (m) v = m; else { flush(); v = k; } }
      else v = k;
    } else if (c && v && !f) { if (JONG.indexOf(k) > 0) f = k; else { flush(); c = k; } }
    else if (c && v && f) { const m = FCOMB[f + k]; if (m) f = m; else { flush(); c = k; } }
    else { flush(); c = k; }
  }
  flush(); return out;
}
// 글자 → 눌러야 하는 자모 순서 (ㅘ는 ㅗ+ㅏ, ㄳ은 ㄱ+ㅅ)
export function keysOf(word) {
  const out = [];
  for (const ch of word) {
    const n = ch.charCodeAt(0) - 0xAC00;
    if (n < 0 || n > 11171) { out.push(ch); continue; }
    const c = CHO[Math.floor(n / 588)], v = JUNG[Math.floor(n % 588 / 28)], f = JONG[n % 28];
    out.push(c, ...(VSPLIT[v] || [v]));
    if (f) out.push(...(FSPLIT[f] || [f]));
  }
  return out;
}
// 두벌식 자판 (실제 키보드 위치)
export const LAYOUT = [
  [['KeyQ','ㅂ','ㅃ','Q'],['KeyW','ㅈ','ㅉ','W'],['KeyE','ㄷ','ㄸ','E'],['KeyR','ㄱ','ㄲ','R'],['KeyT','ㅅ','ㅆ','T'],['KeyY','ㅛ','ㅛ','Y'],['KeyU','ㅕ','ㅕ','U'],['KeyI','ㅑ','ㅑ','I'],['KeyO','ㅐ','ㅒ','O'],['KeyP','ㅔ','ㅖ','P']],
  [['KeyA','ㅁ','ㅁ','A'],['KeyS','ㄴ','ㄴ','S'],['KeyD','ㅇ','ㅇ','D'],['KeyF','ㄹ','ㄹ','F'],['KeyG','ㅎ','ㅎ','G'],['KeyH','ㅗ','ㅗ','H'],['KeyJ','ㅓ','ㅓ','J'],['KeyK','ㅏ','ㅏ','K'],['KeyL','ㅣ','ㅣ','L']],
  [['KeyZ','ㅋ','ㅋ','Z'],['KeyX','ㅌ','ㅌ','X'],['KeyC','ㅊ','ㅊ','C'],['KeyV','ㅍ','ㅍ','V'],['KeyB','ㅠ','ㅠ','B'],['KeyN','ㅜ','ㅜ','N'],['KeyM','ㅡ','ㅡ','M']],
];
export const CODE = {};
export const KEY_OF_JAMO = {}; // 자모 → [code, shift]
for (const row of LAYOUT) for (const [code, a, b] of row) {
  CODE[code] = [a, b];
  if (!KEY_OF_JAMO[a]) KEY_OF_JAMO[a] = [code, false];
  if (b !== a && !KEY_OF_JAMO[b]) KEY_OF_JAMO[b] = [code, true];
}
