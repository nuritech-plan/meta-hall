'use strict';
/* 설명창(프롬프터): 고른 발표물의 글이 천천히 위로 흐른다.
   손가락·마우스로 위아래로 밀 수 있고, 누르고 있는 동안은 불투명해지며 흐름이 멈춘다 */
const Prompter = {
  SPEED:8.5,          // 저절로 흐르는 빠르기 (px/초)
  pos:0, wait:0, drag:null, v:0, flash:0, open:false,
  get width(){ return this.open ? this.box.offsetWidth : 0; },
  max(){ return Math.max(this.inner.offsetHeight - this.view.clientHeight*.55, 0); },
  show(i){
    const e = CONTENT.exhibits[i];
    $('#ptitle').textContent = e.title; $('#pwho').textContent = e.presenter;
    const text = $('#ptext'); text.textContent = '';
    e.text.split(/\n{2,}/).forEach(t => { const p = document.createElement('p'); p.textContent = t; text.appendChild(p); });
    this.box.hidden = false; this.open = true; this.pos = 0; this.v = 0; this.wait = 2.2; this.release(); this.apply();
  },
  hide(){ this.open = false; this.box.hidden = true; this.release(); },
  apply(){ this.pos = clamp(this.pos, 0, this.max()); this.inner.style.transform = `translateY(${(-this.pos).toFixed(1)}px)`; },
  release(){ this.drag = null; this.flash = 0; this.box.classList.remove('hold'); },
  update(dt){
    if (!this.open) return;
    if (this.flash > 0 && !this.drag){ this.flash -= dt; if (this.flash <= 0) this.box.classList.remove('hold'); }
    if (this.drag) return;
    if (Math.abs(this.v) > 8){ this.pos += this.v*dt; this.v *= Math.exp(-dt*4); this.apply(); this.wait = 1.6; return; }
    if (this.wait > 0){ this.wait -= dt; return; }
    if (!REDUCED && this.pos < this.max()){ this.pos += this.SPEED*dt; this.apply(); }
  },
  /* 휠·방향키로 넘길 때도 잠깐 불투명하게 */
  nudge(dy){ this.pos += dy; this.v = 0; this.wait = 1.8; this.flash = .9; this.box.classList.add('hold'); this.apply(); },
  bind(){
    this.box = $('#prompter'); this.view = $('#pbody'); this.inner = $('#pinner');
    $('#pclose').addEventListener('click', () => Stage.clear());
    $('#pfeel').addEventListener('click', () => PostitUI.open(Stage.selected));
    this.box.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || this.drag) return;
      this.drag = { id:e.pointerId, y:e.clientY, t:e.timeStamp }; this.v = 0; this.flash = 0; this.box.classList.add('hold');
      try { this.box.setPointerCapture(e.pointerId); } catch (err){}
    });
    this.box.addEventListener('pointermove', e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      const dy = d.y - e.clientY, dt = Math.max(e.timeStamp - d.t, 8)/1000;
      d.y = e.clientY; d.t = e.timeStamp; this.pos += dy; this.v = clamp(dy/dt, -1400, 1400); this.apply();
    });
    const up = e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      if (e.timeStamp - d.t > 90) this.v = 0;
      this.drag = null; this.wait = 1.6; this.box.classList.remove('hold');       // 손을 떼면 다시 투명하게
    };
    this.box.addEventListener('pointerup', up); this.box.addEventListener('pointercancel', up);
    this.box.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); this.nudge(e.deltaY*(e.deltaMode === 1 ? 33 : 1)); }, { passive:false });
    this.view.addEventListener('keydown', e => {
      const step = { ArrowDown:40, ArrowUp:-40, PageDown:160, PageUp:-160, ' ':160 }[e.key];
      if (step){ e.preventDefault(); this.nudge(step); }
    });
    bus.on('select', i => { if (i >= 0) this.show(i); else this.hide(); });
  }
};
