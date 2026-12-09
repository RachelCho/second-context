/* Swiper 슬라이더 공통(2026-12-09 사용자 요청: 사이트 전반에 Swiper로 자연스럽게 넘기며 한 장면에 집중).
   대상
   - 사례 카드 .story-grid(카드 2장 이상): 홈 What we do · 사례 페이지 Next Project. Work 목록(.cs-index-grid)은 한눈에 보는 목록이라 그대로 둔다
   - 홈 Why Us 사진 #why-us .photo-pair: 한 장씩 페이드
   - Approach 가치 카드 .values
   - 서비스·가격 상세(.pr-track): assets/pricing.js가 window.scSwiper로 같은 Swiper를 쓴다
   점진적 향상: JS가 없거나 Swiper(CDN)를 불러오지 못하면 원래 그리드·가로 스크롤이 그대로 남는다.
   움직임 줄이기 설정이면 전환 시간 0. 컨트롤(진행 막대·번호·이전/다음)은 글자색(currentColor)을 따라 밝은·어두운 섹션 모두에 맞는다 */
(function () {
  var VER = '11.1.14';
  var BASE = 'https://cdn.jsdelivr.net/npm/swiper@' + VER + '/';
  var html = document.documentElement;
  var en = html.lang === 'en';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T = en
    ? { prev: 'Previous', next: 'Next', first: 'This is the first slide', last: 'This is the last slide', slide: 'Slide {{index}} of {{slidesLength}}', label: 'Slider' }
    : { prev: '이전', next: '다음', first: '첫 번째 슬라이드입니다', last: '마지막 슬라이드입니다', slide: '{{slidesLength}}장 중 {{index}}번째', label: '슬라이더' };

  // ---- Swiper 불러오기(한 번만). 성공하면 ok(Swiper), 실패하면 fail()
  var state = 'idle', waiting = [];
  function load(ok, fail) {
    if (state === 'ready') return ok(window.Swiper);
    if (state === 'failed') return fail && fail();
    waiting.push([ok, fail]);
    if (state === 'loading') return;
    state = 'loading';
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = BASE + 'swiper-bundle.min.css';
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.src = BASE + 'swiper-bundle.min.js';
    js.async = true;
    js.onload = function () { finish(!!window.Swiper); };
    js.onerror = function () { finish(false); };
    document.head.appendChild(js);
  }
  function finish(ok) {
    state = ok ? 'ready' : 'failed';
    waiting.splice(0).forEach(function (w) {
      if (ok) w[0](window.Swiper); else if (w[1]) w[1]();
    });
  }
  window.scSwiper = { load: load, reduce: reduce, a11y: a11y };

  function a11y(label) {
    return {
      prevSlideMessage: T.prev, nextSlideMessage: T.next,
      firstSlideMessage: T.first, lastSlideMessage: T.last,
      slideLabelMessage: T.slide, containerMessage: label || T.label
    };
  }

  var ARROW = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // ---- 목록 요소(list)를 Swiper 구조로: 바깥 div.swiper > list.swiper-wrapper > 자식.swiper-slide
  //      list 태그(ul·ol·div)와 자식(li·a)은 그대로 두어 목록·링크 의미를 지킨다
  function build(list, kind, label) {
    var shell = document.createElement('div');
    shell.className = 'scs scs--' + kind;
    var box = document.createElement('div');
    box.className = 'swiper scs-box';
    list.parentNode.insertBefore(shell, list);
    box.appendChild(list);
    shell.appendChild(box);
    list.classList.add('swiper-wrapper', 'scs-list');
    Array.prototype.slice.call(list.children).forEach(function (c) {
      // 링크 카드는 div로 감싼다: Swiper가 슬라이드에 붙이는 role·aria-label이 링크 이름을 덮지 않게
      if (c.tagName === 'A') {
        var s = document.createElement('div');
        list.insertBefore(s, c);
        s.appendChild(c);
        c = s;
      }
      c.classList.add('swiper-slide');
    });

    var ctrl = document.createElement('div');
    ctrl.className = 'scs-ctrl';
    ctrl.innerHTML =
      '<div class="scs-progress" aria-hidden="true"><span></span></div>' +
      '<p class="scs-count" aria-hidden="true"><span class="scs-now">01</span> / <span class="scs-total">' + pad(list.children.length) + '</span></p>' +
      '<div class="scs-arrows">' +
      '<button type="button" class="scs-btn scs-prev">' + ARROW + '</button>' +
      '<button type="button" class="scs-btn scs-next">' + ARROW + '</button>' +
      '</div>';
    shell.appendChild(ctrl);
    return { shell: shell, box: box, ctrl: ctrl, label: label };
  }

  function wire(S, b, opts) {
    var bar = b.ctrl.querySelector('.scs-progress span');
    var now = b.ctrl.querySelector('.scs-now');
    var n = b.box.querySelectorAll('.swiper-slide').length;
    function update(sw) {
      // 끝까지 넘기면 막대가 가득 차도록 progress(0~1)를 쓰되, 첫 화면도 한 칸만큼은 보이게
      var p = Math.max(1 / n, Math.min(1, (sw.realIndex + 1) / n));
      if (sw.isEnd) p = 1;
      bar.style.transform = 'scaleX(' + p + ')';
      now.textContent = pad(sw.isEnd ? n : sw.realIndex + 1);
    }
    var base = {
      speed: reduce ? 0 : 650,
      grabCursor: true,
      watchOverflow: true,
      threshold: 6,
      navigation: { prevEl: b.ctrl.querySelector('.scs-prev'), nextEl: b.ctrl.querySelector('.scs-next'), disabledClass: 'is-disabled' },
      a11y: a11y(b.label),
      on: {
        init: update, slideChange: update, reachEnd: update, reachBeginning: update,
        lock: function () { b.shell.classList.add('is-locked'); },
        unlock: function () { b.shell.classList.remove('is-locked'); }
      }
    };
    Object.keys(opts).forEach(function (k) { base[k] = opts[k]; });
    b.shell.classList.add('is-ready');
    return new S(b.box, base);
  }

  // ---- 대상 찾기
  var jobs = [];
  Array.prototype.forEach.call(document.querySelectorAll('.story-grid:not(.cs-index-grid)'), function (g) {
    if (g.querySelectorAll(':scope > .story-card').length < 2) return;
    jobs.push(function (S) {
      var b = build(g, 'cards', en ? 'Case studies' : '사례');
      wire(S, b, {
        slidesPerView: 1.12, spaceBetween: 16,
        breakpoints: { 768: { slidesPerView: 1.45, spaceBetween: 24 }, 1024: { slidesPerView: 1.6, spaceBetween: 24 } }
      });
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('#why-us .photo-pair'), function (g) {
    jobs.push(function (S) {
      var b = build(g, 'photos', en ? 'Photos' : '사진');
      wire(S, b, { slidesPerView: 1, effect: 'fade', fadeEffect: { crossFade: true }, speed: reduce ? 0 : 800 });
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.values'), function (g) {
    jobs.push(function (S) {
      var b = build(g, 'values', en ? 'What you get' : '가치');
      wire(S, b, {
        slidesPerView: 1.15, spaceBetween: 16,
        breakpoints: { 768: { slidesPerView: 2.2, spaceBetween: 24 }, 1100: { slidesPerView: 2.6, spaceBetween: 32 } },
        a11y: (function () { var a = a11y(b.label); a.slideRole = 'listitem'; return a; })()
      });
    });
  });

  if (!jobs.length) return;
  load(function (S) { jobs.forEach(function (j) { j(S); }); });
})();
