'use strict';
/* 글자 베너: 사진 대신 글자로 만든 베너. 홈페이지(3D 베너·모두보기·크게 보기)와 관리 페이지의 입력창이 같은 규칙으로 그린다.
   글자 크기는 베너 가로폭에 대한 비율(%)이라 어떤 크기로 그려도 모양이 같다. */
const TEXT_FONTS = {                                    // 홈페이지가 쓰는 글꼴 (index.html 에서 불러옴). 하나뿐이면 관리 페이지에서 고르는 칸을 감춘다
  sans: { name:'고딕', css:'"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif' },
  serif:{ name:'명조', css:'"Noto Serif KR","Noto Serif CJK KR",serif' },
  jost: { name:'영문 (Jost)', css:'"Jost","IBM Plex Sans KR",sans-serif' }
};
const TEXT_SHAPE = { stand:[600,1800], slide:[1200,900] };       // 크게 보기용 그림의 크기 (세로 1:3, 가로 4:3)
const TEXT_ALIGN = { left:'왼쪽', center:'가운데', right:'오른쪽' };
const TEXT_SIZE = { min:2, max:30 };
const TEXT_PAD = .07, TEXT_LINE = 1.35;                        // 둘레 여백(가로폭 비율), 줄 간격(글자 크기 배)
const textDefault = shape => ({ text:'', size:shape === 'slide' ? 6 : 11, font:'sans', align:'center', color:'#ffffff', bg:'#6446e8', shape });

/* 저장된 값을 안전한 값으로 고친다. 글이 비어 있으면 글자 베너가 아니다(null) */
function normalizeDesign(v, shape){
  if (!v || typeof v !== 'object' || typeof v.text !== 'string' || !v.text.trim()) return null;
  const has = (o,k) => Object.prototype.hasOwnProperty.call(o,k), d = textDefault(shape);
  const size = Math.round(Number(v.size));
  return {
    text: v.text.replace(/\r\n?/g,'\n').slice(0,400),
    size: size >= TEXT_SIZE.min && size <= TEXT_SIZE.max ? size : d.size,
    font: typeof v.font === 'string' && has(TEXT_FONTS, v.font) ? v.font : d.font,
    align: typeof v.align === 'string' && has(TEXT_ALIGN, v.align) ? v.align : d.align,
    color: /^#[0-9a-f]{6}$/i.test(v.color) ? v.color.toLowerCase() : d.color,
    bg: /^#[0-9a-f]{6}$/i.test(v.bg) ? v.bg.toLowerCase() : d.bg,
    shape
  };
}

/* 줄 나누기: 직접 바꾼 줄을 지키고, 가로폭을 넘으면 띄어쓰기에서 넘긴다(한 낱말이 폭보다 길면 글자 단위로) */
function layoutBannerText(x, W, H, d){
  const px = W*d.size/100, pad = W*TEXT_PAD, room = W - pad*2, lh = px*TEXT_LINE, lines = [];
  x.font = `500 ${px}px ${TEXT_FONTS[d.font].css}`;
  const wide = s => x.measureText(s).width;
  for (const para of d.text.split('\n')){
    let cur = '';
    for (const word of para.split(' ')){
      const next = cur ? cur + ' ' + word : word;
      if (cur && wide(next) > room){ lines.push(cur); cur = word; } else cur = next;
      while (wide(cur) > room && [...cur].length > 1){                  // 낱말 하나가 폭보다 길다
        const chars = [...cur]; let part = '', i = 0;
        while (i < chars.length && (!part || wide(part + chars[i]) <= room)) part += chars[i++];
        lines.push(part); cur = chars.slice(i).join('');
      }
    }
    lines.push(cur);
  }
  return { px, pad, lh, lines, over: pad + lines.length*lh > H };
}
function drawTextBanner(x, W, H, d){
  x.fillStyle = d.bg; x.fillRect(0,0,W,H);
  const L = layoutBannerText(x, W, H, d), at = d.align === 'left' ? L.pad : d.align === 'right' ? W - L.pad : W/2;
  x.fillStyle = d.color; x.textAlign = d.align; x.textBaseline = 'middle';
  L.lines.forEach((s,i) => { const y = L.pad + L.lh*(i + .5); if (y - L.lh/2 < H) x.fillText(s, at, y); });
  return L;
}
/* 글꼴이 아직 내려오는 중일 수 있어, 그린 뒤에 다시 그릴 수 있도록 기다린다 */
function textFontReady(d){
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return document.fonts.load(`500 40px ${TEXT_FONTS[d.font].css}`, d.text).then(() => {}, () => {});
}
/* 베너 한 장의 그림 주소: 사진이면 그 파일, 글자 베너면 그려서 만든 그림 (한 번만 만든다) */
const textBannerCache = new WeakMap();
function bannerSrc(item){
  if (!item.design) return item.image;
  let src = textBannerCache.get(item.design);
  if (!src){
    const [W,H] = TEXT_SHAPE[item.design.shape] || TEXT_SHAPE.stand, c = document.createElement('canvas'); c.width = W; c.height = H;
    drawTextBanner(c.getContext('2d'), W, H, item.design); src = c.toDataURL('image/png'); textBannerCache.set(item.design, src);
  }
  return src;
}
