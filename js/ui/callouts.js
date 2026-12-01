'use strict';
/* 설명선: 크게 본 발표물의 요소에서 가는 꺾인선이 나와 그 부분을 설명한다.
   글 상자의 자리는 화면 모양에 따라 정해 두고, 선의 시작점만 매 장면 발표물의 움직임을 따라간다.
   가로 화면: 왼쪽에 위아래로, 오른쪽 위(메뉴 왼쪽)에 하나 / 세로 화면: 발표물 위와 아래 */
const Callouts = {
  shown:-1, list:[], v:null,
  bind(){
    this.box = $('#callouts'); this.svg = $('#clines'); this.labels = $('#clabels'); this.v = V3();
    bus.on('select', () => this.hide());
    addEventListener('resize', () => this.hide());           // 다음 장면에서 새 화면에 맞춰 다시 놓는다
  },
  hide(){
    if (this.shown < 0) return;
    this.shown = -1; this.list = []; this.box.classList.remove('show'); this.labels.textContent = ''; this.svg.textContent = '';
  },
  /* 3D 의 한 점 → 화면 좌표와 카메라까지의 거리 */
  at(o){
    o.getWorldPosition(this.v); const d = this.v.distanceTo(camera.position); this.v.project(camera);
    return { x:(this.v.x+1)/2*innerWidth, y:(1-this.v.y)/2*innerHeight, d };
  },
  show(i){
    this.shown = i;
    const words = CONTENT.exhibits[i].callouts || [];
    const draw = (tag, cls, parent) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); if (cls) n.setAttribute('class', cls); parent.appendChild(n); return n; };
    this.list = Stage.items[i].marks.map((mark,j) => ({ mark, word:words[j] })).filter(c => c.word && (c.word.title.trim() || c.word.text.trim()));
    for (const c of this.list){
      c.label = document.createElement('div'); c.label.className = 'co';
      for (const [tag, text] of [['b', c.word.title],['span', c.word.text]]) if (text.trim()){ const n = document.createElement(tag); n.textContent = text; c.label.appendChild(n); }
      this.labels.appendChild(c.label);
      c.g = draw('g','',this.svg); c.under = draw('polyline','under',c.g); c.line = draw('polyline','',c.g);          // under: 선이 밝은 곳에서도 보이게 하는 어두운 테두리
      c.ring = draw('circle','ring',c.g); c.ring.setAttribute('r','6.5'); c.dot = draw('circle','dot',c.g); c.dot.setAttribute('r','2.4');
    }
    this.place();
    void this.box.offsetWidth; this.box.classList.add('show');
  },
  /* 글 상자를 놓고, 상자 쪽 선의 모양(path)을 정한다 */
  place(){
    const W = innerWidth, H = innerHeight, cx = W/2, cy = H/2, hw = Stage.frac.w*W/2, hh = Stage.frac.h*H/2;
    const menu = $('#topbar'), gl = Math.max(parseFloat(getComputedStyle(menu).right) || 8, 8);
    const list = this.list.map(c => ({ c, p:this.at(c.mark) }));
    const set = (c, side, left, width) => { c.label.className = 'co ' + side; c.label.style.left = left + 'px'; c.label.style.width = width + 'px'; return c.label.offsetHeight; };
    if (W >= H){
      /* 가장 오른쪽 위에 있는 점은 오른쪽 상자로, 나머지는 위에서부터 왼쪽 상자로 */
      const right = list.length > 1 ? list.reduce((m,o) => o.p.x - o.p.y*.8 > m.p.x - m.p.y*.8 ? o : m) : null;
      const rest = list.filter(o => o !== right).sort((a,b) => a.p.y - b.p.y);
      const ys = [[.5],[.32,.7],[.22,.5,.77],[.18,.39,.61,.82]][Math.max(rest.length,1) - 1];
      const edge = Math.max(cx - hw - 24, gl + 118), width = Math.round(clamp(edge - gl, 118, 230));
      rest.forEach(({ c },n) => {
        const left = Math.round(edge - width), h = set(c, 'l', left, width), top = Math.round(H*ys[n] - h/2), y = top + h;
        c.label.style.top = top + 'px'; c.path = [[left + width + 18, y], [left, y]];
      });
      if (right){
        const c = right.c, limit = menu.offsetLeft - 10, left = Math.round(Math.min(cx + hw*.8 + 18, limit - 128)), w = Math.round(clamp(limit - left, 118, 230));
        const h = set(c, 'r', left, w), top = Math.round(Math.max(H*.17 - h/2, menu.offsetTop)), y = top + h;
        c.label.style.top = top + 'px'; c.path = [[left - 16, y], [left + w, y]];
      }
    } else {
      const sorted = list.sort((a,b) => a.p.y - b.p.y), nTop = Math.ceil(sorted.length/2);
      const prompter = $('#prompter');
      for (const upper of [true,false]){
        const row = (upper ? sorted.slice(0,nTop) : sorted.slice(nTop)).sort((a,b) => a.p.x - b.p.x);
        const end = upper ? menu.offsetLeft - 8 : W - gl, two = (end - gl - 10)/2;
        row.forEach(({ c, p },n) => {
          const w = Math.round(row.length > 1 ? two : Math.min(two*1.5, end - gl)), left = Math.round(row.length > 1 ? gl + n*(two + 10) : gl + (end - gl - w)/2);
          const h = set(c, 'c', left, w);
          const top = Math.round(upper ? Math.max(cy - hh - h - 30, menu.offsetTop) : Math.min(cy + hh + 18, prompter.offsetTop - h - 5));
          c.label.style.top = top + 'px';
          const y = upper ? top + h : top, x = Math.round(clamp(p.x, left + 14, left + w - 14));
          c.path = [[x, y + (upper ? 13 : -11)], [x, y], [left + 6, y], [left + w - 6, y]];
        });
      }
    }
  },
  update(){
    const i = Stage.selected, o = i >= 0 ? Stage.items[i] : null;
    const want = o && o.k > .9 && !Tour.trip && !Modal.isOpen ? i : -1;
    if (want !== this.shown){ this.hide(); if (want >= 0) this.show(want); }
    if (this.shown < 0) return;
    const center = this.at(o.item).d, far = o.item.scale.x*.12;
    for (const c of this.list){
      const p = this.at(c.mark), x = p.x.toFixed(1), y = p.y.toFixed(1);
      const points = [[x,y], ...c.path].map(q => q.join(',')).join(' ');
      for (const n of [c.under, c.line]) n.setAttribute('points', points);
      for (const n of [c.dot, c.ring]){ n.setAttribute('cx', x); n.setAttribute('cy', y); }
      c.g.classList.toggle('back', p.d > center + far);        // 뒤쪽에 돌아가 있으면 흐리게
    }
  }
};
