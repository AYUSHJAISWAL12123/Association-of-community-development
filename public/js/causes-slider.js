document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('causesSlider');
  const dots = document.querySelectorAll('.causes-dot');
  const prevBtn = document.getElementById('causesArrowPrev');
  const nextBtn = document.getElementById('causesArrowNext');
  
  if (!slider || !dots.length) return;

  function getSlideStep() {
    const card = slider.querySelector('.cause-card');
    if (!card) return slider.clientWidth;
    const gap = parseFloat(getComputedStyle(slider).gap) || 0;
    return card.offsetWidth + gap;
  }

  function getCurrentIndex() {
    return Math.round(slider.scrollLeft / getSlideStep());
  }

  function goTo(index) {
    const total = dots.length;
    if (index < 0) index = total - 1;
    if (index >= total) index = 0;
    slider.scrollTo({
      left: index * getSlideStep(),
      behavior: 'smooth'
    });
  }

  // Update dots based on scroll position
  slider.addEventListener('scroll', () => {
    const activeIndex = getCurrentIndex();
    dots.forEach((dot, index) => {
      dot.classList.toggle('active', index === activeIndex);
    });
  });

  // Click dot to scroll
  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      const slideIndex = parseInt(dot.getAttribute('data-slide'), 10);
      goTo(slideIndex);
      restartAuto();
    });
  });

  // Arrow clicks
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      goTo(getCurrentIndex() - 1);
      restartAuto();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      goTo(getCurrentIndex() + 1);
      restartAuto();
    });
  }

  // Auto-slide every 5 seconds
  let autoSlideInterval;

  function startAuto() {
    autoSlideInterval = setInterval(() => {
      const currentIndex = getCurrentIndex();
      const nextIndex = (currentIndex + 1) % dots.length;
      goTo(nextIndex);
    }, 5000);
  }

  function stopAuto() {
    clearInterval(autoSlideInterval);
  }

  function restartAuto() {
    stopAuto();
    startAuto();
  }

  startAuto();

  // Pause auto-slide on touch or hover
  slider.addEventListener('touchstart', stopAuto, {passive: true});
  slider.addEventListener('mouseenter', stopAuto);
  slider.addEventListener('mouseleave', startAuto);
});
