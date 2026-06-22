document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('causesSlider');
  const dots = document.querySelectorAll('.causes-dot');
  
  if (!slider || !dots.length) return;

  // Update dots based on scroll position
  slider.addEventListener('scroll', () => {
    // Determine which card is most visible
    const scrollLeft = slider.scrollLeft;
    const cardWidth = slider.clientWidth;
    // Calculate index based on scroll position
    const activeIndex = Math.round(scrollLeft / cardWidth);
    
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
      const slideIndex = parseInt(dot.getAttribute('data-slide'));
      const cardWidth = slider.clientWidth;
      slider.scrollTo({
        left: slideIndex * cardWidth,
        behavior: 'smooth'
      });
    });
  });

  // Auto-slide every 5 seconds (optional, but good for visibility)
  let autoSlideInterval = setInterval(() => {
    if (window.innerWidth <= 768) {
      let currentScroll = slider.scrollLeft;
      const cardWidth = slider.clientWidth;
      let currentIndex = Math.round(currentScroll / cardWidth);
      let nextIndex = (currentIndex + 1) % dots.length;
      slider.scrollTo({
        left: nextIndex * cardWidth,
        behavior: 'smooth'
      });
    }
  }, 5000);

  // Pause auto-slide on touch or hover
  slider.addEventListener('touchstart', () => clearInterval(autoSlideInterval), {passive: true});
  slider.addEventListener('mouseenter', () => clearInterval(autoSlideInterval));
});
