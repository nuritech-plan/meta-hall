'use strict';
/* 접수원 가까이 보기 */
const Meet = {
  on:false, k:0,
  set(on){
    if (this.on === on) return;
    this.on = on; document.body.classList.toggle('meet', on);
    if (on){ Look.reset(); Tour.charge = 0; }
    const b = $('#meet'); b.setAttribute('aria-pressed', on); b.textContent = on ? '로비 전체 보기' : '알림';
    if (on) Reception.greet();
    bus.emit('meet', on);
  },
  /* 카메라 값 cam 을 접수원 앞 위치 쪽으로 부드럽게 섞고, 섞인 정도(0~1)를 돌려준다 */
  blend(cam, dt){
    this.k += ((this.on ? 1 : 0) - this.k) * (REDUCED ? 1 : 1 - Math.exp(-dt*3.2));
    const k = this.k < .001 ? 0 : this.k;
    if (k){
      const a = android.root.position, tall = innerWidth < innerHeight;
      const cx = a.x + (tall ? 0 : .2), cz = a.z + (tall ? 2.3 : 1.95), cy = 1.62;
      cam.x = lerp(cam.x,cx,k); cam.z = lerp(cam.z,cz,k); cam.y = lerp(cam.y,cy,k);
      cam.yaw = lerp(cam.yaw, Math.atan2(cx-a.x, cz-a.z), k); cam.pitch = lerp(cam.pitch, Math.atan2(1.34-cy, Math.hypot(cx-a.x, cz-a.z)), k);
    }
    return k;
  }
};
