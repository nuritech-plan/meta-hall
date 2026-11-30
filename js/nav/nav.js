'use strict';
/* 이동 방식 관리.
   방식 하나는 아래 기능을 가진 객체다. 지금은 'tour'(스크롤 관람, tour.js) 하나이고,
   화살표로 직접 걷는 방식은 nav/walk.js 를 만들어 NAV.register('walk', Walk) 로 붙인다.
     update(dt, held) → { x, z, yaw, zf }   매 장면의 카메라 위치와 방향, 구역
     scroll(amount)                          휠·위아래 밀기
     key(event)                              키보드
     canLook()                               드래그로 둘러볼 수 있는 상태인지
     destination                             메뉴에서 강조할 위치 번호
     enter() / leave()                       (선택) 방식이 바뀔 때 */
const NAV = {
  modes:{}, active:null,
  register(name, mode){ this.modes[name] = mode; if (!this.active) this.active = mode; },
  use(name){
    const next = this.modes[name]; if (!next || next === this.active) return;
    if (this.active.leave) this.active.leave();
    this.active = next; if (next.enter) next.enter(); bus.emit('mode', name);
  }
};
