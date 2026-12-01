'use strict';
/* 동선: 위치 값 s (0 로비 ~ 1 전시장, 이동 중에는 소수) → 카메라.
   로비 → 오른쪽 입구 → 통로 → 내리막길 → 단상에 올라 가운데에 닿기 전에 멈춘다 */
const lobbyZ = () => innerWidth < innerHeight ? 4.2 : 3.2;
const EYE = 1.55;
/* 발밑 높이 (로비 바닥이 0) */
function floorAt(x, z){
  const lz = (x - HALL.x)*Math.sin(HALL.yaw) + (z - HALL.z)*Math.cos(HALL.yaw);       // 전시장 가운데에서 입구 쪽으로 잰 거리
  if (z > -12 || lz >= HALL.rampTop) return 0;
  if (lz >= HALL.rampFoot) return lerp(HALL.y, 0, (lz - HALL.rampFoot)/(HALL.rampTop - HALL.rampFoot));
  const half = HALL.daisH/2, edge = HALL.daisR;
  return HALL.y + half*smooth((edge+.75 - lz)/.45) + half*smooth((edge+.2 - lz)/.45);   // 두 단 오르기
}
/* 지나는 점: [x, z, 좌우 방향(°), 위아래 시선(°)] */
function route(){
  const yaw = HALL.yaw/DEG;
  const at = (lz, pitch) => { const w = hallWorld(0,0,lz); return [w[0], w[2], yaw, pitch]; };
  const pts = [[0,lobbyZ(),0,1], [2.4,2.1,-29,0], [4.7,.4,-22,0], [5.45,-3.0,-1,0], [5.45,-8,0,0], [5.45,-12.4,2,-1],
    at(52.5,-6), at(44,-11), at(33,-12), at(24,-9), at(16,-4), at(12.2,-3), at(hallStop(),-1.7)];
  const len = [0]; for (let i=1;i<pts.length;i++) len.push(len[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
  return { pts, len };
}
function samplePath(path, k){
  const { pts, len } = path, s = k*len[len.length-1]; let i = 0; while (i < pts.length-2 && s > len[i+1]) i++;
  const t = clamp((s-len[i])/(len[i+1]-len[i]),0,1), p0 = pts[Math.max(i-1,0)], p1 = pts[i], p2 = pts[i+1], p3 = pts[Math.min(i+2,pts.length-1)];
  return [0,1,2,3].map(n => catmull(p0[n],p1[n],p2[n],p3[n],t));
}
function pose(s){
  if (s <= 1e-6) return { x:0, y:0, z:lobbyZ(), yaw:0, pitch:.018, zf:0 };
  const k = clamp(s,0,1), p = samplePath(route(), k);
  return { x:p[0], y:floorAt(p[0],p[1]), z:p[1], yaw:p[2]*DEG, pitch:p[3]*DEG, zf:k };
}
