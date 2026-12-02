'use strict';
/* 포스트잇 공용 저장소로 쓰는 구글 Apps Script 코드. 관리 페이지의 "포스트잇" 탭에서 복사해 쓴다.
   홈페이지(js/world/lobby/postits.js)와 주고받는 형식: GET → [{n,t,ex,r}], POST(JSON {n,ex,r,v}) */
function postitScript(){
  return `// Meta Hall 포스트잇 저장소 (구글 스프레드시트에 연결된 Apps Script)
var MAX_READ = 500;     // 한 번에 보내 주는 최근 포스트잇 수
var PER_HOUR = 20;      // 한 방문객이 한 시간에 붙일 수 있는 수
var ALL_HOUR = 400;     // 모든 방문객이 한 시간에 붙일 수 있는 수
var REACTIONS = ${REACTIONS.length};     // 느낌의 종류 수 (0 ~ ${REACTIONS.length - 1})

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName('notes');
  if (!s) {
    s = ss.insertSheet('notes');
    s.appendRow(['n', 'time', 'exhibit', 'reaction']);
    s.getRange(1, 1, s.getMaxRows(), 1).setNumberFormat('@');
  }
  return s;
}
function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  var s = sheet_(), last = s.getLastRow();
  if (last < 2) return out_([]);
  var from = Math.max(2, last - MAX_READ + 1);
  var rows = s.getRange(from, 1, last - from + 1, 4).getValues();
  return out_(rows.map(function (r) { return { n: String(r[0]), t: Number(r[1]), ex: String(r[2]), r: Number(r[3]) }; }));
}
function count_(cache, key, limit) {
  var n = Number(cache.get(key) || 0);
  if (n >= limit) return false;
  cache.put(key, String(n + 1), 3600);
  return true;
}
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    var n = String(d.n), ex = String(d.ex), v = String(d.v), r = Number(d.r);
    if (!/^[a-z0-9]{4,16}$/.test(n) || !/^[a-z0-9]{1,16}$/.test(ex) || !/^[a-z0-9]{8,32}$/.test(v) || !(r >= 0 && r < REACTIONS && r % 1 === 0)) return out_({ ok: false });
    var cache = CacheService.getScriptCache();
    if (cache.get('n' + n)) return out_({ ok: true });
    if (!count_(cache, 'v' + v, PER_HOUR) || !count_(cache, 'all', ALL_HOUR)) return out_({ ok: false, limit: true });
    cache.put('n' + n, '1', 21600);
    sheet_().appendRow([n, Date.now(), ex, r]);
    return out_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
`;
}
