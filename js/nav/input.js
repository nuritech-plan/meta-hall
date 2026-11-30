'use strict';
/* 휠·마우스·터치·키보드 입력을 받아 지금의 이동 방식에 넘긴다 */
const Input = {
  mouse:{ x:0, y:0 },          // 접수원이 바라볼 마우스 위치 (-1~1)
  drag:null,
  get held(){ return { drag:!!this.drag, scroll:!!this.drag && this.drag.mode === 'scroll' }; }
};
/* 크게 본 발표물을 두 손가락으로 벌려 확대한다 */
const Pinch = {
  pts:new Map(), dist:0,
  down(e){ this.pts.set(e.pointerId, [e.clientX,e.clientY]); this.dist = this.span(); },
  span(){ if (this.pts.size < 2) return 0; const [a,b] = [...this.pts.values()]; return Math.hypot(a[0]-b[0], a[1]-b[1]); },
  move(e){
    if (!this.pts.has(e.pointerId)) return false;
    this.pts.set(e.pointerId, [e.clientX,e.clientY]);
    if (this.pts.size < 2) return false;
    const d = this.span(); if (this.dist > 20 && d > 20) Stage.zoomBy(d/this.dist); this.dist = d; return true;
  },
  up(e){ this.pts.delete(e.pointerId); this.dist = this.span(); }
};
function bindInput(){
  const track = $('#track');
  document.querySelectorAll('#menu button[data-go], #topbar button[data-go]').forEach(b => b.addEventListener('click', () => jumpTo(+b.dataset.go)));
  document.querySelectorAll('button[data-ex]').forEach(b => b.addEventListener('click', () => { if (!Tour.trip && Tour.at === LAST) Stage.select(+b.dataset.ex); }));
  $('#meet').addEventListener('click', () => { STATE.intro = Math.max(STATE.intro, 99); Meet.set(!Meet.on); });
  const sound = $('#sound'), showSound = () => { const t = Voice.on ? '음성 안내 끄기' : '음성 안내 켜기'; sound.classList.toggle('off', !Voice.on); sound.setAttribute('aria-label', t); sound.title = t; };
  Voice.load(); showSound();
  sound.addEventListener('click', () => {
    Voice.unlocked = true;
    const on = Voice.toggle(); showSound();
    if (!on || Tour.trip) return;
    if (Stage.selected >= 0) Voice.exhibit(Stage.selected); else if (Tour.at) Voice.hall(); else Reception.greet();       // 켜면 지금 있는 곳의 안내를 다시 들려준다
  });
  /* 화면을 처음 누르면 소리를 낼 수 있게 된다 */
  ['pointerup','touchend','keydown'].forEach(type => addEventListener(type, e => { if (!sound.contains(e.target)) Voice.unlock(); }, true));

  addEventListener('keydown', e => {
    if (Modal.isOpen){ if (e.key === 'Escape') Modal.close(); return; }
    if (e.key === 'Escape' && Meet.on) return Meet.set(false);
    if (e.key === 'Escape' && Stage.selected >= 0) return Stage.clear();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target.closest ? e.target : null;
    if (el && (e.key === ' ' || e.key === 'Enter') && el.closest('button,a')) return;
    if (el && el.closest('[data-scroll]')) return;            // 알림 목록 안에서는 목록을 스크롤
    if (Stage.selected >= 0){                                   // 크게 본 발표물은 방향키로 돌리고 +, - 로 확대
      const turn = { ArrowLeft:[-.18,0], ArrowRight:[.18,0], ArrowUp:[0,-.14], ArrowDown:[0,.14] }[e.key];
      if (turn){ e.preventDefault(); Stage.rotate(...turn); }
      else if (e.key === '+' || e.key === '=') Stage.zoomBy(1.1); else if (e.key === '-') Stage.zoomBy(1/1.1);
      return;
    }
    NAV.active.key(e);
  });

  /* 휠·트랙패드: 세로는 이동 방식에, 가로는 둘러보기. 이동을 일으킨 스크롤의 남은 관성은 버린다 */
  const wheel = { last:0, ax:0, ay:0, locked:false };
  addEventListener('wheel', e => {
    if (Modal.isOpen || e.ctrlKey || (e.target.closest && e.target.closest('[data-scroll]'))) return;
    e.preventDefault();
    if (Stage.selected >= 0){ Stage.zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode === 1 ? 33 : 1),-150,150)*.0016)); return; }
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1, dx = e.deltaX*unit, dy = e.deltaY*unit;
    const now = e.timeStamp, moving = () => !!NAV.active.trip;
    if (now - wheel.last > 200){ wheel.locked = false; wheel.ax = wheel.ay = 0; }
    wheel.last = now; wheel.ax = wheel.ax*.8 + Math.abs(dx); wheel.ay = wheel.ay*.8 + Math.abs(dy);
    if (moving()) wheel.locked = true;
    if (wheel.locked) return;
    if (wheel.ax > wheel.ay){ if (NAV.active.canLook()) Look.turn(-clamp(dx,-150,150)*.0022, 0); }
    else NAV.active.scroll(clamp(dy,-150,150)/CONFIG.scroll.wheel);
  }, { passive:false });

  /* 마우스 드래그·터치: 둘러보기. 터치에서 처음 움직임이 뚜렷한 세로일 때만 스크롤로 본다 */
  const onStage = (t, type) => t === track || t === $('#gl') || t === document.body || t === document.documentElement || (type === 'touch' && $('#card').contains(t));
  let hoverAt = 0;
  addEventListener('pointerdown', e => {
    if (Stage.selected >= 0 && onStage(e.target, e.pointerType) && !Modal.isOpen) Pinch.down(e);
    const d = Input.drag;
    if (d && e.pointerId !== d.id) return;
    if (!e.isPrimary || e.button > 0 || Modal.isOpen || !onStage(e.target, e.pointerType)) return;
    Look.stop(); Look.recenter = false;
    Input.drag = { id:e.pointerId, type:e.pointerType, x:e.clientX, y:e.clientY, lx:e.clientX, ly:e.clientY, lt:e.timeStamp, mode:null };
    if (e.target.setPointerCapture) try { e.target.setPointerCapture(e.pointerId); } catch(_){}
  });
  addEventListener('pointermove', e => {
    if (Pinch.move(e)){ if (Input.drag) Input.drag.mode = 'pinch'; return; }
    if (e.pointerType === 'mouse'){ Input.mouse.x = e.clientX/innerWidth*2-1; Input.mouse.y = e.clientY/innerHeight*2-1; }
    const d = Input.drag;
    if (!d || e.pointerId !== d.id){
      /* 누를 수 있는 곳의 손가락 모양 표시. 검사는 0.1초에 한 번이면 충분하다 */
      if (e.pointerType === 'mouse' && e.target === track && e.timeStamp - hoverAt > 100){ hoverAt = e.timeStamp; track.style.cursor = !NAV.active.trip && pick(e) ? 'pointer' : 'grab'; }
      return;
    }
    if (!d.mode){
      const tx = e.clientX - d.x, ty = e.clientY - d.y;
      if (Math.hypot(tx,ty) < 10) return;
      d.mode = Stage.selected >= 0 ? 'turn' : d.type !== 'mouse' && Math.abs(ty) > Math.abs(tx)*1.4 ? 'scroll' : 'look';
    }
    const dx = e.clientX - d.lx, dy = e.clientY - d.ly, dt = Math.max(e.timeStamp - d.lt, 8)/1000;
    d.lx = e.clientX; d.ly = e.clientY; d.lt = e.timeStamp;
    if (d.mode === 'done' || d.mode === 'pinch') return;                        // 한 번 밀어서는 한 칸만
    if (d.mode === 'turn'){ track.style.cursor = 'grabbing'; Stage.rotate(dx*.0095, dy*.0075); return; }
    if (d.mode === 'scroll'){ NAV.active.scroll(-dy/Math.max(220, innerHeight*CONFIG.scroll.touch)); if (NAV.active.trip) d.mode = 'done'; return; }
    track.style.cursor = 'grabbing';
    if (!NAV.active.canLook()) return;
    const v = camera.fov*DEG, h = 2*Math.atan(Math.tan(v/2)*camera.aspect), a = dx*h/innerWidth*1.2, b = dy*v/innerHeight;
    Look.turn(a, b); Look.vy = clamp(a/dt,-2.5,2.5); Look.vp = clamp(b/dt,-1.5,1.5);
  });
  const release = e => {
    Pinch.up(e);
    const d = Input.drag; if (!d || e.pointerId !== d.id) return;
    Input.drag = null; track.style.cursor = '';
    if (e.type === 'pointercancel' || e.timeStamp - d.lt > 90) Look.stop();
    if (e.type === 'pointercancel' || d.mode || !onStage(e.target)) return;
    if (Meet.on) return Meet.set(false);
    const obj = pick(e); if (obj) activate(obj);
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('resize', resize);
}
