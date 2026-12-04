'use strict';
/* 등록 내용의 형식 검사. 홈페이지와 관리 페이지가 함께 쓴다 */
const NEWS_MAX = 60, STAND_MAX = 3, SLIDE_MAX = 20, EXHIBIT_MAX = 10;
/* 발표물 모형의 종류. marks 는 크게 볼 때 뻗는 설명선의 수(모형마다 정해져 있다). 이 순서가 관리 페이지의 선택 순서 */
const MODEL_INFO = {
  riemann:       { name:'리만 가설 물결', marks:4 },
  dna:           { name:'세 가닥 DNA', marks:4 },
  element:       { name:'새 원소 (원자 모형)', marks:3 },
  planet:        { name:'태양계 모형', marks:4 },
  superconductor:{ name:'초전도체 (떠 있는 자석)', marks:4 },
  nuritech:      { name:'누리텍 로고', marks:3 },
  photo:         { name:'사진 액자 (사진 올리기)', marks:3 },
  crystal:       { name:'빛나는 수정', marks:3 },
  knot:          { name:'금속 매듭', marks:3 },
  orb:           { name:'유리 구슬', marks:3 },
  build:         { name:'만들기 (도형을 조합해 직접 만들기)', marks:3 },
  relief:        { name:'그림 조형 (PNG 올리기, 두꺼운 유리·금속)', marks:3 },
  lettering:     { name:'글자 조형 (글자를 금속·유리로)', marks:3 }
};
/* 그림·글자 조형의 재질 (앞의 것이 기본값) */
const FINISH_INFO = { relief:{ metal:'금속', glass:'유리' }, lettering:{ gold:'금', silver:'은', copper:'구리', steel:'푸른 강철', glass:'유리' } };
const LEGACY_MODELS = ['riemann','dna','element','planet','superconductor','nuritech'];      // id 가 없던 예전 저장본의 순서
/* 전시물별 포스트잇 색 (정하지 않으면 순서대로 쓴다) */
const POSTIT_COLORS = ['#ffe66d','#ff9fb2','#8fe3ff','#b9f27c','#ffb870','#d2a8ff','#7de8c6','#ffc4e1','#a9c4ff','#ffd0a0'];
/* 포스트잇에 붙일 긍정적인 반응. 순서(번호)가 저장 값이므로 바꾸지 않고 뒤에만 더한다 */
const REACTIONS = [
  { e:'😎', t:'멋져요' }, { e:'😆', t:'재밌어요' }, { e:'🤩', t:'환상적이에요' }, { e:'😵', t:'기절했어요' }, { e:'🥰', t:'감동이에요' },
  { e:'👏', t:'대단해요' }, { e:'🏆', t:'최고예요' }, { e:'😲', t:'놀라워요' }, { e:'✨', t:'신기해요' }, { e:'😍', t:'반했어요' }
];
const POSTIT_URL = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{10,200}\/exec$/;
function safeImage(path){
  return typeof path === 'string' && /^(uploads|images)\/[^\\?#<>"']+\.(jpe?g|png|webp|gif)$/i.test(path) && !path.includes('..') ? path : '';
}
function safeLink(url){
  url = typeof url === 'string' ? url.trim().slice(0,800) : '';
  return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? url : '';
}
const randomId = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => (b%36).toString(36)).join('') + Date.now().toString(36).slice(-3);
function normalizeContent(raw){
  const D = DEFAULT_CONTENT;
  const obj = v => v && typeof v === 'object' ? v : {};
  const list = v => Array.isArray(v) ? v : [];
  const str = (v, d='', max=200) => typeof v === 'string' ? v.slice(0,max) : d;           // 비워 둔 것도 그대로 존중
  const need = (v, d, max=200) => str(v,'',max).trim() ? v.slice(0,max) : d;              // 비면 기본값
  const r = obj(raw);
  /* 이름 네 가지: 홈페이지 곳곳의 이름이 모두 여기서 정해진다 */
  const nm = obj(r.names), dn = D.names;
  const names = { hall:need(nm.hall,dn.hall,40), event:need(nm.event,dn.event,60), sub:str(nm.sub,dn.sub,80), venue:need(nm.venue,dn.venue,40) };
  /* 예전 기본 문구에 들어 있는 이름은 새 이름으로 바꿔 보인다 */
  const rename = s => s.replace(/Meta[\s ]*Hall|세계 학술 연구 발표전|연구 발표 전시장/gi, m => /meta/i.test(m) ? names.hall : m === '세계 학술 연구 발표전' ? names.event : names.venue);
  const h = obj(r.hall), dh = D.hall;
  const hall = { text:rename(str(h.text,dh.text,300)), guide:rename(str(h.guide,'',1000)) };
  /* 발표물: 저장한 목록이 있으면 그대로(0개도 가능), 없으면 예시 6점 */
  const saved = Array.isArray(r.exhibits), used = new Set();
  const exhibits = (saved ? r.exhibits : D.exhibits).slice(0,EXHIBIT_MAX).map((g0,i) => {
    const g = obj(g0), legacy = !g.id && saved, model = MODEL_INFO[g.model] ? g.model : legacy && i < 6 ? LEGACY_MODELS[i] : 'crystal';
    const d = legacy ? D.exhibits.find(e => e.model === model) : null;          // 예전 저장본은 비어 있는 칸을 예시로 채운다
    const n = MODEL_INFO[model].marks, found = Array.isArray(g.callouts);
    const callouts = Array.from({ length:n }, (_,j) => { const v = obj(list(g.callouts)[j]), c = !found && d ? d.callouts[j] : null; return { title:str(v.title,c ? c.title : '',24), text:str(v.text,c ? c.text : '',40) }; });
    let id = typeof g.id === 'string' && /^[a-z0-9]{1,16}$/.test(g.id) ? g.id : d ? model : 'e' + i;
    while (used.has(id)) id = id.slice(0,13) + 'x' + used.size; used.add(id);
    const title = d ? need(g.title,d.title,60) : need(g.title,'제목 없음',60);
    return { id, model, name:str(g.name,'',12).trim() || (d ? d.name : title.slice(0,8)), title, presenter:str(g.presenter,d ? d.presenter : '',80),
      text:d ? need(g.text,d.text,4000) : str(g.text,'',4000), color:/^#[0-9a-f]{6}$/i.test(g.color) ? g.color.toLowerCase() : POSTIT_COLORS[i % POSTIT_COLORS.length],
      image:model === 'photo' || model === 'relief' ? safeImage(g.image) : '', callouts,
      src:model === 'build' ? str(g.src,'',6000) : model === 'lettering' ? str(g.src,'',60) : '',
      finish:FINISH_INFO[model] ? (Object.prototype.hasOwnProperty.call(FINISH_INFO[model], g.finish) ? g.finish : Object.keys(FINISH_INFO[model])[0]) : '' };
  });
  /* 알림 글과 베너의 공통 항목 */
  const post = n => ({
    date: /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : '', title:str(n.title,'',100), body:str(n.body,'',3000),
    image:safeImage(n.image), link:safeLink(n.link), linkLabel:str(n.linkLabel,'',40), hidden:n.hidden === true });
  /* 베너는 사진이 있거나 글자 베너여야 한다. 글자 베너는 사진을 쓰지 않는다 */
  const banners = (v, max, shape) => list(v).map(obj).map(b => { const p = post(b), design = normalizeDesign(b.design, shape); return design ? { ...p, image:'', design } : p; }).filter(b => b.image || b.design).slice(0,max);
  const endpoint = str(obj(r.postit).endpoint,'',300).trim();
  return {
    version: 1,
    names,
    greeting: rename(need(r.greeting, D.greeting, 120)),
    hall,
    exhibits,
    postit: { endpoint:POSTIT_URL.test(endpoint) ? endpoint : '' },
    news: list(r.news).map(obj).slice(0,NEWS_MAX).map(post).filter(n => n.title.trim() || n.body.trim()),
    standBanners: banners(r.standBanners, STAND_MAX, 'stand'),
    slideBanners: banners(r.slideBanners, SLIDE_MAX, 'slide')
  };
}
