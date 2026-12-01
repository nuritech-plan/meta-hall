'use strict';
/* 음성 안내 (브라우저 내장 음성). 처음에는 켜져 있고, 확성기 버튼으로 끄면 다음 방문에도 꺼져 있다.
   - 로비: 접수원 인사말 (ui/reception.js 의 greet)
   - 전시장: 도착하면 안내를, 발표물을 고르면 그 설명을 읽는다. 닫거나 출발하면 멈춘다
   브라우저는 화면을 한 번 누르기 전에는 소리를 막으므로(마우스 휠 스크롤은 누른 것으로 치지 않는다),
   그 전의 안내는 기다렸다가 첫 누름 때, 아직 같은 곳에 있으면 들려준다. */
const Voice = {
  KEY:'metahall.voice', on:true, unlocked:false, waiting:null,
  load(){ try { this.on = localStorage.getItem(this.KEY) !== 'off'; } catch (err){} },
  toggle(){
    this.on = !this.on; if (!this.on) this.stop();
    try { localStorage.setItem(this.KEY, this.on ? 'on' : 'off'); } catch (err){}
    return this.on;
  },
  stop(){ this.waiting = null; if (window.speechSynthesis) speechSynthesis.cancel(); },
  say(text){
    if (!this.on || !window.speechSynthesis || !text.trim()) return;
    const pressed = this.unlocked || (navigator.userActivation && navigator.userActivation.hasBeenActive);
    if (pressed) this.speak(text); else this.waiting = { text, at:Tour.at };
  },
  /* 전시장 안내: '음성 안내 글'이 있으면 그것, 비어 있으면 화면에 보이는 설명 */
  hall(){ this.say(CONTENT.hall.guide.trim() || CONTENT.hall.text); },
  /* 고른 발표물의 설명 */
  exhibit(i){ const e = CONTENT.exhibits[i]; this.say(`${e.title}.\n${e.text}`); },
  /* 일부 브라우저는 긴 글을 읽다가 멈추므로 문장·줄 단위로 나눠 차례로 읽는다 */
  split(text){
    const out = [];
    for (let line of text.replace(/([.!?…。])\s+/g, '$1\n').split(/\n+/)){
      line = line.trim();
      while (line.length > 140){ let cut = line.lastIndexOf(' ', 140); if (cut < 60) cut = 140; out.push(line.slice(0,cut)); line = line.slice(cut).trim(); }
      if (line) out.push(line);
    }
    return out;
  },
  /* 소리로 읽을 때만 바꿔 읽는 말 (화면의 글은 그대로). 영어로 둔 'Meta Hall'은 '메다 홀'처럼 흘려 읽는 음성이 있다 */
  spoken(text){ return text.replace(/meta\s*hall/gi, '메타 홀'); },
  speak(text){
    speechSynthesis.cancel();
    for (const part of this.split(this.spoken(text))){ const s = new SpeechSynthesisUtterance(part); s.lang = 'ko-KR'; s.rate = .96; s.pitch = 1.15; speechSynthesis.speak(s); }
  },
  unlock(){
    if (this.unlocked || !window.speechSynthesis || (navigator.userActivation && !navigator.userActivation.isActive)) return;
    this.unlocked = true;
    const w = this.waiting; this.waiting = null;
    if (!this.on) return;
    if (w && !Tour.trip && Tour.at === w.at) this.speak(w.text);
    else if (!speechSynthesis.speaking) speechSynthesis.speak(new SpeechSynthesisUtterance(' '));     // 아이폰: 첫 누름에서 한 번 열어 둔다
  }
};
bus.on('arrive', i => { if (i > 0) Voice.hall(); });
bus.on('select', i => { if (i >= 0) Voice.exhibit(i); else Voice.stop(); });
bus.on('depart', () => Voice.stop());
/* 화면을 벗어나면(다른 앱, 새로고침) 읽기를 멈춘다 */
document.addEventListener('visibilitychange', () => { if (document.hidden) Voice.stop(); });
addEventListener('pagehide', () => Voice.stop());
