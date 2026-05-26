/* =====================================================
   CONTACT MODAL — open/close logic
   ===================================================== */
(function () {
  'use strict';

  /* ---------- DOM refs ---------- */
  var overlay  = document.getElementById('contactOverlay');
  var closeBtn = document.getElementById('contactClose');
  if (!overlay) return;               // safety – modal HTML not present

  /* ---------- Open ---------- */
  function openContact(e) {
    if (e) e.preventDefault();
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';     // lock scroll
  }

  /* ---------- Close ---------- */
  function closeContact() {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  /* ---------- Bind triggers ---------- */
  // Any element with  data-contact-open  attribute opens the modal
  document.querySelectorAll('[data-contact-open]').forEach(function (el) {
    el.addEventListener('click', openContact);
  });

  // Close button
  if (closeBtn) closeBtn.addEventListener('click', closeContact);

  // Click outside to close
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeContact();
  });

  // ESC key to close
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('active')) {
      closeContact();
    }
  });
})();
