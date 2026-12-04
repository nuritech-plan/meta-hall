'use strict';
/* 베너를 누른 뒤의 동작, 벽 디스플레이의 조작 버튼, 모두보기 창, 이미지 크게 보기.
   모양은 css/main-banner.css(배너 원본)와 css/banner.css(이 홈페이지에 맞춘 부분) */
const BannerUI = {
  all:false, view:false, last:null, seen:'', viewAt:0,
  get isOpen(){ return this.all || this.view; },
  hasText: b => !!(b.title.trim() || b.body.trim()),
  /* 글이 있으면 알림 창, 글 없이 연결 주소만 있으면 그 주소, 둘 다 없으면 이미지 크게 보기 */
  open(item){
    if (this.hasText(item)){ if (this.all) this.closeAll(); Reception.openBanner(item); }
    else if (item.link) this.go(item.link);
    else this.showImage(item);
  },
  go(url){
    if (/^https?:/i.test(url)) window.open(url, '_blank', 'noopener,noreferrer');
    else location.href = url;                                   // mailto:, tel:
  },
  begin(){ if (!this.isOpen) this.last = document.activeElement; Tour.charge = 0; Input.drag = null; },
  back(){ if (!this.isOpen && this.last && this.last.focus) this.last.focus({ preventScroll:true }); },

  showImage(item){
    this.begin(); this.view = true; this.viewAt = performance.now();
    const img = $('#mbViewImg'), link = $('#mbViewLink');
    img.src = bannerSrc(item); img.alt = item.title || (item.design ? item.design.text : '베너 이미지');
    link.hidden = !item.link; if (item.link){ link.href = item.link; link.textContent = item.linkLabel || '자세히 보기'; }
    $('#mbViewer').classList.add('is-open'); $('#mbViewer .mb-viewer-scroll').scrollTop = 0;
    $('#mbViewClose').focus({ preventScroll:true });
  },
  closeImage(){ this.view = false; $('#mbViewer').classList.remove('is-open'); this.back(); },

  openAll(){
    const list = $('#mbList'), items = Banners.display.items;
    list.textContent = '';
    items.forEach((item,i) => {
      const direct = !this.hasText(item) && item.link;               // 연결 주소만 있으면 일반 링크로
      const box = document.createElement(direct ? 'a' : 'button'), img = document.createElement('img'), li = document.createElement('li');
      if (direct){ box.href = item.link; box.target = '_blank'; box.rel = 'noopener noreferrer'; }
      else { box.type = 'button'; box.className = 'mb-nolink' + (this.hasText(item) ? '' : ' is-zoom'); box.addEventListener('click', () => this.open(item)); }
      img.src = bannerSrc(item); img.alt = item.title || (item.design ? item.design.text : `베너 ${i+1}`); img.loading = 'lazy';
      box.appendChild(img); li.appendChild(box); list.appendChild(li);
    });
    $('#mbTotal').textContent = items.length;
    this.begin(); this.all = true;
    $('#mbBg').classList.add('is-open'); $('#mbModal').classList.add('is-open');
    $('#mbModal').scrollTop = 0; $('#mbModal .mb-tab-cont').scrollTop = 0; $('#mbClose').focus({ preventScroll:true });
  },
  closeAll(){ this.all = false; $('#mbBg').classList.remove('is-open'); $('#mbModal').classList.remove('is-open'); this.back(); },
  /* 맨 위에 열린 것부터 닫는다 (Esc) */
  close(){ if (this.view) this.closeImage(); else if (this.all) this.closeAll(); },

  playButton(){
    const on = Banners.display.playing;
    $('#mbStopTxt').textContent = on ? '정지' : '재생'; $('#mbStop').title = on ? '정지' : '재생';
    $('#mbIcoPause').classList.toggle('is-off', !on); $('#mbIcoPlay').classList.toggle('is-off', on);
  },
  bind(){
    $('#mbViewClose').addEventListener('click', () => this.closeImage());
    /* 이미지 바깥(어두운 곳)을 눌러도 닫힌다. 막 열린 직후의 누름은 무시한다 */
    $('#mbViewer').addEventListener('click', e => { if (!e.target.closest('img,a,button') && performance.now() - this.viewAt > 350) this.closeImage(); });
    if (!Banners.display){ $('#mbHero').remove(); return; }
    $('#mbPrev').addEventListener('click', () => Banners.slide(-1));
    $('#mbNext').addEventListener('click', () => Banners.slide(1));
    $('#mbStop').addEventListener('click', () => { Banners.display.playing = !Banners.display.playing; this.playButton(); });
    $('#mbOpen').addEventListener('click', () => this.openAll());
    $('#mbClose').addEventListener('click', () => this.closeAll());
    $('#mbBg').addEventListener('click', () => this.closeAll());
    $('#mbModal').addEventListener('click', e => { if (e.target === $('#mbModal')) this.closeAll(); });
    if (Banners.display.items.length < 2) $('#mbHero').classList.add('single');
    this.playButton();
  },
  /* 조작 버튼을 3D 디스플레이의 오른쪽 아래에 붙여 둔다. 화면이 작게 보이면 그림을 가리지 않게 바로 아래에 둔다 */
  place(){
    const S = Banners.display; if (!S) return;
    const hero = $('#mbHero'); if (!hero) return;
    const page = `${S.i+1}/${S.items.length}`;
    if (this.seen !== page){ this.seen = page; const b = document.createElement('b'); b.textContent = S.i+1; $('#mbPage').replaceChildren(b, ` / ${S.items.length}`); }
    let show = STATE.intro > 4.9 && STATE.zone < .1 && !Meet.on && Meet.k < .04 && !Tour.trip;
    if (show){
      S.group.updateMatrixWorld();
      const corner = sx => { const p = V3(sx*SCREEN.w/2, -SCREEN.h/2, .04).applyMatrix4(S.group.matrixWorld).project(camera); return { x:(p.x+1)/2*innerWidth, y:(1-p.y)/2*innerHeight, z:p.z }; };
      const l = corner(-1), r = corner(1), width = r.x - l.x;
      show = r.z < 1 && l.z < 1 && width > 40 && r.x > 60 && l.x < innerWidth - 40;
      if (show){
        const below = width < 290, size = clamp(width/440, MOBILE ? .76 : .66, 1.15);
        hero.classList.toggle('below', below);
        const x = clamp(r.x, 240*size + 4, innerWidth - 4), y = below ? r.y + 6 : r.y;
        hero.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        hero.style.setProperty('--mb-size', size.toFixed(3));
      }
    }
    hero.classList.toggle('show', show);
  }
};
