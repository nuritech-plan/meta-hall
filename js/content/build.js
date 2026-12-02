'use strict';
/* "만들기" 발표물: 도형을 조합한 설명서(JSON)를 읽어 모양을 만든다.
   프로그램을 실행하지 않고, 정해진 도형·값만 읽으며 크기와 개수에 상한을 둔다. 홈페이지와 관리 페이지가 함께 쓴다 */
const BUILD_SHAPES = { sphere:'구', box:'상자', cylinder:'원통', cone:'원뿔', octahedron:'팔면체', icosahedron:'이십면체', torus:'고리', crystal:'수정', knot:'매듭' };
const BUILD_LOOKS = { glass:'유리', metal:'금속', chrome:'크롬', gold:'금', copper:'구리', glow:'빛', matte:'무광' };
const BUILD_MAX = { parts:40, total:150 };
const BUILD_SAMPLE = `{ "parts": [
 { "shape":"crystal", "size":[0.34,0.5,0.34], "color":"#6fd8ff", "look":"glass", "spin":[0,25,0] },
 { "shape":"icosahedron", "size":0.13, "color":"#ffffff", "look":"glow", "spin":[60,45,0] },
 { "shape":"cylinder", "size":[0.018,0.78,0.018], "color":"#c7d2e4", "look":"chrome" },
 { "shape":"torus", "size":0.62, "tube":0.03, "look":"metal", "color":"#d9e0ec", "rot":[70,0,18], "spin":[0,0,30] },
 { "shape":"torus", "size":0.46, "tube":0.022, "look":"gold", "rot":[20,0,-65], "spin":[40,-25,0] },
 { "shape":"sphere", "size":0.05, "color":"#ff9ad5", "look":"glow", "repeat":{ "count":8, "radius":0.8, "orbit":28 } },
 { "shape":"octahedron", "size":0.065, "color":"#b9f27c", "look":"glass", "spin":[0,90,0], "repeat":{ "count":5, "radius":0.55, "orbit":-45, "y":0.3 } },
 { "shape":"cone", "size":[0.07,0.12,0.07], "look":"copper", "color":"#e58f64", "pos":[0,0.74,0] },
 { "shape":"cone", "size":[0.07,0.12,0.07], "look":"copper", "color":"#e58f64", "pos":[0,-0.74,0], "rot":[180,0,0] },
 { "shape":"knot", "size":0.12, "look":"chrome", "color":"#9fb4ff", "pos":[0,-0.45,0], "spin":[0,50,0] }
] }`;
function parseBuild(src){
  const fail = error => ({ ok:false, error, parts:[] });
  let data;
  try { data = JSON.parse(src); } catch (e){ return fail('형식이 맞지 않습니다. 쉼표, 따옴표, 괄호를 확인해 주세요. (' + String(e.message).slice(0,70) + ')'); }
  const raw = Array.isArray(data) ? data : data && Array.isArray(data.parts) ? data.parts : null;
  if (!raw) return fail('"parts" 목록이 없습니다.');
  if (!raw.length) return fail('도형이 하나도 없습니다.');
  if (raw.length > BUILD_MAX.parts) return fail(`도형은 ${BUILD_MAX.parts}개까지 넣을 수 있습니다.`);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const vec = (v, lo, hi, d) => Array.isArray(v) ? [0,1,2].map(i => num(v[i], lo, hi, d[i])) : typeof v === 'number' ? [0,1,2].map(() => num(v, lo, hi, d[0])) : d.slice();
  const parts = []; let total = 0;
  for (let i = 0; i < raw.length; i++){
    const p = raw[i], at = `${i+1}번째 도형`;
    if (!p || typeof p !== 'object' || Array.isArray(p)) return fail(`${at}: { } 안에 적어 주세요.`);
    if (typeof p.shape !== 'string' || !has(BUILD_SHAPES, p.shape)) return fail(`${at}: shape 는 ${Object.keys(BUILD_SHAPES).join(', ')} 중 하나여야 합니다.`);
    if (p.look !== undefined && (typeof p.look !== 'string' || !has(BUILD_LOOKS, p.look))) return fail(`${at}: look 은 ${Object.keys(BUILD_LOOKS).join(', ')} 중 하나여야 합니다.`);
    if (p.color !== undefined && !(typeof p.color === 'string' && /^#[0-9a-f]{6}$/i.test(p.color))) return fail(`${at}: color 는 #8fe3ff 처럼 # 과 6자리로 적어 주세요.`);
    let repeat = null;
    if (p.repeat !== undefined){
      const r = p.repeat;
      if (!r || typeof r !== 'object' || Array.isArray(r)) return fail(`${at}: repeat 는 { "count":6, "radius":0.8 } 처럼 적어 주세요.`);
      repeat = { count:Math.round(num(r.count, 1, 24, 6)), radius:num(r.radius, 0, 1.6, .8), orbit:num(r.orbit, -360, 360, 0), y:num(r.y, -1.5, 1.5, 0) };
    }
    total += repeat ? repeat.count : 1;
    if (total > BUILD_MAX.total) return fail(`도형이 모두 ${BUILD_MAX.total}개를 넘습니다. (repeat 의 count 도 셉니다)`);
    parts.push({ shape:p.shape, look:p.look || 'metal', color:(p.color || '#9fdcff').toLowerCase(), size:vec(p.size, .01, 2, [.2,.2,.2]),
      pos:vec(p.pos, -1.5, 1.5, [0,0,0]), rot:vec(p.rot, -720, 720, [0,0,0]), spin:vec(p.spin, -360, 360, [0,0,0]), tube:num(p.tube, .005, .3, .06), repeat });
  }
  return { ok:true, error:'', parts };
}
