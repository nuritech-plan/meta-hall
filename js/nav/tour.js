'use strict';
/* 이동 방식 '관람': 스크롤이 게이지를 채우면 다음 지점으로 걸어가고, 도착하면 멈춘다 */
const NAMES = ['로비','연구 발표 전시장'], LAST = NAMES.length-1;
const Tour = {
  at:0, pos:0, trip:null,     // 현재 칸, 보이는 위치, 이동 중 정보
  charge:0, idle:0,           // 게이지(-1~1)와 마지막 스크롤 뒤 지난 시간
  get destination(){ return this.trip ? this.trip.to : this.at; },
  canLook(){ return !this.trip && !Meet.on && Stage.selected < 0; },
  /* i 번째 위치로 이동 */
  go(i){
    i = clamp(i,0,LAST);
    STATE.intro = Math.max(STATE.intro, 99);
    if (Meet.on) Meet.set(false);
    this.charge = 0; Look.stop();
    const target = this.destination, yaw = Math.atan2(Math.sin(Look.yaw), Math.cos(Look.yaw));
    if (i === target){ if (!this.trip){ Look.yaw = yaw; Look.recenter = true; } return; }
    Look.recenter = false; Stage.clear();
    const d = Math.abs(i - this.pos);
    this.trip = { from:this.pos, to:i, t:0, dur: REDUCED ? .001 : 1.6 + d*7.4, yaw, pitch:Look.pitch };
    bus.emit('depart', i);
  },
  /* 스크롤 입력을 게이지에 쌓고, 가득 차면 한 칸 이동 */
  scroll(amount){
    if (this.trip || Modal.isOpen || Stage.selected >= 0) return;
    if (STATE.intro < 4.9){ STATE.hurry = true; return; }
    if ((amount > 0 && this.at === LAST && this.charge >= 0) || (amount < 0 && this.at === 0 && this.charge <= 0)){ this.charge = 0; return; }
    if (Meet.on) Meet.set(false);
    this.charge = clamp(this.charge + amount, this.at === 0 ? 0 : -1, this.at === LAST ? 0 : 1); this.idle = 0;
    if (Math.abs(this.charge) > .999) this.go(this.at + Math.sign(this.charge));
  },
  key(e){
    const step = { ArrowDown:.34, PageDown:.34, ' ':.34, ArrowUp:-.34, PageUp:-.34 }[e.key];
    if (step){ e.preventDefault(); if (!e.repeat) this.scroll(step); }
    else if (e.key === 'Home' || e.key === 'End'){ e.preventDefault(); this.go(e.key === 'Home' ? 0 : LAST); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !this.trip){ e.preventDefault(); Look.turn(e.key === 'ArrowLeft' ? .17 : -.17, 0); }
  },
  update(dt, held){
    const trip = this.trip;
    if (trip){
      trip.t += dt; const k = clamp(trip.t/trip.dur,0,1), r = 1 - smooth(trip.t/.7);
      this.pos = lerp(trip.from, trip.to, lerp(k, smoother(k), .85));
      Look.yaw = trip.yaw*r; Look.pitch = trip.pitch*r;
      if (k >= 1){ this.pos = this.at = trip.to; this.trip = null; Look.reset(); bus.emit('arrive', this.at); }
    } else {
      /* 다 채우지 않고 멈추면 게이지가 다시 비워진다 */
      this.idle += dt;
      if (this.charge && this.idle > 1.0 && !held.scroll) this.charge = Math.sign(this.charge)*Math.max(Math.abs(this.charge) - dt*1.4, 0);
      Look.update(dt, held.drag);
    }
    return pose(this.pos);
  }
};
NAV.register('tour', Tour);
/* 메뉴·로고에서 바로 이동: 어떤 이동 방식에 있든 관람 방식으로 돌아와 이동한다 */
function jumpTo(i){ NAV.use('tour'); Tour.go(i); }
