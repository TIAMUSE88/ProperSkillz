/*
 * Dali Studio motion (dali-motion.js). Studio adds this file to projects with motion and keeps it up to date.
 * It's set in the builder's Design tab, and written on the page as attributes:
 *   data-motion="rise"         how a part appears as it's scrolled to: fade, rise, left, right, zoom or focus
 *   data-motion-speed="slow"   slow or fast (normal without it)
 *   data-motion-delay="200"    milliseconds to wait first
 *   data-motion-loop="float"   what it keeps doing: float, pulse or sway
 *   data-motion-hover="lift"   what it does under the mouse: lift, grow or tilt
 *   <body data-motion-page="soft">   the whole page appears part by part: soft or lively
 * Everyone who asks their device for less motion sees the page still.
 */
(function () {
  'use strict';
  // The builder's preview has this file already, and Studio's own pictures of a page show all of it at once
  if (window.studioMotion || window.studioStill) return;

  var ENTRANCES = {
    fade: { opacity: 0 },
    rise: { opacity: 0, translate: '0 40px' },
    left: { opacity: 0, translate: '-56px 0' },
    right: { opacity: 0, translate: '56px 0' },
    zoom: { opacity: 0, scale: '.86' },
    focus: { opacity: 0, filter: 'blur(14px)' }
  };
  var PAGES = {
    soft: { from: { opacity: 0, translate: '0 22px' }, duration: 800, easing: 'cubic-bezier(.2,.7,.2,1)', gap: 80 },
    lively: { from: { opacity: 0, translate: '0 60px', scale: '.94' }, duration: 850, easing: 'cubic-bezier(.3,1.45,.5,1)', gap: 110 }
  };
  var LOOPS = {
    float: { frames: [{ translate: '0 0' }, { translate: '0 -12px' }], duration: 2200 },
    pulse: { frames: [{ scale: '1' }, { scale: '1.05' }], duration: 1100 },
    sway: { frames: [{ rotate: '-2.5deg' }, { rotate: '2.5deg' }], duration: 1900 }
  };
  var HOVERS = { lift: { translate: '0 -8px' }, grow: { scale: '1.05' }, tilt: { rotate: '-2.5deg' } };
  var SPEEDS = { slow: 1.7, fast: 0.6 };
  var EASE = 'cubic-bezier(.2,.7,.2,1)';
  // How long what's going to appear can stay hidden before the page is ready
  var START_LIMIT = 2500;
  var root = document.documentElement;
  var calm = !Element.prototype.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var waiting = [], ticking = null, start = null;

  function speedOf(el) { return SPEEDS[el.getAttribute('data-motion-speed')] || 1; }
  function delayOf(el) { return Math.min(3000, Math.max(0, parseInt(el.getAttribute('data-motion-delay'), 10) || 0)); }

  // Hidden until it's in view, then appears. When it's done the animation goes, so the project's own CSS is all there is.
  function enter(el, from, options) {
    var animation = el.animate([Object.assign({ offset: 0 }, from)], { duration: options.duration, delay: options.delay, easing: options.easing, fill: 'backwards', id: 'dali-motion' });
    animation.pause();
    animation.onfinish = function () { animation.cancel(); };
    waiting.push({ el: el, animation: animation });
  }
  // Sideways, a part starts outside the page for a moment, which mustn't make the page scroll sideways
  function keepWidth() {
    if (!document.querySelector('[data-motion="right"]')) return;
    if (getComputedStyle(root).overflowX === 'visible' && getComputedStyle(document.body).overflowX === 'visible') root.style.overflowX = 'clip';
  }
  // By where each part is rather than an IntersectionObserver, which never sees one that a parent with overflow hidden cuts off
  function look() {
    var height = window.innerHeight, scroller = document.scrollingElement || root, end = scroller.scrollTop > 0 && scroller.scrollTop + height >= scroller.scrollHeight - 4;
    waiting = waiting.filter(function (item) {
      if (!item.el.isConnected) return false;
      var box = item.el.getBoundingClientRect();
      if (!box.width && !box.height) return true;
      if (box.top > height * 0.92 && !end) return true;
      item.animation.play();
      return false;
    });
    if (waiting.length && !ticking) ticking = setInterval(look, 250);
    if (!waiting.length && ticking) { clearInterval(ticking); ticking = null; }
  }

  function loop(el) {
    var kind = LOOPS[el.getAttribute('data-motion-loop')];
    if (kind) el.animate(kind.frames, { duration: kind.duration * speedOf(el), iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', id: 'dali-motion-loop' });
  }
  function under(event, over) {
    var el = event.target instanceof Element ? event.target.closest('[data-motion-hover]') : null, kind = el && HOVERS[el.getAttribute('data-motion-hover')];
    if (!kind || event.pointerType === 'touch' || (event.relatedTarget instanceof Node && el.contains(event.relatedTarget))) return;
    var now = el.studioHover;
    if (over && !now) {
      now = el.studioHover = el.animate([Object.assign({ offset: 1 }, kind)], { duration: 260, easing: EASE, fill: 'forwards', id: 'dali-motion-hover' });
      now.onfinish = function () { if (now.playbackRate < 0) { now.cancel(); el.studioHover = null; } };
    } else if (now && over !== now.playbackRate > 0) now.reverse();
  }

  // The parts of the page that appear one after another: what's in each section, with a row's or a grid's cards on their own
  function pieces(el, depth) {
    var style = getComputedStyle(el);
    if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'LINK', 'HEADER', 'NAV', 'FOOTER', 'DIALOG'].indexOf(el.tagName) !== -1 || style.display === 'none' || style.position === 'fixed' || style.position === 'sticky') return [];
    // Set on its own, or animated by the project itself
    if (el.matches('[data-motion], [data-motion-loop]') || style.opacity === '0' || style.animationName !== 'none') return [];
    var inside = Array.prototype.filter.call(el.children, function (child) { return getComputedStyle(child).display.indexOf('inline') !== 0; });
    var words = Array.prototype.some.call(el.childNodes, function (child) { return child.nodeType === 3 && child.data.trim() !== ''; });
    var opens = el.tagName === 'SECTION' || el.tagName === 'MAIN' || el.tagName === 'BODY' || inside.length === 1 || el.offsetHeight > window.innerHeight * 0.6 || (inside.length > 1 && /grid|flex/.test(style.display)) || el.querySelector('[data-motion]');
    if (depth > 0 && inside.length && !words && opens && ['UL', 'OL', 'FORM', 'TABLE', 'svg'].indexOf(el.tagName) === -1) {
      return inside.reduce(function (all, child) { return all.concat(pieces(child, depth - 1)); }, []);
    }
    if ((el.tagName === 'UL' || el.tagName === 'OL') && /grid|flex/.test(style.display)) return Array.prototype.slice.call(el.children);
    return el.offsetWidth && el.offsetHeight ? [el] : [];
  }
  function enterPage() {
    var page = PAGES[document.body.getAttribute('data-motion-page')];
    if (!page) return;
    var row = null, place = 0;
    pieces(document.body, 6).forEach(function (el) {
      // Each one a little after the one before, as long as they're close to each other
      var top = el.getBoundingClientRect().top + window.scrollY;
      if (row === null || Math.abs(top - row) > window.innerHeight * 0.5) { row = top; place = 0; }
      enter(el, page.from, { duration: page.duration, delay: Math.min(place, 7) * page.gap, easing: page.easing });
      place += 1;
    });
  }
  function enterPart(el) {
    var from = ENTRANCES[el.getAttribute('data-motion')];
    if (from) enter(el, from, { duration: 900 * speedOf(el), delay: delayOf(el), easing: EASE });
  }

  function clear(el, id) {
    el.getAnimations().forEach(function (animation) { if (animation.id.indexOf(id || 'dali-motion') === 0) animation.cancel(); });
  }
  function all() { return document.querySelectorAll('[data-motion], [data-motion-loop], [data-motion-hover]'); }
  function open() { if (start) { start.remove(); start = null; } }
  function begin() {
    if (calm || !document.body) return open();
    enterPage();
    document.querySelectorAll('[data-motion]').forEach(enterPart);
    document.querySelectorAll('[data-motion-loop]').forEach(loop);
    keepWidth();
    open();
    look();
  }
  // Everything there at once: on paper, and after the builder loads the preview again
  function finish() {
    waiting = [];
    document.getAnimations().forEach(function (animation) { if (animation.id === 'dali-motion') animation.cancel(); });
  }

  // For the builder's preview (lib/studio/direct-editing.js)
  window.studioMotion = {
    calm: calm,
    finish: finish,
    // The whole page again, from the top of what's in view
    play: function () { finish(); all().forEach(function (el) { clear(el, 'dali-motion-loop'); }); begin(); },
    // One part, as it's set now
    show: function (el) {
      if (calm) return;
      waiting = waiting.filter(function (item) { return item.el !== el; });
      clear(el); el.studioHover = null;
      enterPart(el); loop(el); keepWidth(); look();
    }
  };
  if (calm) return;

  // Before the page is drawn for the first time, so nothing shows and then goes away to appear
  start = document.createElement('style');
  start.textContent = '[data-motion], [data-motion-page] section { visibility: hidden !important }';
  document.head.appendChild(start);
  setTimeout(open, START_LIMIT);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin); else begin();
  window.addEventListener('scroll', look, { passive: true, capture: true });
  window.addEventListener('resize', look);
  window.addEventListener('beforeprint', finish);
  document.addEventListener('pointerover', function (event) { under(event, true); });
  document.addEventListener('pointerout', function (event) { under(event, false); });
})();
