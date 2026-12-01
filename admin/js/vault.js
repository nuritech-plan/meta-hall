'use strict';
/* 비밀번호 금고: GitHub 접근 키를 비밀번호로 암호화해 보관한다 (PBKDF2-SHA256 + AES-256-GCM).
   비밀번호 자체는 어디에도 저장하지 않는다. 비밀번호가 틀리면 금고가 열리지 않는다. */
const Vault = {
  ITERATIONS: 600000, KEY: 'metahall.admin.vault', OLD_KEY: 'metaoffice.admin.vault',     // OLD_KEY: 예전 이름으로 저장한 것도 계속 쓴다
  b64(bytes){ let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s); },
  unb64(str){ return Uint8Array.from(atob(str), c => c.charCodeAt(0)); },
  async key(password, salt, iterations){
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name:'PBKDF2', salt, iterations, hash:'SHA-256' }, base, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
  },
  async seal(data, password){
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await this.key(password, salt, this.ITERATIONS);
    const sealed = await crypto.subtle.encrypt({ name:'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
    return { v:1, iterations:this.ITERATIONS, salt:this.b64(salt), iv:this.b64(iv), data:this.b64(sealed) };
  },
  async open(vault, password){
    const key = await this.key(password, this.unb64(vault.salt), vault.iterations);
    const plain = await crypto.subtle.decrypt({ name:'AES-GCM', iv:this.unb64(vault.iv) }, key, this.unb64(vault.data));
    return JSON.parse(new TextDecoder().decode(plain));
  },
  valid(v){ return !!v && v.v === 1 && v.salt && v.iv && v.data && v.iterations >= 100000; },
  /* 저장소에 올린 금고와 이 브라우저의 금고를 모두 찾는다 */
  async find(){
    const found = [];
    try { const r = await fetch('vault.json', { cache:'no-store' }); if (r.ok){ const v = await r.json(); if (this.valid(v)) found.push(v); } } catch (err){}
    try { const v = JSON.parse(localStorage.getItem(this.KEY) || localStorage.getItem(this.OLD_KEY)); if (this.valid(v)) found.push(v); } catch (err){}
    return found;
  },
  saveLocal(v){ try { localStorage.setItem(this.KEY, JSON.stringify(v)); localStorage.removeItem(this.OLD_KEY); return true; } catch (err){ return false; } },
  clearLocal(){ try { localStorage.removeItem(this.KEY); localStorage.removeItem(this.OLD_KEY); } catch (err){} },
  /* 쓸 수 없는 비밀번호면 이유를 돌려준다. shared: 저장소(공개)에 금고를 두는 경우 */
  problem(password, shared, banned=[]){
    const p = password.normalize('NFC'), chars = [...p], min = shared ? 12 : 8;
    if (chars.length < min) return `비밀번호는 ${min}자 이상이어야 합니다.`;
    if (new Set(chars).size < 6) return '같은 글자가 너무 많이 반복됩니다. 서로 다른 글자를 6가지 이상 써 주세요.';
    if (/^\d+$/.test(p)) return '숫자만으로는 만들 수 없습니다.';
    const low = p.toLowerCase(), hit = ['nuritech','누리텍','metahall','meta hall','password','qwer','1234',...banned].find(w => w && w.length >= 4 && low.includes(w.toLowerCase()));
    return hit ? `짐작하기 쉬운 말("${hit}")은 넣지 말아 주세요.` : '';
  }
};
