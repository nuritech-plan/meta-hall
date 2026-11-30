'use strict';
/* 등록 내용 불러오기와 사진 입히기 */
let CONTENT = null;
const pendingImages = [];
async function loadContent(){
  let raw = null;
  try {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 6000);
    const res = await fetch(CONFIG.contentUrl, { cache:'no-cache', signal:stop.signal });
    if (res.ok) raw = await res.json();
    clearTimeout(timer);
  } catch (err){ console.info('등록 내용을 읽지 못해 기본 내용을 보여 줍니다.', err.message); }
  CONTENT = normalizeContent(raw);
}
/* 홈페이지에 보일 베너 (key: 'standBanners' 세로 베너, 'slideBanners' 슬라이드 베너) */
const liveBanners = key => CONTENT[key].filter(b => !b.hidden);
/* 화면 비율에 맞춰 가운데를 잘라 채운다 (전시 화면) */
function drawCover(x, img, W, H){
  const k = Math.max(W/img.width, H/img.height);
  x.clearRect(0,0,W,H); x.drawImage(img,(W-img.width*k)/2,(H-img.height*k)/2,img.width*k,img.height*k);
}
/* 베너: 가로폭에 맞춰 채운다. 세로로 길면 맨 위부터 보이고 아래가 잘리며, 낮으면 세로 가운데에 놓는다.
   css/main-banner.css 의 .mb-slide img 와 같은 규칙 */
function drawBanner(x, img, W, H){
  const h = img.height*W/img.width;
  x.fillStyle = '#eef1f6'; x.fillRect(0,0,W,H); x.drawImage(img, 0, h > H ? 0 : (H-h)/2, W, h);
}
/* 등록한 사진이 있으면 예시 화면(cnv) 위에 덮어 그린다 */
function useImage(path, cnv, texture, draw=drawCover){
  if (!path) return;
  pendingImages.push(new Promise(done => {
    const img = new Image();
    img.onload = () => {
      draw(cnv.getContext('2d'), img, cnv.width, cnv.height);
      texture.needsUpdate = true; done();
    };
    img.onerror = done; img.src = path;
  }));
}
