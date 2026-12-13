(function () {
    'use strict';
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- 테마(블루/블랙) + 이미지: jpg → jpeg → svg 순서로 있는 파일을 사용 ----------
       블랙 테마는 assets/img/black/ 폴더의 같은 이름 파일을 먼저 찾고, 없으면 기본(블루) 이미지를 씁니다. */
    var root = document.documentElement;
    function theme() { return root.getAttribute('data-theme') === 'black' ? 'black' : 'blue'; }
    var imgOK = {}, tracked = [];
    function probe(url, cb) {
        if (url in imgOK) return cb(imgOK[url]);
        var im = new Image();
        im.onload = function () { imgOK[url] = true; cb(true); };
        im.onerror = function () { imgOK[url] = false; cb(false); };
        im.src = url;
    }
    function chain(name) {
        var out = [], exts = ['.jpg', '.jpeg', '.svg'], dirs = theme() === 'black' ? ['assets/img/black/', 'assets/img/'] : ['assets/img/'];
        dirs.forEach(function (d) { exts.forEach(function (e) { out.push(d + name + e); }); });
        return out;
    }
    function setImg(rec, url) {
        if (rec.el.tagName === 'IMG') { if (rec.el.getAttribute('src') !== url) rec.el.setAttribute('src', url); }
        else rec.el.style.backgroundImage = "url('" + url + "')";
    }
    function applyImg(rec) {
        var list = chain(rec.name), token = rec.token = (rec.token || 0) + 1;
        if (theme() === 'black') setImg(rec, 'assets/img/black/' + rec.name + '.svg'); // 깜빡임 방지용 임시 표시
        (function next(i) {
            if (token !== rec.token) return;
            if (i >= list.length) return;
            probe(list[i], function (ok) { if (token !== rec.token) return; if (ok) setImg(rec, list[i]); else next(i + 1); });
        })(0);
    }
    function nameOf(str) { var m = /assets\/img\/([^\/?'")]+)\.svg/.exec(str || ''); return m ? m[1] : null; }
    function ntTrack(el) {
        if (el.__nt || el.nodeType !== 1) return;
        var name = el.tagName === 'IMG' ? nameOf(el.getAttribute('src')) : nameOf(el.getAttribute('style'));
        if (!name) return;
        var rec = { el: el, name: name }; el.__nt = rec; tracked.push(rec); applyImg(rec);
    }
    function scan(node) {
        if (node.nodeType !== 1) return;
        ntTrack(node);
        Array.prototype.forEach.call(node.querySelectorAll('img[src*="assets/img/"],[style*="assets/img/"]'), ntTrack);
    }
    scan(document.body);
    if (window.MutationObserver) new MutationObserver(function (ms) {
        ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, scan); });
    }).observe(document.body, { childList: true, subtree: true });

    function setTheme(t, save) {
        root.setAttribute('data-theme', t);
        if (save) { try { localStorage.setItem('nt-theme', t); } catch (e) {} }
        tracked = tracked.filter(function (r) { return document.body.contains(r.el); });
        tracked.forEach(applyImg);
        $$('.nt-theme button').forEach(function (b) { var on = b.getAttribute('data-t') === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    }
    // 푸터: 개인정보처리방침과 TOP 버튼 사이에 테마 전환 버튼
    (function () {
        var links = $('.nt-footer .links'); if (!links) return;
        var box = document.createElement('div');
        box.className = 'nt-theme'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '화면 테마');
        box.innerHTML = '<button type="button" data-t="blue">BLUE</button><button type="button" data-t="black">BLACK</button>';
        var top = $('.nt-top', links); links.insertBefore(box, top || null);
        $$('button', box).forEach(function (b) { b.addEventListener('click', function () { setTheme(b.getAttribute('data-t'), true); }); });
        setTheme(theme(), false);
    })();

    /* ---------- 헤더: 전체 메뉴 펼침 ---------- */
    var header = $('.nt-header');
    if (!header) return;
    var gnb = $('.nt-gnb', header), mega = $('.nt-mega', header), burger = $('.nt-burger', header);

    // 펼침 메뉴 왼쪽 안내 칸: 마우스가 올라간 메뉴 이름을 보여줍니다.
    mega.innerHTML = '<div class="m-side"><small>MENU</small><strong></strong></div>';
    var megaName = $('.m-side strong', mega);
    $$('.nt-gnb > ul > li', header).forEach(function (li) {
        var d1 = $('.d1', li), setName = function () { megaName.textContent = d1.textContent; };
        li.addEventListener('mouseenter', setName);
        li.addEventListener('focusin', setName);
    });
    megaName.textContent = $('.nt-gnb .d1', header).textContent;
    var desktop = window.matchMedia('(min-width: 1101px)');

    function openMenu() {
        if (!desktop.matches) return;
        var h = Math.max.apply(null, $$('.d2', gnb).map(function (u) { return u.scrollHeight; }).concat(0));
        header.style.setProperty('--mega', Math.max(h + 8, 170) + 'px');
        header.classList.add('open');
    }
    function closeMenu() { header.classList.remove('open'); }
    gnb.addEventListener('mouseenter', openMenu);
    mega.addEventListener('mouseenter', openMenu);
    header.addEventListener('mouseleave', closeMenu);
    gnb.addEventListener('focusin', openMenu);
    header.addEventListener('focusout', function (e) { if (!header.contains(e.relatedTarget)) closeMenu(); });

    function drawer(open) {
        header.classList.toggle('drawer', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.documentElement.classList.toggle('nt-lock', open);
    }
    burger.addEventListener('click', function () { drawer(!header.classList.contains('drawer')); });
    $$('.nt-gnb .d1', header).forEach(function (a) {
        a.addEventListener('click', function (e) {
            if (desktop.matches || !a.nextElementSibling) return;
            e.preventDefault();
            a.parentNode.classList.toggle('sub-open');
        });
    });
    desktop.addEventListener('change', function () { drawer(false); closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { drawer(false); closeMenu(); } });

    var topBtn = $('.nt-top');
    if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

    /* ---------- 서브페이지: 스크롤하면 흰 메뉴바 + 등장 효과 ---------- */
    if (document.getElementById('nt-wrap').classList.contains('is-sub')) {
        var onScroll = function () { header.classList.toggle('solid', window.scrollY > 30); };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        var rvs = $$('.rv');
        if ('IntersectionObserver' in window && !reduce) {
            var rvIO = new IntersectionObserver(function (es) {
                es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); } });
            }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
            rvs.forEach(function (el) {
                el.style.transitionDelay = Math.min(Array.prototype.indexOf.call(el.parentNode.children, el), 5) * 80 + 'ms';
                rvIO.observe(el);
            });
        } else rvs.forEach(function (el) { el.classList.add('in'); });
    }

    /* ---------- 메인 ---------- */
    var hero = $('.nt-hero');
    if (!hero) return;

    function slider(root, onChange) {
        var slides = $$('.slide', root), cur = 0;
        return {
            length: slides.length,
            go: function (n) {
                var leave = slides[cur];                       // 사라지는 동안(1초) 이미지 움직임을 유지
                leave.classList.add('leaving');
                setTimeout(function () { leave.classList.remove('leaving'); }, 1100);
                slides[cur].classList.remove('on');
                cur = (n + slides.length) % slides.length;
                slides[cur].classList.add('on');
                if (onChange) onChange(cur);
            },
            next: function () { this.go(cur + 1); },
            prev: function () { this.go(cur - 1); }
        };
    }

    // 파트1: 진행 원 + 재생/일시정지
    var DELAY = 5000, elapsed = 0, playing = !reduce, last = null;
    var circle = $('.play circle', hero), playBtn = $('.play', hero);
    $$('.slide', hero).forEach(function (sl, i) { sl.setAttribute('data-kb', i % 3); });   // 확대 → 축소 → 왼쪽 이동 순서 반복
    var hs = slider(hero, function (i) { elapsed = 0; $('.count b', hero).textContent = i + 1; });
    function tick(t) {
        if (last !== null && playing) {
            elapsed += Math.min(t - last, 100);
            if (elapsed >= DELAY) hs.next();
        }
        last = t;
        circle.style.strokeDashoffset = 126 * (1 - elapsed / DELAY);
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    playBtn.classList.toggle('paused', !playing);
    playBtn.addEventListener('click', function () {
        playing = !playing;
        playBtn.classList.toggle('paused', !playing);
        playBtn.setAttribute('aria-label', playing ? '자동재생 일시정지' : '자동재생 시작');
    });
    $('.hero-ctrl .next', hero).addEventListener('click', function () { hs.next(); });
    $('.hero-ctrl .prev', hero).addEventListener('click', function () { hs.prev(); });

    // 파트2·3 공통 컨트롤 (재생/일시정지 + 이전 + 번호 + 다음) : 메인과 같은 모양
    var rings = [];
    function ctrl(sec, hoverEl, next, prev) {
        var box = $('.hero-ctrl', sec), btn = $('.play', box), st = { playing: !reduce, el: 0, vis: false, hover: false };
        var cnt = $('.count b', box);
        btn.classList.toggle('paused', !st.playing);
        btn.addEventListener('click', function () {
            st.playing = !st.playing;
            btn.classList.toggle('paused', !st.playing);
            btn.setAttribute('aria-label', st.playing ? '자동재생 일시정지' : '자동재생 시작');
        });
        $('.next', box).addEventListener('click', function () { st.el = 0; next(); });
        $('.prev', box).addEventListener('click', function () { st.el = 0; prev(); });
        hoverEl.addEventListener('mouseenter', function () { st.hover = true; });
        hoverEl.addEventListener('mouseleave', function () { st.hover = false; });
        if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { st.vis = es[0].isIntersecting; }, { threshold: 0.5 }).observe(sec);
        else st.vis = true;
        st.set = function (i) { cnt.textContent = i + 1; st.el = 0; };
        rings.push({ st: st, circ: $('.play circle', box), next: next });
        return st;
    }
    (function () {
        var lastT = null;
        function f(t) {
            var dt = lastT === null ? 0 : Math.min(t - lastT, 100); lastT = t;
            rings.forEach(function (r) {
                var s = r.st;
                if (s.playing && s.vis && !s.hover && !document.hidden) { s.el += dt; if (s.el >= DELAY) { s.el = 0; r.next(); } }
                r.circ.style.strokeDashoffset = 126 * (1 - s.el / DELAY);
            });
            requestAnimationFrame(f);
        }
        requestAnimationFrame(f);
    })();

    // 파트2: 탭 슬라이드
    var biz = $('.nt-biz'), tabs = $$('.biz-tabs button', biz), bizCur = 0, bizHover = false;
    var bizCtl;
    var bs = slider(biz, function (i) { bizCur = i; tabs.forEach(function (b, k) { b.classList.toggle('on', k === i); }); if (bizCtl) bizCtl.set(i); });
    tabs.forEach(function (b, i) { b.addEventListener('click', function () { bs.go(i); }); });
    bizCtl = ctrl(biz, document.createElement('i'), function () { bs.next(); }, function () { bs.prev(); });

    // 파트3: 무한 카드 슬라이드
    var track = $('.sol-track'), moving = false, solIdx = 0, solN = track.children.length, solCtl;
    function step() { return track.children[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0); }
    function move(dir) {
        if (moving) return;
        moving = true;
        solIdx = (solIdx + dir + solN) % solN; if (solCtl) solCtl.set(solIdx);
        var w = step();
        if (dir < 0) {
            track.insertBefore(track.lastElementChild, track.firstElementChild);
            track.style.transition = 'none';
            track.style.transform = 'translateX(' + (-w) + 'px)';
            track.offsetWidth;
        }
        track.style.transition = 'transform .6s ease';
        track.style.transform = 'translateX(' + (dir > 0 ? -w : 0) + 'px)';
        setTimeout(function () {
            track.style.transition = 'none';
            if (dir > 0) track.appendChild(track.firstElementChild);
            track.style.transform = 'none';
            moving = false;
        }, 620);
    }
    $('.sol-head .next').addEventListener('click', function () { move(1); });
    $('.sol-head .prev').addEventListener('click', function () { move(-1); });
    solCtl = ctrl($('.nt-sol'), $('.sol-view'), function () { move(1); }, function () { move(-1); });

    // 파트4: 주요사례 슬라이드
    var view = $('.ref-view');
    function page(dir) { view.scrollBy({ left: dir * ($('.ref-track li').getBoundingClientRect().width + 32), behavior: 'smooth' }); }
    $('.ref-wrap .next').addEventListener('click', function () { page(1); });
    $('.ref-wrap .prev').addEventListener('click', function () { page(-1); });

    /* ---------- 풀페이지 스크롤 + 우측 도트 ---------- */
    var sections = $$('.nt-section');
    var full = window.matchMedia('(min-width: 1101px) and (min-height: 640px)');
    // 모바일·태블릿 : 파트 단위로 딱 맞게 멈추는 스크롤 (메인 페이지에서만)
    function snapMode() { document.documentElement.classList.toggle('snap-main', !full.matches); }
    snapMode();
    if (full.addEventListener) full.addEventListener('change', snapMode); else full.addListener(snapMode);
    var dots = document.createElement('nav');
    dots.className = 'nt-dots';
    dots.setAttribute('aria-label', '섹션 이동');
    var targets = sections.slice(0, 5);
    targets.forEach(function (s, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<span>' + s.getAttribute('data-name') + '</span>';
        b.addEventListener('click', function () { goTo(i); });
        dots.appendChild(b);
    });
    document.body.appendChild(dots);

    // 솔루션 구역부터 나타나는 맨 위로 버튼
    var upBtn = document.createElement('button');
    upBtn.type = 'button'; upBtn.className = 'nt-up'; upBtn.setAttribute('aria-label', '맨 위로');
    upBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    upBtn.addEventListener('click', function () {
        if (full.matches) goTo(0); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    document.body.appendChild(upBtn);

    var raf = 0, active = 0, lockUntil = 0, lastWheel = 0, acc = 0, used = false;
    function posOf(i) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        return Math.min(sections[i].offsetTop, max);
    }
    function nearest() {
        var y = window.scrollY, best = 0, d = Infinity;
        sections.forEach(function (s, i) { var v = Math.abs(posOf(i) - y); if (v < d) { d = v; best = i; } });
        return best;
    }
    function paint() {
        active = nearest();
        $$('button', dots).forEach(function (b, i) { b.classList.toggle('on', i === Math.min(active, 4)); });
        sections[active].classList.add('seen');
        // 고객지원 구역을 지나 푸터가 보이는 위치에서는 메뉴바를 반투명 블러로 (글자 겹침 방지)
        header.classList.toggle('glass', sections[4] && window.scrollY > sections[4].offsetTop + 2);
        upBtn.classList.toggle('show', active >= 2);
    }
    function goTo(i) {
        i = Math.max(0, Math.min(sections.length - 1, i));
        var from = window.scrollY, to = posOf(i), dur = reduce ? 0 : 750, t0 = null;
        lockUntil = Date.now() + dur;
        cancelAnimationFrame(raf);
        if (!dur) { window.scrollTo(0, to); return; }
        function frame(t) {
            if (t0 === null) t0 = t;
            var k = Math.min((t - t0) / dur, 1);
            k = 1 - Math.pow(1 - k, 3); // easeOutCubic: 바로 반응하고 끝에서 부드럽게 멈춤
            window.scrollTo(0, from + (to - from) * k);
            if (k < 1) raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
    }
    // 현재 위치에서 진행 방향의 다음 화면으로 이동
    function step1(dir) {
        var y = window.scrollY, i;
        if (dir > 0) {
            for (i = 0; i < sections.length; i++) if (posOf(i) > y + 5) return goTo(i);
        } else {
            for (i = sections.length - 1; i >= 0; i--) if (posOf(i) < y - 5) return goTo(i);
        }
    }
    // 이동이 끝난 뒤 위치가 조금 어긋나 있으면 섹션 경계에 정확히 맞춤 (위쪽 틈 방지)
    var settleT = 0;
    function settle() {
        if (!full.matches || Date.now() < lockUntil) return;
        var to = posOf(nearest()), y = window.scrollY;
        if (Math.abs(to - y) > 0.5 && Math.abs(to - y) < 80) window.scrollTo(0, to);
    }
    window.addEventListener('scroll', function () { paint(); clearTimeout(settleT); settleT = setTimeout(settle, 160); }, { passive: true });
    window.addEventListener('resize', function () { clearTimeout(settleT); settleT = setTimeout(settle, 160); });
    window.addEventListener('wheel', function (e) {
        if (!full.matches || e.ctrlKey || header.classList.contains('drawer')) return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        var d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
        var now = Date.now();
        // 새 동작: 잠시 멈췄다가 굴렸거나 방향이 바뀐 경우
        if (now - lastWheel > 200 || acc * d < 0) { acc = 0; used = false; }
        // 휠을 계속 굴리는 경우
        if (used && now > lockUntil + 150 && Math.abs(d) >= 50) { acc = 0; used = false; }
        lastWheel = now;
        // 터치패드의 작은 값은 모아서 판단
        acc += d;
        if (used || now < lockUntil || Math.abs(acc) < 20) return;
        used = true;
        step1(acc > 0 ? 1 : -1);
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
        if (!full.matches || /INPUT|TEXTAREA|SELECT|BUTTON|^A$/.test(e.target.tagName)) return;
        var d = (e.key === 'PageDown' || e.key === 'ArrowDown') ? 1 : (e.key === 'PageUp' || e.key === 'ArrowUp') ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        if (Date.now() >= lockUntil) step1(d);
    });
    paint();
})();
