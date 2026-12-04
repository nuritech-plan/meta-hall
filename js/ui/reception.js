'use strict';
/* 접수원: 인사(말풍선·음성)와 알림창.
   접수원 메뉴(설문, 신청서 등)를 늘릴 때는 index.html 의 #news 안에 칸을 더하고 여기에서 채운다 */
const Reception = {
  bubbleT:0, size:null, panel:false,
  focus:null,        // 베너를 눌러 연 경우의 그 베너 (null 이면 알림 목록)
  shift:0,           // 알림창이 가리지 않도록 화면을 옮기는 양 (app.js)
  greet(){
    android.bow(); $('#bubble').textContent = CONTENT.greeting; this.size = null; this.bubbleT = clamp(3.2 + CONTENT.greeting.length*.09, 5.2, 12); Voice.say(CONTENT.greeting);
  },
  items(){ return CONTENT.news.filter(n => !n.hidden).sort((a,b) => b.date.localeCompare(a.date)); },
  /* 글은 모두 textContent 로 넣어, 등록한 글이 화면 코드로 실행되지 않게 한다 */
  make(tag, cls, text){ const el = document.createElement(tag); if (cls) el.className = cls; if (text) el.textContent = text; return el; },
  date(n){ return n.date ? this.make('time','',n.date.replaceAll('-','.')) : null; },
  go(n){
    if (!n.link) return null;
    const l = this.make('a','go',n.linkLabel || '자세히 보기'); l.href = n.link; l.target = '_blank'; l.rel = 'noopener noreferrer'; return l;
  },
  render(){
    const list = $('#newslist');
    list.textContent = '';
    if (this.focus) return this.renderOne(list, this.focus);
    const items = this.items();
    if (!items.length) list.appendChild(this.make('p','empty','아직 등록된 알림이 없습니다.'));
    for (const n of items){
      const a = this.make('article'), img = (n.image || n.design) ? this.make('img') : null;
      if (img){ img.src = bannerSrc(n); img.alt = ''; img.loading = 'lazy'; }
      a.append(...[this.date(n), n.title && this.make('h3','',n.title), img, n.body && this.make('p','',n.body), this.go(n)].filter(Boolean));
      list.appendChild(a);
    }
  },
  /* 선택한 베너 하나: 사진은 가로폭에 맞춰 위에서부터 보이고, 누르면 크게 본다 */
  renderOne(list, n){
    const a = this.make('article','one'), pic = this.make('div','pic'), zoom = this.make('button'), img = this.make('img'), words = this.make('div','words');
    img.alt = n.title || (n.design ? n.design.text : '베너 이미지');
    img.addEventListener('load', () => {
      a.classList.toggle('side', img.naturalHeight > img.naturalWidth*1.25 && !!words.childElementCount);
      a.classList.toggle('long', img.getBoundingClientRect().height > innerHeight*.52);
    });
    img.src = bannerSrc(n); zoom.type = 'button'; zoom.title = '크게 보기';
    zoom.addEventListener('click', () => BannerUI.showImage(n));
    zoom.appendChild(img); pic.appendChild(zoom);
    words.append(...[this.date(n), n.title.trim() && this.make('h3','',n.title), n.body.trim() && this.make('p','',n.body), this.go(n)].filter(Boolean));
    a.append(pic, words); list.appendChild(a);
  },
  /* 창 모양과 화면 밀림. 베너 하나를 볼 때는 접수원을 왼쪽에 두고 그 바로 옆까지 창을 넓힌다 */
  layout(){
    const W = innerWidth, H = innerHeight;
    if (W < H){ this.shift = 0; return; }
    if (!this.focus){ this.shift = Math.min(190, W*.22); return; }
    const half = .27/1.96 * (H/2/Math.tan(lobbyFov*DEG/2)), x = Math.max(half+12, W*.18);      // 접수원 몸통 반폭과 중심의 화면 위치
    this.shift = W/2 - x;
    $('#news').style.setProperty('--news-left', Math.round(x + half + 12)+'px');
  },
  /* '알림' 버튼이나 접수원을 누르면 알림 목록을 연다 */
  show(on){
    this.panel = on; if (!on) this.focus = null;
    $('#news').hidden = !this.panel; document.body.classList.toggle('news-open', this.panel);
    if (!on) return;
    $('#news').classList.toggle('wide', !!this.focus); $('#newsall').hidden = !this.focus;
    $('#newshello').hidden = !!this.focus; $('#newshello').textContent = CONTENT.greeting;
    this.render(); this.layout(); $('#newslist').scrollTop = 0;
  },
  /* 베너를 누르면 접수원 앞으로 가서 그 내용만 넓게 보여 준다 */
  openBanner(item){
    STATE.intro = Math.max(STATE.intro, 99);
    this.focus = item;
    if (Meet.on) this.show(true); else Meet.set(true);
  },
  /* 말풍선 위치. 가로 화면은 접수원 머리 왼쪽, 세로 화면은 몸통 왼쪽에 계속 붙어 다닌다 */
  bubble(dt){
    const el = $('#bubble');
    if (this.bubbleT <= 0 || this.panel || STATE.zone > .18){ el.classList.remove('show'); return; }
    this.bubbleT -= dt;
    const tall = innerWidth < innerHeight, p = V3();
    el.classList.toggle('side', tall);
    if (tall){
      android.root.getWorldPosition(p); const yaw = camera.rotation.y;
      p.set(p.x - Math.cos(yaw)*.25, p.y + 1.3, p.z + Math.sin(yaw)*.25);            // 화면에서 본 몸통의 왼쪽 끝
    } else {
      android.head.getWorldPosition(p); p.x -= .24; p.y -= .06;
      if (Banners.stands.length) p.y += innerHeight > 520 ? .2 : .34;        // 입간판의 윗부분을 가리지 않게 위로
    }
    p.project(camera);
    const x = (p.x+1)/2*innerWidth, y = (1-p.y)/2*innerHeight;
    if (tall){
      if (p.z > 1 || x < 0 || x > innerWidth*1.2){ el.classList.remove('show'); return; }      // 둘러보다가 접수원이 화면 밖이면 숨김
      const room = Math.round(clamp(x - 14, 92, 210)/4)*4;                                   // 왼쪽에 남은 폭에 맞춘다
      if (this.room !== room){ this.room = room; this.size = null; }
      el.style.maxWidth = room+'px';
    } else el.style.maxWidth = '';
    if (!this.size) this.size = [el.offsetWidth, el.offsetHeight];
    const [w,h] = this.size;
    el.style.left = (tall ? clamp(x - 7, w + 6, innerWidth - 6) : clamp(x - w/2, w/2+16, innerWidth-w/2-16))+'px';
    el.style.top = (tall ? clamp(y, h/2 + 60, innerHeight - h/2 - 16) : clamp(y + h/2, h+66, innerHeight-20))+'px';
    el.classList.add('show');
  },
  bind(){
    $('#newsx').addEventListener('click', () => Meet.set(false));
    $('#newsall').addEventListener('click', () => { this.focus = null; this.show(true); });
    bus.on('meet', on => this.show(on));
  }
};
