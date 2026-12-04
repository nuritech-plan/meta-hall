'use strict';
/* 시작과 매 장면 갱신 */
let deep = null, prevT = 0, clockT = 0, shift = 0, androidShadow = null, needsDraw = true, away = false, greeted = false, lobbyFov = 50, hallFov = 50;

/* 접수원 자리. 세로 화면은 왼쪽에 말풍선이 들어갈 폭이 생기도록 가운데 쪽에 선다 */
function placeAndroid(){
  if (!android) return;
  const x = innerWidth < innerHeight ? -.56 : -.95;
  android.root.position.x = x; if (androidShadow) androidShadow.position.x = x;
}
function resize(){
  renderer.setPixelRatio(Perf.pixelRatio()); renderer.setSize(innerWidth, innerHeight, false);
  const a = innerWidth/innerHeight; camera.aspect = a;
  /* 시야각이 좁을수록 크게 보인다. 휴대폰(세로, 낮은 가로)은 좁혀서 크게 */
  lobbyFov = a < 1 ? Math.min(70, 2*Math.atan(Math.tan(25*DEG)/a)/DEG) : innerHeight <= 520 ? 43 : a < 1.4 ? 58 : 50;
  hallFov = a < 1 ? 76 : innerHeight <= 520 ? 50 : a < 1.4 ? 62 : 55;
  Stage.layout();
  camera.fov = lobbyFov;
  camera.updateProjectionMatrix();
  placeAndroid(); Banners.place(); Reception.layout();
  const s = Math.min(.45, 720/innerWidth);      // 반사는 흐리게 보이므로 작게 그린다
  mirrorRT.setSize(Math.max(2,Math.round(innerWidth*s)), Math.max(2,Math.round(innerHeight*s)));
  Reception.size = null; needsDraw = true;
}
function frame(now){
  requestAnimationFrame(frame);
  const raw = (now - prevT)/1000, dt = Math.min(raw || .016, .05); prevT = now; clockT += dt;
  if (document.hidden) return;
  step(dt);
  if (!Modal.isOpen) Perf.sample(raw);
}
function step(dt){
  const P = NAV.active.update(dt, Input.held); STATE.zone = P.zf; TIME.value = REDUCED ? 0 : clockT;
  const cam = { x:P.x, y:P.y + EYE, z:P.z, yaw:P.yaw, pitch:P.pitch };
  const focus = Stage.focus;
  cam.pitch = lerp(cam.pitch, Math.atan2(Stage.centerY - HALL.daisH - EYE, hallStop()), focus*clamp(P.zf,0,1));          // 커진 발표물을 올려다본다

  /* 입장: 유리문이 열리고 걸어 들어온다 */
  if (STATE.started) STATE.intro += dt*(STATE.hurry && STATE.intro < 4.9 ? 3 : 1);
  const intro = STATE.intro;
  if (intro < 5){
    doors.forEach(d => d.g.position.x = d.s*(.85 + 1.64*smoother((intro-.7)/1.5)));
    if (P.zf < 1){ const k = smoother((intro-1.25)/3.5), w = 1 - clamp(P.zf*3,0,1); cam.z += (13.5-lobbyZ())*(1-k)*w; cam.y += Math.sin(k*PI*10)*.014*Math.sin(k*PI)*w; }
  } else doors.forEach(d => d.g.position.x = d.s*2.49);
  if (!greeted && intro > 4.35 && P.zf < .2){ greeted = true; Reception.greet(); }
  if (P.zf > .8) away = true; else if (away && !NAV.active.trip && P.zf < .08){ away = false; Reception.greet(); }

  const mk = Meet.blend(cam, dt), par = REDUCED ? 0 : 1;
  camera.position.set(cam.x, cam.y, cam.z);
  if (P.zf > .6) cam.y += NAV.active.trip && !REDUCED ? Math.sin(P.zf*PI*44)*.012*Math.sin(clamp((P.zf-.6)/.4,0,1)*PI) : 0;
  /* 크게 볼 때는 둘러보던 시선과 화면 밀림을 풀어, 발표물이 정확히 화면 가운데에 오게 한다 */
  const free = (1-mk)*(1 - focus*clamp(P.zf,0,1)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  camera.rotation.set(cam.pitch + Look.pitch*free, cam.yaw + (focus ? wrap(Look.yaw)*free : Look.yaw*(1-mk)), 0);
  /* 메뉴나 알림창에 가리지 않도록 화면 중심을 옮긴다 */
  const tall = innerWidth < innerHeight, wide = innerWidth > 900 && intro > 4.2;
  const menuShift = wide ? lerp(96, 0, clamp(P.zf*4,0,1))*(1-mk) : 0;
  const newsShift = Reception.panel && !tall ? Reception.shift*mk : 0;
  shift += (menuShift + newsShift - shift) * Math.min(dt*2.5,1);
  const inHall = clamp(P.zf,0,1);
  camera.fov = lerp(lobbyFov, hallFov, smooth((inHall-.4)/.6));
  const lift = (tall ? .03 + .01*inHall : innerHeight > 520 ? .02*inHall : 0)*(1-focus);
  camera.setViewOffset(innerWidth, innerHeight, shift*(1-focus), innerHeight*lift, innerWidth, innerHeight);

  applyLights(P.zf);
  zones[0].forEach(o => o.visible = P.zf < .6); zones[1].forEach(o => o.visible = P.zf > .002 || intro > 4);
  deep.visible = camera.position.z < -1.5 || P.zf > .5;          // 단상과 발표물은 로비에서는 통로 바닥에 가려 보이지 않는다
  android.update(dt, clockT, clamp((Input.mouse.x + .35)*.8,-1,1)*par, Input.mouse.y*par);
  tickers.forEach(t => { if (Math.abs(t.zone - P.zf) < .98) t.fn(dt); });

  Banners.update(dt);

  HUD.update(P.zf);
  camera.updateMatrixWorld();
  Reception.bubble(dt);
  BannerUI.place();
  Prompter.update(dt);
  Callouts.update();

  if (Modal.isOpen && !needsDraw && !PostitUI.docked) return;          // 크게 보기 창이 덮고 있으면 다시 그리지 않는다 (벽을 보이는 포스트잇 창은 예외)
  needsDraw = false;
  if (P.zf < .6 && !NAV.active.trip && Perf.shadowDue(android.bowing)) renderer.shadowMap.needsUpdate = true;     // 걷는 동안은 그대로 둔다
  /* 반사: 로비에서는 바닥, 전시장에 올라서면 단상 */
  const mirror = !reflectOn ? null : P.zf < .5 ? false : P.zf > .9 ? true : null;
  if (mirror === null) floorFx.visible = hallFx.visible = false; else renderMirror(mirror);
  PostitView.shoot();                              // 포스트잇 모아보기의 전시물 그림: 본 화면을 그리기 직전에 한쪽 귀퉁이에 그려 복사한다
  renderer.render(scene, camera);
}

/* 3D 를 열 수 없을 때의 글 화면 */
function fail(msg){
  ['#loader','#gl','#track','#menu','#tools','#hint','#card','#bubble','#topbar','#modal','#news','#prompter','#postit','#pview','#callouts','#mbHero','#mbBg','#mbModal','#mbViewer'].forEach(s => { const el = $(s); if (el) el.remove(); });
  const C = CONTENT || DEFAULT_CONTENT;
  const d = document.createElement('div'); d.id = 'fallback';
  const add = (tag, text) => { const el = document.createElement(tag); el.textContent = text; d.appendChild(el); };
  add('h1',C.names.event); add('p',msg);
  C.exhibits.forEach(e => { add('h2',e.title); add('p',e.presenter); e.text.split(/\n{2,}/).forEach(t => add('p',t)); });
  document.body.appendChild(d); document.documentElement.style.overflow = document.body.style.overflow = 'auto';
}
/* 캔버스에 쓰는 글자의 글꼴 조각을 미리 받도록, 화면에 나올 수 있는 글자를 모은다 */
async function fontSample(){
  const scripts = [...document.scripts], parts = [JSON.stringify(CONTENT), document.body.textContent, ...scripts.map(s => s.textContent)];
  const files = scripts.map(s => s.getAttribute('src')).filter(u => u && /^js\//.test(u));
  parts.push(...await Promise.all(files.map(u => fetch(u).then(r => r.ok ? r.text() : '').catch(() => ''))));
  return [...new Set(parts.join('').match(/[^\x00-\x1f]/gu))].join('');
}
/* 등록한 이름 네 가지를 화면의 글에 적용한다 (3D 안의 간판은 각 파일에서 CONTENT.names 로 그린다) */
function applyNames(){
  const N = CONTENT.names, set = (sel, attr, v) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, v); };
  document.title = `${N.hall} · ${N.event}`;
  set('meta[name="description"]', 'content', `${N.hall} — ${N.event}${N.sub.trim() ? ' · ' + N.sub.trim() : ''}`);
  set('meta[name="apple-mobile-web-app-title"]', 'content', N.hall);
  set('#gl', 'aria-label', `3D 가상 ${N.venue}`);
  $('#loader b').textContent = N.hall;
  $('#menu strong').textContent = N.venue; $('#menu span').textContent = N.hall.toUpperCase();
  NAMES[1] = N.venue;
}
const within = (promise, ms) => Promise.race([promise, new Promise(r => setTimeout(r, ms))]);
async function boot(){
  const progress = async (v, msg) => { $('#prog').style.width = v+'%'; if (msg) $('#lmsg').textContent = msg; await new Promise(r=>setTimeout(r,30)); };
  try {
    await loadContent(); applyNames();
    if (!window.THREE) return fail('3D 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.');
    await progress(8);
    if (document.fonts){
      const faces = ['400 40px "IBM Plex Sans KR"','500 40px "IBM Plex Sans KR"','600 40px "IBM Plex Sans KR"','500 40px "Noto Serif KR"','300 40px "Jost"','400 40px "Jost"','500 40px "Jost"','600 40px "Jost"'];
      await within(fontSample().then(sample => Promise.all(faces.map(f => document.fonts.load(f,sample)))).catch(()=>{}), 4000);
    }
    setupRenderer(); await progress(18,'마감재를 고르고 있습니다');
    makeFxTextures(); makeMaterials(); setupEnvironment(); setupLights(); await progress(34,'로비를 짓고 있습니다');
    const group = () => { const g = new THREE.Group(); scene.add(g); return g; };
    const shell = group(); buildShell(shell);
    const lobby = group(); buildArtWall(lobby); buildCanopy(lobby); buildDesk(lobby); buildLounge(lobby); buildEntrance(lobby);
    await progress(55,'접수원이 출근하고 있습니다');
    android = buildAndroid(); android.root.scale.setScalar(1.05); android.root.position.set(-.95,0,-2.36); android.root.rotation.y = .17; lobby.add(android.root);
    androidShadow = contactShadow(lobby,-.95,-2.36,.9,.7,.4);
    await progress(66,'우주의 유리 돔을 짓고 있습니다');
    Banners.build(lobby); PostIts.build(lobby);
    const { hall, near, deep: stageDeep } = buildHall(); deep = stageDeep; await progress(90,'발표물을 올리고 있습니다');
    zones.push([lobby, shell, near],[hall]);     // 로비 쪽은 전시장에 들어서면 그리지 않는다
    await within(Promise.all(pendingImages), 6000);
    await progress(95,'조명을 켜고 있습니다');
    setupReflection(); Modal.bind(); Reception.bind(); BannerUI.bind(); Prompter.bind(); Callouts.bind(); PostitUI.bind(); HUD.tabs(); bindInput(); resize();
    renderer.compile(scene, camera); warmUp();
    await progress(100);
    requestAnimationFrame(t => { prevT = t; STATE.started = true; frame(t); $('#loader').classList.add('done'); setTimeout(()=>$('#loader').remove(), 900); });
    /* 시험·점검용 */
    window.NURI = { go:i=>jumpTo(i), pick:i=>Stage.select(i), step, pose, push:a=>Tour.scroll(a), setMeet:v=>Meet.set(v), greet:()=>Reception.greet(), scene:()=>scene,
      setIntro:v=>STATE.intro=v, jump:i=>{ Tour.trip = null; Tour.at = Tour.pos = i; Tour.charge = 0; Look.reset(); }, look:(y,p=0)=>{ Look.yaw = y; Look.pitch = p; },
      state:()=>({ at:Tour.at, pos:+Tour.pos.toFixed(3), moving:!!Tour.trip, charge:+Tour.charge.toFixed(2), yaw:+Look.yaw.toFixed(2), pitch:+Look.pitch.toFixed(2) }) };
  } catch (err){ console.error(err); fail('이 기기에서는 3D 화면을 열 수 없습니다. 최신 브라우저에서 다시 접속해 주세요.'); }
}
boot();
