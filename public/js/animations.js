/**
 * ============================================================
 *  ACD Website — Master Animation Controller
 * ============================================================
 *  Pure vanilla JS · Zero dependencies · Production-ready
 *  Respects `prefers-reduced-motion` throughout.
 *
 *  Features
 *  --------
 *  1.  Scroll Reveal System       (IntersectionObserver)
 *  2.  Counter Animation          (requestAnimationFrame)
 *  3.  Particle Canvas            (canvas + rAF)
 *  4.  Navbar Scroll Effect
 *  5.  Parallax Layers
 *  6.  Progress Bar Animation
 *  7.  Magnetic Button Effect
 *  8.  Smooth Scroll (anchor links)
 *  9.  Mobile Hamburger Menu
 *  10. Card Tilt Effect
 *  11. Typing / Text Reveal
 * ============================================================
 */
;(function () {
  'use strict';

  /* ----------------------------------------------------------
   *  Utility helpers
   * -------------------------------------------------------- */

  /** True when the user prefers reduced motion. */
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  /** Throttle helper – returns a wrapper that fires at most once per `limit` ms. */
  function throttle(fn, limit) {
    let waiting = false;
    return function () {
      if (!waiting) {
        fn.apply(this, arguments);
        waiting = true;
        setTimeout(function () {
          waiting = false;
        }, limit);
      }
    };
  }

  /** Format a number with commas (e.g. 24000 → "24,000"). */
  function formatNumber(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /** Ease-out exponential curve. t ∈ [0,1] → [0,1] */
  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  /** Clamp a value between min and max. */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /** Generate a random number in [min, max). */
  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  /* ==========================================================
   *  1. SCROLL REVEAL SYSTEM
   * ======================================================== */

  function initScrollReveal() {
    const revealElements = document.querySelectorAll('.reveal');
    if (!revealElements.length) return;

    // If reduced motion is preferred, make everything visible immediately.
    if (prefersReducedMotion) {
      revealElements.forEach(function (el) {
        el.classList.add('visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;

          const el = entry.target;

          // --- Staggered children support ---
          // If the element (or its parent) has .stagger-children,
          // add incremental transition-delay to each child .reveal.
          const staggerParent = el.closest('.stagger-children');
          if (staggerParent) {
            var children = staggerParent.querySelectorAll('.reveal');
            children.forEach(function (child, i) {
              child.style.transitionDelay = i * 120 + 'ms';
            });
          }

          el.classList.add('visible');

          // Only animate once — stop observing after reveal.
          observer.unobserve(el);
        });
      },
      { threshold: 0.15 }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ==========================================================
   *  2. COUNTER ANIMATION
   * ======================================================== */

  function initCounters() {
    var counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    // If user prefers reduced motion, show the final number instantly.
    if (prefersReducedMotion) {
      counters.forEach(function (el) {
        var target = parseInt(el.getAttribute('data-count'), 10);
        var prefix = el.getAttribute('data-count-prefix') || '';
        var suffix = el.getAttribute('data-count-suffix') || '';
        el.textContent = prefix + formatNumber(target) + suffix;
      });
      return;
    }

    /**
     * Animate a single counter element from 0 → target over ~2 s.
     */
    function animateCounter(el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      var prefix = el.getAttribute('data-count-prefix') || '';
      var suffix = el.getAttribute('data-count-suffix') || '';
      var duration = 2000; // ms
      var startTime = null;

      function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var elapsed = timestamp - startTime;
        var progress = Math.min(elapsed / duration, 1);
        var easedProgress = easeOutExpo(progress);
        var current = Math.round(easedProgress * target);

        el.textContent = prefix + formatNumber(current) + suffix;

        if (progress < 1) {
          requestAnimationFrame(step);
        }
      }

      requestAnimationFrame(step);
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.25 }
    );

    counters.forEach(function (el) {
      // Initialise display to "0" (with prefix/suffix) so the
      // element doesn't look empty before animation fires.
      var prefix = el.getAttribute('data-count-prefix') || '';
      var suffix = el.getAttribute('data-count-suffix') || '';
      el.textContent = prefix + '0' + suffix;
      observer.observe(el);
    });
  }

  /* ==========================================================
   *  3. PARTICLE CANVAS
   * ======================================================== */

  function initParticleCanvas() {
    var containers = document.querySelectorAll('.particle-canvas');
    if (!containers.length) return;

    // Skip entirely when motion is reduced.
    if (prefersReducedMotion) return;

    containers.forEach(function (container) {
      var canvas = document.createElement('canvas');
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';

      // Ensure the parent is positioned so the canvas overlays correctly.
      if (getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
      container.style.overflow = 'hidden';
      container.appendChild(canvas);

      var ctx = canvas.getContext('2d');

      // --- Colour palette ---
      var palette = [
        'rgba(0,128,128,',   // teal
        'rgba(255,127,80,',  // coral
        'rgba(60,179,113,',  // green
        'rgba(138,43,226,'   // purple
      ];

      // --- Particle pool ---
      var particleCount = Math.floor(rand(40, 61));
      var particles = [];

      // Mouse tracking for parallax
      var mouse = { x: 0, y: 0 };

      /** Resize canvas to match parent dimensions. */
      function resize() {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
      }

      /** Create / recreate the particle array. */
      function createParticles() {
        particles = [];
        for (var i = 0; i < particleCount; i++) {
          var colorBase = palette[Math.floor(rand(0, palette.length))];
          var opacity = rand(0.15, 0.30);
          particles.push({
            x: rand(0, canvas.width),
            y: rand(0, canvas.height),
            r: rand(1, 3),
            dx: rand(-0.3, 0.3),
            dy: rand(-0.3, 0.3),
            color: colorBase + opacity + ')'
          });
        }
      }

      /** Main render loop. */
      function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];

          // Subtle parallax offset toward the mouse.
          var offsetX = (mouse.x - canvas.width / 2) * 0.008;
          var offsetY = (mouse.y - canvas.height / 2) * 0.008;

          // Move
          p.x += p.dx + offsetX * 0.05;
          p.y += p.dy + offsetY * 0.05;

          // Wrap around edges
          if (p.x < -p.r) p.x = canvas.width + p.r;
          if (p.x > canvas.width + p.r) p.x = -p.r;
          if (p.y < -p.r) p.y = canvas.height + p.r;
          if (p.y > canvas.height + p.r) p.y = -p.r;

          // Draw
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }

        requestAnimationFrame(draw);
      }

      // --- Events ---
      window.addEventListener('resize', function () {
        resize();
        createParticles();
      });

      container.addEventListener('mousemove', function (e) {
        var rect = container.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
      });

      // Kick-off
      resize();
      createParticles();
      requestAnimationFrame(draw);
    });
  }

  /* ==========================================================
   *  4. NAVBAR SCROLL EFFECT
   * ======================================================== */

  function initNavbarScroll() {
    var nav = document.querySelector('nav');
    if (!nav) return;

    var SCROLL_THRESHOLD = 50;

    function onScroll() {
      if (window.scrollY > SCROLL_THRESHOLD) {
        nav.classList.add('scrolled');
      } else {
        nav.classList.remove('scrolled');
      }
    }

    // Use passive listener for best scroll performance.
    window.addEventListener('scroll', onScroll, { passive: true });

    // Run once on load in case the page is already scrolled.
    onScroll();
  }

  /* ==========================================================
   *  5. PARALLAX LAYERS
   * ======================================================== */

  function initParallax() {
    var layers = document.querySelectorAll('.parallax-layer');
    if (!layers.length || prefersReducedMotion) return;

    function update() {
      var scrollY = window.scrollY;

      layers.forEach(function (layer) {
        var speed = parseFloat(layer.getAttribute('data-parallax-speed')) || 0.3;
        var yOffset = scrollY * speed;
        layer.style.transform = 'translateY(' + yOffset + 'px)';
      });
    }

    var throttledUpdate = throttle(function () {
      requestAnimationFrame(update);
    }, 16); // ~60 fps cap

    window.addEventListener('scroll', throttledUpdate, { passive: true });

    // Initial position.
    update();
  }

  /* ==========================================================
   *  6. PROGRESS BAR ANIMATION
   * ======================================================== */

  function initProgressBars() {
    var bars = document.querySelectorAll('.progress-fill');
    if (!bars.length) return;

    if (prefersReducedMotion) {
      // Don't override widths — leave them at their CSS value.
      return;
    }

    // Store the target width and zero-out immediately.
    bars.forEach(function (bar) {
      var targetWidth = bar.style.width || '0%';
      bar.setAttribute('data-target-width', targetWidth);
      bar.style.width = '0%';
      // Ensure a smooth CSS transition is set (can be overridden in CSS).
      bar.style.transition = bar.style.transition || 'width 1.2s cubic-bezier(0.25,1,0.5,1)';
    });

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var bar = entry.target;
          // Trigger the CSS transition by setting the final width.
          bar.style.width = bar.getAttribute('data-target-width');
          observer.unobserve(bar);
        });
      },
      { threshold: 0.3 }
    );

    bars.forEach(function (bar) {
      observer.observe(bar);
    });
  }

  /* ==========================================================
   *  7. MAGNETIC BUTTON EFFECT
   * ======================================================== */

  function initMagneticButtons() {
    var buttons = document.querySelectorAll('.btn-magnetic');
    if (!buttons.length || prefersReducedMotion) return;

    var MAX_OFFSET = 4; // px

    buttons.forEach(function (btn) {
      // Ensure a CSS transition exists for the spring-back.
      btn.style.transition = btn.style.transition || 'transform 0.35s cubic-bezier(0.25,1,0.5,1)';

      btn.addEventListener('mousemove', function (e) {
        var rect = btn.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;

        var dx = e.clientX - cx;
        var dy = e.clientY - cy;

        // Normalise to -1..1 then scale to max offset.
        var tx = clamp((dx / (rect.width / 2)) * MAX_OFFSET, -MAX_OFFSET, MAX_OFFSET);
        var ty = clamp((dy / (rect.height / 2)) * MAX_OFFSET, -MAX_OFFSET, MAX_OFFSET);

        btn.style.transform = 'translate(' + tx + 'px, ' + ty + 'px)';
      });

      btn.addEventListener('mouseleave', function () {
        btn.style.transform = 'translate(0, 0)';
      });
    });
  }

  /* ==========================================================
   *  8. SMOOTH SCROLL FOR ANCHOR LINKS
   * ======================================================== */

  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      var anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;

      var targetId = anchor.getAttribute('href');
      if (targetId === '#' || targetId === '') return;

      var targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      e.preventDefault();

      // Account for a fixed navbar.
      var nav = document.querySelector('nav');
      var navHeight = nav ? nav.offsetHeight : 0;

      var targetPosition =
        targetEl.getBoundingClientRect().top + window.scrollY - navHeight - 16;

      window.scrollTo({
        top: targetPosition,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });

      // Update URL hash without jumping.
      history.pushState(null, '', targetId);
    });
  }

  /* ==========================================================
   *  9. MOBILE HAMBURGER MENU
   * ======================================================== */

  function initHamburgerMenu() {
    var hamburger = document.querySelector('.hamburger');
    if (!hamburger) return;

    function openMenu() {
      document.body.classList.add('nav-open');
      document.body.style.overflow = 'hidden';
      hamburger.setAttribute('aria-expanded', 'true');
    }

    function closeMenu() {
      document.body.classList.remove('nav-open');
      document.body.style.overflow = '';
      hamburger.setAttribute('aria-expanded', 'false');
    }

    function toggleMenu() {
      if (document.body.classList.contains('nav-open')) {
        closeMenu();
      } else {
        openMenu();
      }
    }

    hamburger.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleMenu();
    });

    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('nav-open')) return;
      var navLinksEl = document.getElementById('navLinks');
      var donateBtn = document.querySelector('.navbar > .donate-btn');
      if (
        navLinksEl &&
        !navLinksEl.contains(e.target) &&
        !hamburger.contains(e.target) &&
        !(donateBtn && donateBtn.contains(e.target))
      ) {
        closeMenu();
      }
    });

    // Close on Escape key.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        closeMenu();
      }
    });

    // Close when clicking a nav link (mobile UX convenience).
    var navLinks = document.querySelectorAll('nav a, .navbar a, .nav-links a, .nav-dropdown-menu a, .nav-dropdown-toggle');
    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        if (document.body.classList.contains('nav-open') && !link.classList.contains('nav-dropdown-toggle')) {
          closeMenu();
        }
      });
    });

    document.querySelectorAll('.nav-dropdown-toggle').forEach(function (toggle) {
      toggle.addEventListener('click', function (e) {
        e.stopPropagation();
      });
    });

    // Close when clicking donate button in mobile drawer.
    document.querySelectorAll('.navbar > .donate-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (document.body.classList.contains('nav-open')) {
          closeMenu();
        }
      });
    });
  }

  /* ==========================================================
   *  10. CARD TILT EFFECT
   * ======================================================== */

  function initCardTilt() {
    var cards = document.querySelectorAll('.card-tilt');
    if (!cards.length || prefersReducedMotion) return;

    var MAX_TILT = 5; // degrees

    cards.forEach(function (card) {
      // Set perspective on the card itself for 3D transforms.
      card.style.transformStyle = 'preserve-3d';
      card.style.transition = card.style.transition || 'transform 0.4s cubic-bezier(0.25,1,0.5,1)';

      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;

        // Normalised offset: -1 to 1
        var nx = (e.clientX - cx) / (rect.width / 2);
        var ny = (e.clientY - cy) / (rect.height / 2);

        // RotateY follows x-axis movement; rotateX follows y-axis (inverted).
        var rotateY = clamp(nx * MAX_TILT, -MAX_TILT, MAX_TILT);
        var rotateX = clamp(-ny * MAX_TILT, -MAX_TILT, MAX_TILT);

        card.style.transform =
          'perspective(600px) rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg)';
      });

      card.addEventListener('mouseleave', function () {
        card.style.transform = 'perspective(600px) rotateX(0deg) rotateY(0deg)';
      });
    });
  }

  /* ==========================================================
   *  11. TYPING / TEXT REVEAL
   * ======================================================== */

  function initTypeReveal() {
    var elements = document.querySelectorAll('.type-reveal');
    if (!elements.length) return;

    // If reduced motion, just show the text immediately.
    if (prefersReducedMotion) {
      elements.forEach(function (el) {
        el.style.visibility = 'visible';
      });
      return;
    }

    /**
     * Reveal text word-by-word with a stagger.
     * Each word is wrapped in a <span> that fades/slides in.
     */
    function revealText(el) {
      var fullText = el.textContent.trim();
      var words = fullText.split(/\s+/);
      el.textContent = ''; // clear
      el.style.visibility = 'visible';

      words.forEach(function (word, index) {
        var span = document.createElement('span');
        span.textContent = word + ' ';
        span.style.display = 'inline-block';
        span.style.opacity = '0';
        span.style.transform = 'translateY(8px)';
        span.style.transition =
          'opacity 0.35s ease, transform 0.35s ease';
        span.style.transitionDelay = index * 60 + 'ms';
        el.appendChild(span);

        // Trigger reflow then animate in.
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            span.style.opacity = '1';
            span.style.transform = 'translateY(0)';
          });
        });
      });
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          revealText(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.3 }
    );

    elements.forEach(function (el) {
      // Hide initially so there's no flash of unstyled text.
      el.style.visibility = 'hidden';
      observer.observe(el);
    });
  }

  /* ----------------------------------------------------------
   *  Hero YouTube embed (set data-youtube-id on .hero-video)
   * -------------------------------------------------------- */
  function initHeroYoutube() {
    var wrap = document.querySelector('.hero-video[data-youtube-id]');
    if (!wrap) return;

    var iframe = wrap.querySelector('.hero-youtube');
    if (!iframe) return;

    var id = (wrap.getAttribute('data-youtube-id') || '').trim();
    if ((!id || id === 'YOUR_VIDEO_ID') && window.ACD_YOUTUBE_VIDEOS && window.ACD_YOUTUBE_VIDEOS[0]) {
      id = window.ACD_YOUTUBE_VIDEOS[0].id;
    }
    if (!id || id === 'YOUR_VIDEO_ID') {
      wrap.classList.add('hero-video--placeholder');
      wrap.innerHTML =
        '<p class="hero-video-placeholder">Add your YouTube video ID in <code>index.html</code> on <code>data-youtube-id</code>.</p>';
      return;
    }

    iframe.src =
      'https://www.youtube-nocookie.com/embed/' +
      encodeURIComponent(id) +
      '?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=' +
      encodeURIComponent(id);
  }

  /* ==========================================================
   *  BOOTSTRAP — kick everything off on DOMContentLoaded
   * ======================================================== */

  document.addEventListener('DOMContentLoaded', function () {
    initScrollReveal();
    initCounters();
    initParticleCanvas();
    initNavbarScroll();
    initParallax();
    initProgressBars();
    initMagneticButtons();
    initSmoothScroll();
    initHamburgerMenu();
    initCardTilt();
    initTypeReveal();
    initHeroYoutube();
  });
})();
