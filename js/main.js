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
        wait = 1600;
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
          var eased = 1 - Math.pow(1 - progress, 3);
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
    if (window.matchMedia('(hover: none)').matches) return;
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

  // ---- Smooth scroll for in-page anchors ----
  function initSmoothScroll() {
    $('a[href^="#"]').on('click', function (e) {
      var target = $(this.getAttribute('href'));
      if (!target.length) return;
      e.preventDefault();
      $('html, body').animate({ scrollTop: target.offset().top - 60 }, 500);
    });
  }

  // ---- Scrollspy: highlight the nav link for the section you're viewing ----
  function initScrollSpy() {
    var $links = $('.site-nav .nav-link');
    var targets = [];
    $links.each(function () {
      var href = $(this).attr('href');
      if (href && href.charAt(0) === '#') {
        var el = document.querySelector(href);
        if (el) targets.push({ link: this, el: el });
      }
    });
    if (!targets.length) return;

    function spy() {
      var pos = $(window).scrollTop() + 140;
      var current = targets[0].link;
      targets.forEach(function (t) {
        if ($(t.el).offset().top <= pos) current = t.link;
      });
      $links.removeClass('active');
      $(current).addClass('active');
    }
    $(window).on('scroll resize', spy);
    spy();
  }

  // ---- Pull live objects from the public REST API after load ----
  function loadObjects() {
    var $grid = $('#gear-grid');
    if (!$grid.length) return;

    $.ajax({
      url: 'https://api.restful-api.dev/objects',
      method: 'GET',
      dataType: 'json'
    }).done(function (items) {
      $grid.empty();

      items.forEach(function (item) {
        var details = '';
        if (item.data) {
          Object.keys(item.data).forEach(function (k) {
            details += '<li><span>' + k + '</span><b>' + item.data[k] + '</b></li>';
          });
        }
        $grid.append(
          '<div class="col-6 col-md-4 col-lg-3">' +
            '<div class="gear-card">' +
              '<h4>' + item.name + '</h4>' +
              '<ul>' + (details || '<li><span>spec</span><b>—</b></li>') + '</ul>' +
            '</div>' +
          '</div>'
        );
      });

      $('#gear-status').text(items.length + ' devices connected').addClass('is-live');
      // Also drop the raw information into the live feed area on the page
      $('#api-feed').text(JSON.stringify(items, null, 2));
    }).fail(function () {
      $('#gear-status').text('Live data unavailable').removeClass('is-live').addClass('is-error');
      $('#api-feed').text('Could not reach api.restful-api.dev right now. Please try again later.');
      $grid.html('<div class="col-12"><div class="gear-card"><h4>Feed offline</h4><ul><li><span>status</span><b>retry soon</b></li></ul></div></div>');
    });
  }

  // ---- Weekly schedule: build the day panels and switch between them ----
  function initSchedule() {
    var $panels = $('#day-panels');
    if (!$panels.length) return;

    var week = {
      mon: [['06:00', 'Iron Hour', 'DeShawn Ellis', 'Strength'], ['12:30', 'Redline HIIT', 'Nadia Rowe', 'Conditioning'], ['18:00', 'Reset Flow', 'Amara Bennett', 'Recovery']],
      tue: [['07:00', 'Olympic Lifting', 'Diego Santos', 'Power'], ['17:30', 'Redline HIIT', 'Nadia Rowe', 'Conditioning'], ['19:00', 'Open Gym', 'Coached floor', 'Open']],
      wed: [['06:00', 'Iron Hour', 'DeShawn Ellis', 'Strength'], ['12:30', 'Mobility 30', 'Amara Bennett', 'Recovery'], ['18:30', 'Redline HIIT', 'Nadia Rowe', 'Conditioning']],
      thu: [['07:00', 'Olympic Lifting', 'Diego Santos', 'Power'], ['18:00', 'Iron Hour', 'DeShawn Ellis', 'Strength']],
      fri: [['06:00', 'Redline HIIT', 'Nadia Rowe', 'Conditioning'], ['16:00', 'Reset Flow', 'Amara Bennett', 'Recovery'], ['18:00', 'Friday Throwdown', 'Whole team', 'Power']],
      sat: [['09:00', 'Iron Hour', 'DeShawn Ellis', 'Strength'], ['10:30', 'Community WOD', 'Whole team', 'Conditioning']],
      sun: [['10:00', 'Reset Flow', 'Amara Bennett', 'Recovery'], ['11:00', 'Open Gym', 'Coached floor', 'Open']]
    };

    Object.keys(week).forEach(function (day) {
      var rows = week[day].map(function (s) {
        return '<div class="slot">' +
                 '<span class="slot__time">' + s[0] + '</span>' +
                 '<span class="slot__name">' + s[1] + '</span>' +
                 '<span class="slot__coach">' + s[2] + '</span>' +
                 '<span class="slot__tag">' + s[3] + '</span>' +
               '</div>';
      }).join('');
      $panels.append('<div class="day-panel' + (day === 'mon' ? ' is-active' : '') + '" data-day="' + day + '">' + rows + '</div>');
    });

    $('#day-tabs').on('click', '.day-tab', function () {
      var day = $(this).data('day');
      $('.day-tab').removeClass('is-active');
      $(this).addClass('is-active');
      $('.day-panel').removeClass('is-active');
      $('.day-panel[data-day="' + day + '"]').addClass('is-active');
    });
  }

  // ---- Testimonials carousel ----
  function initReviews() {
    var $car = $('#reviews-carousel');
    if (!$car.length) return;

    var reviews = [
      { name: 'Priya K.', role: 'Member · 2 years', text: 'I walked in able to do zero pull-ups. Twelve now. The coaching here is the real thing.' },
      { name: 'Marcus T.', role: 'Member · 8 months', text: 'The 6am crew got me hooked. Iron Hour is the best hour of my day, no contest.' },
      { name: 'Sofia L.', role: 'Member · 1 year', text: 'Came for weight loss, stayed for the people. Down 14kg and stronger than ever.' },
      { name: 'Andre B.', role: 'Member · 3 years', text: 'Redline HIIT humbles me every single week and I keep coming back for more.' },
      { name: 'Hana W.', role: 'Member · 6 months', text: 'Amara fixed a shoulder issue two physios could not. Reset Flow is non-negotiable now.' }
    ];

    reviews.forEach(function (r) {
      $car.append(
        '<div class="review">' +
          '<div class="review__stars">★★★★★</div>' +
          '<p class="review__text">“' + r.text + '”</p>' +
          '<div class="review__by"><b>' + r.name + '</b><span>' + r.role + '</span></div>' +
        '</div>'
      );
    });

    $car.owlCarousel({
      loop: true, margin: 24, autoplay: true, autoplayTimeout: 5000, autoplayHoverPause: true,
      nav: true, navText: ['&#8592;', '&#8594;'], dots: true,
      responsive: { 0: { items: 1 }, 768: { items: 2 }, 1200: { items: 3 } }
    });
  }

  // ---- Signup form (free-pass CTA) ----
  function initSignup() {
    var $form = $('#join-form');
    if (!$form.length) return;

    $form.on('submit', function (e) {
      e.preventDefault();
      var email = $('#join-email').val().trim();
      var $msg = $('#join-msg');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        $msg.removeClass('ok').addClass('bad').text('That email doesn\'t look right — try again.');
        return;
      }
      $msg.removeClass('bad').addClass('ok').text('You\'re in. We\'ll email your free pass to ' + email + '.');
      $form[0].reset();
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
    var input = document.getElementById('file-input');
    if (!input) return;

    function openPicker() {
      // Native click is more reliable for opening the file dialog than jQuery-triggered clicks.
      input.click();
    }

    $dz.on('click', function () { openPicker(); });
    $dz.on('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPicker();
      }
    });

    $('#file-input').on('change', function () {
      if (this.files[0]) sendFile(this.files[0]);
      this.value = '';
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

  initTyped();
  initReveal();
  initCounters();
  initTilt();
  initParallax();
  initSmoothScroll();
  initScrollSpy();
  initSchedule();
  initReviews();
  initSignup();
  initUpload();
  loadObjects();
});
