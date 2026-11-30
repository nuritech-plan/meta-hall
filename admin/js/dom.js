'use strict';
/* 화면 요소 만들기. 글자는 항상 글자로만 넣는다(코드로 해석되지 않음) */
function el(tag, props={}, ...kids){
  const node = document.createElement(tag);
  for (const [k,v] of Object.entries(props)){
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else if (k in node) node[k] = v;
    else node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) node.append(kid);
  return node;
}
const say = (box, text, kind='') => { box.textContent = text; box.className = 'msg ' + kind; };
