(function () {
  var grid = document.getElementById('testimonialsGrid');
  var featured = document.getElementById('featuredTestimonial');
  var filters = document.querySelectorAll('.stories-filter-btn');
  if (!grid) return;

  var items = window.ACD_TESTIMONIALS || [];
  var activeFilter = 'all';

  function initials(name) {
    return name
      .split(/\s+/)
      .map(function (part) {
        return part[0] || '';
      })
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  function hueFromName(name) {
    var hash = 0;
    for (var i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % 360;
  }

  function stars(count) {
    var n = Math.max(0, Math.min(5, count || 5));
    var html = '';
    for (var i = 0; i < 5; i++) {
      html += '<span class="' + (i < n ? 'star filled' : 'star') + '" aria-hidden="true">★</span>';
    }
    return '<div class="testimonial-stars" aria-label="' + n + ' out of 5 stars">' + html + '</div>';
  }

  function avatar(t) {
    if (t.image) {
      return (
        '<img class="testimonial-avatar" src="' +
        t.image +
        '" alt="' +
        t.name +
        '" loading="lazy" />'
      );
    }
    var hue = hueFromName(t.name);
    return (
      '<div class="testimonial-avatar testimonial-avatar-fallback" style="--avatar-hue:' +
      hue +
      '" aria-hidden="true">' +
      initials(t.name) +
      '</div>'
    );
  }

  function personMetaHtml(t) {
    return (
      '<strong class="testimonial-name">' +
      t.name +
      '</strong>' +
      '<p class="testimonial-meta-line">' +
      '<span class="testimonial-role">' +
      t.role +
      '</span>' +
      '<span class="testimonial-sep" aria-hidden="true">·</span>' +
      '<span class="testimonial-location">' +
      t.location +
      '</span>' +
      '</p>'
    );
  }

  function cardHtml(t, extraClass) {
    return (
      '<article class="testimonial-card ' +
      (extraClass || '') +
      '" data-category="' +
      t.category +
      '">' +
      '<div class="testimonial-card-head">' +
      avatar(t) +
      '<div class="testimonial-person">' +
      personMetaHtml(t) +
      '</div>' +
      '</div>' +
      '<div class="testimonial-rating-row">' +
      stars(t.rating) +
      '<span class="testimonial-category">' +
      (t.category || 'story') +
      '</span>' +
      '</div>' +
      '<blockquote class="testimonial-message">“' +
      t.message +
      '”</blockquote>' +
      '</article>'
    );
  }

  function renderFeatured(t) {
    if (!featured || !t) return;
    featured.innerHTML =
      '<div class="featured-testimonial-inner">' +
      '<div class="featured-testimonial-quote">' +
      '<span class="quote-mark" aria-hidden="true">“</span>' +
      '<p>' +
      t.message +
      '</p>' +
      '</div>' +
      '<div class="featured-testimonial-person">' +
      avatar(t) +
      '<div class="featured-person-details">' +
      stars(t.rating) +
      personMetaHtml(t) +
      '</div>' +
      '</div>' +
      '</div>';
  }

  function filtered() {
    if (activeFilter === 'all') return items;
    return items.filter(function (t) {
      return t.category === activeFilter;
    });
  }

  function renderGrid() {
    var list = filtered();
    if (!list.length) {
      grid.innerHTML =
        '<p class="testimonials-empty">No stories in this category yet.</p>';
      return;
    }

    grid.innerHTML = list
      .map(function (t, i) {
        return cardHtml(t, 'reveal reveal-up stagger-' + ((i % 6) + 1));
      })
      .join('');
  }

  if (items.length && featured) {
    renderFeatured(items[0]);
  }

  renderGrid();

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeFilter = btn.getAttribute('data-filter') || 'all';
      filters.forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      renderGrid();
      requestAnimationFrame(function () {
        grid.querySelectorAll('.reveal').forEach(function (el) {
          el.classList.add('visible');
        });
      });
    });
  });
})();
