'use strict';
/* 동작 설정. 전시물·인사말·알림 같은 "내용"은 관리 페이지(admin/)에서 data/content.json 에 저장한다 */
const CONFIG = {
  contentUrl: 'data/content.json',
  scroll: { wheel:500, touch:.38 },          // 다음 칸으로 넘어가는 데 필요한 양 (휠은 px, 터치는 화면 높이 비율)
  /* 평균 초당 화면 수가 smoothFps, liteFps, lowFps 보다 낮으면 단계적으로 가볍게. maxPixels 는 고해상도 화면에서 그리는 점의 수 상한 (engine/performance.js) */
  performance: { smoothFps:50, liteFps:45, lowFps:30, maxPixels:3200000 }
};
