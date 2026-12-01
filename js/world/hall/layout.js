'use strict';
/* 전시장의 위치와 크기. 이동 경로(nav/paths.js)와 전시장 도형이 함께 쓴다.
   전시장 안의 좌표: 원점은 바닥 가운데, +z 가 입구 쪽 */
const HALL = {
  x:-.2, y:-32/3, z:-67.7,       // 전시장 바닥 가운데의 위치 (로비 바닥이 y=0)
  yaw:6.18*Math.PI/180,          // 입구가 로비 오른쪽 통로를 향하도록 돌린 각도
  R:60, H:32,                    // 돔의 바닥 반지름과 높이. 입구(로비 바닥 높이)는 높이의 1/3
  rampTop:52.5, rampFoot:22,     // 내리막길의 위끝과 아래끝 (가운데에서의 거리)
  daisR:10.8, daisH:.45,         // 가운데 낮은 원형 단상
  stopWide:9.2, stopTall:10.2     // 두 번째 이동 지점: 가로 화면 / 세로 화면
};
const hallStop = () => innerWidth < innerHeight ? HALL.stopTall : HALL.stopWide;
/* 전시장 안 좌표 → 전체 좌표 */
function hallWorld(x, y, z){
  const c = Math.cos(HALL.yaw), s = Math.sin(HALL.yaw);
  return [HALL.x + x*c + z*s, HALL.y + y, HALL.z - x*s + z*c];
}
