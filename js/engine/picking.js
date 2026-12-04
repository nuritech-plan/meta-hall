'use strict';
/* 화면의 한 점이 누를 수 있는 물체(접수원, 베너, 발표물) 위인지 찾는다 */
let ray = null, pickHit = null;
function pick(e){
  if (!ray) ray = new THREE.Raycaster();
  const zone = Math.round(STATE.zone);
  ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1), camera);
  const list = clickables.filter(o => (o.userData.zone === undefined ? 0 : o.userData.zone) === zone);
  pickHit = null;
  for (const h of ray.intersectObjects(list,false)){            // accept 가 있는 물체는 눌린 자리가 맞을 때만 (벽의 포스트잇)
    const ok = h.object.userData.accept; if (ok && !ok(h)) continue;
    pickHit = h; return h.object;
  }
  return null;
}
/* 물체를 눌렀을 때의 동작. 새 종류를 만들면 여기에 더한다 */
function activate(obj){
  if (obj.userData.act === 'greet') Meet.set(true);
  else if (obj.userData.act === 'banner') BannerUI.open(obj.userData.banner);
  else if (obj.userData.act === 'slide') BannerUI.open(Banners.current());
  else if (obj.userData.act === 'postit'){ if (pickHit && pickHit.note) PostitView.open(pickHit.note); }
  else if (obj.userData.act === 'exhibit'){ if (!Tour.trip && Tour.at === LAST) Stage.select(obj.userData.index); }
}
