'use strict';
/* 로비: 입구 유리문, 바닥·벽·천장 */
function buildEntrance(g){
  const B = new Batch();
  B.box(5.8,4.35,.2, M.panel, -4.6,2.175,9.52); B.box(5.8,4.35,.2, M.panel, 4.6,2.175,9.52);
  B.box(3.4,1.33,.2, M.panel, 0,3.685,9.52);
  for (const s of [-1,1]){
    B.box(.07,3.02,.26, M.metal, s*1.735,1.51,9.52);
    for (let i=0;i<4;i++) B.box(.025,3.5,.02, i%2 ? M.cyan : M.metal, s*(2.1+i*.34), 1.75, 9.63);
  }
  B.box(3.54,.07,.26, M.metal, 0,3.05,9.52);
  B.box(3.1,.015,.02, M.cyan, 0,3.12,9.64);
  B.box(3.4,.006,.55, M.metal, 0,.003,9.5);
  B.flush(g);
  /* 유리문 밖 풍경 (안에서 뒤돌아 볼 때): 앞뜰 */
  const out = canvas(1536,288,(x,W,H)=>{
    x.fillStyle = lin(x,0,0,0,H,['#9cc4e6','#dcebf3','#f1f4f4']); x.fillRect(0,0,W,H);
    for (let i=0;i<150;i++) blob(x, rnd(0,W), H*.76+rnd(-14,10), rnd(18,44), `${60+rnd(0,40)|0},${105+rnd(0,45)|0},${60+rnd(0,25)|0}`, .95);
    x.fillStyle = lin(x,0,H*.8,0,H,['#cdd3d6','#a9b2ba']); x.fillRect(0,H*.8,W,H*.2);
    x.fillStyle = 'rgba(120,170,205,.75)'; x.fillRect(W*.3,H*.85,W*.4,H*.07);
  });
  const om = basic({ map:tex(out) }); om.toneMapped = false;
  plane(g, 24,4.5, om, 0,2.2,16.9, 0,PI,0);
  label(g, 3.2,.22, (x,W,H)=>text(x,CONTENT.names.hall,W/2,H/2,H*.84,'#14233b',{f:F_EN,w:600,sp:H*.14,max:W*.95}), 0,3.26,9.635);
  const glass = phy({ color:'#dfeefa', transparent:true, opacity:.13, roughness:.04, metalness:0, envMapIntensity:1.6, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true });
  doors = [-1,1].map(s=>{
    const d = new THREE.Group(); d.position.set(s*.85, 0, 9.36); g.add(d);
    plane(d, 1.66,2.96, glass, 0,1.5,0);
    const F = new Batch();
    F.box(1.7,.05,.045, M.metal, 0,2.985,0); F.box(1.7,.09,.045, M.metal, 0,.047,0);
    F.box(.03,3.0,.045, M.metal, -.835,1.5,0); F.box(.03,3.0,.045, M.metal, .835,1.5,0);
    F.add(new THREE.CylinderGeometry(.016,.016,1.1,16), M.metal, -s*.7,1.35,.07);
    F.flush(d);
    label(d, 1.3,.14, (x,W,H)=>text(x, s<0?'WELCOME TO':CONTENT.names.hall.toUpperCase(), W/2,H/2,H*.6,'rgba(20,35,59,.8)',{f:F_EN,w:500,sp:H*.3,max:W}), 0,1.55,.006);
    return { g:d, s };
  });
}

function buildShell(g){
  const flat = (x0,x1,z0,z1,y,mat,up,tile=2.4) => {
    const w = x1-x0, d = z1-z0, geo = new THREE.PlaneGeometry(w,d);
    const uv = geo.attributes.uv.array; for (let i=0;i<uv.length;i+=2){ uv[i] = uv[i]*w/tile + x0/tile; uv[i+1] = uv[i+1]*d/tile; }
    const m = mesh(g, geo, mat, (x0+x1)/2, y, (z0+z1)/2); m.rotation.x = up ? -PI/2 : PI/2; if (up) m.receiveShadow = true; return m;
  };
  M.floor.map.wrapS = M.floor.map.wrapT = THREE.RepeatWrapping;
  flat(-7.5,7,-4.4,17,0,M.floor,true);
  flat(-7.5,7,-4.4,17,3.9,M.plaster,false);
  const B = new Batch();
  B.box(.2,4.35,21.4, M.wall, -7.5,2.175,6.3);
  B.box(.2,4.35,21.4, M.wall, 7.07,2.175,6.3);
  B.box(3.1,.47,.06, M.navy, 5.45,4.125,-4.4);
  B.flush(g, { receive:true });
}
