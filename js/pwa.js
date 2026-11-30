'use strict';
/* 웹앱: 서비스 워커(sw.js)를 켠다. 설치 정보(manifest)가 있는 정식 홈페이지에서만 동작한다 */
if ('serviceWorker' in navigator && location.protocol !== 'file:' && document.querySelector('link[rel="manifest"]')){
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.info('웹앱 기능을 켜지 못했습니다.', err.message));
    /* 처음 방문에서 받은 파일도 보관해 두면, 다음에는 연결이 없어도 열린다 */
    setTimeout(() => navigator.serviceWorker.ready.then(reg => {
      const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map(r => r.name)];
      if (reg.active) reg.active.postMessage({ keep:[...new Set(urls)] });
    }), 6000);
  });
}
