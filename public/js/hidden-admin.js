/**
 * hidden-admin.js
 * Place in: public/js/hidden-admin.js
 *
 * Provides SIX secret ways to reach /admin:
 *   1. Double-click the NGO logo
 *   2. Keyboard shortcut  Ctrl + Shift + A
 *   3. Click footer copyright text 5× rapidly
 *   4. Invisible footer bottom-left hotspot click
 *   5. Secret floating FAB (revealed after footer 5-click trick)
 *   6. Hidden URL trigger  /?access=backdoor  (handled server-side)
 */

(function () {
  'use strict';

  /* ─── Config ──────────────────────────────────────────── */
  const ADMIN_PATH     = '/admin';
  const FOOTER_CLICKS  = 5;          // clicks needed on footer text
  const CLICK_WINDOW   = 3000;       // ms window for those clicks
  const TOAST_DURATION = 2200;       // ms to show toast

  /* ─── Utility: show toast message ─────────────────────── */
  function showToast(msg) {
    let toast = document.getElementById('admin-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'admin-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), TOAST_DURATION);
  }

  /* ─── Utility: ripple effect on element ───────────────── */
  function fireRipple(el) {
    const ripple = document.createElement('span');
    ripple.className = 'admin-logo-ripple';
    el.style.position = 'relative';
    el.appendChild(ripple);
    setTimeout(() => ripple.remove(), 700);
  }

  /* ─── Utility: navigate to admin ──────────────────────── */
  function goToAdmin(source) {
    console.log('[Admin] Access via:', source);   // remove in production
    showToast('🔐 Redirecting to admin…');
    setTimeout(() => { window.location.href = ADMIN_PATH; }, 600);
  }

  /* ══════════════════════════════════════════════════════════
     METHOD 1 — Double-click the NGO logo
     Add  id="ngo-logo"  to your <img> or <a> wrapping the logo
  ══════════════════════════════════════════════════════════ */
  function initLogoDoubleClick() {
    const logo = document.getElementById('ngo-logo');
    if (!logo) return;

    // Wrap in .logo-wrapper if not already
    if (!logo.closest('.logo-wrapper')) {
      const wrapper = document.createElement('span');
      wrapper.className = 'logo-wrapper';
      logo.parentNode.insertBefore(wrapper, logo);
      wrapper.appendChild(logo);
    }

    logo.addEventListener('dblclick', function (e) {
      e.preventDefault();
      fireRipple(this.closest('.logo-wrapper') || this);
      goToAdmin('logo-dblclick');
    });
  }

  /* ══════════════════════════════════════════════════════════
     METHOD 2 — Keyboard shortcut: Ctrl + Shift + A
  ══════════════════════════════════════════════════════════ */
  function initKeyboardShortcut() {
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        goToAdmin('keyboard-shortcut');
      }
    });
  }

  /* ══════════════════════════════════════════════════════════
     METHOD 3 — Click footer copyright text 5× within 3 seconds
     Add  id="footer-secret-text"  to your footer copyright <span> or <p>
  ══════════════════════════════════════════════════════════ */
  function initFooterMultiClick() {
    const footerEl = document.getElementById('footer-secret-text');
    if (!footerEl) return;

    footerEl.classList.add('footer-secret-text');

    let clickCount  = 0;
    let resetTimer  = null;

    footerEl.addEventListener('click', function () {
      clickCount++;

      // Visual feedback: subtle color shift
      this.classList.add('activating');

      // Reset after window expires
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        clickCount = 0;
        footerEl.classList.remove('activating');
      }, CLICK_WINDOW);

      if (clickCount >= FOOTER_CLICKS) {
        clickCount = 0;
        clearTimeout(resetTimer);
        footerEl.classList.remove('activating');

        // Reveal the secret FAB as a bonus
        revealSecretFAB();
        goToAdmin('footer-multiclick');
      }
    });
  }

  /* ══════════════════════════════════════════════════════════
     METHOD 4 — Invisible footer bottom-left hotspot
     Place  <div id="admin-secret-zone"></div>  as the LAST child
     inside your <footer> element.
  ══════════════════════════════════════════════════════════ */
  function initInvisibleHotspot() {
    const zone = document.getElementById('admin-secret-zone');
    if (!zone) return;

    // Make sure footer is position:relative so absolute child works
    const footer = zone.closest('footer');
    if (footer) footer.style.position = 'relative';

    zone.addEventListener('click', function () {
      goToAdmin('invisible-hotspot');
    });
  }

  /* ══════════════════════════════════════════════════════════
     METHOD 5 — Secret floating icon (revealed by Method 3)
     Auto-created by JS; no HTML needed.
  ══════════════════════════════════════════════════════════ */
  function createSecretFAB() {
    if (document.getElementById('secret-admin-fab')) return;

    const fab = document.createElement('button');
    fab.id = 'secret-admin-fab';
    fab.setAttribute('aria-hidden', 'true');
    fab.setAttribute('tabindex', '-1');
    fab.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 1L3 5v6c0 5.25 3.75 10.15 9 11.25C17.25 21.15 21 16.25 21 11V5L12 1z"/>
      </svg>`;
    fab.addEventListener('click', () => goToAdmin('secret-fab'));
    document.body.appendChild(fab);
  }

  function revealSecretFAB() {
    const fab = document.getElementById('secret-admin-fab');
    if (fab) {
      fab.style.display = 'flex';
      // Auto-hide after 8 seconds if not clicked
      setTimeout(() => { fab.style.display = 'none'; }, 8000);
    }
  }

  function initSecretFAB() {
    createSecretFAB();
    // Don't reveal yet — it appears after footer multi-click
  }

  /* ══════════════════════════════════════════════════════════
     METHOD 6 — Hidden URL trigger: /?access=backdoor
     This is handled server-side (see server.js snippet below)
     Client side just passes through; nothing needed here.

     SERVER-SIDE snippet to add in server.js / routes:
     ─────────────────────────────────────────────────
     app.get('/', (req, res) => {
       if (req.query.access === 'backdoor') {
         return res.redirect('/admin');
       }
       res.sendFile(path.join(__dirname, 'public', 'index.html'));
     });
     ─────────────────────────────────────────────────
     Rename 'backdoor' to something harder like 'x7k2m9' in production.
  ══════════════════════════════════════════════════════════ */

  /* ─── Initialise all methods on DOM ready ──────────────── */
  function init() {
    initLogoDoubleClick();
    initKeyboardShortcut();
    initFooterMultiClick();
    initInvisibleHotspot();
    initSecretFAB();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
