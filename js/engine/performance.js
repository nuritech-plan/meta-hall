'use strict';
/* 저사양 기기 대응. 화면 모양에 영향이 없는 절약은 항상, 눈에 띌 수 있는 절약은 실제로 느릴 때만 켠다 */
const Perf = {
  count:0, sum:0, done:false, slow:false, tick:0,
  /* 시작 8초 뒤부터 150장면의 평균 속도를 한 번 재서 단계를 정한다 */
  sample(raw, clock){
    if (this.done || clock < 8 || raw > .5) return;
    this.sum += raw; if (++this.count < 150) return;
    this.done = true; const fps = this.count/this.sum;
    if (fps < CONFIG.performance.liteFps){ this.slow = true; document.body.classList.add('lite'); }      // 안내창의 흐림 효과 끔
    if (fps < CONFIG.performance.lowFps){ reflectOn = false; floorFx.visible = hallFx.visible = false; renderer.setPixelRatio(Math.min(ratio,1.1)); resize(); }
  },
  /* 그림자는 매번 다시 계산하지 않는다. 인사할 때는 매 장면, 평소(숨쉬기)에는 몇 장면에 한 번 */
  shadowDue(moving){ this.tick++; return this.tick < 30 || moving || this.tick % (this.slow ? 6 : 3) === 0; }
};
/* 불러오는 동안 모든 그림과 도형을 미리 그래픽 장치에 올려, 전시관에 처음 들어설 때의 끊김을 없앤다 */
function warmUp(){
  const textures = new Set(preloadTextures), culled = [];
  scene.traverse(o => {
    for (const m of [].concat(o.material || [])){
      for (const v of [m.map, m.emissiveMap]) if (v) textures.add(v);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value && u.value.isTexture && u.value !== (mirrorRT && mirrorRT.texture)) textures.add(u.value);
    }
    if (o.isMesh && o.frustumCulled){ o.frustumCulled = false; culled.push(o); }
  });
  if (renderer.initTexture) textures.forEach(t => renderer.initTexture(t));
  renderer.shadowMap.needsUpdate = true;
  if (reflectOn) renderMirror(false);
  renderer.render(scene, camera);
  culled.forEach(o => o.frustumCulled = true);
}
