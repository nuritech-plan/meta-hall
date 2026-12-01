'use strict';
/* 내용 편집 화면. 새 항목 종류를 만들면 TABS 에 탭을, 아래에 그리는 함수를 더한다 */
const Editor = { gh:null, vaultShared:false, draft:null, sha:null, dirty:false, tab:'news', sub:'stand', panel:null, status:null, saveButton:null };
const TABS = [['guide','음성 안내'],['exhibits','발표물'],['news','알림'],['basic','기본 정보'],['security','보안']];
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
/* ── 알림: 글과 베너 ── */
const today = () => { const now = new Date(), pad = n => String(n).padStart(2,'0'); return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`; };
const blank = (image='') => ({ date:today(), title:'', body:'', image, link:'', linkLabel:'', hidden:false });
function postFields(n){
  const hide = el('input', { type:'checkbox', checked:n.hidden, onchange:() => { n.hidden = hide.checked; touched(); } });
  return [field('날짜', n, 'date', { type:'date' }), field('제목', n, 'title', { max:100 }), field('내용', n, 'body', { area:true, max:3000 }),
    field('연결 주소 (선택)', n, 'link', { max:800, placeholder:'https://forms.gle/…' }), field('연결 버튼 이름 (선택)', n, 'linkLabel', { max:40, placeholder:'신청서 작성하기' }),
    el('label', {}, hide, '홈페이지에서 숨기기'),
    el('p', { class:'hint' }, '숨겨도 저장한 파일에는 남아 누구나 볼 수 있습니다. 공개하면 안 되는 내용은 쓰지 마세요.')];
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
    where:'접수원 옆 뒷벽의 대형 디스플레이에 위에서부터 순서대로 넘어갑니다.', none:'등록한 슬라이드 베너가 없으면 디스플레이가 사라지고, 뒷벽의 전시 간판이 다시 크게 보입니다.' }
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
    el('p', {}, el('label', { class:'file' }, input, el('span', { class:'btn' + (full ? ' off' : '') }, full ? `${o.max}개를 모두 등록했습니다` : '베너 사진 올려서 추가'))),
    el('div', { class:'cards' }, list.map((b,i) => el('div', { class:'card' }, el('div', {}, bannerPhoto(b, kind, o.ratio), orderTools(list, i, '베너')), el('div', {}, postFields(b))))),
    !list.length && el('p', { class:'hint' }, `아직 등록한 ${o.name}가 없습니다.`)].filter(Boolean);
}

/* ── 탭별 화면 ── */
const VIEWS = {
  guide(){
    const hall = Editor.draft.hall;
    return [el('h2', {}, '접수원 인사말'),
      el('p', { class:'hint' }, '로비의 말풍선, 알림창 첫 줄, 음성 안내에 쓰입니다. 줄을 바꾼 대로 보입니다. 휴대폰은 말풍선이 좁으니 40자 안팎을 권장합니다. 비우고 저장하면 기본 인사말로 돌아갑니다.'),
      el('div', { class:'card plain' }, el('div', {}, field('인사말', Editor.draft, 'greeting', { area:true, max:120 }))),
      el('h2', {}, '전시장 안내'),
      el('div', { class:'card plain' }, el('div', {},
        field('전시 제목', hall, 'title', { max:60 }),
        field('전시장 설명 (화면 아래 상자에 보이고, 도착하면 읽어 줍니다)', hall, 'text', { area:true }),
        field('음성 안내 글 (선택: 비우면 위 설명을 읽습니다)', hall, 'guide', { area:true, max:1000 })))];
  },
  exhibits(){
    return [el('h2', {}, '발표물 6점'),
      el('p', { class:'hint' }, '단상의 왼쪽부터의 순서입니다. 여기서는 설명창과 설명선의 글을 바꿉니다. 3D 모형과 메뉴의 짧은 이름은 고정되어 있습니다. 설명창의 글은 빈 줄을 넣으면 문단이 나뉩니다. 설명선은 휴대폰에서도 읽히도록 짧게 쓰고, 제목과 설명을 모두 비우면 그 선은 나오지 않습니다.'),
      ...Editor.draft.exhibits.map((x,i) => el('div', { class:'card plain' }, el('div', {},
        el('h3', {}, `${i+1}. ${EXHIBIT_NAMES[i]}`), field('제목', x, 'title', { max:60 }), field('발표자', x, 'presenter', { max:80 }), field('설명창에 흐르는 글', x, 'text', { area:true, max:4000 }),
        x.callouts.flatMap((c,j) => [field(`설명선 ${j+1} 제목`, c, 'title', { max:24 }), field(`설명선 ${j+1} 설명`, c, 'text', { max:40 })]))))];
  },
  /* 알림: 세로 베너, 슬라이드 베너, 알림 글을 나눠서 등록한다 */
  news(){
    const kinds = [['stand','세로 베너 (입간판)', Editor.draft.standBanners.length],['slide','슬라이드 베너 (벽 디스플레이)', Editor.draft.slideBanners.length],['post','알림 글', Editor.draft.news.length]];
    const subs = el('div', { class:'subtabs', role:'tablist' }, kinds.map(([id,name,count]) => el('button', { type:'button', role:'tab', 'data-sub':id, 'aria-selected':String(Editor.sub === id), onclick:() => { Editor.sub = id; render(); scrollTo(0,0); } }, `${name} ${count}`)));
    return [subs, Editor.sub === 'post' ? postView() : bannerView(Editor.sub)];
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
  }
  Editor.saveButton.disabled = true; say(Editor.status, '저장하는 중입니다…');
  const clean = normalizeContent(Editor.draft), root = Editor.gh.root;
  const used = [...clean.news, ...clean.standBanners, ...clean.slideBanners].map(x => x.image);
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
  $app.replaceChildren(el('header', { class:'top' }, el('div', { class:'in' }, el('b', {}, 'Meta Hall 관리'),
    el('a', { class:'btn', href:'../', target:'_blank', rel:'noopener' }, '홈페이지 보기'), Editor.saveButton,
    el('button', { type:'button', onclick:() => { if (!Editor.dirty || confirm('저장하지 않은 변경이 사라집니다. 잠글까요?')){ Editor.dirty = false; location.reload(); } } }, '잠그기'),
    Editor.status)), tabs, Editor.panel);
  render();
}
addEventListener('beforeunload', e => { if (Editor.dirty){ e.preventDefault(); e.returnValue = ''; } });
