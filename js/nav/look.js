'use strict';
/* 둘러보기: 드래그로 바꾸는 시선. 이동 방식과 상관없이 함께 쓴다 */
const Look = {
  yaw:0, pitch:0, vy:0, vp:0, recenter:false,
  turn(dy, dp){ this.yaw += dy; this.pitch = clamp(this.pitch + dp, -.42, .46); },
  stop(){ this.vy = this.vp = 0; },
  reset(){ this.yaw = this.pitch = this.vy = this.vp = 0; this.recenter = false; },
  /* 손을 뗀 뒤의 미끄러짐, 또는 정면으로 되돌리기 */
  update(dt, dragging){
    if (this.recenter){ const k = Math.exp(-dt*5); this.yaw *= k; this.pitch *= k; if (Math.abs(this.yaw)+Math.abs(this.pitch) < .002) this.reset(); }
    else if (!dragging){ this.turn(this.vy*dt, this.vp*dt); const k = Math.exp(-dt*7); this.vy *= k; this.vp *= k; }
  }
};
