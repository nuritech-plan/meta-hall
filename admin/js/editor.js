'use strict';
/* 내용 편집 화면. 새 항목 종류를 만들면 TABS 에 탭을, 아래에 그리는 함수를 더한다 */
const Editor = { gh:null, vaultShared:false, draft:null, sha:null, dirty:false, tab:'news', sub:'stand', panel:null, status:null, saveButton:null };
const TABS = [['guide','음성 안내'],['news','알림'],['signage','디지털 사이니지'],['kiosk','키오스크'],['software','소프트웨어'],['portfolio','포트폴리오'],['basic','기본 정보'],['security','보안']];
const jsonPath = () => Editor.gh.root + 'data/content.json';
function touched(){ Editor.dirty = true; Editor.saveButton.disabled = false; say(Editor.status, '저장하지 않은 변경이 있습니다.'); }

/* ── 입력 칸 ── */
function field(label, obj, key, o={}){
  const input = o.area ? el('textarea', { maxLength:o.max || 300 }) : el('input', { type:o.type || 'text', maxLength:o.max || 200, placeholder:o.placeholder || '' });
  input.value = obj[key] || '';
  input.addEventListener('input', () => { obj[key] = input.value; touched(); });
  return el('label', {}, label, input);
}
function photo(item, o={}){
  const thumb = el('div', { class:'thumb' });
  const show = () => {
    thumb.textContent = '';
    if (!item.image) return thumb.append(o.empty || '사진 없음');
    const img = el('img', { src:imageUrl(item.image), alt:'등록한 사진' });
    img.addEventListener('error', () => { thumb.textContent = '저장한 사진이 홈페이지에 반영되는 중입니다.'; });
    thumb.append(img);
  };
  const input = el('input', { type:'file', accept:'image/jpeg,image/png,image/webp,image/gif', onchange:async () => {
    if (!input.files[0]) return;
    try { item.image = await prepareImage(input.files[0]); touched(); render(); } catch (err){ say(Editor.status, err.message, 'error'); }
  } });
  show();
  return el('div', {}, thumb, o.size && el('p', { class:'hint' }, o.size),
    el('div', { class:'cardtools' },
      el('label', { class:'file' }, input, el('span', { class:'btn' }, item.image ? '사진 바꾸기' : '사진 고르기')),
      item.image && !o.required && el('button', { type:'button', onclick:() => { item.image = ''; touched(); render(); } }, '사진 빼기')));
}
function orderTools(list, i, what){
  const move = d => { [list[i], list[i+d]] = [list[i+d], list[i]]; touched(); render(); };
  return el('div', { class:'cardtools' },
    el('button', { type:'button', disabled:i === 0, onclick:() => move(-1) }, '위로'),
    el('button', { type:'button', disabled:i === list.length-1, onclick:() => move(1) }, '아래로'),
    el('button', { type:'button', class:'danger', onclick:() => { if (confirm(`이 ${what}을(를) 지울까요? 저장해야 홈페이지에 반영됩니다.`)){ list.splice(i,1); touched(); render(); } } }, '지우기'));
}
function hallTexts(key, name){
  const hall = Editor.draft.halls[key], tags = { text:hall.tags.join(', ') };
  const input = field('분류 표시 (쉼표로 구분, 최대 6개)', tags, 'text', { max:140 });
  input.querySelector('input').addEventListener('input', () => { hall.tags = tags.text.split(',').map(s => s.trim()).filter(Boolean).slice(0,6); });
  return [el('h2', {}, `${name} 전시관`), el('div', { class:'card plain', 'data-hall':key }, el('div', {},
    field('제목', hall, 'title', { max:60 }),
    field('전시관 설명 (화면 아래 상자에 보이고, 도착하면 읽어 줍니다)', hall, 'text', { area:true }),
    field('음성 안내 글 (선택: 따로 읽어 줄 말이 있을 때만. 비우면 위 설명을 읽습니다)', hall, 'guide', { area:true, max:1000 }),
    input))];
}
const askWhere = () => el('p', { class:'hint' }, '이 전시관의 제목, 설명, 음성 안내 글은 "음성 안내" 탭에서 바꿉니다.');

/* ── 알림: 글과 베너 ── */
const today = () => { const now = new Date(), pad = n => String(n).padStart(2,'0'); return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`; };
const blank = (image='', design=null) => ({ date:today(), title:'', body:'', image, link:'', linkLabel:'', hidden:false, ...(design ? { design } : {}) });
function postFields(n){
  const hide = el('input', { type:'checkbox', checked:n.hidden, onchange:() => { n.hidden = hide.checked; touched(); } });
  return [field('날짜', n, 'date', { type:'date' }), field('제목', n, 'title', { max:100 }), field('내용', n, 'body', { area:true, max:3000 }),
    field('연결 주소 (선택)', n, 'link', { max:800, placeholder:'https://forms.gle/…' }), field('연결 버튼 이름 (선택)', n, 'linkLabel', { max:40, placeholder:'신청서 작성하기' }),
    el('label', {}, hide, '홈페이지에서 숨기기')];
}
function postView(){
  const list = Editor.draft.news;
  return [el('h2', {}, '알림 글'),
    el('p', { class:'hint' }, '홈페이지에서 오른쪽 위 \"알림\" 버튼이나 접수원을 누르면 날짜가 새로운 순서로 목록이 보입니다. 제목과 내용이 모두 빈 글은 저장되지 않습니다. 구글 설문지·신청서 주소는 \"연결 주소\"에 넣으세요. 베너의 내용은 위의 베너 칸에서 등록하며, 이 목록에는 나오지 않습니다.'),
    el('p', {}, el('button', { type:'button', class:'dark', disabled:list.length >= NEWS_MAX, onclick:() => { list.unshift(blank()); touched(); render(); } }, '새 알림 쓰기')),
    el('div', { class:'cards' }, list.map((n,i) => el('div', { class:'card' }, el('div', {}, photo(n, { empty:'사진 없이 등록 가능' }), orderTools(list, i, '알림')), el('div', {}, postFields(n))))),
    !list.length && el('p', { class:'hint' }, '아직 등록한 알림 글이 없습니다.')].flat();
}
const BANNER_KINDS = {
  stand:{ key:'standBanners', name:'세로 베너', max:STAND_MAX, ratio:1/3, size:'권장 이미지 비율  가로 1 : 세로 3  (예: 600×1800)',
    where:'로비 왼쪽, 접수원 앞쪽에 세우는 입간판입니다. 위에서부터 왼쪽 → 오른쪽 순서로 섭니다.', none:'등록한 세로 베너가 없으면 입간판은 하나도 보이지 않습니다.' },
  slide:{ key:'slideBanners', name:'슬라이드 베너', max:SLIDE_MAX, ratio:4/3, size:'권장 이미지 비율  가로 4 : 세로 3  (예: 1200×900)',
    where:'접수원 옆 뒷벽의 대형 디스플레이에 위에서부터 순서대로 넘어갑니다.', none:'등록한 슬라이드 베너가 없으면 디스플레이가 사라지고, 뒷벽의 회사 간판이 다시 크게(표어까지) 보입니다.' }
};
/* 홈페이지에 보이는 모습 그대로의 미리 보기: 가로폭에 맞추고, 세로로 길면 위쪽부터 */
function bannerPhoto(item, kind, ratio){
  const frame = el('div', { class:'bthumb ' + kind }), note = el('p', { class:'hint' });
  const img = el('img', { src:imageUrl(item.image), alt:'등록한 베너' });
  img.addEventListener('load', () => {
    const r = img.naturalWidth/img.naturalHeight, size = `올린 사진 ${img.naturalWidth}×${img.naturalHeight}`;
    note.textContent = Math.abs(r/ratio - 1) < .03 ? `${size} · 권장 비율에 맞습니다.` : r < ratio ? `${size} · 세로로 길어 위쪽부터 보이고 아래가 잘립니다.` : `${size} · 낮은 사진이라 위아래에 여백이 생깁니다.`;
  });
  img.addEventListener('error', () => { frame.textContent = '저장한 사진이 홈페이지에 반영되는 중입니다.'; });
  frame.append(img);
  const input = el('input', { type:'file', accept:'image/jpeg,image/png,image/webp,image/gif', onchange:async () => {
    if (!input.files[0]) return;
    try { item.image = await prepareImage(input.files[0], BANNER_SIZE); touched(); render(); } catch (err){ say(Editor.status, err.message, 'error'); }
  } });
  return el('div', {}, frame, note, el('div', { class:'cardtools' }, el('label', { class:'file' }, input, el('span', { class:'btn' }, '사진 바꾸기'))));
}
/* 글자 베너: 실제 베너의 가로세로 비율의 입력창에, 홈페이지에 보일 글자 크기 그대로 쓴다 */
const measureCtx = document.createElement('canvas').getContext('2d');
function bannerText(item, kind){
  const d = item.design, [W,H] = TEXT_SHAPE[d.shape || kind], box = el('div', { class:'btext ' + kind });
  const area = el('textarea', { maxLength:400, 'aria-label':'베너에 보일 글', placeholder:'여기에 베너에 보일 글을 쓰세요. 줄을 바꾸면 홈페이지에서도 그 자리에서 줄이 바뀝니다.', spellcheck:'false' }), warn = el('p', { class:'hint', role:'status' });
  area.value = d.text; box.append(area);
  const apply = () => {
    box.style.setProperty('--sz', d.size); box.style.background = d.bg;
    Object.assign(area.style, { fontFamily:TEXT_FONTS[d.font].css, textAlign:d.align, color:d.color });
    const L = layoutBannerText(measureCtx, W, H, d.text.trim() ? d : { ...d, text:' ' });
    warn.textContent = L.over ? '글이 베너 아래로 넘쳐 잘립니다. 글자 크기를 줄이거나 글을 줄여 주세요.' : '';
  };
  area.addEventListener('input', () => { d.text = area.value; apply(); touched(); });
  const size = el('input', { type:'range', min:TEXT_SIZE.min, max:TEXT_SIZE.max, step:1, value:d.size, 'aria-label':'글자 크기' }), sizeNo = el('b', {}, String(d.size));
  size.addEventListener('input', () => { d.size = +size.value; sizeNo.textContent = size.value; apply(); touched(); });
  const color = (key, label) => { const c = el('input', { type:'color', value:d[key], 'aria-label':label }); c.addEventListener('input', () => { d[key] = c.value; apply(); touched(); }); return el('label', { class:'inline' }, label, c); };
  const fonts = Object.entries(TEXT_FONTS);
  const fontSel = fonts.length > 1 && el('select', { 'aria-label':'글꼴', onchange:() => { d.font = fontSel.value; apply(); touched(); } }, fonts.map(([k,v]) => el('option', { value:k, selected:k === d.font }, v.name)));
  const aligns = Object.entries(TEXT_ALIGN).map(([k,v]) => el('button', { type:'button', class:'seg' + (k === d.align ? ' on' : ''), 'aria-pressed':String(k === d.align), onclick:() => {
    d.align = k; aligns.forEach((b,i) => { const on = Object.keys(TEXT_ALIGN)[i] === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); apply(); touched(); } }, v));
  apply();
  return el('div', {}, box, warn,
    el('label', {}, el('span', {}, '글자 크기 ', sizeNo), size),
    fontSel && el('label', {}, '글꼴', fontSel),
    el('div', { class:'segs', role:'group', 'aria-label':'글자 정렬' }, aligns),
    el('div', { class:'colors' }, color('color','글자 색'), color('bg','배경색 (베너 색)')));
}
function bannerView(kind){
  const o = BANNER_KINDS[kind], list = Editor.draft[o.key], full = list.length >= o.max;
  const input = el('input', { type:'file', multiple:true, disabled:full, accept:'image/jpeg,image/png,image/webp,image/gif', onchange:async () => {
    const files = [...input.files], room = o.max - list.length;
    for (const f of files.slice(0,room)){ try { say(Editor.status, `사진 준비 중: ${f.name}`); list.push(blank(await prepareImage(f, BANNER_SIZE))); touched(); } catch (err){ alert(`${f.name}: ${err.message}`); } }
    render(); if (files.length > room) alert(`${o.name}는 ${o.max}개까지 등록할 수 있어 ${room}장만 넣었습니다.`);
  } });
  return [el('h2', {}, `${o.name} (${list.length}/${o.max})`),
    el('p', { class:'ratio' }, o.size),
    el('p', { class:'hint' }, `${o.where} ${o.none}`),
    el('p', { class:'hint' }, '누르면: 제목이나 내용이 있으면 알림 창에 그 베너의 내용이 열립니다(연결 주소가 있으면 버튼으로 보입니다). 제목과 내용 없이 연결 주소만 있으면 바로 그 주소가 열립니다. 둘 다 없으면 이미지만 크게 보입니다.'),
    el('p', { class:'addrow' }, el('label', { class:'file' }, input, el('span', { class:'btn' + (full ? ' off' : '') }, full ? `${o.max}개를 모두 등록했습니다` : '베너 사진 올려서 추가')),
      !full && el('button', { type:'button', class:'dark', onclick:() => { list.push(blank('', textDefault(kind))); touched(); render(); } }, '글자 베너 추가')),
    el('div', { class:'cards' }, list.map((b,i) => el('div', { class:'card' + (b.design ? ' textcard ' + kind : '') }, el('div', {}, b.design ? bannerText(b, kind) : bannerPhoto(b, kind, o.ratio), orderTools(list, i, '베너')), el('div', {}, postFields(b))))),
    !list.length && el('p', { class:'hint' }, `아직 등록한 ${o.name}가 없습니다.`)].filter(Boolean);
}

/* ── 탭별 화면 ── */
const VIEWS = {
  guide(){
    return [el('h2', {}, '접수원 인사말'),
      el('p', { class:'hint' }, '로비의 말풍선, 알림창 첫 줄, 음성 안내에 쓰입니다. 줄을 바꾼 대로 보입니다. 휴대폰은 말풍선이 좁으니 40자 안팎을 권장합니다. 비우고 저장하면 기본 인사말로 돌아갑니다.'),
      el('div', { class:'card plain' }, el('div', {}, field('인사말', Editor.draft, 'greeting', { area:true, max:120 }))),
      ...[['signage','디지털 사이니지'],['kiosk','키오스크'],['software','소프트웨어'],['portfolio','포트폴리오']].flatMap(([key,name]) => hallTexts(key, name))];
  },
  /* 알림: 세로 베너, 슬라이드 베너, 알림 글을 나눠서 등록한다 */
  news(){
    const kinds = [['stand','세로 베너 (입간판)', Editor.draft.standBanners.length],['slide','슬라이드 베너 (벽 디스플레이)', Editor.draft.slideBanners.length],['post','알림 글', Editor.draft.news.length]];
    const subs = el('div', { class:'subtabs', role:'tablist' }, kinds.map(([id,name,count]) => el('button', { type:'button', role:'tab', 'data-sub':id, 'aria-selected':String(Editor.sub === id), onclick:() => { Editor.sub = id; render(); scrollTo(0,0); } }, `${name} ${count}`)));
    return [subs, Editor.sub === 'post' ? postView() : bannerView(Editor.sub)];
  },
  signage(){
    const list = Editor.draft.signage;
    const input = el('input', { type:'file', multiple:true, accept:'image/jpeg,image/png,image/webp,image/gif', onchange:async () => {
      const files = [...input.files].slice(0, SIGNAGE_MAX - list.length);
      for (const f of files){ try { say(Editor.status, `사진 준비 중: ${f.name}`); list.push({ title:'', desc:'', image:await prepareImage(f) }); touched(); } catch (err){ alert(`${f.name}: ${err.message}`); } }
      render();
    } });
    return [askWhere(), el('h2', {}, `모니터에 흐르는 사진 (${list.length}/${SIGNAGE_MAX})`),
      el('p', { class:'hint' }, '사진을 하나라도 등록하면 예시 화면 대신 등록한 사진만 15대의 모니터에 번갈아 나옵니다. 가로 16:9 (예: 1600×900) 사진을 권장하며, 비율이 다르면 가운데를 기준으로 잘립니다. 보기 좋게 하려면 6장 이상 등록하세요.'),
      el('p', {}, el('label', { class:'file' }, input, el('span', { class:'btn' }, '사진 여러 장 추가'))),
      el('div', { class:'cards' }, list.map((s,i) => el('div', { class:'card' }, el('div', {}, photo(s, { required:true }), orderTools(list, i, '사진')),
        el('div', {}, field('제목 (사진을 크게 볼 때 표시)', s, 'title', { max:80 }), field('설명', s, 'desc', { area:true })))))];
  },
  kiosk(){
    const size = ['세로 540×960 권장','세로 600×960 권장','세로 700×960 권장','세로 580×960 권장','가로 960×600 권장','세로 540×960 권장'];
    return [askWhere(), el('h2', {}, '키오스크 6대'), el('p', { class:'hint' }, '전시관 왼쪽부터의 순서입니다. 사진이 없는 자리에는 예시 화면이 나옵니다.'),
      el('div', { class:'cards' }, Editor.draft.kiosk.map((k,i) => el('div', { class:'card' }, photo(k, { empty:'예시 화면', size:size[i] }),
        el('div', {}, el('h3', {}, `${i+1}번`), field('이름 (발밑 팻말)', k, 'name', { max:80 }), field('설명 (비우면 전시관 설명을 보여 줍니다)', k, 'desc', { area:true })))))];
  },
  software(){
    const slot = [['가운데 대형 화면','가로 1280×720 권장'],['왼쪽 화면','가로 1280×720 권장'],['오른쪽 화면','가로 1280×720 권장'],['스마트폰 1','세로 360×740 권장'],['스마트폰 2','세로 360×740 권장'],['스마트폰 3','세로 360×740 권장'],['노트북','가로 1280×720 권장']];
    return [askWhere(), el('h2', {}, '전시 화면 7곳'),
      el('div', { class:'cards' }, Editor.draft.software.map((s,i) => el('div', { class:'card' }, photo(s, { empty:'예시 화면', size:slot[i][1] }),
        el('div', {}, el('h3', {}, slot[i][0]), field('제목', s, 'title', { max:80 }), field('설명 (비우면 전시관 설명을 보여 줍니다)', s, 'desc', { area:true })))))];
  },
  portfolio(){
    return [askWhere(), el('h2', {}, '액자 9개'), el('p', { class:'hint' }, '윗줄 5개, 아랫줄 4개를 왼쪽부터 채웁니다. 사진이 없으면 분류에 맞는 예시 그림이 나옵니다.'),
      el('div', { class:'cards' }, Editor.draft.portfolio.map((p,i) => {
        const type = el('select', { onchange:() => { p.type = type.value; touched(); } }, [['s','사이니지'],['k','키오스크'],['w','웹'],['a','모바일 앱']].map(([v,t]) => el('option', { value:v }, t)));
        type.value = p.type;
        return el('div', { class:'card' }, photo(p, { empty:'예시 그림', size:'가로 960×600 권장' }),
          el('div', {}, el('h3', {}, `${i+1}번 액자`), el('label', {}, '분류 (예시 그림 모양)', type), field('제목', p, 'title', { max:80 }), field('설명', p, 'desc', { area:true })));
      }))];
  },
  basic(){
    const d = Editor.draft;
    return [el('h2', {}, '문의 정보'), el('div', { class:'card plain' }, el('div', {}, field('전화', d.contact, 'phone', { max:60 }), field('이메일', d.contact, 'email', { max:80 }), field('주소', d.contact, 'address', { max:160 })))];
  },
  security(){ return securityView(); }
};
function render(){
  const y = scrollY;
  Editor.panel.replaceChildren(...VIEWS[Editor.tab]().flat().filter(Boolean));
  scrollTo(0, y);
}
async function save(){
  for (const [list, name] of [[Editor.draft.standBanners,'세로 베너'],[Editor.draft.slideBanners,'슬라이드 베너'],[Editor.draft.news,'알림 글']]){
    const bad = list.findIndex(n => n.link.trim() && !safeLink(n.link));
    if (bad >= 0) return say(Editor.status, `${name} ${bad+1}번째의 연결 주소는 https:// 로 시작해야 합니다.`, 'error');
    const empty = list.findIndex(n => n.design && !n.design.text.trim());
    if (empty >= 0) return say(Editor.status, `${name} ${empty+1}번째 글자 베너에 글을 써 주세요. (글이 없으면 저장되지 않습니다.)`, 'error');
  }
  Editor.saveButton.disabled = true; say(Editor.status, '저장하는 중입니다…');
  const clean = normalizeContent(Editor.draft), root = Editor.gh.root;
  const used = [...clean.signage, ...clean.kiosk, ...clean.software, ...clean.portfolio, ...clean.news, ...clean.standBanners, ...clean.slideBanners].map(x => x.image).filter(Boolean);
  const fresh = [...new Set(used)].filter(p => Pending.has(p) && !Pending.get(p).saved);
  const text = JSON.stringify(clean,null,2) + '\n';
  const files = [...fresh.map(p => ({ path:root+p, base64:Pending.get(p).base64 })), { path:jsonPath(), text }];
  Editor.panel.inert = true;                       // 저장하는 동안의 수정은 잃어버릴 수 있으므로 막는다
  try {
    try { await Editor.gh.commit('관리 페이지에서 내용 수정', files, { path:jsonPath(), sha:Editor.sha }); }
    catch (err){
      if (!(err instanceof ConflictError)) throw err;
      if (!confirm(err.message + '\n지금 화면의 내용으로 덮어쓸까요? (취소하면 저장하지 않습니다. 새로고침하면 최신 내용을 볼 수 있습니다.)')){ Editor.saveButton.disabled = false; return say(Editor.status, '저장하지 않았습니다.', 'error'); }
      await Editor.gh.commit('관리 페이지에서 내용 수정', files);
    }
    Editor.sha = await blobSha(text);
    fresh.forEach(p => Pending.get(p).saved = true);
    Editor.draft = clean; Editor.dirty = false; render();
    say(Editor.status, '저장했습니다. 홈페이지에는 보통 1~2분 뒤에 반영됩니다.', 'ok');
  }
  catch (err){ Editor.saveButton.disabled = false; say(Editor.status, err.message, 'error'); }
  finally { Editor.panel.inert = false; }
}
async function openEditor(gh){
  Editor.gh = gh;
  const file = await gh.file(jsonPath());
  let raw = null;
  if (file){ try { raw = JSON.parse(file.text); } catch (err){ throw new Error('data/content.json 의 형식이 깨져 있습니다. GitHub 에서 이전 버전으로 되돌려 주세요.'); } }
  Editor.sha = file ? file.sha : null; Editor.draft = normalizeContent(raw); Editor.dirty = false; Editor.tab = 'guide';
  Editor.status = el('p', { class:'msg', role:'status' });
  Editor.saveButton = el('button', { type:'button', class:'primary', disabled:true, onclick:save }, '저장해서 홈페이지에 반영');
  Editor.panel = el('section', { class:'panel' });
  const tabs = el('nav', { class:'tabs' }, TABS.map(([id,name]) => el('button', { type:'button', 'data-tab':id, 'aria-selected':String(id === Editor.tab), onclick:() => {
    Editor.tab = id; tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id))); render(); scrollTo(0,0); } }, name)));
  $app.replaceChildren(el('header', { class:'top' }, el('div', { class:'in' }, el('b', {}, 'NURITECH 관리'),
    el('a', { class:'btn', href:'../', target:'_blank', rel:'noopener' }, '홈페이지 보기'), Editor.saveButton,
    el('button', { type:'button', onclick:() => { if (!Editor.dirty || confirm('저장하지 않은 변경이 사라집니다. 잠글까요?')){ Editor.dirty = false; location.reload(); } } }, '잠그기'),
    Editor.status)), tabs, Editor.panel);
  render();
}
addEventListener('beforeunload', e => { if (Editor.dirty){ e.preventDefault(); e.returnValue = ''; } });
