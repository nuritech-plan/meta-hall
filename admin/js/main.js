'use strict';
/* 시작 화면: 처음 설정 → 비밀번호 입력 → 편집 */
const $app = document.getElementById('app');
let credentials = null;          // 열린 금고의 내용. 메모리에만 있고 창을 닫으면 사라진다

/* 주소가 https://계정.github.io/저장소/admin/ 이면 계정과 저장소 이름을 미리 채운다 */
function guessRepo(){
  if (!location.hostname.endsWith('.github.io')) return { owner:'', repo:'' };
  const owner = location.hostname.split('.')[0], first = location.pathname.split('/').filter(Boolean)[0];
  return { owner, repo: !first || first === 'admin' ? `${owner}.github.io` : first };
}
function placeChoice(){
  const make = (value, checked, title, note) => { const r = el('input', { type:'radio', name:'place', value, checked }); return el('label', {}, r, title, el('span', { class:'hint' }, ' ' + note)); };
  const box = el('fieldset', {}, el('legend', {}, '비밀번호로 열 수 있는 곳'),
    make('repo', true, '어느 컴퓨터에서나', '(암호화한 파일을 GitHub 저장소에 둡니다. 12자 이상)'),
    make('local', false, '이 브라우저에서만', '(더 안전합니다. 다른 컴퓨터에서는 처음 설정을 다시 합니다. 8자 이상)'));
  return { box, get shared(){ return box.querySelector('input:checked').value === 'repo'; } };
}
/* 금고를 만들어 보관한다. 저장소 방식이면 올리고, 아니면 저장소에 남은 금고를 지운다 */
async function storeVault(data, password, shared){
  const gh = new GitHub(data), vault = await Vault.seal(data, password), path = data.root + 'admin/vault.json';
  const kept = Vault.saveLocal(vault);
  if (shared) await gh.commit('관리 페이지 비밀번호 설정', [{ path, text:JSON.stringify(vault)+'\n' }]);
  else {
    if (!kept) throw new Error('이 브라우저에 저장할 수 없습니다. 사생활 보호 창이 아닌지 확인해 주세요.');
    if (await gh.file(path)) await gh.commit('저장소의 관리 비밀번호 파일 삭제', [{ path, remove:true }]);
  }
}
function setupScreen(canGoBack){
  const g = guessRepo(), msg = el('p', { class:'msg', role:'status' });
  const input = (type, extra={}) => el('input', { type, autocomplete:'off', autocapitalize:'off', required:true, ...extra });
  const owner = input('text', { value:g.owner }), repo = input('text', { value:g.repo }), branch = input('text', { required:false, placeholder:'비우면 기본 브랜치' });
  const token = input('password', { placeholder:'github_pat_…' }), pw = input('password', { autocomplete:'new-password' }), pw2 = input('password', { autocomplete:'new-password' });
  const place = placeChoice(), button = el('button', { type:'submit', class:'primary' }, '확인하고 설정 마치기');
  const form = el('form', { onsubmit:async e => {
    e.preventDefault();
    const problem = Vault.problem(pw.value, place.shared, [owner.value, repo.value]);
    if (problem) return say(msg, problem, 'error');
    if (pw.value !== pw2.value) return say(msg, '두 비밀번호가 서로 다릅니다.', 'error');
    button.disabled = true; say(msg, 'GitHub 를 확인하는 중입니다…');
    try {
      const data = { token:token.value.trim(), owner:owner.value.trim(), repo:repo.value.trim(), branch:branch.value.trim(), root:'' };
      const gh = new GitHub(data), info = await gh.info();
      data.branch = gh.branch = data.branch || info.default_branch;
      await gh.checkWrite();
      if (!await gh.file('data/content.json')){
        if (await gh.file('docs/data/content.json')) data.root = gh.root = 'docs/';
        else throw new Error(`"${data.branch}" 브랜치에서 data/content.json 을 찾지 못했습니다. 홈페이지 파일을 먼저 올려 주세요.`);
      }
      say(msg, '비밀번호를 설정하는 중입니다…');
      await storeVault(data, pw.value, place.shared);
      credentials = data; await openEditor(new GitHub(data));
      say(Editor.status, place.shared ? '설정했습니다. 다른 컴퓨터에서는 1~2분 뒤부터 비밀번호로 열 수 있습니다.' : '설정했습니다.', 'ok');
    } catch (err){ button.disabled = false; say(msg, err.message, 'error'); }
  } },
    el('label', {}, 'GitHub 계정(또는 조직) 이름', owner), el('label', {}, '저장소 이름', repo), el('label', {}, '브랜치', branch),
    el('label', {}, 'GitHub 접근 키 (Fine-grained token)', token),
    el('details', {}, el('summary', {}, '접근 키 만드는 방법'), el('ol', {},
      el('li', {}, 'GitHub 오른쪽 위 프로필 → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token'),
      el('li', {}, 'Resource owner 에서 저장소를 가진 계정(조직 저장소라면 그 조직)을 선택'),
      el('li', {}, 'Repository access 에서 "Only select repositories" 를 고르고 홈페이지 저장소 하나만 선택'),
      el('li', {}, 'Permissions 의 Repository permissions 에서 Contents 를 "Read and write" 로 (다른 권한은 넣지 않음)'),
      el('li', {}, '만료일(Expiration)을 정하고 Generate token 을 누른 뒤, 보이는 키를 복사해 위 칸에 붙여 넣기'))),
    el('label', {}, '새 비밀번호', pw), el('label', {}, '새 비밀번호 다시', pw2),
    el('p', { class:'hint' }, '서로 관계없는 낱말 네다섯 개를 이어 쓰면 외우기 쉽고 안전합니다. 다른 곳에서 쓰는 비밀번호는 쓰지 마세요.'),
    place.box, el('div', { class:'row' }, button, canGoBack && el('button', { type:'button', onclick:start }, '돌아가기')), msg);
  $app.replaceChildren(el('div', { class:'box' }, el('h1', {}, 'Meta Hall 관리 · 처음 설정'),
    el('p', { class:'hint' }, '한 번만 하면 됩니다. 이후에는 비밀번호만 입력합니다.'), form));
}
function unlockScreen(vaults){
  const msg = el('p', { class:'msg', role:'status' }), pw = el('input', { type:'password', autocomplete:'current-password', required:true });
  const button = el('button', { type:'submit', class:'primary' }, '열기');
  $app.replaceChildren(el('div', { class:'box' }, el('h1', {}, 'Meta Hall 관리'),
    el('form', { onsubmit:async e => {
      e.preventDefault(); button.disabled = true; say(msg, '확인하는 중입니다…');
      let data = null;
      for (const v of vaults){ try { data = await Vault.open(v, pw.value); break; } catch (err){} }
      if (!data){ await new Promise(r => setTimeout(r,1000)); button.disabled = false; return say(msg, '비밀번호가 맞지 않습니다.', 'error'); }
      try { credentials = data; await openEditor(new GitHub(data)); }
      catch (err){ button.disabled = false; say(msg, err.message, 'error'); }
    } }, el('label', {}, '비밀번호', pw), el('div', { class:'row' }, button), msg),
    el('p', {}, el('button', { type:'button', onclick:() => setupScreen(true) }, '접근 키로 다시 설정')),
    el('p', { class:'hint' }, '비밀번호를 잊었거나 접근 키의 기간이 끝났으면 "접근 키로 다시 설정"을 누르세요.')));
  pw.focus();
}
function securityView(){
  const msg = el('p', { class:'msg', role:'status' }), pw = el('input', { type:'password', autocomplete:'new-password' }), pw2 = el('input', { type:'password', autocomplete:'new-password' });
  const place = placeChoice(), change = el('button', { type:'button', class:'dark', onclick:async () => {
    const problem = Vault.problem(pw.value, place.shared, [credentials.owner, credentials.repo]);
    if (problem) return say(msg, problem, 'error');
    if (pw.value !== pw2.value) return say(msg, '두 비밀번호가 서로 다릅니다.', 'error');
    change.disabled = true; say(msg, '바꾸는 중입니다…');
    try { await storeVault(credentials, pw.value, place.shared); say(msg, '비밀번호를 바꿨습니다. 다른 컴퓨터에는 1~2분 뒤 반영됩니다.', 'ok'); pw.value = pw2.value = ''; }
    catch (err){ say(msg, err.message, 'error'); }
    change.disabled = false;
  } }, '비밀번호 바꾸기');
  return [el('h2', {}, '비밀번호 바꾸기'), el('div', { class:'card plain' }, el('div', {}, el('label', {}, '새 비밀번호', pw), el('label', {}, '새 비밀번호 다시', pw2), place.box, change, msg)),
    el('h2', {}, '안전하게 쓰기'), el('div', { class:'card plain' }, el('div', {},
      el('p', {}, '비밀번호나 접근 키가 새어 나갔다고 생각되면 GitHub 의 Fine-grained tokens 화면에서 해당 키를 삭제(Delete)하세요. 그 즉시 이전 비밀번호로는 아무것도 바꿀 수 없습니다. 그런 다음 새 키로 다시 설정하면 됩니다. 비밀번호만 바꾸면 예전 암호 파일이 GitHub 기록에 남으므로 충분하지 않습니다.'),
      el('div', { class:'row' }, el('button', { type:'button', onclick:() => { Vault.clearLocal(); say(msg, '이 브라우저에 저장한 암호 파일을 지웠습니다.', 'ok'); } }, '이 브라우저에서 지우기'))))];
}
async function start(){
  /* 다른 페이지가 이 화면을 속에 넣어, 모르게 누르도록 유도하지 못하게 한다 */
  if (window.top !== window.self) return $app.replaceChildren(el('div', { class:'box' }, el('h1', {}, '열 수 없습니다'), el('p', {}, '관리 페이지는 다른 페이지 안에서 열 수 없습니다. 주소창에 직접 입력해 열어 주세요.')));
  if (!window.crypto || !crypto.subtle) return $app.replaceChildren(el('div', { class:'box' }, el('h1', {}, '열 수 없습니다'), el('p', {}, '관리 페이지는 https 주소(예: GitHub Pages)에서 열어야 합니다.')));
  const vaults = await Vault.find();
  if (vaults.length) unlockScreen(vaults); else setupScreen(false);
}
start();
