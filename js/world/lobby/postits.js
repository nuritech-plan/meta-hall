'use strict';
/* 로비 양쪽 벽의 포스트잇. 방문객이 전시물을 고르고 긍정적인 반응(REACTIONS)을 골라 붙인다.
   - 색은 전시물마다 정한 색(CONTENT.exhibits[].color)
   - 한 벽을 큰 그림판 하나로 그린다. 적을 때는 벽 가운데부터, 많아지면 바깥으로 번져 벽 전체를 채운다
   - 왼쪽 벽을 먼저 채우고, 더 자리가 없을 때부터 오른쪽 벽에 붙는다 (시간 순서)
   - 벽의 포스트잇을 누르면 같은 전시물의 포스트잇을 모아 본다 (ui/postview.js)
   - 저장: 이 기기(localStorage)에는 늘 저장하고, 관리 페이지에 공용 저장소 주소(구글 시트)를 넣었으면 모두가 같은 벽을 본다 */
const WALL = { zMin:-3.45, zMax:9.05, yMid:2.0, hgt:3.2, x:[-7.338, 6.925], cols:23, rows:5, pz:.53, py:.62, size:.47, px:240 };
const PER_WALL = WALL.cols*WALL.rows, NOTE_MAX = 2*PER_WALL;
const hash01 = s => { let h = 2166136261; for (const c of s){ h ^= c.charCodeAt(0); h = Math.imul(h,16777619); } return (h >>> 0)/4294967296; };
const stored = {
  get(key, d){ try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? d : v; } catch (err){ return d; } },
  set(key, v){ try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (err){ return false; } }
};
const PostIts = {
  OWN:'metahall.postit.own', VISITOR:'metahall.visitor',
  own:[], remote:[], walls:[], look:null, home:null, hits:[[],[]], last:0, slots:null,
  get url(){ return CONTENT.postit.endpoint; },
  get ready(){ return CONTENT.exhibits.length > 0; },
  /* 벽 가운데에서 가까운 칸부터의 순서 (세로는 가로보다 멀게 쳐서, 가운데 줄부터 옆으로 먼저 퍼진다) */
  makeSlots(){
    const a = [];
    for (let c = -(WALL.cols-1)/2; c <= (WALL.cols-1)/2; c++) for (let r = -(WALL.rows-1)/2; r <= (WALL.rows-1)/2; r++){
      const dx = c*WALL.pz, dy = r*WALL.py; a.push({ dx, dy, d:Math.round(Math.hypot(dx, dy*1.5)*1e4) });
    }
    return a.sort((p,q) => p.d - q.d || p.dx - q.dx || p.dy - q.dy);
  },
  build(g){
    this.slots = this.makeSlots();
    const w = Math.round((WALL.zMax - WALL.zMin)*WALL.px), h = Math.round(WALL.hgt*WALL.px), zMid = (WALL.zMin + WALL.zMax)/2;
    this.walls = [0,1].map(i => {
      const c = canvas(w,h), t = tex(c), m = basic({ map:t, color:'#ececec', transparent:true, depthWrite:false }); m.toneMapped = false;
      const p = plane(g, WALL.zMax - WALL.zMin, WALL.hgt, m, WALL.x[i], WALL.yMid, zMid, 0, i ? -PI/2 : PI/2);     // 왼쪽 벽(0)은 +x 쪽, 오른쪽 벽(1)은 -x 쪽을 본다
      p.renderOrder = 3; preloadTextures.push(t);
      p.userData.act = 'postit'; p.userData.accept = h => !!(h.note = this.noteAt(i, h.uv)); clickables.push(p);       // 포스트잇이 있는 곳만 눌린다
      return { c, t, p };
    });
    this.own = stored.get(this.OWN, []).filter(n => this.valid(n));
    this.p = [];
    tickers.push({ zone:0, fn:dt => this.tick(dt) });
    this.refresh();
    if (this.url){ this.pull(); setInterval(() => { if (!document.hidden) this.pull(); }, 120000); }
  },
  valid(n){
    return !!n && typeof n.n === 'string' && /^[a-z0-9]{4,16}$/.test(n.n) && Number.isFinite(n.t) && Number.isInteger(n.r) && n.r >= 0 && n.r < REACTIONS.length
      && typeof n.ex === 'string' && CONTENT.exhibits.some(e => e.id === n.ex);
  },
  /* 오래된 것부터 시간순. 벽이 가득 차면 가장 오래된 것부터 빠진다 */
  all(){
    const byId = new Map();
    for (const n of [...this.remote, ...this.own]) if (this.valid(n)) byId.set(n.n, { n:n.n, t:n.t, ex:n.ex, r:n.r });
    return [...byId.values()].sort((a,b) => a.t - b.t || (a.n < b.n ? -1 : 1)).slice(-NOTE_MAX);
  },
  refresh(){
    const list = this.all(), per = [list.slice(0, PER_WALL), list.slice(PER_WALL)];          // 오래된 것부터 왼쪽 벽을 채우고, 넘치면 오른쪽 벽
    this.hits = [[],[]];
    const color = Object.fromEntries(CONTENT.exhibits.map(e => [e.id, e.color]));
    this.walls.forEach((wall, i) => {
      const x = wall.c.getContext('2d'), W = wall.c.width, H = wall.c.height, S = WALL.size*WALL.px;
      x.clearRect(0,0,W,H);
      per[i].forEach((n,k) => {
        const s = this.slots[k], u = hash01(n.n);
        const cx = W/2 + s.dx*WALL.px + (u-.5)*10, cy = H/2 - s.dy*WALL.px + (hash01(n.n + 'y')-.5)*10;
        this.draw(x, cx, cy, S, color[n.ex], REACTIONS[n.r], (u-.5)*.14); this.hits[i].push({ cx, cy, n });
      });
      wall.t.needsUpdate = true;
    });
    return list;
  },
  /* 벽 i 의 그림판 위 좌표(uv)에 붙은 포스트잇. 겹쳤으면 위에 그려진 것 */
  noteAt(i, uv){
    const wall = this.walls[i]; if (!wall || !uv) return null;
    const x = uv.x*wall.c.width, y = (1 - uv.y)*wall.c.height, half = WALL.size*WALL.px/2;
    for (let k = this.hits[i].length - 1; k >= 0; k--){ const h = this.hits[i][k]; if (Math.abs(x - h.cx) <= half && Math.abs(y - h.cy) <= half) return h.n; }
    return null;
  },
  /* 한 장: 색종이, 위쪽의 풀 자국, 접힌 모서리, 이모티콘과 느낌 글 */
  draw(x, px, py, s, color, re, rot){
    const h = s/2;
    x.save(); x.translate(px,py); x.rotate(rot);
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = s*.08; x.shadowOffsetY = s*.04;
    x.fillStyle = color; x.fillRect(-h,-h,s,s);
    x.shadowColor = 'transparent';
    x.fillStyle = lin(x,0,-h,0,h,['rgba(255,255,255,.3)','rgba(255,255,255,0)','rgba(0,0,0,.1)']); x.fillRect(-h,-h,s,s);
    x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(-h,-h,s,s*.13);
    x.fillStyle = 'rgba(0,0,0,.17)'; x.beginPath(); x.moveTo(h,h-s*.17); x.lineTo(h-s*.17,h); x.lineTo(h,h); x.closePath(); x.fill();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `${Math.round(s*.46)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.fillStyle = '#000'; x.fillText(re.e, 0, -s*.08);
    x.font = `600 ${Math.round(s*.145)}px ${F_KR}`; x.fillStyle = 'rgba(40,30,15,.85)'; x.fillText(re.t, 0, s*.32, s*.86);
    x.restore();
  },
  visitor(){ let v = stored.get(this.VISITOR, ''); if (!/^[a-z0-9]{8,32}$/.test(v)){ v = randomId() + randomId(); stored.set(this.VISITOR, v); } return v; },
  /* 포스트잇을 붙인다. 돌려주는 값: { ok, msg, side } side 는 붙은 벽 (0 왼쪽, 1 오른쪽) */
  add(exId, r){
    const now = Date.now();
    if (!CONTENT.exhibits.some(e => e.id === exId) || !(r >= 0 && r < REACTIONS.length)) return { ok:false, msg:'전시물과 느낌을 골라 주세요.' };
    if (now - this.last < 6000) return { ok:false, msg:'조금만 천천히 붙여 주세요. 잠시 뒤에 다시 눌러 주세요.' };
    if (this.own.length >= 60) return { ok:false, msg:'이 기기에서 붙일 수 있는 포스트잇을 모두 붙였어요.' };
    this.last = now;
    const note = { n:randomId(), t:now, ex:exId, r, sent:!this.url };
    this.own.push(note); stored.set(this.OWN, this.own);
    const list = this.refresh(), at = list.findIndex(n => n.n === note.n);
    this.send(note);
    return { ok:true, side:at >= PER_WALL ? 1 : 0 };
  },
  async call(url, init){
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
    try { return await fetch(url, { ...init, cache:'no-store', signal:stop.signal }); } finally { clearTimeout(timer); }
  },
  /* 공용 저장소에 올린다 (실패하면 다음 새로고침 때 다시 시도) */
  async send(note){
    if (!this.url || note.sent) return;
    try {
      const res = await this.call(this.url, { method:'POST', headers:{ 'Content-Type':'text/plain;charset=utf-8' }, body:JSON.stringify({ n:note.n, ex:note.ex, r:note.r, v:this.visitor() }) });
      if (res.ok){ note.sent = true; stored.set(this.OWN, this.own); }
    } catch (err){}
  },
  /* 공용 저장소의 포스트잇을 받아 온다 */
  async pull(){
    if (!this.url) return;
    try {
      const res = await this.call(this.url + '?t=' + Date.now());
      const rows = res.ok ? await res.json() : null;
      if (Array.isArray(rows)){ this.remote = rows.slice(-500).map(n => ({ n:String(n.n), t:+n.t, ex:String(n.ex), r:+n.r })).filter(n => this.valid(n)); this.refresh(); }
    } catch (err){ console.info('포스트잇 저장소에 연결하지 못했습니다.', err.message); }
    this.own.filter(n => !n.sent).forEach(n => this.send(n));
  },
  /* 다음에 붙일 포스트잇이 가는 벽 (0 왼쪽, 1 오른쪽): 왼쪽이 다 차야 오른쪽 */
  nextSide(){ return this.all().length >= PER_WALL ? 1 : 0; },
  /* 벽이 보이는 곳(로비에 서 있을 때)인지 */
  canLook(){ return Tour.at === 0 && !Tour.trip && !Meet.on && STATE.intro >= 4.9; },
  /* 벽의 가운데가 화면의 (fx, fy) 픽셀에 오도록 하는 시선 */
  aim(side, fx, fy){
    const wz = (WALL.zMin + WALL.zMax)/2, dx = WALL.x[side], dz = wz - lobbyZ(), dist = Math.hypot(dx, dz);
    const tv = Math.tan(camera.fov*DEG/2), th = tv*camera.aspect;
    const nx = (fx - (innerWidth/2 - shift))/(innerWidth/2), ny = 1 - 2*fy/innerHeight;            // 화면 가운데에서 얼마나 떨어졌나 (-1~1)
    return { yaw:Math.atan2(-dx, -dz) + Math.atan(nx*th), pitch:clamp(Math.atan2(WALL.yMid - EYE, dist) - Math.atan(ny*tv), -.42, .46) };
  },
  turnTo(k){
    Look.yaw = Math.atan2(Math.sin(Look.yaw), Math.cos(Look.yaw)); Look.recenter = false; Look.stop();
    this.look = k;
  },
  /* 포스트잇 창이 열리면: 창에 가리지 않는 쪽 (fx, fy) 에 그 벽의 가운데가 오게 시선을 돌린다. 닫으면 원래대로(restore) */
  frame(side, fx, fy){
    if (!this.canLook()) return false;
    if (!this.home) this.home = { yaw:Math.atan2(Math.sin(Look.yaw), Math.cos(Look.yaw)), pitch:Look.pitch };
    this.turnTo(this.aim(side, fx, fy)); return true;
  },
  restore(){ if (!this.home) return; const h = this.home; this.home = null; this.turnTo(h); },
  /* 붙인 벽을 정면으로 보여 준다 */
  peek(side){
    if (!this.canLook()) return;
    this.home = null; this.turnTo(this.aim(side, innerWidth/2 - shift, innerHeight/2));
  },
  tick(dt){
    const k = this.look; if (!k) return;
    if (Input.drag || Tour.trip){ this.look = null; return; }
    const f = Math.min(dt*3, 1);
    Look.yaw += (k.yaw - Look.yaw)*f; Look.pitch += (k.pitch - Look.pitch)*f; Look.stop();
    needsDraw = true;                                  // 포스트잇 창이 열려 있어도 돌아가는 화면은 계속 그린다
    if (Math.abs(k.yaw - Look.yaw) < .01 && Math.abs(k.pitch - Look.pitch) < .01) this.look = null;
  }
};
