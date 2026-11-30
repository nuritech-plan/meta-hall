'use strict';
/* NURITECH 입체 글자 */
/* ───────── 글자: NURITECH 입체 레터 ───────── */
function arcPts(cx,cy,r,a0,a1,n=24){ const o=[]; for (let i=0;i<=n;i++){ const a = lerp(a0,a1,i/n)*DEG; o.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); } return o; }
function glyph(ch){
  const s = .135;
  switch (ch){
    case 'N': { const w=.82; return { w, p:[[0,0],[s,0],[s,.75],[w-s*1.18,0],[w,0],[w,1],[w-s,1],[w-s,.25],[s*1.18,1],[0,1]] }; }
    case 'U': { const w=.80; return { w, p:[[0,1],...arcPts(.4,.4,.4,180,360),[w,1],[w-s,1],...arcPts(.4,.4,.4-s,360,180),[s,1]] }; }
    case 'R': return { w:.74, p:[[0,0],[s,0],[s,.44],[.37,.44],[.575,0],[.735,0],[.535,.455],...arcPts(.46,.72,.28,-68,90),[0,1]], hole:[[s,.575],[.46,.575],...arcPts(.46,.72,.145,-90,90),[s,.865]] };
    case 'I': return { w:s, p:[[0,0],[s,0],[s,1],[0,1]] };
    case 'T': { const w=.74, a=w/2-s/2, b=w/2+s/2; return { w, p:[[0,1-s],[a,1-s],[a,0],[b,0],[b,1-s],[w,1-s],[w,1],[0,1]] }; }
    case 'E': { const w=.62; return { w, p:[[0,0],[w,0],[w,s],[s,s],[s,.5-s/2],[w*.9,.5-s/2],[w*.9,.5+s/2],[s,.5+s/2],[s,1-s],[w,1-s],[w,1],[0,1]] }; }
    case 'C': return { w:.87, p:[...arcPts(.5,.5,.5,42,318,48),...arcPts(.5,.5,.5-s,318,42,48)] };
    default: { const w=.76; return { w, p:[[0,0],[s,0],[s,.5-s/2],[w-s,.5-s/2],[w-s,0],[w,0],[w,1],[w-s,1],[w-s,.5+s/2],[s,.5+s/2],[s,1],[0,1]] }; }
  }
}
function wordmark(parent, H, mat, depth, o={}){
  const g = new THREE.Group(); parent.add(g);
  const gap = .27; let x = 0; const B = new Batch();
  if (o.emblem){
    const e = new THREE.Shape();
    e.moveTo(.04,0); e.lineTo(.5,0); e.quadraticCurveTo(1,0,1,.5); e.lineTo(1,.96); e.quadraticCurveTo(1,1,.96,1); e.lineTo(.5,1); e.quadraticCurveTo(0,1,0,.5); e.lineTo(0,.04); e.quadraticCurveTo(0,0,.04,0);
    const eg = new THREE.ExtrudeGeometry(e, { depth:depth/H, bevelEnabled:true, bevelThickness:.02, bevelSize:.012, bevelSegments:2, curveSegments:24 });
    eg.scale(H,H,H); mesh(g, eg, o.emblem).castShadow = true; x = 1.5;
  }
  for (const ch of 'NURITECH'){
    const q = glyph(ch), sh = shapeFrom(q.p);
    if (q.hole){ const h = new THREE.Path(); q.hole.forEach((p,i)=> i ? h.lineTo(p[0],p[1]) : h.moveTo(p[0],p[1])); h.closePath(); sh.holes.push(h); }
    const eg = new THREE.ExtrudeGeometry(sh, { depth:depth/H, bevelEnabled:true, bevelThickness:.016, bevelSize:.007, bevelSegments:2 });
    eg.scale(H,H,H); B.add(eg, mat, x*H, 0, 0); x += q.w + gap;
  }
  B.flush(g, { cast:true });
  const width = (x - gap) * H;
  g.userData.width = width; return g;
}
