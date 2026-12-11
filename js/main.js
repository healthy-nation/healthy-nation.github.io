(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  window.LANDING_CONFIG = (function (base, extra) {
    var key;
    for (key in extra) {
      if (Object.prototype.hasOwnProperty.call(extra, key)) base[key] = extra[key];
    }
    return base;
  })({
    checkoutUrl: '',
    price: 4990,
    oldPrice: 9900,
    currency: '₽',
    metrikaId: 0
  }, window.LANDING_CONFIG || {});

  function safe(fn) {
    try { fn(); } catch (err) { if (window.console && console.error) console.error(err); }
  }

  function listen(mql, handler) {
    if (mql.addEventListener) mql.addEventListener('change', handler);
    else if (mql.addListener) mql.addListener(handler);
  }

  function initMetrika() {
    var id = Number(window.LANDING_CONFIG.metrikaId);
    if (!id) return;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      a.parentNode.insertBefore(k, a);
    })(window, doc, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(id, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: false
    });
  }

  function goal(name, params) {
    var id = Number(window.LANDING_CONFIG.metrikaId);
    if (!id || typeof window.ym !== 'function') return;
    safe(function () { window.ym(id, 'reachGoal', name, params || {}); });
  }

  var modal = doc.getElementById('buyModal');
  var lastFocus = null;

  function focusables() {
    return [].slice.call(modal.querySelectorAll('a[href],button:not([disabled])'));
  }

  function openModal() {
    if (!modal) return;
    lastFocus = doc.activeElement;
    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('is-open');
    doc.body.classList.add('is-locked');
    var close = modal.querySelector('[data-modal-close]');
    if (close) close.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    doc.body.classList.remove('is-locked');
    window.setTimeout(function () { modal.hidden = true; }, 250);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  safe(initMetrika);

  safe(function () {
    var box = doc.getElementById('cookieNotice');
    var ok = doc.getElementById('cookieOk');
    if (!box || !ok) return;
    var seen = false;
    try { seen = window.localStorage.getItem('cookieNoticeSeen') === '1'; } catch (err) {}
    if (seen) return;
    box.hidden = false;
    ok.addEventListener('click', function () {
      box.hidden = true;
      try { window.localStorage.setItem('cookieNoticeSeen', '1'); } catch (err) {}
    });
  });

  doc.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var goalEl = target.closest('[data-goal]');
    if (goalEl) goal(goalEl.getAttribute('data-goal'));

    if (modal && !modal.hidden) {
      if (target === modal || target.closest('[data-modal-close]')) {
        closeModal();
        return;
      }
    }

    var trigger = target.closest('[data-purchase]');
    if (!trigger) return;
    event.preventDefault();

    var config = window.LANDING_CONFIG;
    var source = trigger.getAttribute('data-purchase') || 'cta';
    goal('purchase_click', { source: source });

    var detail = {
      source: source,
      price: config.price,
      oldPrice: config.oldPrice,
      currency: config.currency,
      checkoutUrl: config.checkoutUrl
    };
    var custom;
    if (typeof window.CustomEvent === 'function') {
      custom = new CustomEvent('purchase:click', { detail: detail, cancelable: true });
    } else {
      custom = doc.createEvent('CustomEvent');
      custom.initCustomEvent('purchase:click', false, true, detail);
    }
    doc.dispatchEvent(custom);
    if (custom.defaultPrevented) return;

    if (config.checkoutUrl) {
      window.location.href = config.checkoutUrl;
      return;
    }
    openModal();
  });

  doc.addEventListener('keydown', function (event) {
    if (!modal || modal.hidden) return;
    if (event.key === 'Escape' || event.keyCode === 27) {
      closeModal();
      return;
    }
    if (event.key === 'Tab' || event.keyCode === 9) {
      var items = focusables();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  var header = doc.getElementById('header');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.pageYOffset > 8);
  }
  safe(function () {
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  });

  safe(function () {
    var burger = doc.getElementById('burger');
    var nav = doc.getElementById('nav');
    if (!burger || !nav) return;
    function setMenu(open) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      nav.classList.toggle('is-open', open);
    }
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    if (window.matchMedia) {
      listen(window.matchMedia('(min-width: 960px)'), function (e) {
        if (e.matches) setMenu(false);
      });
    }
  });

  var revealItems = [].slice.call(doc.querySelectorAll('.reveal'));
  function revealAll() {
    revealItems.forEach(function (el) { el.classList.add('is-in'); });
  }
  safe(function () {
    if (!('IntersectionObserver' in window)) {
      revealAll();
      return;
    }
    revealItems.forEach(function (el) {
      var siblings = [].slice.call(el.parentNode.children).filter(function (n) {
        return n.classList.contains('reveal');
      });
      var index = siblings.indexOf(el);
      if (index > 0) el.style.transitionDelay = Math.min(index, 5) * 70 + 'ms';
    });
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
    revealItems.forEach(function (el) { revealObserver.observe(el); });
    window.setTimeout(revealAll, 6000);
  });
  window.addEventListener('error', revealAll);

  var expandables = [].slice.call(doc.querySelectorAll('[data-expandable]'));

  function collapsedHeight(box, body) {
    var lines = parseFloat(box.getAttribute('data-lines')) || 4;
    var lineHeight = parseFloat(window.getComputedStyle(body).lineHeight);
    if (!lineHeight || isNaN(lineHeight)) {
      lineHeight = parseFloat(window.getComputedStyle(body).fontSize) * 1.7;
    }
    return Math.round(lines * lineHeight);
  }

  function measure(box) {
    var body = box.querySelector('.expandable__body');
    var button = box.querySelector('.more');
    if (!body || !button) return;
    var isOpen = box.classList.contains('is-open');
    var collapsed = collapsedHeight(box, body);
    var full = body.scrollHeight;

    if (full > collapsed + 8) {
      box.classList.add('is-collapsible');
      button.hidden = false;
      body.style.maxHeight = (isOpen ? full : collapsed) + 'px';
    } else {
      box.classList.remove('is-collapsible');
      box.classList.remove('is-open');
      button.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      body.style.maxHeight = '';
    }
  }

  safe(function () {
    expandables.forEach(function (box) {
      var body = box.querySelector('.expandable__body');
      var button = box.querySelector('.more');
      var label = box.querySelector('.more__label');
      if (!body || !button) return;

      button.addEventListener('click', function () {
        var open = !box.classList.contains('is-open');
        box.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', String(open));
        if (label) label.textContent = open ? 'Свернуть' : 'Подробнее';
        body.style.maxHeight = (open ? body.scrollHeight : collapsedHeight(box, body)) + 'px';
      });
      measure(box);
    });

    var resizeTimer;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { expandables.forEach(measure); }, 150);
    });
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(function () { expandables.forEach(measure); });
    }
    window.addEventListener('load', function () { expandables.forEach(measure); });
  });

  safe(function () {
    var hasInert = 'inert' in doc.createElement('div');
    [].slice.call(doc.querySelectorAll('.program-panel')).forEach(function (panel) {
      if (hasInert) panel.setAttribute('inert', '');
    });
    [].slice.call(doc.querySelectorAll('[data-program-toggle]')).forEach(function (button) {
      var panel = doc.getElementById(button.getAttribute('aria-controls'));
      if (!panel) return;
      button.addEventListener('click', function () {
        var open = !panel.classList.contains('is-open');
        panel.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? 'Скрыть программу' : 'Посмотреть программу';
        if (hasInert) {
          if (open) panel.removeAttribute('inert');
          else panel.setAttribute('inert', '');
        }
      });
    });
  });

  safe(function () {
    var sticky = doc.getElementById('stickyCta');
    if (!sticky) return;
    if (!('IntersectionObserver' in window)) {
      sticky.classList.add('is-visible');
      return;
    }
    var heroCta = doc.querySelector('.hero__actions');
    var orderSection = doc.getElementById('order');
    var heroVisible = true;
    var orderVisible = false;
    var stickyBtn = sticky.querySelector('a');
    var updateSticky = function () {
      var show = !heroVisible && !orderVisible;
      sticky.classList.toggle('is-visible', show);
      sticky.setAttribute('aria-hidden', String(!show));
      if (stickyBtn) stickyBtn.tabIndex = show ? 0 : -1;
    };
    if (heroCta) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        updateSticky();
      }).observe(heroCta);
    }
    if (orderSection) {
      new IntersectionObserver(function (entries) {
        orderVisible = entries[0].isIntersecting;
        updateSticky();
      }, { threshold: 0.25 }).observe(orderSection);
    }
    updateSticky();
  });

  safe(function () {
    var widget = doc.getElementById('contactWidget');
    var toggle = doc.getElementById('cwToggle');
    var close = doc.getElementById('cwClose');
    if (!widget || !toggle) return;
    var storageKey = 'cw-dismissed';

    function remember() {
      try { window.sessionStorage.setItem(storageKey, '1'); } catch (e) {}
    }
    function dismissed() {
      try { return window.sessionStorage.getItem(storageKey) === '1'; } catch (e) { return false; }
    }
    function setOpen(open) {
      widget.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', function () {
      var open = !widget.classList.contains('is-open');
      setOpen(open);
      if (!open) remember();
    });
    if (close) {
      close.addEventListener('click', function () {
        setOpen(false);
        remember();
      });
    }
    if (!dismissed()) {
      window.setTimeout(function () {
        if (!dismissed() && (!modal || modal.hidden)) setOpen(true);
      }, 5000);
    }
  });

  safe(function () {
    [].slice.call(doc.querySelectorAll('[data-video]')).forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (!/^https?:$/.test(window.location.protocol)) return;
        var id = link.getAttribute('data-video');
        var frame = link.parentNode;
        if (!id || !frame) return;
        event.preventDefault();
        var iframe = doc.createElement('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
        iframe.title = link.getAttribute('aria-label') || 'Видео';
        iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        frame.replaceChild(iframe, link);
      });
    });
  });

  root.className += ' ready';
})();
