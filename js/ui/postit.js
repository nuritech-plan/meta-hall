'use strict';
/* 포스트잇 붙이기 창: 전시물 고르기 → 느낌 고르기 → 벽에 붙이기 */
const PostitUI = {
  ex:-1, re:-1, last:null, busy:false,
  get isOpen(){ const m = $('#postit'); return !!m && !m.hidden; },
  press(box, i){ [...box.children].forEach((b,n) => b.setAttribute('aria-pressed', String(n === i))); },
  sync(){ $('#pgo').disabled = this.busy || this.ex < 0 || this.re < 0; },
  say(text, bad){ const m = $('#pmsg'); m.textContent = text; m.className = bad ? 'error' : ''; },
  /* i: 미리 고른 전시물 번호 (없으면 -1) */
  open(i = -1){
    if (!CONTENT.exhibits.length) return;
    this.ex = i >= 0 && i < CONTENT.exhibits.length ? i : -1; this.re = -1; this.busy = false;
    this.press($('#pex'), this.ex); this.press($('#pre'), -1); this.say(''); this.sync();
    this.last = document.activeElement; $('#postit').hidden = false;
    (($('#pex').children[Math.max(this.ex,0)]) || $('#pno')).focus({ preventScroll:true });
    Tour.charge = 0; Input.drag = null;
  },
  close(){ $('#postit').hidden = true; if (this.last && this.last.focus) this.last.focus({ preventScroll:true }); },
  go(){
    const r = PostIts.add(CONTENT.exhibits[this.ex].id, this.re);
    if (!r.ok) return this.say(r.msg, true);
    this.busy = true; this.sync();
    const inLobby = Tour.at === 0 && !Tour.trip;
    this.say(inLobby ? '벽에 붙였어요!' : '로비 벽에 붙였어요! 로비로 돌아가면 볼 수 있어요.');
    setTimeout(() => { this.close(); if (inLobby) PostIts.peek(r.side); }, inLobby ? 700 : 1700);
  },
  bind(){
    const btn = $('#postitBtn'); btn.hidden = !PostIts.ready;
    btn.addEventListener('click', () => this.open(-1));
    const ex = $('#pex'), re = $('#pre'), add = (box, tag, ...kids) => { const el = document.createElement(tag); el.type = 'button'; el.setAttribute('aria-pressed','false'); el.append(...kids); box.appendChild(el); return el; };
    const el = (tag, text) => { const n = document.createElement(tag); if (text) n.textContent = text; return n; };
    CONTENT.exhibits.forEach((e,i) => {
      const dot = el('i'); dot.style.setProperty('--c', e.color);
      add(ex, 'button', dot, e.name).addEventListener('click', () => { this.ex = i; this.press(ex, i); this.sync(); });
    });
    REACTIONS.forEach((r,i) => add(re, 'button', el('b', r.e), r.t).addEventListener('click', () => { this.re = i; this.press(re, i); this.sync(); }));
    $('#pgo').addEventListener('click', () => this.go());
    $('#pno').addEventListener('click', () => this.close());
    $('#postit').addEventListener('click', e => { if (e.target === $('#postit')) this.close(); });
  }
};
