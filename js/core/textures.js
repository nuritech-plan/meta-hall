'use strict';
/* 캔버스로 그리는 질감 (대리석, 빛) */
/* ───────── 캔버스 텍스처 ───────── */
function canvas(w,h,draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; if (draw) draw(c.getContext('2d'),w,h); return c; }
function tex(c, rx=1, ry=1){
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXANI;
  if (rx !== 1 || ry !== 1){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx,ry); }
  return t;
}
const F_KR = '"IBM Plex Sans KR","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const F_EN = '"Jost","IBM Plex Sans KR",sans-serif';
const F_SERIF = '"Noto Serif KR","Noto Serif CJK KR",serif';
function text(x, str, px, py, size, color, o={}){
  x.save(); x.fillStyle = color; x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
  x.font = `${o.w || 400} ${size}px ${o.f || F_KR}`;
  const sp = o.sp || 0;
  if (!sp){ x.fillText(str, px, py, o.max); }
  else {
    const chars = [...str], ws = chars.map(ch => x.measureText(ch).width);
    const total = ws.reduce((a,b)=>a+b,0) + sp*(chars.length-1);
    let cx = x.textAlign === 'center' ? px - total/2 : x.textAlign === 'right' ? px - total : px;
    x.textAlign = 'left';
    if (o.max && total > o.max){ const k = o.max/total; x.translate(cx,0); x.scale(k,1); x.translate(-cx,0); }          // 칸보다 길면 가로로 줄인다
    chars.forEach((ch,i)=>{ x.fillText(ch,cx,py); cx += ws[i] + sp; });
  }
  x.restore();
}
function rrect(x, px, py, w, h, r, fill){ x.beginPath(); x.moveTo(px+r,py); x.arcTo(px+w,py,px+w,py+h,r); x.arcTo(px+w,py+h,px,py+h,r); x.arcTo(px,py+h,px,py,r); x.arcTo(px,py,px+w,py,r); x.closePath(); if (fill){ x.fillStyle = fill; x.fill(); } }
function lin(x, x0,y0,x1,y1, stops){ const g = x.createLinearGradient(x0,y0,x1,y1); stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s)); return g; }
function blob(x, px, py, r, rgb, a){ const g = x.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,`rgba(${rgb},${a})`); g.addColorStop(1,`rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px-r,py-r,r*2,r*2); }

function veins(x, w, h, n, rgb, alpha, width){
  for (let i=0;i<n;i++){
    let px = rnd(-w*.2,w), py = rnd(h), a = rnd(.25,.85) * (rnd() < .5 ? -1 : 1);
    const lw = rnd(.4,1) * width;
    x.lineCap = 'round';
    for (let s=0; s<70; s++){
      const nx = px + Math.cos(a)*w/48, ny = py + Math.sin(a)*w/48;
      x.strokeStyle = `rgba(${rgb},${alpha*rnd(.35,1)})`; x.lineWidth = lw*rnd(.3,1.4);
      x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo((px+nx)/2+rnd(-6,6),(py+ny)/2+rnd(-6,6),nx,ny); x.stroke();
      if (rnd() < .07){ x.lineWidth = lw*.25; x.beginPath(); x.moveTo(nx,ny); x.lineTo(nx+rnd(-60,60),ny+rnd(-60,60)); x.stroke(); }
      px = nx; py = ny; a += rnd(-.32,.32);
    }
  }
}
function marbleCanvas(w,h,base,rgb,o={}){
  return canvas(w,h,x=>{
    x.fillStyle = base; x.fillRect(0,0,w,h);
    for (let i=0;i<90;i++) blob(x,rnd(w),rnd(h),rnd(w*.04,w*.22),rnd()<.5?rgb:'255,255,255',rnd(.03,.09));
    x.save(); x.shadowColor = `rgba(${rgb},.5)`; x.shadowBlur = 14; veins(x,w,h,o.n||7,rgb,.16,o.width||9); x.restore();
    veins(x,w,h,o.n||7,rgb,.30,1.8);
    for (let i=0;i<w*h/260;i++){ x.fillStyle = `rgba(${rgb},${rnd(.02,.1)})`; x.fillRect(rnd(w),rnd(h),1.4,1.4); }
  });
}
function floorCanvas(base,rgb,grout){
  return canvas(1024,1024,x=>{
    x.drawImage(marbleCanvas(1024,1024,base,rgb,{n:6,width:12}),0,0);
    x.fillStyle = grout; for (const p of [0,512]){ x.fillRect(p,0,2,1024); x.fillRect(0,p,1024,2); }
  });
}
let glowTex, shadowTex, washTex;
function makeFxTextures(){
  glowTex = tex(canvas(256,256,x=>blob(x,128,128,128,'255,255,255',1)));
  shadowTex = tex(canvas(256,256,x=>{ blob(x,128,128,128,'0,0,0',.75); blob(x,128,128,80,'0,0,0',.4); }));
  washTex = tex(canvas(256,512,x=>{ x.save(); x.translate(128,0); x.scale(1,3.6); blob(x,0,0,128,'255,255,255',1); x.restore(); }));
}
