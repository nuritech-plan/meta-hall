'use strict';
/* 내용 편집 화면. 새 항목 종류를 만들면 TABS 에 탭을, 아래에 그리는 함수를 더한다 */
const Editor = { gh:null, vaultShared:false, draft:null, sha:null, dirty:false, tab:'news', sub:'stand', panel:null, status:null, saveButton:null };
const TABS = [['basic','기본 정보'],['guide','음성 안내'],['exhibits','발표물'],['news','알림'],['postit','포스트잇'],['security','보안']];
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
  const input = el('input', { type:'file', accept:o.cutout ? 'image/png,image/webp' : 'image/jpeg,image/png,image/webp,image/gif', onchange:async () => {
    if (!input.files[0]) return;
    try { item.image = o.cutout ? await prepareCutout(input.files[0]) : await prepareImage(input.files[0]); touched(); render(); } catch (err){ say(Editor.status, err.message, 'error'); }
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
const blank = (image='', design=null) => ({ date:today(), title:'', body:'', image, link:'', linkLabel:'', hidden:false, ...(design ? { design } : {}) });
function postFields(n){
  const hide = el('input', { type:'checkbox', checked:n.hidden, onchange:() => { n.hidden = hide.checked; touched(); } });
  return [field('날짜', n, 'date', { type:'date' }), field('제목', n, 'title', { max:100 }), field('내용', n, 'body', { area:true, max:3000 }),
    field('연결 주소 (선택)', n, 'link', { max:800, placeholder:'https://forms.gle/…' }), field('연결 버튼 이름 (선택)', n, 'linkLabel', { max:40, placeholder:'신청서 작성하기' }),
    el('label', {}, hide, '홈페이지에서 숨기기'),
    el('p', { class:'hint' }, '숨겨도 저장한 파일에는 남아 누구나 볼 수 있습니다. 공개하면 안 되는 내용은 쓰지 마세요.')];
}
async function copyScript(){
  const area = document.querySelector('textarea.code');
  try { await navigator.clipboard.writeText(area.value); alert('코드를 복사했습니다.'); } catch (err){ area.select(); alert('복사하지 못했습니다. 선택된 코드를 직접 복사해 주세요.'); }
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

/* ── 발표물 ── */
const blankCallouts = model => Array.from({ length:MODEL_INFO[model].marks }, () => ({ title:'', text:'' }));
function newExhibit(model){
  const have = Editor.draft.exhibits, used = new Set(have.map(e => e.color));
  return { id:randomId(), model, name:'', title:'', presenter:'', text:'', image:'', src:model === 'build' ? BUILD_SAMPLE : '', finish:FINISH_INFO[model] ? Object.keys(FINISH_INFO[model])[0] : '', callouts:blankCallouts(model),
    color:POSTIT_COLORS.find(c => !used.has(c)) || POSTIT_COLORS[have.length % POSTIT_COLORS.length] };
}
function finishPick(x){
  const sel = el('select', { onchange:() => { x.finish = sel.value; touched(); } }, Object.entries(FINISH_INFO[x.model]).map(([k,v]) => el('option', { value:k, selected:k === x.finish }, v)));
  return el('label', {}, '재질', sel);
}
/* 만들기 설명서: 쓰면서 바로 맞는지 알려 준다 */
function buildBox(x){
  const area = el('textarea', { class:'code', rows:16, spellcheck:'false', maxLength:6000, 'aria-label':'만들기 설명서' }), msg = el('p', { class:'hint', role:'status' });
  area.value = x.src;
  const check = () => { const r = parseBuild(area.value); msg.textContent = r.ok ? `올바르게 읽었습니다. 도형 ${r.parts.length}개` : '고쳐 주세요: ' + r.error; msg.style.color = r.ok ? '' : '#b3261e'; };
  area.addEventListener('input', () => { x.src = area.value; touched(); check(); }); check();
  const shapes = Object.entries(BUILD_SHAPES).map(([k,v]) => `${k}(${v})`).join(', '), looks = Object.entries(BUILD_LOOKS).map(([k,v]) => `${k}(${v})`).join(', ');
  return el('div', {}, el('label', {}, '만들기 설명서 (도형을 조합합니다)', area), msg,
    el('p', {}, el('button', { type:'button', onclick:() => { x.src = BUILD_SAMPLE; touched(); render(); } }, '예시로 되돌리기')),
    el('details', {}, el('summary', {}, '쓰는 방법'), el('div', { class:'hint' },
      el('p', {}, '"parts" 안에 { } 로 도형을 하나씩 적고, 쉼표로 구분합니다. 도형은 40개, repeat 를 포함해 모두 150개까지입니다.'),
      el('p', {}, 'shape: ' + shapes), el('p', {}, 'look: ' + looks),
      el('p', {}, 'size 크기(숫자 하나 또는 [가로,높이,깊이], 0.01~2) · color #8fe3ff 처럼 · pos 위치 [x,y,z] · rot 기울기(도) · spin 제자리 회전 속도(초당 도) · tube 고리의 굵기'),
      el('p', {}, 'repeat: { "count":8, "radius":0.8, "orbit":28, "y":0 } 같은 도형 여러 개를 원 둘레에 놓고, orbit(초당 도)로 함께 돌립니다. 전체가 대략 -1 ~ 1 안에 들어오게 만드세요.'))));
}
function exhibitCard(x, i, list){
  const model = el('select', { onchange:() => {
    x.model = model.value; if (x.model === 'build' && !x.src.trim()) x.src = BUILD_SAMPLE;
    if (FINISH_INFO[x.model] && !FINISH_INFO[x.model][x.finish]) x.finish = Object.keys(FINISH_INFO[x.model])[0];
    x.callouts = Array.from({ length:MODEL_INFO[x.model].marks }, (_,j) => x.callouts[j] || { title:'', text:'' }); touched(); render(); } },
    Object.entries(MODEL_INFO).map(([k,v]) => el('option', { value:k, selected:k === x.model }, v.name)));
  const swatches = el('div', { class:'swatches', role:'group', 'aria-label':'포스트잇 색' }, POSTIT_COLORS.map(c => {
    const b = el('button', { type:'button', class:'sw', title:c, 'aria-pressed':String(x.color === c), onclick:() => { x.color = c; touched(); render(); } }); b.style.background = c; return b; }),
    el('input', { type:'color', value:x.color, 'aria-label':'다른 색 고르기', onchange:e => { x.color = e.target.value; touched(); render(); } }));
  return el('div', { class:'card' },
    el('div', {}, x.model === 'photo' && photo(x, { empty:'사진을 올려 주세요', size:'가로로 긴 사진(4:3 권장)이 잘 어울립니다.', required:true }), x.model === 'relief' && photo(x, { empty:'PNG 를 올려 주세요', size:'배경이 투명한 PNG(강아지 그림 등)를 올리면 액자 없이, 두꺼운 금속·유리 판으로 보입니다. 투명한 여백은 자동으로 잘라 냅니다.', required:true, cutout:true }), orderTools(list, i, '발표물')),
    el('div', {}, el('h3', {}, `${i+1}번째 발표물`), el('label', {}, '모양', model),
      field('제목', x, 'title', { max:60 }), field('짧은 이름 (메뉴와 받침 이름표, 12자까지)', x, 'name', { max:12 }), field('발표자', x, 'presenter', { max:80 }),
      field('설명창에 흐르는 글', x, 'text', { area:true, max:4000 }),
      FINISH_INFO[x.model] && finishPick(x), x.model === 'lettering' && field('넣을 글자 (3줄까지, 줄바꿈 가능)', x, 'src', { area:true, max:60 }), x.model === 'build' && buildBox(x),
      el('label', {}, '포스트잇 색', swatches),
      x.callouts.flatMap((c,j) => [field(`설명선 ${j+1} 제목`, c, 'title', { max:24 }), field(`설명선 ${j+1} 설명`, c, 'text', { max:40 })])));
}

/* 이름 칸: 입력을 마치면(칸을 벗어나면) 인사말·전시장 설명에 들어 있던 예전 이름도 새 이름으로 바꾼다 */
function nameField(label, obj, key, max, placeholder){
  let prev = obj[key];
  const input = el('input', { type:'text', maxLength:max, placeholder });
  input.value = obj[key] || '';
  input.addEventListener('input', () => { obj[key] = input.value; touched(); });
  input.addEventListener('change', () => {
    const now = input.value.trim();
    if (prev && prev.trim().length >= 3 && now && now !== prev.trim()){
      const d = Editor.draft, swap = t => t.split(prev.trim()).join(now);
      d.greeting = swap(d.greeting); d.hall.text = swap(d.hall.text); d.hall.guide = swap(d.hall.guide);
    }
    prev = input.value;
  });
  return el('label', {}, label, input);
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
        field('전시장 설명 (화면 아래 상자에 보이고, 도착하면 읽어 줍니다)', hall, 'text', { area:true }),
        field('음성 안내 글 (선택: 비우면 위 설명을 읽습니다)', hall, 'guide', { area:true, max:1000 })))];
  },
  exhibits(){
    const list = Editor.draft.exhibits, full = list.length >= EXHIBIT_MAX;
    const pick = el('select', {}, Object.entries(MODEL_INFO).map(([k,v]) => el('option', { value:k }, v.name)));
    const add = el('button', { type:'button', class:'dark', disabled:full, onclick:() => { list.push(newExhibit(pick.value)); touched(); render(); scrollTo(0, document.body.scrollHeight); } }, full ? `${EXHIBIT_MAX}점을 모두 등록했습니다` : '발표물 추가');
    return [el('h2', {}, `발표물 (${list.length}/${EXHIBIT_MAX})`),
      el('p', { class:'hint' }, '한 점씩 등록합니다. 등록한 만큼 전시장 단상에 놓이고, 하나만 등록하면 하나만 나옵니다. 순서는 단상의 왼쪽부터입니다. 모양은 3D 모형 중에서 고르고, 사진 액자를 고르면 올린 사진이 전시됩니다. 설명창의 글은 빈 줄을 넣으면 문단이 나뉩니다. 설명선은 휴대폰에서도 읽히도록 짧게 쓰고, 제목과 설명을 모두 비우면 그 선은 나오지 않습니다. 리만 가설 물결은 움직임이 많아 1~2개만 권장합니다.'),
      el('div', { class:'card plain' }, el('div', {}, el('label', {}, '추가할 발표물의 모양', pick), add)),
      !list.length && el('p', { class:'hint' }, '등록한 발표물이 없으면 전시장은 비어 있습니다.'),
      ...list.map((x,i) => exhibitCard(x, i, list))];
  },
  /* 알림: 세로 베너, 슬라이드 베너, 알림 글을 나눠서 등록한다 */
  news(){
    const kinds = [['stand','세로 베너 (입간판)', Editor.draft.standBanners.length],['slide','슬라이드 베너 (벽 디스플레이)', Editor.draft.slideBanners.length],['post','알림 글', Editor.draft.news.length]];
    const subs = el('div', { class:'subtabs', role:'tablist' }, kinds.map(([id,name,count]) => el('button', { type:'button', role:'tab', 'data-sub':id, 'aria-selected':String(Editor.sub === id), onclick:() => { Editor.sub = id; render(); scrollTo(0,0); } }, `${name} ${count}`)));
    return [subs, Editor.sub === 'post' ? postView() : bannerView(Editor.sub)];
  },
  basic(){
    const n = Editor.draft.names;
    return [el('h2', {}, '이름'),
      el('p', { class:'hint' }, '여기에 적은 대로 홈페이지의 모든 이름이 바뀝니다. 로비 뒷벽과 입구 간판, 전시장 돔의 간판, 로비의 안내판, 시작 화면, 메뉴 버튼, 브라우저 탭의 제목, 접수원 인사말과 전시장 설명 속의 예전 이름까지 함께 바뀝니다. 간판의 영문은 대문자로 보입니다.'),
      el('div', { class:'card plain' }, el('div', {},
        nameField('1. 전시관 이름', n, 'hall', 40, 'Meta Hall'),
        nameField('2. 전시 행사명', n, 'event', 60, '세계 학술 연구 발표전'),
        nameField('3. 부제 (비우면 부제 줄이 사라집니다)', n, 'sub', 80, 'World Research Exposition'),
        nameField('4. 전시장 명', n, 'venue', 40, '연구 발표 전시장')))];
  },
  postit(){
    const p = Editor.draft.postit, code = el('textarea', { readOnly:true, rows:12, class:'code' }, postitScript());
    return [el('h2', {}, '포스트잇 벽'),
      el('p', { class:'hint' }, '방문객이 전시물을 고르고 \"멋져요\" \"재밌어요\" 같은 긍정적인 느낌만 골라 로비 양쪽 벽에 포스트잇을 붙입니다. 색은 발표물마다 정한 색입니다. 적을 때는 벽 가운데에 한두 장, 많아지면 벽 전체(최대 230장)를 채웁니다. 글은 쓸 수 없고 정해진 느낌만 고를 수 있습니다.'),
      el('div', { class:'card plain' }, el('div', {},
        field('공용 저장소 주소 (선택)', p, 'endpoint', { max:300, placeholder:'https://script.google.com/macros/s/…/exec' }),
        el('p', { class:'hint' }, '비워 두면 포스트잇은 붙인 사람의 기기에서만 보입니다. 모든 방문객이 같은 벽을 보려면 아래 방법으로 무료 구글 스프레드시트를 저장소로 연결하고 그 주소를 위 칸에 넣은 뒤 저장하세요.'),
        el('details', {}, el('summary', {}, '구글 스프레드시트 연결 방법'),
          el('ol', {},
            el('li', {}, '구글 스프레드시트를 새로 만든다. (이름은 자유)'),
            el('li', {}, '메뉴 \"확장 프로그램\" → \"Apps Script\" 를 열고, 기존 코드를 모두 지운 뒤 아래 코드를 붙여 넣고 저장한다.'),
            el('li', {}, '오른쪽 위 \"배포\" → \"새 배포\" → 유형 \"웹 앱\". 실행 사용자는 \"나\", 액세스 권한은 \"모든 사용자\" 로 하고 배포한다. (처음 한 번 권한 승인이 필요합니다.)'),
            el('li', {}, '나온 \"웹 앱 URL\"(…/exec 로 끝남)을 복사해 위 칸에 붙여 넣고 저장한다.'),
            el('li', {}, '잘못된 포스트잇은 스프레드시트의 notes 시트에서 그 줄을 지우면 사라집니다.')),
          el('p', { class:'hint' }, '코드를 고친 뒤에는 \"배포 관리\" 에서 새 버전으로 다시 배포해야 반영됩니다. 이 주소는 홈페이지에서 누구나 볼 수 있으므로, 주소를 아는 사람은 정해진 느낌 값만 보낼 수 있습니다. 시간당 횟수를 제한해 두었지만 악의적인 도배를 완전히 막을 수는 없습니다.'),
          code,
          el('p', {}, el('button', { type:'button', onclick:copyScript }, '코드 복사')))))];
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
  for (const [list, name] of [[Editor.draft.standBanners,'세로 베너'],[Editor.draft.slideBanners,'슬라이드 베너']]){
    const empty = list.findIndex(n => n.design && !n.design.text.trim());
    if (empty >= 0) return say(Editor.status, `${name} ${empty+1}번째 글자 베너에 글을 써 주세요. (글이 없으면 저장되지 않습니다.)`, 'error');
  }
  const emptyTitle = Editor.draft.exhibits.findIndex(x => !x.title.trim());
  if (emptyTitle >= 0) return say(Editor.status, `${emptyTitle+1}번째 발표물의 제목을 입력해 주세요.`, 'error');
  for (const [i,x] of Editor.draft.exhibits.entries()){
    if (x.model !== 'build') continue;
    const r = parseBuild(x.src.trim() ? x.src : BUILD_SAMPLE);
    if (!r.ok) return say(Editor.status, `${i+1}번째 발표물의 만들기 설명서를 고쳐 주세요. ${r.error}`, 'error');
  }
  const pe = Editor.draft.postit.endpoint.trim();
  if (pe && !POSTIT_URL.test(pe)) return say(Editor.status, '포스트잇 저장소 주소는 https://script.google.com/macros/s/…/exec 형식이어야 합니다.', 'error');
  Editor.draft.postit.endpoint = pe;
  Editor.saveButton.disabled = true; say(Editor.status, '저장하는 중입니다…');
  const clean = normalizeContent(Editor.draft), root = Editor.gh.root;
  const used = [...clean.news, ...clean.standBanners, ...clean.slideBanners, ...clean.exhibits].map(x => x.image);
  const fresh = [...new Set(used)].filter(p => Pending.has(p) && !Pending.get(p).saved);
  const text = JSON.stringify(clean,null,2) + '\n';
  const files = [...fresh.map(p => ({ path:root+p, base64:Pending.get(p).base64 })), { path:jsonPath(), text }];
  /* 홈 화면에 설치한 앱의 이름(manifest)도 전시관 이름에 맞춘다 */
  try {
    const mf = await Editor.gh.file(root + 'manifest.webmanifest');
    if (mf){ const m = JSON.parse(mf.text), n = clean.names, desc = n.event + (n.sub.trim() ? ' · ' + n.sub.trim() : ''); if (m.name !== n.hall || m.description !== desc){ m.name = n.hall; m.short_name = n.hall.slice(0,12); m.description = desc; files.push({ path:root + 'manifest.webmanifest', text:JSON.stringify(m,null,2) + '\n' }); } }
  } catch (err){}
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
  Editor.sha = file ? file.sha : null; Editor.draft = normalizeContent(raw); Editor.dirty = false; Editor.tab = 'basic';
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
