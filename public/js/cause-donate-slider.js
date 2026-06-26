/**
 * Cause Donation Slider (CRY-style card carousel)
 * Scrollable track with arrow navigation + touch swipe.
 */
(function () {
  const track = document.getElementById('cdsTrack');
  if (!track) return;

  const prev = document.getElementById('cdsPrev');
  const next = document.getElementById('cdsNext');

  function getScrollStep() {
    const card = track.querySelector('.cds-card');
    if (!card) return 340;
    const gap = parseFloat(getComputedStyle(track).gap) || 24;
    return card.offsetWidth + gap;
  }

  function scrollPrev() {
    track.scrollBy({ left: -getScrollStep(), behavior: 'smooth' });
  }

  function scrollNext() {
    track.scrollBy({ left: getScrollStep(), behavior: 'smooth' });
  }

  if (prev) prev.addEventListener('click', () => { scrollPrev(); restartAuto(); });
  if (next) next.addEventListener('click', () => { scrollNext(); restartAuto(); });

  // Auto-scroll
  let autoTimer;
  const AUTO_DELAY = 4000;

  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft >= maxScroll - 10) {
        track.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        scrollNext();
      }
    }, AUTO_DELAY);
  }

  function stopAuto() {
    clearInterval(autoTimer);
  }

  function restartAuto() {
    stopAuto();
    startAuto();
  }

  // Pause on hover / touch
  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);
  track.addEventListener('touchstart', stopAuto, { passive: true });
  track.addEventListener('touchend', () => setTimeout(startAuto, 2000), { passive: true });

  startAuto();
})();
