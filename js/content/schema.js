'use strict';
/* 등록 내용의 형식 검사. 홈페이지와 관리 페이지가 함께 쓴다 */
const SIGNAGE_MAX = 40, NEWS_MAX = 60, STAND_MAX = 3, SLIDE_MAX = 20;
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
  const halls = {};
  for (const k of Object.keys(D.halls)){
    const h = obj(obj(r.halls)[k]), d = D.halls[k];
    halls[k] = { title:need(h.title,d.title,60), text:str(h.text,d.text,300), guide:str(h.guide,'',1000),
      tags:Array.isArray(h.tags) ? h.tags.filter(t => typeof t === 'string' && t.trim()).slice(0,6).map(t => t.slice(0,20)) : d.tags.slice() };
  }
  const slots = (defs, given, key) => defs.map((d,i) => {
    const g = obj(list(given)[i]);
    const item = { [key]:need(g[key],d[key],80), desc:str(g.desc,d.desc,300), image:safeImage(g.image) };
    if (d.type) item.type = ['s','k','w','a'].includes(g.type) ? g.type : d.type;
    return item;
  });
  const c = obj(r.contact);
  /* 알림 글과 베너의 공통 항목 */
  const post = n => ({
    date: /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : '', title:str(n.title,'',100), body:str(n.body,'',3000),
    image:safeImage(n.image), link:safeLink(n.link), linkLabel:str(n.linkLabel,'',40), hidden:n.hidden === true });
  /* 베너는 사진이 있어야 한다 */
  const banners = (v, max, shape) => list(v).map(obj).map(b => { const p = post(b), design = normalizeDesign(b.design, shape); return design ? { ...p, image:'', design } : p; }).filter(b => b.image || b.design).slice(0,max);
  return {
    version: 1,
    greeting: need(r.greeting, D.greeting, 120),
    contact: { phone:str(c.phone,D.contact.phone,60), email:str(c.email,D.contact.email,80), address:str(c.address,D.contact.address,160) },
    halls,
    signage: list(r.signage).map(obj).filter(s => safeImage(s.image)).slice(0,SIGNAGE_MAX).map(s => ({ title:str(s.title,'',80), desc:str(s.desc,'',300), image:s.image })),
    kiosk: slots(D.kiosk, r.kiosk, 'name'),
    software: slots(D.software, r.software, 'title'),
    portfolio: slots(D.portfolio, r.portfolio, 'title'),
    news: list(r.news).map(obj).slice(0,NEWS_MAX).map(post).filter(n => n.title.trim() || n.body.trim()),
    standBanners: banners(r.standBanners, STAND_MAX, 'stand'),
    slideBanners: banners(r.slideBanners, SLIDE_MAX, 'slide')
  };
}
