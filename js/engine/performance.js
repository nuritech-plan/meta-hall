'use strict';
/* 저사양 기기 대응. 화면 모양에 영향이 없는 절약은 항상, 눈에 띌 수 있는 절약은 실제로 느릴 때만 켠다 */
const Perf = {
  count:0, sum:0, wait:2, level:0, next:0, slow:false, tick:0,
  /* 그릴 점의 비율. 아주 큰 화면은 처음부터 점의 수를 제한하고, 느리면 단계에 따라 낮춘다 */
  pixelRatio(){
    const c = CONFIG.performance;
    const full = Math.min(devicePixelRatio || 1, 1.5, Math.max(Math.sqrt(c.maxPixels/(innerWidth*innerHeight)), 1));
    const floor = Math.min(full, 1);
    return this.level === 0 ? full : this.level === 1 ? Math.max(full*.8, floor) : this.level === 2 ? floor : floor*.85;
  },
  /* 입장이 끝난 뒤부터 계속, 90장면씩 평균 속도를 잰다. 느리면 한 단계씩만 낮추고 다시 올리지는 않는다.
     바꾸는 순간은 화면이 잠깐 멈출 수 있으므로 걷는 동안에는 미룬다 */
  sample(raw){
    if (this.next && !Tour.trip){ this.apply(this.next); return; }
    if (this.next || this.level >= 3 || STATE.intro < 6 || raw > .25) return;
    if (this.wait > 0){ this.wait -= raw; return; }
    this.sum += raw; if (++this.count < 90) return;
    const fps = this.count/this.sum, c = CONFIG.performance; this.count = this.sum = 0;
    if (fps < c.lowFps) this.next = 3;
    else if (fps < [c.smoothFps, c.liteFps, c.lowFps][this.level]) this.next = this.level + 1;
  },
  apply(level){
    this.level = level; this.next = 0; this.wait = 2;
    this.slow = true; document.body.classList.add('lite');                          // 안내창의 흐림 효과 끔
    if (level === 3){ reflectOn = false; floorFx.visible = hallFx.visible = false; }   // 가장 느린 기기는 반사도 끔
    resize();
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
  if (reflectOn){ renderMirror(false); renderMirror(true); }     // 로비 바닥과 전시장 단상의 반사에 쓰는 준비까지
  renderer.render(scene, camera);
  culled.forEach(o => o.frustumCulled = true);
}
