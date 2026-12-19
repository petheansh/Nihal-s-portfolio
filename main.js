/* Portfolio motion: one hero intro, a few one-time scroll reveals, light parallax. */
(function () {
  var root = document.documentElement;
  var done = function () { root.classList.remove('anim-pending'); };

  if (!window.gsap) { done(); return; }
  gsap.registerPlugin(ScrollTrigger);

  var mm = gsap.matchMedia();

  /* ---------- Smooth scroll (Lenis), driven by GSAP's clock so ScrollTrigger stays in sync ---------- */
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    if (!window.Lenis) return;
    var lenis = new Lenis({
      lerp: .1,            // glide amount: lower = smoother/longer, higher = snappier
      anchors: true,       // in-page links (#about, #work…) glide instead of jumping
      autoRaf: false       // GSAP's ticker drives it below
      // touch keeps native scrolling (syncTouch is off by default)
    });
    lenis.on('scroll', ScrollTrigger.update);
    function raf(time) { lenis.raf(time * 1000); }
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return function () {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  });

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var ease = 'power3.out';

    /* ---------- Hero intro ---------- */
    var cue = document.querySelector('.scroll-cue');
    gsap.set(cue, { xPercent: -50, yPercent: 50, x: 0, y: 0 });

    var intro = gsap.timeline({ defaults: { ease: ease }, onStart: done });
    intro
      .fromTo('.hero-word .ch',
        { yPercent: 60, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: .9, stagger: .05 })
      .fromTo('.hero-photo',
        { clipPath: 'inset(100% -24px -24px -24px)', autoAlpha: 1 },
        { clipPath: 'inset(0% -24px -24px -24px)', duration: 1.1, ease: 'power4.inOut' }, .25)
      .fromTo('.hero-photo img',
        { scale: 1.18 },
        { scale: 1.06, duration: 1.4 }, .25)
      .fromTo('.hero-echo span',
        { x: -40, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: .8, stagger: .12 }, .55)
      .fromTo('.hero-socials li',
        { y: 14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: .6, stagger: .08 }, .9)
      .fromTo(cue,
        { scale: 0, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, duration: .6, ease: 'back.out(2.2)' }, 1.1)
      .to(cue, { y: 6, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    /* ---------- Section colour shifts (Porsche-style) ----------
       Each section starts in the colour of the section above it and, once you've arrived
       (its top 30% from the top of the screen), plays a short timed shift to its own colour.
       Scrolling back up past that point reverses it.
       - The shift walks the palette's own blues (no muddy grey in between).
       - Text/heading/icon colours swap in one frame at the sea-blue step, where light and
         dark text read about equally well, so nothing sits on a matching background.
       - Each shift also drives the section below it (which starts in this section's colour),
         so neighbouring sections always match, even when scrolling fast. */
    var PAL = ['#04202E', '#0A3C55', '#0F5E83', '#1786B4', '#4FB3DA', '#98D5EE', '#E1F2FA'];
    var SEA = 3;
    var THEME = {
      dark:  { '--sec-fg': '#E1F2FA', '--sec-title': '#98D5EE', '--sec-muted': '#98D5EE', '--sec-accent': '#4FB3DA', '--sec-line': 'rgba(152,213,238,.25)' },
      light: { '--sec-fg': '#04202E', '--sec-title': '#04202E', '--sec-muted': '#0F5E83', '--sec-accent': '#0F5E83', '--sec-line': 'rgba(4,32,46,.2)' }
    };
    function themeFor(i) { return i > SEA ? 'light' : 'dark'; }
    function vars(i) { return Object.assign({ '--sec-bg': PAL[i] }, THEME[themeFor(i)]); }

    // [section, its colour before arriving, its own colour, does its shift also drive the next section?]
    // Selected work and the footer are not listed: they are always light.
    var SECTIONS = [
      ['.about',        0, 6, true],    // hero band -> light
      ['.resume',       6, 1, true],    // light     -> dark blue
      ['.resume-lower', 1, 6, false]    // dark blue -> light (work and footer below are always light)
    ].map(function (s) { return { el: document.querySelector(s[0]), from: s[1], to: s[2], drives: s[3] }; })
     .filter(function (s) { return s.el; });

    // Starting colours: a driven section begins where the shift above it starts from
    SECTIONS.forEach(function (s, k) {
      var prev = SECTIONS[k - 1];
      gsap.set(s.el, vars(prev && prev.drives ? prev.from : s.from));
    });
    // The hero's bottom band shifts together with the Hello section, so there is never a seam
    var heroBand = document.querySelector('.hero');
    if (heroBand && SECTIONS[0] && SECTIONS[0].el.matches('.about')) gsap.set(heroBand, { '--sec-bg': PAL[SECTIONS[0].from] });

    var SHIFT_TIME = .9;
    SECTIONS.forEach(function (s, k) {
      var targets = [s.el].concat(s.drives && SECTIONS[k + 1] ? [SECTIONS[k + 1].el] : []);
      var bgOnly = (k === 0 && heroBand) ? [heroBand] : [];   // hero takes the colour, not the text theme
      var dir = s.to > s.from ? 1 : -1;
      var path = [];
      for (var i = s.from; i !== s.to + dir; i += dir) path.push(i);
      var stepT = SHIFT_TIME / (path.length - 1);
      var tl = gsap.timeline({ paused: true });
      for (var n = 1; n < path.length; n++) {
        tl.fromTo(targets.concat(bgOnly),
          { '--sec-bg': PAL[path[n - 1]] },
          { '--sec-bg': PAL[path[n]], ease: 'none', duration: stepT, immediateRender: false },
          (n - 1) * stepT);
      }
      if (themeFor(s.from) !== themeFor(s.to)) {
        tl.set(targets, THEME[themeFor(s.to)], path.indexOf(SEA) * stepT);
      }
      ScrollTrigger.create({
        trigger: s.el,
        start: 'clamp(top 30%)',   // clamp: bottom-of-page sections still fire on tall screens
        onEnter: function () { tl.play(); },
        onLeaveBack: function () { tl.reverse(); }
      });
    });

    /* ---------- About: portrait rises out of the frame, capsules pop ---------- */
    var aboutTl = gsap.timeline({
      scrollTrigger: { trigger: '.cutout-frame', start: 'clamp(top 62%)', once: true },
      defaults: { ease: ease }
    });
    aboutTl.timeScale(.85);
    aboutTl
      .from('.cutout img', { y: 70, autoAlpha: 0, duration: 1 })
      .from('.cutout-circle', { scale: .6, autoAlpha: 0, duration: .8 }, 0)
      .from('.tag', { scale: .6, autoAlpha: 0, duration: .5, stagger: .12, ease: 'back.out(2)' }, .45);

    /* ---------- Education + Technical skills: one sequence ---------- */
    var resumeTl = gsap.timeline({
      scrollTrigger: { trigger: '.resume', start: 'clamp(top 55%)', once: true },
      defaults: { ease: ease }
    });
    resumeTl.timeScale(.85);
    resumeTl
      .from('.resume .sec-title', { y: 30, autoAlpha: 0, duration: .7, stagger: .1 })
      .from('.edu .timeline li', { x: -24, autoAlpha: 0, duration: .6, stagger: .1 }, .25)
      .from('.skills .sub-title', { y: 12, autoAlpha: 0, duration: .5, stagger: .08 }, .3)
      .from('.apps .app', { y: 16, scale: .7, autoAlpha: 0, duration: .5, stagger: .06, ease: 'back.out(2)' }, .4)
      .from('.code-lead, .code-list li', { x: -16, autoAlpha: 0, duration: .5, stagger: .08 }, .5)
      .from('.skills .capsules li', { y: 14, autoAlpha: 0, duration: .45, stagger: .07 }, .75);

    /* ---------- About paragraph: typewriter with a gliding caret ---------- */
    (function () {
      var p = document.querySelector('.about-copy p');
      if (!p) return;
      var text = p.textContent.replace(/\s+/g, ' ').trim();

      // Screen readers get the plain sentence; the animated copy is hidden from them
      var sr = document.createElement('span');
      sr.className = 'sr';
      sr.textContent = text;
      var vis = document.createElement('span');
      vis.setAttribute('aria-hidden', 'true');
      var chars = [];
      text.split(' ').forEach(function (word, wi) {
        if (wi) vis.appendChild(document.createTextNode(' ')); // real spaces keep the original line breaks
        for (var k = 0; k < word.length; k++) {
          var s = document.createElement('span');
          s.className = 'c';
          s.textContent = word[k];
          vis.appendChild(s);
          chars.push(s);
        }
      });
      var caret = document.createElement('span');
      caret.className = 'caret';
      caret.setAttribute('aria-hidden', 'true');
      p.textContent = '';
      p.classList.add('typed');
      p.append(sr, vis, caret);

      function placeCaret(i) {
        var pr = p.getBoundingClientRect();
        var ref = chars[Math.max(i, 0)].getBoundingClientRect();
        var x = i < 0 ? ref.left - pr.left : ref.right - pr.left + 1;
        gsap.set(caret, { x: x, y: ref.top - pr.top + (ref.height - caret.offsetHeight) / 2 });
      }
      placeCaret(-1);
      caret.classList.add('blink');

      var shown = 0;
      var state = { n: 0 };
      gsap.to(state, {
        n: chars.length,
        duration: chars.length * .022,
        ease: 'none',
        delay: .35,
        scrollTrigger: { trigger: p, start: 'clamp(top 65%)', once: true },
        onStart: function () { caret.classList.remove('blink'); },
        onUpdate: function () {
          var n = Math.floor(state.n);
          while (shown < n) chars[shown++].classList.add('on');
          placeCaret(shown - 1);
        },
        onComplete: function () {
          while (shown < chars.length) chars[shown++].classList.add('on');
          placeCaret(chars.length - 1);
          caret.classList.add('blink');
          gsap.to(caret, { autoAlpha: 0, duration: .4, delay: 2.6 });
        }
      });
      // Keep the caret on its character if the layout changes mid-typing
      window.addEventListener('resize', function () { if (shown < chars.length) placeCaret(shown - 1); });
    })();

    /* ---------- Experience: panel wipes in, then its contents ---------- */
    var expTl = gsap.timeline({
      scrollTrigger: { trigger: '.exp-panel', start: 'clamp(top 62%)', once: true },
      defaults: { ease: ease }
    });
    expTl.timeScale(.85);
    expTl
      .fromTo('.exp-panel',
        { clipPath: 'inset(0% 100% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'power4.inOut', clearProps: 'clipPath' })
      .from('.exp-panel .sec-title', { y: 26, autoAlpha: 0, duration: .6 }, .45)
      .from('.exp-panel .timeline li', { x: -24, autoAlpha: 0, duration: .6, stagger: .1 }, .55)
      .from('.exp-panel .capsules li', { scale: .7, autoAlpha: 0, duration: .45, stagger: .07, ease: 'back.out(2)' }, .95);

    /* ---------- Language: heading, then each language ---------- */
    gsap.timeline({
      scrollTrigger: { trigger: '.lang', start: 'clamp(top 65%)', once: true },
      defaults: { ease: ease }
    }).timeScale(.85)
      .from('.lang .sec-title', { y: 26, autoAlpha: 0, duration: .6 })
      .from('.lang-list > div', { y: 18, autoAlpha: 0, duration: .55, stagger: .12 }, .2);

    /* ---------- Hobbies: icons sketch themselves in ---------- */
    var hobbyTl = gsap.timeline({
      scrollTrigger: { trigger: '.hobbies', start: 'clamp(top 80%)', once: true },
      defaults: { ease: ease }
    });
    hobbyTl.from('.hobbies .sec-title', { y: 26, autoAlpha: 0, duration: .6 });
    document.querySelectorAll('.hobby-list li').forEach(function (li, i) {
      var at = .15 + i * .1;
      var strokes = [], fills = [];
      li.querySelectorAll('svg path, svg circle').forEach(function (el) {
        var f = el.getAttribute('fill');
        if (f && f !== 'none') { fills.push(el); return; }
        var len = el.getTotalLength ? el.getTotalLength() : 0;
        if (!len) return;
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        strokes.push(el);
      });
      if (strokes.length) {
        hobbyTl.to(strokes, { strokeDashoffset: 0, duration: .7, ease: 'power2.inOut', stagger: .04,
          onComplete: function () { gsap.set(strokes, { clearProps: 'strokeDasharray,strokeDashoffset' }); } }, at);
      }
      if (fills.length) {
        hobbyTl.from(fills, { scale: 0, transformOrigin: '50% 50%', duration: .35, ease: 'back.out(2)' }, at + .4);
      }
    });
    // Labels fade in under each icon (the icons keep their own colour)
    hobbyTl.from('.hobby-list li', { color: 'rgba(4,32,46,0)', duration: .4, stagger: .1, clearProps: 'color' }, .45);

    /* ---------- Work grid: tiles reveal in batches ---------- */
    gsap.set('.work-item', { y: 40, autoAlpha: 0 });
    ScrollTrigger.batch('.work-item', {
      start: 'clamp(top 72%)',
      once: true,
      onEnter: function (items) {
        gsap.to(items, { y: 0, autoAlpha: 1, duration: .95, stagger: .12, ease: ease });
      }
    });

    /* ---------- Footer: heading rises word by word, lines draw in ---------- */
    var footTl = gsap.timeline({
      scrollTrigger: { trigger: '.footer', start: 'clamp(top 60%)', once: true },
      defaults: { ease: ease }
    });
    footTl.timeScale(.85);
    footTl
      .from('.footer-title .w > span', { yPercent: 110, duration: .8, stagger: .06 })
      .from('.footer-mail', { y: 14, autoAlpha: 0, duration: .6 }, .35)
      .fromTo('.footer-mail', { '--line': 0 }, { '--line': 1, duration: .7, ease: 'power2.inOut' }, .55)
      .fromTo('.footer-socials a', { '--line': 0 }, { '--line': 1, duration: .8, stagger: .12, ease: 'power2.inOut' }, .3)
      .from('.footer-socials li', { x: -14, autoAlpha: 0, duration: .6, stagger: .12 }, .3)
      .from('.footer-base', { autoAlpha: 0, duration: .6 }, .9);

    return function () { done(); };
  });

  /* Desktop-only scroll depth in the hero */
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 961px)', function () {
    var st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 };
    gsap.to('.hero-echo', { yPercent: -12, ease: 'none', scrollTrigger: st });
    gsap.to('.hero-photo', { y: 60, ease: 'none', scrollTrigger: st });
  });

  /* 3D tilt on the hero photo (mouse / trackpad only) */
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', function () {
    var card = document.querySelector('.hero-photo');
    if (!card) return;
    var img = card.querySelector('img');
    var MAX = 10;   // max tilt in degrees
    var SHIFT = 14; // inner image travel in px

    gsap.set(card, { transformPerspective: 900, transformOrigin: '50% 50%' });
    var rx = gsap.quickTo(card, 'rotationX', { duration: .5, ease: 'power3.out' });
    var ry = gsap.quickTo(card, 'rotationY', { duration: .5, ease: 'power3.out' });
    var ix = img ? gsap.quickTo(img, 'x', { duration: .6, ease: 'power3.out' }) : null;
    var iy = img ? gsap.quickTo(img, 'y', { duration: .6, ease: 'power3.out' }) : null;

    function move(e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5;  // -0.5 .. 0.5
      var py = (e.clientY - r.top) / r.height - .5;
      rx(-py * MAX * 2);
      ry(px * MAX * 2);
      if (ix) { ix(-px * SHIFT * 2); iy(-py * SHIFT * 2); }
      card.style.setProperty('--gx', (px + .5) * 100 + '%');
      card.style.setProperty('--gy', (py + .5) * 100 + '%');
    }
    function enter() { card.classList.add('is-tilting'); }
    function leave() {
      card.classList.remove('is-tilting');
      // Reuse the quickTo setters: a separate tween with overwrite would kill them for good
      rx(0); ry(0);
      if (ix) { ix(0); iy(0); }
    }

    card.addEventListener('pointerenter', enter);
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerleave', leave);
    return function () {
      card.removeEventListener('pointerenter', enter);
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerleave', leave);
      gsap.set(card, { rotationX: 0, rotationY: 0 });
    };
  });

  /* Layered depth parallax on the "Hello" portrait (mouse / trackpad only) */
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', function () {
    var frame = document.querySelector('.cutout-frame');
    if (!frame) return;
    var circle = frame.querySelector('.cutout-circle');
    var person = frame.querySelector('.cutout img');
    var tags = frame.querySelectorAll('.tag');

    // The circle is centred with a CSS translate; hand that to GSAP so x/y can add to it
    gsap.set(circle, { xPercent: -50, x: 0 });
    if (person) gsap.set(person, { transformOrigin: '50% 100%' });

    var opts = { duration: .7, ease: 'power3.out' };
    function setters(el, props) {
      var s = {};
      props.forEach(function (p) { s[p] = gsap.quickTo(el, p, opts); });
      return s;
    }
    var layers = [
      { s: setters(circle, ['x', 'y']), depth: 6 },                       // back
      person ? { s: setters(person, ['x']), depth: 14 } : null            // middle: sideways only, stays anchored to the frame bottom
    ].filter(Boolean);
    tags.forEach(function (t) { layers.push({ s: setters(t, ['x', 'y']), depth: 24 }); }); // front
    // Scale uses plain tweens (quickTo can't drive the "scale" shorthand); they only touch scale,
    // so they never interfere with the x/y quickTo setters above.
    function scaleTo(el, v) { if (el) gsap.to(el, { scale: v, duration: .6, ease: 'power3.out' }); }

    function move(e) {
      var r = frame.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5;
      var py = (e.clientY - r.top) / r.height - .5;
      layers.forEach(function (l) { l.s.x(px * l.depth * 2); if (l.s.y) l.s.y(py * l.depth * 2); });
    }
    function enter() {
      scaleTo(person, 1.04);
      scaleTo(circle, 1.06);
    }
    function leave() {
      layers.forEach(function (l) { l.s.x(0); if (l.s.y) l.s.y(0); });
      scaleTo(person, 1);
      scaleTo(circle, 1);
    }

    frame.addEventListener('pointerenter', enter);
    frame.addEventListener('pointermove', move);
    frame.addEventListener('pointerleave', leave);
    return function () {
      frame.removeEventListener('pointerenter', enter);
      frame.removeEventListener('pointermove', move);
      frame.removeEventListener('pointerleave', leave);
    };
  });

  /* ---------- Work videos ----------
     One silent YouTube player per card, created early (while the visitor is still on the
     first section) and controlled in place, never swapped out.
     - Which videos play follows the scroll: while the landscape film is the main thing on
       screen it plays; once the reels take over, it pauses and every visible reel plays.
       Nothing plays when the section is off screen.
     - Only one video has sound at a time. Hovering a reel (mouse) gives it sound while the
       pointer is on it; clicking or tapping a card keeps its sound on until clicked again
       or until another card takes the sound.
     - YouTube flashes its title and buttons whenever a video starts or resumes, so the
       thumbnail stays on top until that has faded.
     Without JS each card is just a link to the video on YouTube. */
  var ICON = {
    play:  '<svg viewBox="0 0 24 24"><path d="M9 6.5v11l9-5.5z"/></svg>',
    muted: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  var REVEAL_DELAY = 3200;          // how long YouTube's start-up overlay stays visible
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var cards = [].slice.call(document.querySelectorAll('.vcard[data-yt]'));
  var feature = cards.filter(function (c) { return c.closest('.feature'); })[0] || null;
  var reels = cards.filter(function (c) { return c !== feature; });
  var soundOwner = null, pinned = null, hovered = null;
  // Browsers only allow sound after the visitor has clicked/tapped/typed on the page once.
  // Unmuting before that makes the browser pause the video, so hover-for-sound waits for it.
  // (Scrolling and hovering don't count; clicking a video card does.)
  var activated = !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
  ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) {
    window.addEventListener(ev, function () { activated = true; }, { capture: true, passive: true });
  });

  function Player(card) {
    var self = this, id = card.dataset.yt;
    this.card = card; this.state = -1; this.heard = false;
    this.wantPlay = false; this.revealTimer = null;
    var f = this.frame = document.createElement('iframe');
    f.className = 'preview';
    f.src = 'https://www.youtube.com/embed/' + id +
      '?autoplay=0&mute=1&loop=1&playlist=' + id +
      '&controls=0&playsinline=1&rel=0&disablekb=1&iv_load_policy=3&modestbranding=1&cc_load_policy=0' +
      '&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    f.title = 'Video preview';
    f.tabIndex = -1;
    f.setAttribute('aria-hidden', 'true');
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.addEventListener('load', function () {
      var poll = setInterval(function () {
        if (self.heard) return clearInterval(poll);
        self.post({ event: 'listening', id: id, channel: 'widget' });
      }, 400);
      // the player may have been asked to play before it was ready
      setTimeout(function () { if (self.running) self.cmd('playVideo'); }, 600);
    });
    card.insertBefore(f, card.firstChild);
  }
  Player.prototype.post = function (msg) {
    if (this.frame.contentWindow) this.frame.contentWindow.postMessage(JSON.stringify(msg), '*');
  };
  Player.prototype.cmd = function (func, args) { this.post({ event: 'command', func: func, args: args || [] }); };
  /* Two separate ideas:
     - running: the YouTube player is actually playing (muted, maybe still behind the thumbnail).
       Videos start running about a screen before they come into view, so they're already
       going (and past YouTube's start-up overlay) by the time you arrive.
     - wantPlay: the video should be visible. Then the thumbnail fades away — instantly if the
       video has been running long enough, otherwise once the overlay has faded. */
  Player.prototype.onMessage = function (d) {
    var first = !this.heard;
    this.heard = true;
    if (first && this.running) this.cmd('playVideo');
    if (!d.info || typeof d.info.playerState !== 'number' || d.info.playerState === this.state) return;
    this.state = d.info.playerState;
    if (this.state === 2 && this.running) {
      // Paused from outside (usually the browser refusing sound before the visitor has
      // clicked the page). Cover YouTube's pause screen with the thumbnail + loader,
      // and resume silently; the thumbnail lifts again once the overlay has faded.
      if (soundOwner === this.card) { pinned = null; hovered = null; setSound(null); }
      this.playingSince = 0;
      clearTimeout(this.revealTimer); this.revealTimer = null;
      this.card.classList.remove('previewing');
      render(this.card);
      var now = Date.now();
      this.resumes = (this.resumes || []).filter(function (t) { return now - t < 15000; });
      if (this.resumes.length < 4) {                 // don't fight a player that keeps refusing
        this.resumes.push(now);
        this.cmd('mute');
        this.cmd('playVideo');
      }
      return;
    }
    if (this.state === 1) {
      if (!this.running) { this.cmd('pauseVideo'); return; }   // stopped while starting up
      if (!this.playingSince) this.playingSince = Date.now();
      if (!this.ccOff) { this.ccOff = true; this.cmd('unloadModule', ['captions']); this.cmd('unloadModule', ['cc']); }
      this.scheduleReveal();
    }
  };
  // Reveal only once YouTube's start-up overlay has had time to fade
  Player.prototype.scheduleReveal = function (ms) {
    var self = this;
    if (!this.wantPlay || this.card.classList.contains('previewing') || this.revealTimer) return;
    if (ms === undefined) {
      if (!this.playingSince) return;
      ms = Math.max(0, REVEAL_DELAY - (Date.now() - this.playingSince));
    }
    this.revealTimer = setTimeout(function () {
      self.revealTimer = null;
      if (self.wantPlay) {
        self.card.classList.add('previewing');
        // sound waits for the picture, so they arrive together
        if (soundOwner === self.card) { self.cmd('unMute'); self.cmd('setVolume', [100]); }
      }
      render(self.card);
    }, ms);
  };
  Player.prototype.run = function (on) {
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.cmd('playVideo');
    } else {
      this.cmd('pauseVideo');
      this.playingSince = 0;                       // resuming later shows YouTube's overlay again
      this.hide();
    }
  };
  Player.prototype.play = function () {            // make it visible (starts it if needed)
    this.run(true);
    if (this.wantPlay) return;
    var self = this;
    this.wantPlay = true;
    this.scheduleReveal();
    // safety net: if YouTube never reports back, reveal anyway
    setTimeout(function () { if (!self.heard) self.scheduleReveal(0); }, 5000);
    render(this.card);
  };
  Player.prototype.hide = function () {            // thumbnail back on top (video may keep running)
    if (!this.wantPlay) return;
    this.wantPlay = false;
    clearTimeout(this.revealTimer); this.revealTimer = null;
    this.card.classList.remove('previewing');
    if (soundOwner === this.card) setSound(null);
    render(this.card);
  };
  Player.prototype.pause = Player.prototype.hide;

  window.addEventListener('message', function (e) {
    for (var i = 0; i < cards.length; i++) {
      var p = cards[i]._player;
      if (p && e.source === p.frame.contentWindow) {
        var d;
        try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
        if (d) p.onMessage(d);
        return;
      }
    }
  });

  function ensure(card) { return card._player || (card._player = new Player(card)); }

  function render(card) {
    var b = card.querySelector('.vplay'), sr = card.querySelector('.sr-only');
    var p = card._player, titleEl = card.parentElement.querySelector('.w-title a'),
        title = titleEl && titleEl.firstChild ? titleEl.firstChild.textContent : 'video';
    var kind = card === soundOwner ? 'sound' : (p && p.wantPlay ? 'muted' : 'play');
    if (b && b.dataset.kind !== kind) { b.innerHTML = ICON[kind]; b.dataset.kind = kind; }
    card.classList.toggle('with-sound', kind === 'sound');
    // starting up behind the thumbnail: show a loader so the card doesn't look frozen
    card.classList.toggle('loading', !!(p && p.wantPlay) && !card.classList.contains('previewing'));
    if (sr) sr.textContent = kind === 'sound' ? 'Mute ' + title : 'Play ' + title + ' with sound';
  }

  // Only one card has sound at a time
  function setSound(card) {
    if (soundOwner === card) return;
    var old = soundOwner;
    soundOwner = card;
    if (old && old._player) { old._player.cmd('mute'); render(old); }
    if (card) {
      var p = ensure(card);
      p.play();
      // Unmute now only if the video is already visible; otherwise the reveal unmutes it,
      // so you never hear a video that's still hidden behind its thumbnail.
      if (card.classList.contains('previewing')) { p.cmd('unMute'); p.cmd('setVolume', [100]); }
      p.scheduleReveal();
      render(card);
    }
  }
  function soundForHover() { if (activated) setSound(hovered || pinned); }

  cards.forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;   // new tab still works
      e.preventDefault();
      if (pinned === card) {                     // second click: mute again
        pinned = null;
        setSound(hovered && hovered !== card ? hovered : null);
        if (hovered === card) { hovered = null; }  // stay muted until the pointer re-enters
      } else {
        pinned = card;
        setSound(card);
      }
    });
    if (canHover) {
      card.addEventListener('mouseleave', function () {
        if (hovered === card) { hovered = null; soundForHover(); }
      });
    }
  });

  // Hover sound needs a real mouse movement over the card. Scrolling a card under a resting
  // cursor (common with the big landscape card) also fires mouseenter, and browsers send
  // fake mousemoves after a scroll; those keep the same coordinates, so they're ignored.
  if (canHover) {
    var lastX = -1, lastY = -1;
    document.addEventListener('mousemove', function (e) {
      var moved = e.clientX !== lastX || e.clientY !== lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (!moved) return;
      var card = e.target.closest ? e.target.closest('.vcard[data-yt]') : null;
      if (!card || card === hovered || !card._player || !card._player.wantPlay) return;
      hovered = card; soundForHover();
    }, { passive: true });
  }

  /* Which videos should be playing, from what's on screen */
  function visiblePx(el) {
    var r = el.getBoundingClientRect();
    return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
  }
  function update() {
    if (!cards.length) return;
    var fPx = feature ? visiblePx(feature) : 0;
    var fShare = feature ? fPx / feature.getBoundingClientRect().height : 0;
    // Start at 45% visible, stop below 25%, so cards at the screen edge don't flicker on/off
    function playing(c) { return c._player && c._player.wantPlay; }
    // Compare how much of each card is on screen (not pixels: on phones the reels are much taller)
    var reelShare = 0, reelOn = reels.map(function (c) {
      var share = visiblePx(c) / c.getBoundingClientRect().height;
      reelShare = Math.max(reelShare, share);
      return share >= (playing(c) ? .25 : .45);
    });
    var featureActive = feature && fShare >= (playing(feature) ? .25 : .4) && fShare >= reelShare - .05;
    // Keep a video running (hidden) while it's within about a screen of the viewport, so it
    // shows instantly when it becomes the active one; stop it once it's well out of range.
    function near(c) {
      var r = c.getBoundingClientRect();
      return r.top < innerHeight * 2 && r.bottom > -innerHeight * .5;
    }
    function apply(c, show) {
      if (!show && !near(c)) { if (c._player) c._player.run(false); return; }
      var p = ensure(c);
      if (show) p.play();
      else { p.hide(); p.run(true); }
    }
    if (feature) apply(feature, featureActive || (pinned === feature && fShare > .15));
    reels.forEach(function (c, n) {
      apply(c, (!featureActive && reelOn[n]) || (pinned === c && visiblePx(c) > 0));   // a clicked reel keeps showing
    });
    if (pinned && (!pinned._player || !pinned._player.wantPlay)) pinned = null;
  }
  var queued = false;
  function queueUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  cards.forEach(render);

  /* Preload: create the players while the visitor is still on the first section, one at a
     time once the intro has finished and the browser is idle, so nothing stutters. */
  var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); };
  function preload() {
    cards.forEach(function (card, n) {
      setTimeout(function () { idle(function () { ensure(card); }, { timeout: 2000 }); }, n * 600);
    });
    setTimeout(queueUpdate, cards.length * 600 + 200);
  }
  if (document.readyState === 'complete') setTimeout(preload, 2600);
  else window.addEventListener('load', function () { setTimeout(preload, 2600); });
  queueUpdate();

  mm.add('(prefers-reduced-motion: reduce)', done);
})();
