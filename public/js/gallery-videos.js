(function () {
  var grid = document.getElementById('videoGrid');
  var featured = document.getElementById('featuredVideo');
  if (!grid) return;

  var videos = window.ACD_YOUTUBE_VIDEOS || [];
  if (!videos.length) {
    grid.innerHTML =
      '<p class="video-empty">Add your YouTube videos in <code>js/youtube-videos.js</code>.</p>';
    return;
  }

  function embedSrc(id) {
    return (
      'https://www.youtube-nocookie.com/embed/' +
      encodeURIComponent(id) +
      '?rel=0&modestbranding=1&playsinline=1'
    );
  }

  if (featured) {
    var main = videos[0];
    featured.innerHTML =
      '<div class="featured-video-frame">' +
      '<iframe title="' +
      main.title +
      '" src="' +
      embedSrc(main.id) +
      '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
      '</div>' +
      '<div class="featured-video-body">' +
      '<span class="video-tag">' +
      (main.category || 'Video') +
      '</span>' +
      '<h2>' +
      main.title +
      '</h2>' +
      '<p>' +
      main.description +
      '</p>' +
      '</div>';
  }

  var list = featured && videos.length > 1 ? videos.slice(1) : videos;

  if (!list.length) {
    var headers = document.querySelectorAll('.video-section-header');
    if (headers[1]) headers[1].parentElement && (headers[1].style.display = 'none');
    if (grid) grid.style.display = 'none';
    return;
  }

  list.forEach(function (video, index) {
    var card = document.createElement('article');
    card.className =
      'video-card reveal reveal-up stagger-' + ((index % 6) + 1);
    card.innerHTML =
      '<div class="video-card-frame">' +
      '<iframe title="' +
      video.title +
      '" src="' +
      embedSrc(video.id) +
      '" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
      '</div>' +
      '<div class="video-card-body">' +
      '<span class="video-tag">' +
      (video.category || 'Video') +
      '</span>' +
      '<h3>' +
      video.title +
      '</h3>' +
      '<p>' +
      video.description +
      '</p>' +
      '</div>';
    grid.appendChild(card);
  });
})();
