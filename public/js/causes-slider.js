document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('causesSlider');
  const dots = document.querySelectorAll('.causes-dot');
  
  if (!slider || !dots.length) return;

  function getSlideStep() {
    const card = slider.querySelector('.cause-card');
    if (!card) return slider.clientWidth;
    const gap = parseFloat(getComputedStyle(slider).gap) || 0;
    return card.offsetWidth + gap;
  }

  // Update dots based on scroll position
  slider.addEventListener('scroll', () => {
    const scrollLeft = slider.scrollLeft;
    const slideStep = getSlideStep();
    const activeIndex = Math.round(scrollLeft / slideStep);
    
    dots.forEach((dot, index) => {
      if (index === activeIndex) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  });

  // Click dot to scroll
  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      const slideIndex = parseInt(dot.getAttribute('data-slide'), 10);
      slider.scrollTo({
        left: slideIndex * getSlideStep(),
        behavior: 'smooth'
      });
    });
  });

  // Auto-slide every 5 seconds (optional, but good for visibility)
  let autoSlideInterval = setInterval(() => {
    if (window.innerWidth <= 768) {
      const slideStep = getSlideStep();
      const currentIndex = Math.round(slider.scrollLeft / slideStep);
      const nextIndex = (currentIndex + 1) % dots.length;
      slider.scrollTo({
        left: nextIndex * slideStep,
        behavior: 'smooth'
      });
    }
  }, 5000);

  // Pause auto-slide on touch or hover
  slider.addEventListener('touchstart', () => clearInterval(autoSlideInterval), {passive: true});
  slider.addEventListener('mouseenter', () => clearInterval(autoSlideInterval));
});
