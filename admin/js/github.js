'use strict';
/* GitHub 저장소 읽기·쓰기 (api.github.com) */
class ConflictError extends Error {}
/* git 이 파일에 붙이는 식별값. 저장 직후 다시 읽지 않고도 "그사이 바뀌었는지" 비교할 수 있다 */
async function blobSha(text){
  const body = new TextEncoder().encode(text), head = new TextEncoder().encode(`blob ${body.length}\0`);
  const all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(b => b.toString(16).padStart(2,'0')).join('');
}
class GitHub {
  constructor({ token, owner, repo, branch, root='' }){ Object.assign(this, { token, owner, repo, branch, root }); }
  get base(){ return `/repos/${encodeURIComponent(this.owner)}/${encodeURIComponent(this.repo)}`; }
  async call(method, url, body){
    let res;
    try {
      res = await fetch('https://api.github.com' + url, { method, cache:'no-store',
        headers:{ Authorization:`Bearer ${this.token}`, Accept:'application/vnd.github+json', ...(body ? { 'Content-Type':'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined });
    } catch (err){ throw new Error('GitHub 에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.'); }
    if (res.ok) return res.status === 204 ? null : res.json();
    const detail = await res.json().then(j => j.message).catch(() => '');
    const text = res.status === 401 ? '접근 키가 올바르지 않거나 기간이 끝났습니다. 새 키로 다시 설정해 주세요.'
      : res.status === 403 ? '권한이 부족합니다. 접근 키의 Contents 권한이 "Read and write" 인지 확인해 주세요.'
      : res.status === 404 ? '저장소나 파일을 찾지 못했습니다. 저장소 이름과 접근 키에 선택한 저장소를 확인해 주세요.'
      : `GitHub 오류 ${res.status}`;
    const error = new Error(detail ? `${text} (${detail})` : text); error.status = res.status; throw error;
  }
  info(){ return this.call('GET', this.base); }
  /* 쓰기 권한 확인: 어디에도 연결되지 않는 작은 조각을 하나 만들어 본다 */
  checkWrite(){ return this.call('POST', `${this.base}/git/blobs`, { content:'ok', encoding:'utf-8' }); }
  async head(){ return (await this.call('GET', `${this.base}/git/ref/heads/${this.branch.split('/').map(encodeURIComponent).join('/')}`)).object.sha; }
  /* 파일이 없으면 null */
  async file(path, ref){
    try {
      const f = await this.call('GET', `${this.base}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref || this.branch)}`);
      return { sha:f.sha, text:new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g,'')), c => c.charCodeAt(0))) };
    } catch (err){ if (err.status === 404) return null; throw err; }
  }
  /* 여러 파일을 한 번의 커밋으로 저장한다.
     files: [{ path, text }] 또는 [{ path, base64 }] 또는 [{ path, remove:true }]
     expect: { path, sha } 를 주면, 그 파일이 그사이 바뀐 경우 저장하지 않고 ConflictError */
  async commit(message, files, expect){
    for (let attempt = 0; ; attempt++){
      const head = await this.head();
      if (expect){ const now = await this.file(expect.path, head); if ((now ? now.sha : null) !== expect.sha) throw new ConflictError('다른 곳에서 먼저 저장한 내용이 있습니다.'); }
      const parent = await this.call('GET', `${this.base}/git/commits/${head}`), tree = [];
      for (const f of files){
        const entry = { path:f.path, mode:'100644', type:'blob' };
        if (f.remove) entry.sha = null;
        else if (f.base64) entry.sha = (await this.call('POST', `${this.base}/git/blobs`, { content:f.base64, encoding:'base64' })).sha;
        else entry.content = f.text;
        tree.push(entry);
      }
      const made = await this.call('POST', `${this.base}/git/trees`, { base_tree:parent.tree.sha, tree });
      const commit = await this.call('POST', `${this.base}/git/commits`, { message, tree:made.sha, parents:[head] });
      try {
        await this.call('PATCH', `${this.base}/git/refs/heads/${this.branch.split('/').map(encodeURIComponent).join('/')}`, { sha:commit.sha, force:false });
        return commit.sha;
      } catch (err){ if (err.status !== 422 || attempt >= 2) throw err; }      // 그사이 다른 커밋이 생기면 다시 시도
    }
  }
}
