'use strict';
/* 전시 화면 크게 보기 */
const Modal = {
  last:null,
  /* 화면을 덮는 창이 하나라도 열려 있으면 이동·둘러보기를 막는다 (베너 창은 ui/banner.js) */
  get isOpen(){ const m = $('#modal'); return (!!m && !m.hidden) || BannerUI.isOpen || PostitUI.isOpen || PostitView.isOpen; },
  open(view){
    const src = view.get ? view.get() : view.cnv, c = $('#mc'), x = c.getContext('2d');
    c.width = src.width; c.height = src.height; x.drawImage(src,0,0);
    c.style.maxHeight = '62vh'; c.style.objectFit = 'contain';
    $('#mt').textContent = view.title; $('#md').textContent = view.desc;
    this.last = document.activeElement; $('#modal').hidden = false; $('#mx').focus({ preventScroll:true });
    Tour.charge = 0; Input.drag = null;
  },
  close(){
    if (PostitView.isOpen) return PostitView.close();
    if (PostitUI.isOpen) return PostitUI.close();
    if (BannerUI.isOpen) return BannerUI.close();
    $('#modal').hidden = true; if (this.last && this.last.focus) this.last.focus({ preventScroll:true });
  },
  bind(){ $('#mx').addEventListener('click', () => this.close()); $('#modal').addEventListener('click', e => { if (e.target === $('#modal')) this.close(); }); }
};
