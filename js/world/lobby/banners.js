'use strict';
/* 로비 베너: 입간판(세로 베너)과 벽 디스플레이(슬라이드 베너). 등록한 것이 없으면 만들지 않는다.
   내용은 관리 페이지의 "알림" 탭에서 등록한다. 누르거나 조작하는 화면은 ui/banner.js */
const STAND = { w:.48, h:1.44, foot:.13, wide:.6, top:1.60 };      // 판(1:3) 크기, 바닥에서 판까지, 자리 폭, 전체 높이 (m)
const SCREEN = { x:1.05, y:1.585, z:-3.975, w:2.2, h:1.65 };         // 벽 디스플레이(4:3)의 중심과 크기
const SLIDE_SEC = 4, SLIDE_MOVE = .5;                               // 한 장이 머무는 시간, 넘어가는 시간(초)

/* 벽 디스플레이의 재질: 두 장을 옆으로 밀어 넘긴다. asp 는 화면의 가로세로 비 (16/9 면 잘라내지 않음) */
function slideMaterial(ta, tb, asp){
  const crop = asp > 16/9 ? new THREE.Vector2(1, (16/9)/asp) : new THREE.Vector2(asp/(16/9), 1);
  return new THREE.ShaderMaterial({
    uniforms:{ mapA:{value:ta}, mapB:{value:tb}, mixv:{value:0}, crop:{value:crop} },
    vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader:`uniform sampler2D mapA; uniform sampler2D mapB; uniform float mixv; uniform vec2 crop; varying vec2 vUv;
      void main(){
        float x = vUv.x + mixv; bool nextImg = x > 1.0;
        vec2 p = vec2(nextImg ? x - 1.0 : x, vUv.y);
        p = (p - 0.5) * crop + 0.5;
        vec4 c = nextImg ? texture2D(mapB, p) : texture2D(mapA, p);
        float sheen = smoothstep(0.35, 1.0, vUv.y + vUv.x * 0.35 - 0.2) * 0.035;
        gl_FragColor = vec4(c.rgb + sheen, 1.0);
        #include <colorspace_fragment>
      }`
  });
}

const Banners = {
  stands:[], display:null,
  /* 베너 그림판. 사진은 가로폭에 맞춰 그린다 (content/store.js 의 drawBanner) */
  face(item, w, h){
    const d = item.design, c = canvas(w,h,x=>{ x.fillStyle = d ? d.bg : '#eef1f6'; x.fillRect(0,0,w,h); }), t = tex(c);
    if (d) pendingImages.push(textFontReady(d).then(() => { drawTextBanner(c.getContext('2d'), w, h, d); t.needsUpdate = true; }));      // 글자 베너
    else useImage(item.image, c, t, drawBanner);
    preloadTextures.push(t);
    return t;
  },
  build(g){ this.buildStands(g); this.buildDisplay(g); },

  buildStands(g){
    const { w, h, foot, top } = STAND, mid = foot + h/2;
    const silver = std({ color:'#d3dde8', metalness:1, roughness:.25 });
    this.stands = liveBanners('standBanners').slice(0,STAND_MAX).map(item => {
      const s = new THREE.Group(); g.add(s);
      const B = new Batch();
      B.add(roundedSlab(.58,.36,.022,.02,.005), M.black, 0,.014,0, -PI/2);                      // 바닥판
      for (const k of [-1,1]) B.box(.016, top-.02, .024, M.black, k*(w/2+.022), .02+(top-.02)/2, -.004);   // 양옆 기둥
      for (const y of [top-.008, foot-.04, .055]) B.box(w+.06, .016, .022, M.black, 0, y, -.004);          // 가로대
      B.box(w+.008, h+.008, .01, M.black, 0, mid, -.004);                                        // 판 뒷면
      for (const a of [-1,1]) for (const b of [-1,1]) B.add(new THREE.CylinderGeometry(.007,.007,.008,16), silver, a*(w/2-.022), mid+b*(h/2-.022), .008, PI/2);
      B.flush(s, { cast:true });
      const m = basic({ map:this.face(item, 480, 1440), color:'#eef4fa' }); m.toneMapped = false;
      plane(s, w,h, m, 0,mid,.0022);
      const hit = plane(s, w+.07, top, basic({}), 0, top/2, .016); hit.visible = false;
      hit.userData.act = 'banner'; hit.userData.banner = item; clickables.push(hit);
      contactShadow(s, 0,0, .95,.62, .6);
      return s;
    });
  },
  /* 입간판 자리. 화면 모양이 바뀔 때마다 접수원을 가리지 않는 곳에 다시 세운다 (resize 에서 부른다) */
  place(){
    const n = this.stands.length; if (!n) return;
    const W = innerWidth, H = innerHeight, tall = W < H, camZ = lobbyZ();
    const f = H/2/Math.tan(lobbyFov*DEG/2), center = W/2 - (W > 900 ? 96 : 0);                 // 96: 넓은 화면의 화면 밀림 (app.js)
    let z, left, right, size = 1;
    if (tall){
      /* 세로 화면: 데스크 아래 빈 바닥의 왼쪽. 오른쪽 아래 메뉴를 피하고, 윗선은 데스크 윗면보다 낮게 */
      const mid = H*.47;                                                          // 화면 중심의 높이 (세로 화면은 3% 위: app.js 의 lift)
      const floor = Math.min(H*.855, H-118), d = 1.55*f/Math.max(floor - mid - .018*f, 60);
      const desk = mid + (.69/(camZ+1.6) + .018)*f, under = H < 700 ? 36 : 10;      // 작은 화면은 조작 버튼 아래로
      const high = 1.55 - d*((desk+under - mid)/f - .018);
      z = camZ - d; size = clamp(high/STAND.top, .4, 1);
      left = 8; right = W - 150 - 20;
    } else {
      /* 가로 화면: 접수원 왼쪽 앞 */
      z = H <= 520 ? -1.0 : -.85;
      size = .94; left = 28; right = center + (android.root.position.x - .27)*f/(camZ - android.root.position.z);
    }
    const k = f/(camZ - z), room = Math.max(right-left, 60)/k;                                   // k: 그 거리에서 1m 의 화면 길이
    size = clamp(Math.min(size, room/(n*STAND.wide + (n-1)*.05)), .4, 1);
    const wide = STAND.wide*size, step = Math.max(Math.min(wide + .16*size, n > 1 ? (room-wide)/(n-1) : 0), wide);
    const used = wide + step*(n-1), start = left/k - center/k + Math.max(room-used, 0)*(tall ? 0 : .65);
    this.stands.forEach((s,i) => {
      const x = start + wide/2 + step*i;
      s.position.set(x, 0, z); s.scale.setScalar(size); s.rotation.y = Math.atan2(-x, camZ - z)*.6;
    });
  },

  buildDisplay(g){
    const items = liveBanners('slideBanners'); if (!items.length) return;
    const { x, y, z, w, h } = SCREEN, d = new THREE.Group(); d.position.set(x,y,z); g.add(d);
    decal(d, w*1.35, h*1.55, additive('#3fb8ff',.18), 0,0,-.05, 0);
    mesh(d, roundedSlab(w+.07, h+.07, .07, .022, .006), M.black).castShadow = true;
    mesh(d, new THREE.BoxGeometry(w*.6,.008,.01), M.cyan, 0, -h/2-.047, .01);
    const textures = items.map(item => this.face(item, 1024, 768));
    const mat = slideMaterial(textures[0], textures[1 % textures.length], 16/9);     // 16/9: 잘라내지 않음
    const screen = plane(d, w,h, mat, 0,0,.0365);
    screen.userData.act = 'slide'; clickables.push(screen);
    this.display = { group:d, items, textures, mat, i:0, wait:0, move:null, playing:!REDUCED };
  },
  current(){ return this.display.items[this.display.i]; },
  /* dir: 1 은 오른쪽에서, -1 은 왼쪽에서 들어온다 */
  slide(dir){
    const S = this.display; if (!S || S.items.length < 2) return;
    const n = S.items.length, from = S.i, to = (from + dir + n) % n, u = S.mat.uniforms;
    S.i = to; S.wait = 0; S.move = { dir, k:0 };
    u.mapA.value = S.textures[dir > 0 ? from : to]; u.mapB.value = S.textures[dir > 0 ? to : from];
    u.mixv.value = dir > 0 ? 0 : 1;
  },
  update(dt){
    for (const s of this.stands) s.visible = Meet.k < .35;                // 접수원을 가까이 볼 때는 앞을 비운다
    const S = this.display; if (!S) return;
    const u = S.mat.uniforms;
    if (S.move){
      S.move.k += dt/(REDUCED ? .001 : SLIDE_MOVE); const k = smooth(S.move.k);
      u.mixv.value = S.move.dir > 0 ? k : 1-k;
      if (S.move.k >= 1){ S.move = null; u.mapA.value = S.textures[S.i]; u.mixv.value = 0; }
    } else if (S.playing && S.items.length > 1 && STATE.intro > 4.9 && STATE.zone < .3 && !Meet.on && !Modal.isOpen){
      S.wait += dt; if (S.wait >= SLIDE_SEC) this.slide(1);
    }
  }
};
