'use strict';
/* 등록 내용의 형식 검사. 홈페이지와 관리 페이지가 함께 쓴다 */
const NEWS_MAX = 60, STAND_MAX = 3, SLIDE_MAX = 20;
/* 발표물 6점의 종류와 짧은 이름. 순서는 단상의 왼쪽부터이며 바꾸지 않는다 */
const EXHIBIT_KEYS = ['riemann','dna','element','planet','superconductor','nuritech'];
const EXHIBIT_NAMES = ['리만 가설','DNA','새 원소','새 행성','초전도체','누리텍'];
function safeImage(path){
  return typeof path === 'string' && /^(uploads|images)\/[^\\?#<>"']+\.(jpe?g|png|webp|gif)$/i.test(path) && !path.includes('..') ? path : '';
}
function safeLink(url){
  url = typeof url === 'string' ? url.trim().slice(0,800) : '';
  return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? url : '';
}
function normalizeContent(raw){
  const D = DEFAULT_CONTENT;
  const obj = v => v && typeof v === 'object' ? v : {};
  const list = v => Array.isArray(v) ? v : [];
  const str = (v, d='', max=200) => typeof v === 'string' ? v.slice(0,max) : d;           // 비워 둔 것도 그대로 존중
  const need = (v, d, max=200) => str(v,'',max).trim() ? v.slice(0,max) : d;              // 비면 기본값
  const r = obj(raw);
  const h = obj(r.hall), dh = D.hall;
  const hall = { title:need(h.title,dh.title,60), text:str(h.text,dh.text,300), guide:str(h.guide,'',1000) };
  const exhibits = D.exhibits.map((d,i) => {
    const g = obj(list(r.exhibits)[i]);
    /* 설명선: 개수는 모형에 맞춰 고정. 제목과 설명을 모두 비우면 그 선은 나오지 않는다 */
    const callouts = d.callouts.map((c,j) => { const v = obj(list(g.callouts)[j]); return { title:str(v.title,c.title,24), text:str(v.text,c.text,40) }; });
    return { title:need(g.title,d.title,60), presenter:str(g.presenter,d.presenter,80), text:need(g.text,d.text,4000), callouts };
  });
  const c = obj(r.contact);
  /* 알림 글과 베너의 공통 항목 */
  const post = n => ({
    date: /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : '', title:str(n.title,'',100), body:str(n.body,'',3000),
    image:safeImage(n.image), link:safeLink(n.link), linkLabel:str(n.linkLabel,'',40), hidden:n.hidden === true });
  /* 베너는 사진이 있어야 한다 */
  const banners = (v, max) => list(v).map(obj).map(post).filter(b => b.image).slice(0,max);
  return {
    version: 1,
    greeting: need(r.greeting, D.greeting, 120),
    contact: { phone:str(c.phone,D.contact.phone,60), email:str(c.email,D.contact.email,80), address:str(c.address,D.contact.address,160) },
    hall,
    exhibits,
    news: list(r.news).map(obj).slice(0,NEWS_MAX).map(post).filter(n => n.title.trim() || n.body.trim()),
    standBanners: banners(r.standBanners, STAND_MAX),
    slideBanners: banners(r.slideBanners, SLIDE_MAX)
  };
}
