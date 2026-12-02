'use strict';
/* 화면 위 안내 요소(상단 버튼 줄·메뉴·전시 안내·도움말)를 상태에 맞춘다. 값이 바뀔 때만 화면을 고친다 */
const HUD = {
  cache:new Map(),
  /* key 의 값이 달라졌을 때만 apply 실행 */
  set(key, value, apply){ if (this.cache.get(key) !== value){ this.cache.set(key, value); apply(value); } },
  /* 발표물 고르기 버튼: 등록한 발표물마다 하나. 왼쪽 띠는 그 발표물의 포스트잇 색 */
  tabs(){
    const bar = $('#topbar'), n = CONTENT.exhibits.length;
    CONTENT.exhibits.forEach((e,i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.dataset.ex = i; b.setAttribute('aria-pressed','false');
      b.textContent = e.name; b.title = e.title; b.style.setProperty('--c', e.color); bar.appendChild(b);
    });
    document.documentElement.classList.toggle('many', n > 7);
    document.documentElement.style.setProperty('--menu-n', n + 1);                 // 메뉴가 차지하는 줄 수 (css/hud.css)
    document.documentElement.style.setProperty('--menu-n2', Math.ceil(n/2) + 1);
  },
  card(on){
    const box = $('#card');
    if (!on){ box.classList.remove('show'); return; }
    box.textContent = '';
    const add = (cls, tag, text) => { const el = document.createElement(tag); if (cls) el.className = cls; el.textContent = text; box.appendChild(el); };
    add('','h2',CONTENT.names.event);
    const lead = CONTENT.names.event + '. ', words = CONTENT.hall.text.startsWith(lead) ? CONTENT.hall.text.slice(lead.length) : CONTENT.hall.text;       // 제목과 같은 첫 문장은 줄인다
    if (words) add('','p',words);
    add('how','div','드래그해서 둘러보기 · 위로 스크롤하면 로비로');
    add('listen','div','화면을 한 번 누르면 음성 안내가 나옵니다');
    box.classList.add('show');
  },
  update(zf){
    const trip = Tour.trip, intro = STATE.intro, away = Tour.at > 0 || !!trip, picked = Stage.selected;
    if (intro > 4.9) this.set('in', true, () => $('#menu').classList.add('in'));
    this.set('inhall', zf > .5, v => document.body.classList.toggle('inhall', v));
    this.set('away', away, v => { $('#menu').classList.toggle('away', v); $('#topbar').classList.toggle('show', v); });
    this.set('meetBtn', !(intro > 4.9 && !away), v => $('#meet').hidden = v);
    this.set('card', !trip && Tour.at > 0 && picked < 0, v => this.card(v));
    this.set('picked', picked, i => {
      document.body.classList.toggle('picked', i >= 0);
      $('#topbar').querySelectorAll('button[data-ex]').forEach(b => { const on = +b.dataset.ex === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    });
    this.set('ready', !trip && Tour.at === LAST, v => $('#topbar').classList.toggle('ready', v));
    /* 스크롤한 만큼 가려는 곳의 버튼이 채워진다 */
    this.set('fill', away ? 0 : Math.round(Math.max(Tour.charge,0)*1000)/1000, v => $('#menu button[data-go="1"]').style.setProperty('--fill', v));
    this.set('back', Tour.at && !trip ? Math.round(Math.max(-Tour.charge,0)*1000)/1000 : 0, v => $('#brand').style.setProperty('--k', v));
    this.set('hint', intro > 6.2 && !away && !Meet.on, v => $('#hint').classList.toggle('show', v));
    this.set('voiceWait', !!Voice.waiting, v => document.body.classList.toggle('voice-wait', v));
  }
};
