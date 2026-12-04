'use strict';
/* 벽의 포스트잇을 누르면: 그 전시물을 왼쪽에 작게, 같은 전시물에 붙은 포스트잇을 오른쪽에 시간 순서대로 격자로 보여 준다.
   많으면 격자를 위아래로 스크롤한다. 누른 포스트잇은 테두리로 표시하고 그 자리가 보이게 스크롤한다 */
const PostitView = {
  last:null, want:-1, shown:-1, cache:[], sub:null, size:{ w:300, h:350 },
  get isOpen(){ const m = $('#pview'); return !!m && !m.hidden; },
  stamp(t){ const d = new Date(t), p = v => String(v).padStart(2,'0'); return `${d.getMonth()+1}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; },
  open(note){
    const i = CONTENT.exhibits.findIndex(e => e.id === note.ex); if (i < 0) return;
    const e = CONTENT.exhibits[i], notes = PostIts.all().filter(n => n.ex === e.id), grid = $('#pvgrid');
    $('#pvn').textContent = e.name; $('#pvt').textContent = e.title; $('#pvdot').style.setProperty('--c', e.color);
    $('#pvcount').textContent = `포스트잇 ${notes.length}장 · 오래된 순`;
    grid.textContent = '';
    let mine = null;
    for (const n of notes){
      const li = document.createElement('li'), r = REACTIONS[n.r], add = (tag, text) => { const el = document.createElement(tag); el.textContent = text; li.appendChild(el); };
      li.style.setProperty('--c', e.color); li.style.setProperty('--r', ((hash01(n.n) - .5)*5).toFixed(1) + 'deg');
      add('b', r.e); add('span', r.t); add('time', this.stamp(n.t));
      if (n.n === note.n){ li.classList.add('me'); mine = li; }
      grid.appendChild(li);
    }
    this.shown = i; this.thumb(i);
    this.last = document.activeElement; $('#pview').hidden = false; $('#pvx').focus({ preventScroll:true });
    if (mine) grid.scrollTop = Math.max(0, mine.offsetTop - (grid.clientHeight - mine.offsetHeight)/2); else grid.scrollTop = 0;
    $('#pvadd').onclick = () => { this.close(); PostitUI.open(i); };
    Tour.charge = 0; Input.drag = null; needsDraw = true;
  },
  bind(){
    $('#pvx').addEventListener('click', () => this.close());
    $('#pview').addEventListener('click', e => { if (e.target === $('#pview')) this.close(); });
  },
  close(){ $('#pview').hidden = true; this.want = -1; if (this.last && this.last.focus) this.last.focus({ preventScroll:true }); },
  /* 전시물 그림: 이미 그려 둔 것이 있으면 바로, 없으면 다음 화면 그리기 때 한 번 그린다 */
  thumb(i){
    const c = $('#pvc'), have = this.cache[i];
    if (have){ c.getContext('2d').drawImage(have,0,0); c.hidden = false; this.want = -1; }
    else { c.hidden = true; this.want = i; needsDraw = true; }
  },
  scene(){
    const sub = new THREE.Scene(); sub.background = new THREE.Color('#050b18'); sub.environment = scene.environment;
    sub.add(new THREE.HemisphereLight('#c8dcff','#1a2236',1));
    const key = new THREE.DirectionalLight('#ffffff',2.4); key.position.set(2,3,4); sub.add(key);
    const fill = new THREE.DirectionalLight('#7fb8ff',.9); fill.position.set(-3,1,-2); sub.add(fill);
    return sub;
  },
  /* app.js 의 화면 그리기 직전에 부른다. 발표물 하나를 복사해 따로 비추고, 본 화면 캔버스 귀퉁이에 그린 것을 작은 그림으로 옮긴다.
     본 화면이 곧바로 모두 다시 그려지므로 귀퉁이의 그림은 보이지 않는다. 어떤 이유로든 실패하면 그림만 빠진다 */
  shoot(){
    const i = this.want; if (i < 0) return; this.want = -1;
    const o = Stage.items[i], c = $('#pvc');
    if (!o || !c) return;
    try {
      const w = Math.round(Math.min(300, innerWidth)), h = Math.round(Math.min(350, innerHeight)), pr = renderer.getPixelRatio();
      const sub = this.sub || (this.sub = this.scene());
      const m = o.item.clone(true); m.position.set(0,0,0); m.scale.setScalar(1); m.rotation.set(0,0,0); sub.add(m); m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m), mid = box.getCenter(new THREE.Vector3()), r = Math.max(box.getSize(new THREE.Vector3()).length()/2, .3);
      const cam = new THREE.PerspectiveCamera(32, w/h, .05, 60), half = Math.min(32/2*DEG, Math.atan(Math.tan(16*DEG)*w/h));
      const d = r/Math.sin(half)*1.06, dir = new THREE.Vector3(.3,.2,.93).normalize();
      cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld(true);
      const vp = renderer.getViewport(new THREE.Vector4()), sc = renderer.getScissor(new THREE.Vector4()), st = renderer.getScissorTest();
      renderer.setViewport(0,0,w,h); renderer.setScissor(0,0,w,h); renderer.setScissorTest(true);
      renderer.render(sub, cam);
      const src = renderer.domElement, out = document.createElement('canvas'); out.width = c.width; out.height = c.height;
      out.getContext('2d').drawImage(src, 0, src.height - h*pr, w*pr, h*pr, 0, 0, out.width, out.height);
      renderer.setScissorTest(st); renderer.setScissor(sc); renderer.setViewport(vp);
      sub.remove(m); this.cache[i] = out;
      if (this.isOpen && this.shown === i) this.thumb(i);
    } catch (err){ console.info('전시물 그림을 만들지 못했습니다.', err.message); }
  }
};
