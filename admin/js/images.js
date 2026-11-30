'use strict';
/* 올리는 사진은 JPG 로 줄인다 (저사양 기기에서도 가볍게 보이도록). 보통은 긴 변 1600px 이하,
   베너는 가로 1200px 이하로 줄여 세로로 긴 안내문도 글자가 뭉개지지 않게 한다 */
const BANNER_SIZE = { width:1200, height:6000 };
const Pending = new Map();        // 아직 저장하지 않았거나 방금 저장한 사진: 경로 → { base64, url }
async function prepareImage(file, max={ width:1600, height:1600 }){
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('JPG, PNG, WEBP, GIF 사진만 올릴 수 있습니다.');
  const src = URL.createObjectURL(file), img = new Image();
  try { await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('사진을 열 수 없습니다.')); img.src = src; }); }
  finally { URL.revokeObjectURL(src); }
  const k = Math.min(1, max.width/img.naturalWidth, max.height/img.naturalHeight);
  const c = el('canvas', { width:Math.max(1, Math.round(img.naturalWidth*k)), height:Math.max(1, Math.round(img.naturalHeight*k)) }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86));
  const base64 = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(blob); });
  const stamp = new Date().toISOString().replace(/\D/g,'').slice(0,14), rand = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2,'0')).join('');
  const path = `uploads/${stamp}-${rand}.jpg`;
  Pending.set(path, { base64, url:URL.createObjectURL(blob) });
  return path;
}
const imageUrl = path => Pending.has(path) ? Pending.get(path).url : '../' + path;
