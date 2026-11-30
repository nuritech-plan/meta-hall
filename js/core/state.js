'use strict';
/* 여러 파일이 함께 쓰는 상태와, 파일끼리 직접 얽히지 않게 해 주는 알림 통로 */
const STATE = {
  intro: REDUCED ? 99 : 0,   // 입장 연출이 시작된 뒤 지난 시간(초)
  started: false,
  hurry: false,              // 입장 중에 스크롤하면 빠르게 넘긴다
  zone: 0                    // 지금 있는 구역 (0 로비 ~ 4 포트폴리오, 이동 중에는 소수)
};
/* 알림 이름: 'depart'(출발, 목적지 번호) 'arrive'(도착, 위치 번호) 'meet'(접수원 보기 켜짐/꺼짐) 'mode'(이동 방식 이름) */
const bus = {
  map: new Map(),
  on(name, fn){ if (!this.map.has(name)) this.map.set(name, []); this.map.get(name).push(fn); },
  emit(name, data){ (this.map.get(name) || []).forEach(fn => fn(data)); }
};
