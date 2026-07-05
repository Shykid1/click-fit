// Click Fit — front-end behaviour
// Plain jQuery, one ready block, each effect kept in its own small function.

$(function () {

  // ---- Navbar: solid background once you scroll past the hero top ----
  var $nav = $('.site-nav');
  function onScrollNav() {
    $nav.toggleClass('scrolled', $(window).scrollTop() > 40);
  }
  $(window).on('scroll', onScrollNav);
  onScrollNav();

  // ---- Typed rotating phrase in the hero lead ----
  function initTyped() {
    var phrases = ['show up.', 'chase PRs.', 'never skip leg day.', 'want more.'];
    var $out = $('.typed-text');
    if (!$out.length) return;

    var p = 0, i = 0, deleting = false;

    function tick() {
      var word = phrases[p];
      i = deleting ? i - 1 : i + 1;
      $out.text(word.substring(0, i));

      var wait = deleting ? 45 : 90;
      if (!deleting && i === word.length) {
        wait = 1600;            // hold the finished word
        deleting = true;
      } else if (deleting && i === 0) {
        deleting = false;
        p = (p + 1) % phrases.length;
        wait = 300;
      }
      setTimeout(tick, wait);
    }
    tick();
  }

  // ---- Scroll reveal: add .is-visible when an element enters the viewport ----
  function initReveal() {
    var $items = $('.reveal');

    function check() {
      var trigger = $(window).scrollTop() + $(window).height() * 0.88;
      $items.each(function () {
        if (!$(this).hasClass('is-visible') && $(this).offset().top < trigger) {
          $(this).addClass('is-visible');
        }
      });
    }
    $(window).on('scroll resize', check);
    check();
  }

  // ---- Count-up numbers once the stats strip is in view ----
  function initCounters() {
    var $stats = $('#stats');
    if (!$stats.length) return;
    var done = false;

    function run() {
      if (done) return;
      var trigger = $(window).scrollTop() + $(window).height() * 0.85;
      if ($stats.offset().top >= trigger) return;
      done = true;

      $('.stat-number').each(function () {
        var $el = $(this);
        var target = parseInt($el.data('target'), 10) || 0;
        var suffix = $el.data('suffix') || '';
        var start = null, dur = 1500;

        function step(ts) {
          if (start === null) start = ts;
          var progress = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
          $el.text(Math.floor(eased * target).toLocaleString() + suffix);
          if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }
    $(window).on('scroll resize', run);
    run();
  }

  // ---- 3D tilt toward the cursor on [data-tilt] cards ----
  function initTilt() {
    if (window.matchMedia('(hover: none)').matches) return; // skip on touch

    $('[data-tilt]').on('mousemove', function (e) {
      var r = this.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      $(this).css('transform',
        'perspective(800px) rotateY(' + (px * 10) + 'deg) rotateX(' + (-py * 10) + 'deg) translateY(-4px)');
    }).on('mouseleave', function () {
      $(this).css('transform', '');
    });
  }

  // ---- Light parallax on the hero background ----
  function initParallax() {
    var $bg = $('#hero-bg');
    if (!$bg.length) return;
    $(window).on('scroll', function () {
      var y = $(window).scrollTop();
      if (y < $(window).height()) $bg.css('transform', 'translateY(' + (y * 0.25) + 'px)');
    });
  }

  // ---- Pull live objects from the public REST API after load ----
  function loadObjects() {
    var $car = $('#gear-carousel');
    if (!$car.length) return;

    $.ajax({
      url: 'https://api.restful-api.dev/objects',
      method: 'GET',
      dataType: 'json'
    }).done(function (items) {
      $car.empty();

      items.forEach(function (item) {
        var details = '';
        if (item.data) {
          Object.keys(item.data).forEach(function (k) {
            details += '<li><span>' + k + '</span><b>' + item.data[k] + '</b></li>';
          });
        }
        $car.append(
          '<div class="gear-card">' +
            '<h4>' + item.name + '</h4>' +
            '<ul>' + (details || '<li><span>spec</span><b>—</b></li>') + '</ul>' +
          '</div>'
        );
      });

      $car.owlCarousel({
        loop: true,
        margin: 20,
        autoplay: true,
        autoplayTimeout: 3500,
        autoplayHoverPause: true,
        nav: true,
        navText: ['&#8592;', '&#8594;'],
        responsive: { 0: { items: 1 }, 768: { items: 2 }, 1200: { items: 2 } }
      });

      $('#gear-status').text(items.length + ' devices connected').addClass('is-live');

      // Also drop the raw information into the live feed area on the page
      $('#api-feed').text(JSON.stringify(items, null, 2));
    }).fail(function () {
      $('#gear-status').text('Live data unavailable').removeClass('is-live').addClass('is-error');
      $('#api-feed').text('Could not reach api.restful-api.dev right now. Please try again later.');
      $car.html('<div class="gear-card"><h4>Feed offline</h4><ul><li><span>status</span><b>retry soon</b></li></ul></div>');
    });
  }

  // ---- Image upload: drag & drop or click to browse ----
  function refreshThumbs() {
    $.getJSON('/api/uploads', function (res) {
      var $t = $('#thumbs').empty();
      (res.files || []).forEach(function (f) {
        $t.append(
          '<div class="col-6 col-md-3">' +
            '<img class="thumb" src="/upload_images/' + f + '" alt="Member upload">' +
          '</div>'
        );
      });
    });
  }

  function sendFile(file) {
    var $dz = $('#dropzone');
    if (!file || !file.type.match(/^image\//)) {
      $dz.addClass('error');
      setTimeout(function () { $dz.removeClass('error'); }, 1200);
      return;
    }
    var data = new FormData();
    data.append('image', file);
    $dz.addClass('uploading');
    $.ajax({
      url: '/upload', method: 'POST', data: data,
      processData: false, contentType: false
    }).done(function () {
      refreshThumbs();
    }).fail(function (xhr) {
      alert((xhr.responseJSON && xhr.responseJSON.error) || 'Upload failed, please try again.');
    }).always(function () {
      $dz.removeClass('uploading');
    });
  }

  function initUpload() {
    var $dz = $('#dropzone');
    if (!$dz.length) return;

    $dz.on('click', function () { $('#file-input').click(); });
    $('#file-input').on('change', function () {
      if (this.files[0]) sendFile(this.files[0]);
      this.value = ''; // allow re-selecting the same file
    });

    $dz.on('dragover', function (e) { e.preventDefault(); $dz.addClass('dragover'); });
    $dz.on('dragleave', function () { $dz.removeClass('dragover'); });
    $dz.on('drop', function (e) {
      e.preventDefault();
      $dz.removeClass('dragover');
      var f = e.originalEvent.dataTransfer.files[0];
      if (f) sendFile(f);
    });

    refreshThumbs();
  }

  // ---- Smooth scroll for in-page anchors ----
  function initSmoothScroll() {
    $('a[href^="#"]').on('click', function (e) {
      var target = $(this.getAttribute('href'));
      if (!target.length) return;
      e.preventDefault();
      $('html, body').animate({ scrollTop: target.offset().top - 60 }, 500);
    });
  }

  initTyped();
  initReveal();
  initCounters();
  initTilt();
  initParallax();
  initSmoothScroll();
  initUpload();
  loadObjects();
});
