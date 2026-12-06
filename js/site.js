document.documentElement.classList.add('js');

// The service constellation uses hover on desktop and tap-to-open on touch
// screens so the same discovery interaction works without a cursor.
(function () {
  document.querySelectorAll('[data-constellation]').forEach(function (map) {
    var core = map.querySelector('.constellation-core');
    if (!core) return;
    var glow = map.querySelector('.core-glow');
    var networkCanvas = map.querySelector('.core-network-canvas');
    var setGlow = function (open) {
      if (glow) glow.style.opacity = open ? '.82' : '.28';
    };
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (networkCanvas && networkCanvas.getContext) {
      var networkContext = networkCanvas.getContext('2d');
      var particles = [];
      var networkPointer = { x: 0.5, y: 0.5 };
      var resizeNetwork = function () {
        var bounds = networkCanvas.getBoundingClientRect();
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        networkCanvas.width = Math.max(1, Math.round(bounds.width * ratio));
        networkCanvas.height = Math.max(1, Math.round(bounds.height * ratio));
        networkContext.setTransform(ratio, 0, 0, ratio, 0, 0);
        if (!particles.length) {
          for (var i = 0; i < 118; i += 1) {
            var spread = Math.sin((i / 117) * Math.PI);
            particles.push({
              x: i / 117,
              y: 0.5 + (Math.random() - 0.5) * (0.2 + spread * 0.54),
              vx: (Math.random() - 0.5) * 0.00024,
              vy: (Math.random() - 0.5) * 0.00018,
              size: i % 13 === 0 ? 2.8 : (i % 4 === 0 ? 1.8 : 1.1),
              accent: i % 7 === 0
            });
          }
        }
      };
      var drawNetwork = function (time) {
        var bounds = networkCanvas.getBoundingClientRect();
        var width = bounds.width;
        var height = bounds.height;
        networkContext.clearRect(0, 0, width, height);
        particles.forEach(function (particle, index) {
          if (!reduced) {
            particle.x += particle.vx;
            particle.y += particle.vy + Math.sin(time * 0.0008 + index) * 0.00008;
            if (particle.x > 1.04) particle.x = -0.04;
            if (particle.x < -0.04) particle.x = 1.04;
            if (particle.y < 0.12 || particle.y > 0.88) particle.vy *= -1;
          }
          particle.drawX = particle.x * width + (networkPointer.x - 0.5) * 10;
          particle.drawY = particle.y * height + (networkPointer.y - 0.5) * 6;
        });
        particles.forEach(function (particle, index) {
          particles.slice(index + 1).forEach(function (other) {
            var dx = particle.drawX - other.drawX;
            var dy = particle.drawY - other.drawY;
            var distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < 68) {
              networkContext.strokeStyle = 'rgba(217, 54, 31, ' + ((1 - distance / 68) * 0.18).toFixed(3) + ')';
              networkContext.lineWidth = 0.7;
              networkContext.beginPath();
              networkContext.moveTo(particle.drawX, particle.drawY);
              networkContext.lineTo(other.drawX, other.drawY);
              networkContext.stroke();
            }
          });
        });
        particles.forEach(function (particle) {
          networkContext.fillStyle = particle.accent ? '#F26A52' : '#D9361F';
          networkContext.globalAlpha = particle.size > 2 ? 0.94 : 0.76;
          networkContext.beginPath();
          networkContext.arc(particle.drawX, particle.drawY, particle.size, 0, Math.PI * 2);
          networkContext.fill();
        });
        networkContext.globalAlpha = 1;
        if (!reduced) window.requestAnimationFrame(drawNetwork);
      };
      resizeNetwork();
      window.addEventListener('resize', resizeNetwork);
      map.addEventListener('pointermove', function (event) {
        var bounds = networkCanvas.getBoundingClientRect();
        networkPointer.x = (event.clientX - bounds.left) / bounds.width;
        networkPointer.y = (event.clientY - bounds.top) / bounds.height;
      });
      drawNetwork(0);
    }
    if (!reduced && window.matchMedia('(hover: hover)').matches) {
      core.addEventListener('mouseenter', function () {
        map.classList.add('is-open');
        core.setAttribute('aria-expanded', 'true');
        setGlow(true);
      });
      map.addEventListener('mouseleave', function () {
        map.classList.remove('is-open');
        core.setAttribute('aria-expanded', 'false');
        setGlow(false);
      });
      map.addEventListener('pointermove', function (e) {
        var rect = map.getBoundingClientRect();
        var x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        var y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        map.style.setProperty('--mx', (x * 4).toFixed(2) + 'deg');
        map.style.setProperty('--my', (y * -4).toFixed(2) + 'deg');
        core.style.setProperty('--core-rx', (y * -12).toFixed(2) + 'deg');
        core.style.setProperty('--core-ry', (x * 12).toFixed(2) + 'deg');
      });
      map.addEventListener('pointerleave', function () {
        map.style.setProperty('--mx', '0deg');
        map.style.setProperty('--my', '0deg');
        core.style.setProperty('--core-rx', '0deg');
        core.style.setProperty('--core-ry', '0deg');
      });
    }
    core.addEventListener('click', function () {
      var open = map.classList.toggle('is-open');
      core.setAttribute('aria-expanded', String(open));
      setGlow(open);
    });
    map.querySelectorAll('.service-node').forEach(function (node) {
      node.addEventListener('click', function () {
        map.classList.remove('is-open');
        core.setAttribute('aria-expanded', 'false');
        setGlow(false);
      });
    });
  });
})();

// One passive scroll loop powers the progress indicator and subtle depth motion.
// Keeping all scroll work in requestAnimationFrame avoids layout thrashing.
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);
  var ticking = false;

  function updateScrollEffects() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var amount = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
    progress.style.transform = 'scaleX(' + amount + ')';
    if (!reduced) {
      var heroVisual = document.querySelector('.hero-visual');
      if (heroVisual && window.scrollY < window.innerHeight * 1.15) {
        heroVisual.style.setProperty('--scroll-y', Math.min(window.scrollY * 0.08, 28).toFixed(2) + 'px');
      }
      document.body.classList.toggle('has-scrolled', window.scrollY > 24);
      document.querySelectorAll('.section').forEach(function (section) {
        var rect = section.getBoundingClientRect();
        section.style.setProperty('--section-drift', Math.max(-26, Math.min(26, (window.innerHeight * .5 - (rect.top + rect.height * .2)) * .035)).toFixed(2) + 'px');
      });
      document.querySelectorAll('[data-scroll-story]').forEach(function (story) {
        var rect = story.getBoundingClientRect();
        var travel = Math.max(rect.height - window.innerHeight, 1);
        var progressValue = Math.max(0, Math.min(1, -rect.top / travel));
        story.style.setProperty('--story-progress', progressValue.toFixed(3));
        var activeStep = Math.min(2, Math.floor(progressValue * 3));
        story.querySelectorAll('[data-story-step]').forEach(function (step) {
          step.classList.toggle('is-active', Number(step.dataset.storyStep) === activeStep);
        });
      });
    }
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollEffects);
      ticking = true;
    }
  }, { passive: true });
  updateScrollEffects();
})();

// Staggered, orchestrated scroll-reveal — one quiet pass, cascading within
// each group rather than popping in all at once.
(function () {
  document.querySelectorAll('.hero .container > *, .hero-grid > *, .section > .container > .folio, .section > .container > h2, .section > .container > .lede, .feature-grid > *, .path-grid > *, .vision-grid > *, .case-list > *, .case-row, .blog-grid > *, .post-header > *, .post-body > *, .post-cta, .ledger-cell, .marquee, .process-tab-list, .process-panels, .journey-grid > *, .cta-band').forEach(function (el) {
    if (!el.classList.contains('reveal')) el.classList.add('reveal');
  });
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
    return;
  }
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
    return;
  }
  var seen = new Map();
  document.querySelectorAll('.reveal').forEach(function (el) {
    var parent = el.parentElement;
    var idx = seen.has(parent) ? seen.get(parent) : 0;
    el.style.setProperty('--d', Math.min(idx * 0.08, 0.4) + 's');
    seen.set(parent, idx + 1);
  });
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(function (el) { obs.observe(el); });
})();

// Search and filter the insight library while keeping its featured guide visible.
(function () {
  var library = document.querySelector('.blog-library');
  if (!library) return;
  var entries = Array.prototype.slice.call(library.querySelectorAll('[data-blog-entry]'));
  var buttons = Array.prototype.slice.call(library.querySelectorAll('[data-blog-filter]'));
  var search = library.querySelector('[data-blog-search]');
  var results = library.querySelector('[data-blog-results]');
  var emptyMessage = library.querySelector('[data-blog-empty]');
  var activeFilter = 'all';

  function updateLibrary() {
    var query = search ? search.value.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
    var visibleCount = 0;
    entries.forEach(function (entry) {
      var category = entry.getAttribute('data-category');
      var text = (entry.getAttribute('data-search') || entry.textContent).toLowerCase();
      var matches = (activeFilter === 'all' || category === activeFilter) && query.every(function (term) { return text.indexOf(term) !== -1; });
      entry.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    if (results) {
      results.textContent = visibleCount === 1 ? 'Showing 1 guide' : 'Showing ' + visibleCount + ' guides';
    }
    if (emptyMessage) emptyMessage.hidden = visibleCount > 0;
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      activeFilter = button.getAttribute('data-blog-filter');
      buttons.forEach(function (item) {
        var active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      updateLibrary();
    });
  });
  if (search) search.addEventListener('input', updateLibrary);
  updateLibrary();
})();

// Keep the process narrative focused: one step and its explanation at a time.
(function () {
  var tabs = document.querySelector('[data-process-tabs]');
  if (!tabs) return;
  var buttons = tabs.querySelectorAll('[data-process-tab]');
  var panels = tabs.querySelectorAll('[data-process-panel]');
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var id = button.getAttribute('data-process-tab');
      buttons.forEach(function (item) {
        item.classList.toggle('is-active', item === button);
        item.setAttribute('aria-selected', item === button ? 'true' : 'false');
      });
      panels.forEach(function (panel) {
        var active = panel.getAttribute('data-process-panel') === id;
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
      });
    });
  });
})();

// Let visitors explore business problems and the package designed to address each one.
(function () {
  var selector = document.querySelector('.process-hero-visual');
  if (!selector) return;
  var buttons = selector.querySelectorAll('[data-growth-stage]');
  var title = selector.querySelector('[data-stage-title]');
  var problem = selector.querySelector('[data-stage-problem]');
  var dialog = document.getElementById('growth-solution-dialog');
  var dialogTitle = dialog && dialog.querySelector('#growth-dialog-title');
  var dialogProblem = dialog && dialog.querySelector('[data-dialog-problem]');
  var dialogSolution = dialog && dialog.querySelector('[data-dialog-solution]');
  var dialogLink = dialog && dialog.querySelector('.growth-dialog-cta');
  var dialogClose = dialog && dialog.querySelector('.growth-dialog-close');
  var dialogTrigger = selector.querySelector('.process-core-action');
  var navigatingToPackage = false;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var packageCard = document.getElementById(button.getAttribute('aria-controls'));
      if (!packageCard) {
        console.error('SaleStrat could not find the package for the selected growth stage.', button.getAttribute('data-growth-stage'));
        return;
      }

      buttons.forEach(function (item) {
        var active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });

      var previousPackage = selector.querySelector('.process-hero-core').getAttribute('data-active-package');
      if (previousPackage) {
        var previousCard = document.getElementById(previousPackage);
        if (previousCard) previousCard.classList.remove('is-selected');
      }

      packageCard.classList.add('is-selected');
      selector.querySelector('.process-hero-core').setAttribute('data-active-package', packageCard.id);
      title.textContent = button.getAttribute('data-stage-title');
      problem.textContent = button.getAttribute('data-stage-problem');
      if (dialogTitle && dialogProblem && dialogSolution && dialogLink) {
        dialogTitle.textContent = button.getAttribute('data-stage-title').replace(/\n/g, ' ');
        dialogProblem.textContent = button.getAttribute('data-stage-problem');
        dialogSolution.textContent = button.getAttribute('data-stage-solution');
        dialogLink.href = '#' + packageCard.id;
        dialogLink.setAttribute('aria-label', 'Explore the solution for ' + dialogTitle.textContent);
      }
    });
  });

  if (dialog && dialogTrigger && dialogClose) {
    dialogTrigger.addEventListener('click', function () {
      if (typeof dialog.showModal !== 'function') {
        console.error('SaleStrat could not open the growth solution dialog in this browser.');
        return;
      }
      dialog.showModal();
      dialogClose.focus();
    });
    dialogClose.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && dialog.open) {
        event.preventDefault();
        dialog.close();
      }
    });
    dialog.addEventListener('close', function () {
      if (!navigatingToPackage) dialogTrigger.focus();
    });
    if (dialogLink) {
      dialogLink.addEventListener('click', function () {
        var target = document.getElementById(dialogLink.getAttribute('href').slice(1));
        navigatingToPackage = Boolean(target);
        dialog.close();
        if (target) {
          window.requestAnimationFrame(function () {
            target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
            target.focus({ preventScroll: true });
            navigatingToPackage = false;
          });
        }
      });
    }
  }
})();

// Animate key business numbers once when they enter the viewport.
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var counters = document.querySelectorAll('.ledger-fig, .case-stat-fig, .cta-metric strong');
  if (!counters.length) return;
  counters.forEach(function (el) {
    var original = el.textContent.trim();
    var match = original.match(/^(.*?)(\d+(?:\.\d+)?)(.*)$/);
    if (!match || original.indexOf('–') !== -1) return;
    var prefix = match[1], target = Number(match[2]), suffix = match[3];
    function render(value) { el.textContent = prefix + (target % 1 ? value.toFixed(1) : Math.round(value)) + suffix; }
    if (reduced || !('IntersectionObserver' in window)) { render(target); return; }
    render(0);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var start = performance.now();
        function tick(now) {
          var progress = Math.min(1, (now - start) / 1100);
          render(target * (1 - Math.pow(1 - progress, 3)));
          if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        observer.unobserve(el);
      });
    }, { threshold: .55 });
    observer.observe(el);
  });
})();

// 3D pointer-tilt on cards marked [data-tilt] — desktop hover only, skipped
// on touch devices and when the user prefers reduced motion.
(function () {
  var supportsHover = window.matchMedia('(hover: hover)').matches;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!supportsHover || reduced) return;
  document.querySelectorAll('[data-tilt]').forEach(function (card) {
    var targetX = 0, targetY = 0, currentX = 0, currentY = 0, frame = 0;
    function animate() {
      currentX += (targetX - currentX) * .16;
      currentY += (targetY - currentY) * .16;
      card.style.setProperty('--ry', currentX.toFixed(2) + 'deg');
      card.style.setProperty('--rx', currentY.toFixed(2) + 'deg');
      if (Math.abs(targetX - currentX) > .02 || Math.abs(targetY - currentY) > .02) frame = requestAnimationFrame(animate);
      else frame = 0;
    }
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      targetX = px * 10;
      targetY = py * -10;
      if (!frame) frame = requestAnimationFrame(animate);
    });
    card.addEventListener('pointerleave', function () {
      targetX = 0;
      targetY = 0;
      if (!frame) frame = requestAnimationFrame(animate);
    });
  });
})();

// Interactive storefront preview: product selection and a gentle desktop tilt.
(function () {
  var demo = document.querySelector('[data-store-demo]');
  if (!demo) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var windowCard = demo.querySelector('[data-store-tilt]');
  var status = demo.querySelector('[data-store-status]');
  var count = demo.querySelector('[data-cart-count]');
  var products = demo.querySelectorAll('.store-product');

  products.forEach(function (product) {
    product.addEventListener('click', function () {
      products.forEach(function (item) { item.classList.remove('is-selected'); });
      product.classList.add('is-selected');
      if (status) status.textContent = product.getAttribute('data-product') + ' selected';
      if (count) count.textContent = '3';
    });
  });

  if (reduced || !window.matchMedia('(hover: hover)').matches || !windowCard) return;
  var targetX = 0, targetY = 0, currentX = -8, currentY = 5, frame = 0;
  function animateCard() {
    currentX += (targetX - currentX) * .14;
    currentY += (targetY - currentY) * .14;
    windowCard.style.transform = 'rotateX(' + currentY.toFixed(2) + 'deg) rotateY(' + currentX.toFixed(2) + 'deg) rotateZ(1deg)';
    if (Math.abs(targetX - currentX) > .02 || Math.abs(targetY - currentY) > .02) frame = requestAnimationFrame(animateCard);
    else frame = 0;
  }
  windowCard.addEventListener('pointermove', function (event) {
    var bounds = windowCard.getBoundingClientRect();
    var x = (event.clientX - bounds.left) / bounds.width - 0.5;
    var y = (event.clientY - bounds.top) / bounds.height - 0.5;
    targetX = -8 + x * 12;
    targetY = 5 - y * 8;
    if (!frame) frame = requestAnimationFrame(animateCard);
  });
  windowCard.addEventListener('pointerleave', function () {
    targetX = -8;
    targetY = 5;
    if (!frame) frame = requestAnimationFrame(animateCard);
  });
})();

// Interactive growth dashboard: switch channels and gently tilt on desktop.
(function () {
  var demo = document.querySelector('[data-growth-demo]');
  if (!demo) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dashboard = demo.querySelector('[data-growth-tilt]');
  var value = demo.querySelector('[data-growth-value]');
  var status = demo.querySelector('[data-growth-status]');
  var channels = demo.querySelectorAll('.growth-channel');
  var messages = { SEO: 'SEO is bringing qualified demand', 'Meta Ads': 'Meta Ads are scaling reach', Store: 'Your store is converting attention' };

  channels.forEach(function (channel) {
    channel.addEventListener('click', function () {
      channels.forEach(function (item) { item.classList.remove('is-selected'); });
      channel.classList.add('is-selected');
      if (value) value.textContent = channel.getAttribute('data-growth-value');
      if (status) status.textContent = messages[channel.getAttribute('data-growth-channel')];
    });
  });

  if (reduced || !window.matchMedia('(hover: hover)').matches || !dashboard) return;
  var targetX = 0, targetY = 0, currentX = -8, currentY = 5, frame = 0;
  function animateDashboard() {
    currentX += (targetX - currentX) * .14;
    currentY += (targetY - currentY) * .14;
    dashboard.style.transform = 'rotateX(' + currentY.toFixed(2) + 'deg) rotateY(' + currentX.toFixed(2) + 'deg) rotateZ(1deg)';
    if (Math.abs(targetX - currentX) > .02 || Math.abs(targetY - currentY) > .02) frame = requestAnimationFrame(animateDashboard);
    else frame = 0;
  }
  dashboard.addEventListener('pointermove', function (event) {
    var bounds = dashboard.getBoundingClientRect();
    var x = (event.clientX - bounds.left) / bounds.width - 0.5;
    var y = (event.clientY - bounds.top) / bounds.height - 0.5;
    targetX = -8 + x * 12;
    targetY = 5 - y * 8;
    if (!frame) frame = requestAnimationFrame(animateDashboard);
  });
  dashboard.addEventListener('pointerleave', function () {
    targetX = -8;
    targetY = 5;
    if (!frame) frame = requestAnimationFrame(animateDashboard);
  });
})();

// Duplicate marquee content so the CSS scroll loop is seamless.
(function () {
  document.querySelectorAll('.marquee-track').forEach(function (track) {
    track.innerHTML += track.innerHTML;
  });
})();

// Image fallback for local assets not present on disk (logo.png / self.jpg)
(function () {
  document.querySelectorAll('img[data-fallback]').forEach(function (img) {
    img.addEventListener('error', function () {
      var span = document.createElement('span');
      span.textContent = img.dataset.fallback;
      span.className = 'nav-brand-fallback';
      span.style.display = 'inline-flex';
      span.style.alignItems = 'center';
      span.style.justifyContent = 'center';
      span.style.width = '100%';
      span.style.height = '100%';
      img.replaceWith(span);
    });
  });
})();

// Keep one concise, interactive conversation panel at the end of each page.
(function () {
  var options = [
    { label: 'Build', message: 'Build or relaunch a website or online store.' },
    { label: 'Improve', message: 'Improve a website, store, or marketing.' },
    { label: 'Explore', message: 'Explore what could help the business next.' }
  ];
  var panels = document.querySelectorAll('.cta-band, .post-cta');
  var panel = panels[panels.length - 1];
  if (!panel) return;

  panel.classList.add('is-conversation-cta');
  var isHomeContact = Boolean(panel.closest('#contact') && document.querySelector('.home-hero'));
  var heading = panel.querySelector('.cta-copy h2, h2, h3');
  var description = panel.querySelector('.cta-copy .lede, .cta-copy p, p');
  var eyebrow = panel.querySelector('.cta-eyebrow, .ai-cta-kicker');
  if (!eyebrow) {
    eyebrow = document.createElement('span');
    eyebrow.className = 'cta-eyebrow';
    if (heading) heading.parentNode.insertBefore(eyebrow, heading);
  }
  if (eyebrow) eyebrow.textContent = 'Start with a conversation';
  if (heading) heading.textContent = isHomeContact ? 'Make your digital presence work harder.' : 'Find your next move.';
  if (description) {
    description.textContent = isHomeContact
      ? 'Have a website to build, a store to improve, or a growth challenge to solve? Share what you need.'
      : 'Share the challenge. SaleStrat can outline a practical next step.';
    description.classList.add('lede');
  }

  var actions = panel.querySelector('.cta-actions, .ai-cta-actions');
  if (!actions) {
    actions = document.createElement('div');
    (panel.querySelector('.cta-copy') || panel).appendChild(actions);
  }
  actions.classList.add('cta-actions');
  actions.setAttribute('role', 'group');
  actions.setAttribute('aria-label', 'Contact SaleStrat');
  actions.replaceChildren();
  Array.prototype.slice.call(panel.querySelectorAll('a.btn')).forEach(function (link) {
    if (!actions.contains(link)) link.remove();
  });

  var actionsHeading = document.createElement('div');
  actionsHeading.className = 'cta-contact-heading';
  actionsHeading.innerHTML = '<strong>Choose how to connect</strong><span>Pick the way that feels easiest.</span>';
  actions.appendChild(actionsHeading);

  function makeAction(label, detail, href, style, external, icon) {
    var link = document.createElement('a');
    link.className = 'btn cta-contact-link cta-contact-' + style;
    link.href = href;
    link.setAttribute('aria-label', label + '. ' + detail);
    var symbol = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    symbol.classList.add('cta-button-icon');
    symbol.setAttribute('viewBox', '0 0 24 24');
    symbol.setAttribute('fill', 'none');
    symbol.setAttribute('stroke', 'currentColor');
    symbol.setAttribute('stroke-width', '1.8');
    symbol.setAttribute('stroke-linecap', 'round');
    symbol.setAttribute('stroke-linejoin', 'round');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.innerHTML = icon;
    link.appendChild(symbol);
    var copy = document.createElement('span');
    copy.className = 'cta-button-copy';
    var text = document.createElement('span');
    text.className = 'cta-button-label';
    text.textContent = label;
    copy.appendChild(text);
    var supportingText = document.createElement('span');
    supportingText.className = 'cta-button-detail';
    supportingText.textContent = detail;
    copy.appendChild(supportingText);
    link.appendChild(copy);
    var arrow = document.createElement('span');
    arrow.className = 'cta-button-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    link.appendChild(arrow);
    if (external) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
    actions.appendChild(link);
    return link;
  }

  makeAction('Book your Growth Check-up', 'Pick a time to talk.', 'https://calendly.com/info-salestrat/30min', 'booking', true,
    '<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17M8 13h3M8 16h6"/>');
  var email = makeAction('Email SaleStrat', 'Send a quick note.', 'mailto:info.salestrat@gmail.com', 'email', false,
    '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>');
  var whatsapp = makeAction('WhatsApp', 'A quick chat.', 'https://wa.me/917757075336', 'whatsapp', true,
    '<path d="M20.2 11.6a8.2 8.2 0 0 1-12.1 7.1L4 20l1.4-4.1a8.2 8.2 0 1 1 14.8-4.3Z"/><path d="M9 9.1c.4 1.6 1.8 3.1 3.6 3.9l1.4-1 2.2 1.1-.3 1.8c-.1.6-.7 1-1.3.9-3.3-.5-6.7-3.8-7.2-7.1-.1-.6.3-1.2.9-1.3l1.8-.3 1.1 2.2-1 1.4"/>');
  var prompt = document.createElement('div');
  prompt.className = 'cta-intents';
  prompt.innerHTML = '<span class="cta-intents-label">What are you working on?</span>' +
    '<div class="cta-intent-options" role="group" aria-label="Choose a conversation topic"></div>' +
    '<p class="cta-intent-status" role="status" aria-live="polite">Choose one—or just say hello.</p>';
  var optionsContainer = prompt.querySelector('.cta-intent-options');
  options.forEach(function (option) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'cta-intent';
    button.textContent = option.label;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', function () {
      optionsContainer.querySelectorAll('.cta-intent').forEach(function (item) {
        item.setAttribute('aria-pressed', String(item === button));
      });
      prompt.querySelector('.cta-intent-status').textContent = 'Ready to discuss: ' + option.label + '.';
      var subject = 'A conversation with SaleStrat';
      var body = 'Hello SaleStrat,\n\nBuilt to be found. Made to be bought.\n\n' + option.message + '\n\n';
      email.href = 'mailto:info.salestrat@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      whatsapp.href = 'https://wa.me/917757075336?text=' + encodeURIComponent('Hello SaleStrat. Built to be found. Made to be bought. ' + option.message);
    });
    optionsContainer.appendChild(button);
  });

  var copy = panel.querySelector('.cta-copy');
  if (!copy) {
    copy = document.createElement('div');
    copy.className = 'cta-copy';
    Array.prototype.slice.call(panel.childNodes).forEach(function (node) {
      if (node !== actions) copy.appendChild(node);
    });
    panel.insertBefore(copy, actions);
  }
  if (copy && description) description.insertAdjacentElement('afterend', prompt);
  else (copy || panel).insertBefore(prompt, actions);

})();

// Keep the four-stage growth framework in sync with the stage in view.
(function () {
  var section = document.querySelector('.growth-story-section');
  if (!section) return;
  var links = Array.prototype.slice.call(section.querySelectorAll('.growth-story-link'));
  var stages = Array.prototype.slice.call(section.querySelectorAll('[data-growth-stage]'));
  if (!links.length || !stages.length) return;

  function activate(index, hideInactive) {
    if (index < 0 || index >= stages.length) return;
    links.forEach(function (link, linkIndex) {
      var active = linkIndex === index;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    stages.forEach(function (stage, stageIndex) {
      stage.classList.toggle('is-active', stageIndex === index);
      if (hideInactive) stage.setAttribute('aria-hidden', String(stageIndex !== index));
      else stage.removeAttribute('aria-hidden');
    });
    section.style.setProperty('--growth-progress', (stages.length > 1 ? index / (stages.length - 1) : 1).toFixed(2));
  }

  function installFallback() {
    stages.forEach(function (stage) { stage.removeAttribute('aria-hidden'); });
    var observer = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(function (entries) {
        var visible = entries.filter(function (entry) { return entry.isIntersecting; });
        if (!visible.length) return;
        visible.sort(function (a, b) {
          return Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top);
        });
        activate(stages.indexOf(visible[0].target), false);
      }, { rootMargin: '-20% 0px -55% 0px', threshold: 0 });
      stages.forEach(function (stage) { observer.observe(stage); });
    }
    var handlers = links.map(function (link, index) {
      var handler = function () {
        activate(index, false);
        stages[index].scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          block: 'center'
        });
      };
      link.addEventListener('click', handler);
      return handler;
    });
    return function () {
      if (observer) observer.disconnect();
      links.forEach(function (link, index) { link.removeEventListener('click', handlers[index]); });
      stages.forEach(function (stage) { stage.removeAttribute('aria-hidden'); });
      activate(0, false);
    };
  }

  if (!window.gsap || !window.ScrollTrigger || !window.gsap.matchMedia) {
    installFallback();
    return;
  }

  window.gsap.registerPlugin(window.ScrollTrigger);
  var media = window.gsap.matchMedia();
  media.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', function () {
    section.classList.add('is-scroll-enhanced');
    activate(0, true);
    window.gsap.set(stages, { autoAlpha: 0, y: 18 });
    window.gsap.set(stages[0], { autoAlpha: 1, y: 0 });

    var timeline = window.gsap.timeline({
      scrollTrigger: {
        id: 'salestrat-growth-story',
        trigger: section,
        start: 'top top+=76',
        end: function () { return '+=' + Math.max(window.innerHeight * (stages.length - 1), 1800); },
        pin: true,
        scrub: 0.65,
        anticipatePin: 1,
        invalidateOnRefresh: true
      }
    });

    stages.forEach(function (stage, index) {
      if (!index) return;
      timeline.to(stages[index - 1], { autoAlpha: 0, y: -16, duration: 0.32 }, index - 0.2)
        .to(stage, { autoAlpha: 1, y: 0, duration: 0.38 }, index);
    });
    timeline.eventCallback('onUpdate', function () {
      var trigger = timeline.scrollTrigger;
      if (!trigger) return;
      activate(Math.min(stages.length - 1, Math.floor(trigger.progress * stages.length)), true);
    });

    var clickHandlers = links.map(function (link, index) {
      var handler = function () {
        var trigger = timeline.scrollTrigger;
        if (!trigger) return;
        var progress = index / (stages.length - 1);
        window.scrollTo({
          top: trigger.start + (trigger.end - trigger.start) * progress,
          behavior: 'smooth'
        });
      };
      link.addEventListener('click', handler);
      return handler;
    });

    return function () {
      links.forEach(function (link, index) { link.removeEventListener('click', clickHandlers[index]); });
      section.classList.remove('is-scroll-enhanced');
      stages.forEach(function (stage) { stage.removeAttribute('aria-hidden'); });
      activate(0, false);
    };
  });
  media.add('(max-width: 900px) or (prefers-reduced-motion: reduce)', installFallback);
  window.addEventListener('resize', function () {
    if (window.innerWidth > 900 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    section.classList.remove('is-scroll-enhanced');
    stages.forEach(function (stage) { stage.removeAttribute('aria-hidden'); });
  }, { passive: true });
})();

// Shared accessibility, theme, scroll-spy, and page-navigation controls.
(function () {
  var root = document.documentElement;
  var nav = document.querySelector('.site-nav');
  var navRow = nav && nav.querySelector('.nav-row');
  var menuButton = nav && nav.querySelector('.nav-toggle');
  var menu = nav && nav.querySelector('.nav-links');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
  if (menu) {
    var navIcons = {
      services: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h3m-3 3h7"/>',
      work: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/>',
      ecomnomics: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/>',
      insights: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8m-8 4h8"/>',
      about: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
      contact: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>'
    };
    menu.querySelectorAll(':scope > a:not(.nav-cta), .nav-service-menu > a').forEach(function (link) {
      var label = link.textContent.trim().toLowerCase();
      var key = label.indexOf('service') !== -1 ? 'services'
        : label.indexOf('work') !== -1 ? 'work'
        : label.indexOf('ecomnomics') !== -1 ? 'ecomnomics'
        : label.indexOf('insight') !== -1 ? 'insights'
        : label.indexOf('about') !== -1 ? 'about'
        : label.indexOf('contact') !== -1 ? 'contact'
        : '';
      if (!key || !navIcons[key]) return;
      var icon = document.createElement('span');
      icon.className = 'nav-link-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' + navIcons[key] + '</svg>';
      link.insertBefore(icon, link.firstChild);
    });
  }
  var themePreference = root.getAttribute('data-theme-source') === 'system'
    ? null
    : root.getAttribute('data-theme');

  function readThemePreference() {
    try {
      return window.localStorage.getItem('salestrat-theme');
    } catch (error) {
      console.warn('SaleStrat could not read the saved theme preference.', error);
      return null;
    }
  }

  function saveThemePreference(value) {
    try {
      window.localStorage.setItem('salestrat-theme', value);
    } catch (error) {
      console.warn('SaleStrat could not save the theme preference.', error);
    }
  }

  if (!themePreference) themePreference = readThemePreference();
  if (themePreference !== 'light' && themePreference !== 'dark') {
    themePreference = null;
    root.setAttribute('data-theme-source', 'system');
    root.setAttribute('data-theme', themeMedia.matches ? 'dark' : 'light');
  }
  function resolvedTheme() {
    return themePreference === 'light' || themePreference === 'dark'
      ? themePreference
      : (themeMedia.matches ? 'dark' : 'light');
  }

  var themeButton;
  function updateThemeButton() {
    if (!themeButton) return;
    var activeTheme = resolvedTheme();
    var nextTheme = activeTheme === 'dark' ? 'light' : 'dark';
    themeButton.setAttribute('aria-label', 'Switch to ' + nextTheme + ' mode');
    themeButton.setAttribute('title', 'Switch to ' + nextTheme + ' mode');
    themeButton.innerHTML = activeTheme === 'dark'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/></svg>';
  }

  function setTheme(theme, persist) {
    themePreference = theme;
    root.setAttribute('data-theme', theme);
    if (persist) {
      root.removeAttribute('data-theme-source');
      saveThemePreference(theme);
    }
    updateThemeButton();
  }

  if (navRow) {
    themeButton = document.createElement('button');
    themeButton.type = 'button';
    themeButton.className = 'theme-toggle';
    themeButton.setAttribute('aria-label', 'Change color theme');
    themeButton.innerHTML = '';
    if (menuButton) navRow.insertBefore(themeButton, menuButton);
    else navRow.appendChild(themeButton);
    updateThemeButton();
    themeButton.addEventListener('click', function () {
      document.body.classList.add('theme-switching');
      setTheme(resolvedTheme() === 'dark' ? 'light' : 'dark', true);
      window.setTimeout(function () { document.body.classList.remove('theme-switching'); }, 220);
    });
  }

  themeMedia.addEventListener('change', function () {
    if (themePreference !== 'light' && themePreference !== 'dark') {
      if (root.getAttribute('data-theme-source') === 'system') {
        root.setAttribute('data-theme', themeMedia.matches ? 'dark' : 'light');
      }
      updateThemeButton();
    }
  });

  var main = document.querySelector('main');
  if (main) {
    if (!main.id) main.id = 'main-content';
    main.tabIndex = -1;
    var skipLink = document.createElement('a');
    skipLink.className = 'skip-link';
    skipLink.href = '#' + main.id;
    skipLink.textContent = 'Skip to main content';
    document.body.insertBefore(skipLink, document.body.firstChild);
  }

  if (menuButton && menu) {
    var submenuButton = menu.querySelector('.nav-submenu-toggle');
    var serviceMenu = menu.querySelector('.nav-service-menu');

    function updateMenuButton(open) {
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      menuButton.innerHTML = open
        ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'
        : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
    }

    function setMenuOpen(open, restoreFocus, focusFirst) {
      menu.classList.toggle('open', open);
      updateMenuButton(open);
      menu.inert = !open && window.matchMedia('(max-width: 980px)').matches;
      menu.setAttribute('aria-hidden', String(menu.inert));
      document.body.classList.toggle('mobile-menu-open', open && window.matchMedia('(max-width: 980px)').matches);
      root.classList.toggle('mobile-menu-open', open && window.matchMedia('(max-width: 980px)').matches);
      if (open && focusFirst) {
        var firstLink = menu.querySelector('a');
        if (firstLink) firstLink.focus();
      } else if (restoreFocus) {
        menuButton.focus();
      }
    }

    function syncMenuState() {
      var isMobile = window.matchMedia('(max-width: 980px)').matches;
      if (!isMobile) {
        menu.classList.remove('open');
        menu.inert = false;
        menu.removeAttribute('aria-hidden');
        updateMenuButton(false);
        document.body.classList.remove('mobile-menu-open');
        root.classList.remove('mobile-menu-open');
      } else {
        var isOpen = menu.classList.contains('open');
        menu.inert = !isOpen;
        menu.setAttribute('aria-hidden', String(!isOpen));
        updateMenuButton(isOpen);
        document.body.classList.toggle('mobile-menu-open', isOpen);
        root.classList.toggle('mobile-menu-open', isOpen);
      }
    }
    syncMenuState();
    menuButton.addEventListener('click', function (event) {
      setMenuOpen(!menu.classList.contains('open'), false, event.detail === 0);
    });
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false, false);
      });
    });
    if (submenuButton && serviceMenu) {
      submenuButton.addEventListener('click', function () {
        var isOpen = serviceMenu.classList.toggle('is-open');
        submenuButton.setAttribute('aria-expanded', String(isOpen));
        submenuButton.setAttribute('aria-label', isOpen ? 'Hide service links' : 'Show service links');
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && serviceMenu.classList.contains('is-open')) {
          serviceMenu.classList.remove('is-open');
          submenuButton.setAttribute('aria-expanded', 'false');
          submenuButton.setAttribute('aria-label', 'Show service links');
          submenuButton.focus();
        }
      });
    }

    var currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    menu.querySelectorAll('a[href]').forEach(function (link) {
      var linkUrl = new URL(link.href, window.location.href);
      var sectionId = linkUrl.hash.slice(1);
      if (linkUrl.pathname.replace(/\/+$/, '') === currentPath && !sectionId) {
        link.setAttribute('aria-current', 'page');
      }
      if (sectionId && linkUrl.pathname.replace(/\/+$/, '') === currentPath) {
        var section = document.getElementById(sectionId);
        if (section) {
          if ('IntersectionObserver' in window) {
            var navSectionObserver = new IntersectionObserver(function (entries) {
              entries.forEach(function (entry) {
                if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
                else if (link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
              });
            }, { rootMargin: '-24% 0px -64% 0px' });
            navSectionObserver.observe(section);
          }
        }
      }
    });

    function updateNavDensity() {
      nav.classList.toggle('nav-compact', window.scrollY > 40);
    }
    window.addEventListener('scroll', updateNavDensity, { passive: true });
    updateNavDensity();
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.classList.contains('open')) {
        setMenuOpen(false, true);
      }
    });
    document.addEventListener('pointerdown', function (event) {
      if (menu.classList.contains('open') && !nav.contains(event.target)) setMenuOpen(false, false);
    });
    window.addEventListener('resize', syncMenuState);
  }

  function ensureMobileContactBar() {
    if (document.querySelector('.mobile-contact-bar')) return;
    var mobileContactBar = document.createElement('div');
    mobileContactBar.className = 'mobile-contact-bar';
    mobileContactBar.setAttribute('aria-label', 'Quick contact');
    mobileContactBar.innerHTML = '<a href="https://calendly.com/info-salestrat/30min" target="_blank" rel="noopener">Book a call</a><a href="https://wa.me/917757075336" target="_blank" rel="noopener">WhatsApp</a>';
    document.body.appendChild(mobileContactBar);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureMobileContactBar, { once: true });
  } else {
    ensureMobileContactBar();
  }

  var mobileCarouselQueries = [
    { selector: '.journey-grid', label: 'Growth journey' },
    { selector: '.home-platform-grid', label: 'Supported platforms' },
    { selector: '.path-grid', label: 'Ways SaleStrat can help' },
    { selector: '.client-work-grid', label: 'Client work examples' },
    { selector: '.package-grid', label: 'Growth packages' },
    { selector: '.approach-grid', label: 'Working approach' }
  ];
  var carouselMedia = window.matchMedia('(max-width: 760px)');
  var mobileCarousels = [];

  function updateCarouselStatus(track, progress, count) {
    var firstCard = track.firstElementChild;
    if (!firstCard) return;
    var styles = window.getComputedStyle(track);
    var gap = parseFloat(styles.columnGap) || parseFloat(styles.gap) || 0;
    var step = firstCard.getBoundingClientRect().width + gap;
    var total = track.children.length;
    var current = Math.min(total, Math.max(1, Math.round(track.scrollLeft / step) + 1));
    var label = progress.querySelector('.mobile-carousel-count');
    var bar = progress.querySelector('.mobile-carousel-progress i');
    var meter = progress.querySelector('.mobile-carousel-progress');
    label.textContent = String(current).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
    meter.setAttribute('aria-valuenow', String(current));
    meter.setAttribute('aria-valuemax', String(total));
    bar.style.transform = 'scaleX(' + (current / total) + ')';
  }

  mobileCarouselQueries.forEach(function (config) {
    document.querySelectorAll(config.selector).forEach(function (track) {
      if (track.children.length < 2) return;
      var progress = document.createElement('div');
      progress.className = 'mobile-carousel-status';
      progress.innerHTML = '<span class="mobile-carousel-hint">Swipe to explore <span aria-hidden="true">→</span></span>' +
        '<span class="mobile-carousel-count"></span>' +
        '<span class="mobile-carousel-progress" role="progressbar" aria-label="' + config.label + '" aria-valuemin="1" aria-valuenow="1" aria-valuemax="' + track.children.length + '"><i></i></span>';
      track.insertAdjacentElement('afterend', progress);
      var carousel = { track: track, progress: progress, label: config.label };
      mobileCarousels.push(carousel);
      var frame = 0;
      track.addEventListener('scroll', function () {
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          updateCarouselStatus(track, progress);
          frame = 0;
        });
      }, { passive: true });
    });
  });

  function syncMobileCarousels() {
    mobileCarousels.forEach(function (carousel) {
      var track = carousel.track;
      var enabled = carouselMedia.matches;
      track.classList.toggle('mobile-swipe-track', enabled);
      if (enabled) {
        if (!track.hasAttribute('tabindex')) {
          track.setAttribute('tabindex', '0');
          track.setAttribute('data-mobile-tabindex', 'true');
        }
        if (!track.hasAttribute('role')) {
          track.setAttribute('role', 'group');
          track.setAttribute('data-mobile-role', 'true');
        }
        if (!track.hasAttribute('aria-label')) {
          track.setAttribute('aria-label', carousel.label + ', swipe horizontally to explore');
          track.setAttribute('data-mobile-label', 'true');
        }
      } else {
        if (track.getAttribute('data-mobile-tabindex') === 'true') {
          track.removeAttribute('tabindex');
          track.removeAttribute('data-mobile-tabindex');
        }
        if (track.getAttribute('data-mobile-role') === 'true') {
          track.removeAttribute('role');
          track.removeAttribute('data-mobile-role');
        }
        if (track.getAttribute('data-mobile-label') === 'true') {
          track.removeAttribute('aria-label');
          track.removeAttribute('data-mobile-label');
        }
      }
      updateCarouselStatus(track, carousel.progress);
    });
  }
  syncMobileCarousels();
  window.addEventListener('resize', syncMobileCarousels);

  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-spy]'));
  var spySections = spyLinks.map(function (link) {
    return document.getElementById(link.getAttribute('data-scroll-spy'));
  }).filter(Boolean);

  if (spyLinks.length && spySections.length) {
    function updateScrollSpy() {
      var marker = 120;
      var activeSection = null;
      spySections.forEach(function (section) {
        var rect = section.getBoundingClientRect();
        if (rect.top <= marker && rect.bottom > marker) activeSection = section;
      });
      spyLinks.forEach(function (link) {
        var active = activeSection && link.getAttribute('data-scroll-spy') === activeSection.id;
        if (active) link.setAttribute('aria-current', 'location');
        else if (link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
      });
    }
    var spyFrame = 0;
    window.addEventListener('scroll', function () {
      if (spyFrame) return;
      spyFrame = window.requestAnimationFrame(function () {
        updateScrollSpy();
        spyFrame = 0;
      });
    }, { passive: true });
    window.addEventListener('resize', updateScrollSpy);
    updateScrollSpy();
  }

  var sections = document.querySelectorAll('main > .section');
  if (sections.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      sections.forEach(function (section) { section.classList.add('visible'); });
    } else {
      var sectionObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('visible');
          sectionObserver.unobserve(entry.target);
        });
      }, { threshold: 0.08 });
      sections.forEach(function (section) {
        section.classList.add('shutter-reveal');
        sectionObserver.observe(section);
      });
    }
  }

  var backToTop = document.createElement('button');
  backToTop.type = 'button';
  backToTop.className = 'back-to-top';
  backToTop.setAttribute('aria-label', 'Back to top');
  backToTop.textContent = '↑';
  backToTop.inert = true;
  backToTop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(backToTop);
  function updateBackToTop() {
    var visible = window.scrollY > 420;
    backToTop.classList.toggle('is-visible', visible);
    backToTop.inert = !visible;
    backToTop.setAttribute('aria-hidden', String(!visible));
  }
  window.addEventListener('scroll', updateBackToTop, { passive: true });
  backToTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });
  updateBackToTop();

  document.querySelectorAll('[data-count]').forEach(function (counter) {
    var target = Number(counter.getAttribute('data-count'));
    if (!Number.isFinite(target)) return;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      counter.textContent = String(target);
      return;
    }
    counter.textContent = '0';
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var start = performance.now();
        function tick(now) {
          var progress = Math.min(1, (now - start) / 800);
          counter.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
          if (progress < 1) window.requestAnimationFrame(tick);
        }
        window.requestAnimationFrame(tick);
        countObserver.unobserve(counter);
      });
    }, { threshold: 0.65 });
    countObserver.observe(counter);
  });
})();

(function () {
  var body = document.body;
  var route = window.location.pathname.toLowerCase();
  var serviceLine = '';

  if (route.indexOf('/services/design-build.html') !== -1 || /shopify-(vs-woocommerce|store-setup)/.test(route)) {
    serviceLine = 'design-build';
  } else if (route.indexOf('/services/manage-grow.html') !== -1 || /amazon-listing|meta-ads|abandoned-cart/.test(route)) {
    serviceLine = 'manage-grow';
  } else if (route.indexOf('salestratxai') !== -1 || route.indexOf('ai-sales-') !== -1) {
    serviceLine = 'xai';
  } else if (route.indexOf('ecomnomics') !== -1) {
    serviceLine = 'ecomnomics';
  }

  if (serviceLine) body.setAttribute('data-service-line', serviceLine);
  document.querySelectorAll('.service-build-section').forEach(function (section) {
    section.setAttribute('data-service-line', 'design-build');
  });
  document.querySelectorAll('.service-grow-section').forEach(function (section) {
    section.setAttribute('data-service-line', 'manage-grow');
  });

  var serviceIcons = {
    'design-build': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h3m-3 3h7"/></svg>',
    'manage-grow': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/><path d="M16 6h5v5"/></svg>',
    xai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>',
    ecomnomics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20V10m8 10V4m8 16v-7"/><path d="M2 20h20"/></svg>',
    general: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.64 5.64l2.12 2.12m8.48 8.48 2.12 2.12m0-12.72-2.12 2.12m-8.48 8.48-2.12 2.12"/><circle cx="12" cy="12" r="4"/></svg>'
  };
  var featureIcons = [
    { pattern: /seo|search|google business/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5M8 11h5m-2.5-2.5v5"/></svg>' },
    { pattern: /report|measure|performance|analytics/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20V10m8 10V4m8 16v-7"/><path d="M2 20h20"/></svg>' },
    { pattern: /mobile|speed|phone/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M10 18.5h4"/></svg>' },
    { pattern: /meta ads|campaign|advertis/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m3 11 18-5-5 16-4-7-9-4Z"/><path d="m12 15 5-6"/></svg>' },
    { pattern: /automation|follow-up|whatsapp/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5Z"/><path d="M9 9.5c.4 1.4 1.3 2.5 2.7 3.3l1.2-.9 1.4.7"/></svg>' },
    { pattern: /marketplace|amazon|flipkart|inventory|order flow/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8h16l-1 13H5L4 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>' },
    { pattern: /product|catalog|store setup/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5m-18 5 9 5 9-5"/></svg>' },
    { pattern: /content|copy|messaging/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 4h14v16H5z"/><path d="M8 8h8m-8 4h8m-8 4h5"/></svg>' },
    { pattern: /website|design|shopify|woocommerce|ui\/ux/i, svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h3m-3 3h7"/></svg>' }
  ];

  document.querySelectorAll('.feature-card').forEach(function (card) {
    var heading = card.querySelector('h2, h3, h4');
    if (!heading || card.querySelector('.feature-icon-badge')) return;
    var title = heading.textContent || '';
    var match = featureIcons.find(function (entry) { return entry.pattern.test(title); });
    var badge = document.createElement('span');
    badge.className = 'feature-icon-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = match ? match.svg : serviceIcons.general;
    heading.parentNode.insertBefore(badge, heading);
  });

  document.querySelectorAll('.service-offer-card, .service-path-card, .home-service-grid > *').forEach(function (card) {
    var link = card.matches('a') ? card : card.querySelector('a[href]');
    var text = ((link && link.getAttribute('href')) || '') + ' ' + (card.textContent || '');
    if (/design-build|build & grow|website|shopify|woocommerce/i.test(text)) {
      card.setAttribute('data-service-line', 'design-build');
    } else if (/manage-grow|manage & grow|marketplace|meta ads|amazon|flipkart/i.test(text)) {
      card.setAttribute('data-service-line', 'manage-grow');
    } else if (/salestratxai|ai-assisted/i.test(text)) {
      card.setAttribute('data-service-line', 'xai');
    } else if (/ecomnomics/i.test(text)) {
      card.setAttribute('data-service-line', 'ecomnomics');
    }
  });

  var navLogo = document.querySelector('.site-nav .nav-brand img');
  var logoSource = navLogo ? navLogo.getAttribute('src') || '' : '';
  var slash = logoSource.lastIndexOf('/');
  var mediaPrefix = (slash === -1 ? '' : logoSource.slice(0, slash + 1)) + 'media/';
  var platformLogos = [
    { file: 'platform-shopify.svg', name: 'Shopify', className: 'logo-shopify' },
    { file: 'platform-woocommerce.svg', name: 'WooCommerce', className: 'logo-woocommerce' },
    { file: 'brand-wordpress.svg', name: 'WordPress', className: 'logo-wordpress' },
    { file: 'platform-amazon.svg', name: 'Amazon', className: 'logo-amazon' },
    { file: 'platform-flipkart.png', name: 'Flipkart', className: 'logo-flipkart' },
    { file: 'brand-meta.svg', name: 'Meta', className: 'logo-meta' },
    { file: 'brand-google.svg', name: 'Google', className: 'logo-google' },
    { file: 'brand-whatsapp.svg', name: 'WhatsApp', className: 'logo-whatsapp' }
  ];

  var homeLogoRow = document.querySelector('.home-platform-row');
  if (homeLogoRow && !homeLogoRow.querySelector('img[src*="brand-whatsapp"]')) {
    var whatsappLogo = document.createElement('img');
    whatsappLogo.src = mediaPrefix + 'brand-whatsapp.svg';
    whatsappLogo.alt = 'WhatsApp';
    whatsappLogo.loading = 'lazy';
    whatsappLogo.decoding = 'async';
    homeLogoRow.appendChild(whatsappLogo);
  }

  var platformSection = Array.prototype.slice.call(document.querySelectorAll('section')).find(function (section) {
    var label = section.querySelector('.folio');
    return label && /platforms and channels/i.test(label.textContent || '');
  });
  if (platformSection && !platformSection.querySelector('.platform-logo-strip')) {
    var logoStrip = document.createElement('div');
    logoStrip.className = 'platform-logo-strip';
    logoStrip.setAttribute('role', 'group');
    logoStrip.setAttribute('aria-label', 'Platforms and channels');
    platformLogos.forEach(function (entry) {
      var item = document.createElement('span');
      item.className = 'platform-logo-tile ' + entry.className;
      var image = document.createElement('img');
      image.src = mediaPrefix + entry.file;
      image.alt = entry.name;
      image.loading = 'lazy';
      image.decoding = 'async';
      item.appendChild(image);
      logoStrip.appendChild(item);
    });
    var lede = platformSection.querySelector('.lede');
    if (lede) lede.insertAdjacentElement('afterend', logoStrip);
    else platformSection.querySelector('.container').appendChild(logoStrip);
  }

  if (!body.classList.contains('home-page')) {
    var pageHeading = document.querySelector('.hero:not(.home-hero) h1, .post-header h1, main h1');
    if (pageHeading) {
      var headingParent = pageHeading.parentElement;
      var kicker = headingParent.querySelector('.kicker, .folio, .post-category, .article-category');
      var insertionPoint = kicker || pageHeading;
      if (!headingParent.querySelector('.page-breadcrumb')) {
        var breadcrumb = document.createElement('nav');
        breadcrumb.className = 'page-breadcrumb';
        breadcrumb.setAttribute('aria-label', 'Breadcrumb');
        var homeLink = document.createElement('a');
        homeLink.href = /\/(?:blog|services)\//.test(route) ? '../index.html' : 'index.html';
        homeLink.textContent = 'Home';
        var separator = document.createElement('span');
        separator.setAttribute('aria-hidden', 'true');
        separator.textContent = '/';
        var current = document.createElement('span');
        current.setAttribute('aria-current', 'page');
        current.textContent = (pageHeading.innerText || pageHeading.textContent).replace(/\s+/g, ' ').trim();
        breadcrumb.appendChild(homeLink);
        breadcrumb.appendChild(separator);
        breadcrumb.appendChild(current);
        headingParent.insertBefore(breadcrumb, insertionPoint);
      }
      if (!headingParent.querySelector('.page-hero-mark')) {
        var mark = document.createElement('span');
        mark.className = 'page-hero-mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.innerHTML = serviceIcons[serviceLine] || serviceIcons.general;
        headingParent.insertBefore(mark, insertionPoint);
      }
    }
  }

  var footer = document.querySelector('.site-footer, footer');
  if (footer && !document.querySelector('.site-cta-band')) {
    var cta = document.createElement('section');
    cta.className = 'site-cta-band reveal';
    cta.setAttribute('aria-labelledby', 'site-cta-title');
    cta.innerHTML = '<div class="container"><div class="site-cta-panel"><div class="site-cta-copy"><span class="cta-eyebrow">The next step</span><h2 id="site-cta-title">Ready to improve your store?</h2><p>Share what you sell and where customers get stuck. SaleStrat can review the key store journey and suggest practical next steps for the Growth Blueprint.</p></div><a class="btn btn-primary" href="mailto:info.salestrat@gmail.com?subject=Growth%20Check-up">Book your Growth Check-up <span aria-hidden="true">→</span></a></div></div>';
    footer.parentNode.insertBefore(cta, footer);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      cta.classList.add('visible');
    } else {
      var ctaObserver = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        cta.classList.add('visible');
        ctaObserver.disconnect();
      }, { threshold: 0.12 });
      ctaObserver.observe(cta);
    }
  }

  document.querySelectorAll('img:not([loading])').forEach(function (image) {
    if (image.getBoundingClientRect().top < window.innerHeight) return;
    image.loading = 'lazy';
    image.decoding = 'async';
  });
})();

// Draw an ambient network behind the homepage video; motion pauses off-screen.
(function () {
  var visual = document.querySelector('.hero-brand-visual');
  if (!visual) return;
  var canvas = visual.querySelector('.hero-brand-network');
  var context = canvas && canvas.getContext('2d');
  if (!canvas || !context) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var particles = [];
  var pointer = { x: 0, y: 0, active: false };
  var visible = true;
  var frame = 0;
  var width = 0;
  var height = 0;
  var pixelRatio = 1;

  function resize() {
    var bounds = visual.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (!particles.length) {
      var count = Math.max(32, Math.min(64, Math.round(width / 7)));
      for (var index = 0; index < count; index += 1) {
        particles.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.00012,
          vy: (Math.random() - 0.5) * 0.00012,
          radius: index % 7 === 0 ? 2 : 1.25,
          accent: index % 5 === 0
        });
      }
    }
    requestDraw();
  }

  function draw(time) {
    frame = 0;
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);

    particles.forEach(function (particle, index) {
      if (!reduced) {
        particle.x += particle.vx;
        particle.y += particle.vy + Math.sin(time * 0.00035 + index) * 0.000035;
        if (particle.x < 0 || particle.x > 1) particle.vx *= -1;
        if (particle.y < 0 || particle.y > 1) particle.vy *= -1;
        particle.x = Math.max(0.015, Math.min(0.985, particle.x));
        particle.y = Math.max(0.025, Math.min(0.975, particle.y));
      }
      particle.drawX = particle.x * width;
      particle.drawY = particle.y * height;
      if (pointer.active) {
        var dx = particle.drawX - pointer.x;
        var dy = particle.drawY - pointer.y;
        var distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 150 && distance > 0) {
          particle.drawX += (dx / distance) * (150 - distance) * 0.045;
          particle.drawY += (dy / distance) * (150 - distance) * 0.045;
        }
      }
    });

    particles.forEach(function (particle, index) {
      for (var next = index + 1; next < particles.length; next += 1) {
        var other = particles[next];
        var dx = particle.drawX - other.drawX;
        var dy = particle.drawY - other.drawY;
        var distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 88) {
          context.beginPath();
          context.moveTo(particle.drawX, particle.drawY);
          context.lineTo(other.drawX, other.drawY);
          context.strokeStyle = 'rgba(217, 54, 31, ' + ((1 - distance / 88) * 0.18).toFixed(3) + ')';
          context.lineWidth = 0.7;
          context.stroke();
        }
      }
      context.beginPath();
      context.arc(particle.drawX, particle.drawY, particle.radius, 0, Math.PI * 2);
      context.fillStyle = particle.accent ? '#F26A52' : '#D9361F';
      context.globalAlpha = particle.radius > 1.5 ? 0.82 : 0.52;
      context.fill();
    });
    context.globalAlpha = 1;

    if (!reduced && visible) frame = window.requestAnimationFrame(draw);
  }

  function requestDraw() {
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  visual.addEventListener('pointermove', function (event) {
    var bounds = visual.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.active = true;
    requestDraw();
  });
  visual.addEventListener('pointerleave', function () {
    pointer.active = false;
    requestDraw();
  });

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) requestDraw();
      else if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    }, { threshold: 0.05 });
    observer.observe(visual);
  }
  window.addEventListener('resize', resize);
  resize();
})();

// Reusable radial particle field for hero backgrounds.
// Managed by the dedicated InteractiveParticleBackground component.
(function () {
  if (typeof InteractiveParticleBackground !== 'undefined') {
    InteractiveParticleBackground.initAll();
  }
})();

// Keep a soft accent under the pointer on commerce and service cards.
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.journey-card, .home-platform-card, .path-card, .vision-card').forEach(function (card) {
    card.addEventListener('pointermove', function (event) {
      var bounds = card.getBoundingClientRect();
      card.style.setProperty('--pointer-x', ((event.clientX - bounds.left) / bounds.width * 100).toFixed(1) + '%');
      card.style.setProperty('--pointer-y', ((event.clientY - bounds.top) / bounds.height * 100).toFixed(1) + '%');
    });
  });
})();

// Keep overview videos muted for autoplay and provide custom playback controls.
(function () {
  document.querySelectorAll('[data-system-video]').forEach(function (player) {
    var video = player.querySelector('video');
    var screen = player.querySelector('.system-player-screen');
    var playToggle = player.querySelector('[data-video-play]');
    var toggle = player.querySelector('[data-video-mute]');
    var label = player.querySelector('[data-mute-label]');
    var status = player.querySelector('[data-video-status]');
    var seek = player.querySelector('[data-video-seek]');
    var currentTimeLabel = player.querySelector('[data-video-current]');
    var durationLabel = player.querySelector('[data-video-duration]');
    var backToggle = player.querySelector('[data-video-back]');
    var forwardToggle = player.querySelector('[data-video-forward]');
    var fullscreenToggle = player.querySelector('[data-video-fullscreen]');
    var playbackObserver = null;
    if (!video || !screen || !playToggle || !toggle || !label) return;

    video.muted = true;
    video.defaultMuted = true;

    function formatTime(value) {
      if (!Number.isFinite(value) || value < 0) return '0:00';
      var totalSeconds = Math.floor(value);
      var seconds = String(totalSeconds % 60).padStart(2, '0');
      var minutes = Math.floor(totalSeconds / 60);
      if (minutes >= 60) {
        return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0') + ':' + seconds;
      }
      return minutes + ':' + seconds;
    }

    function updateSeekState() {
      var duration = Number.isFinite(video.duration) ? video.duration : 0;
      var currentTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (currentTimeLabel) currentTimeLabel.textContent = formatTime(currentTime);
      if (durationLabel) durationLabel.textContent = formatTime(duration);
      if (seek) {
        var progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
        seek.disabled = duration <= 0;
        seek.value = String(Math.round(progress * 10));
        seek.setAttribute('aria-valuetext', formatTime(currentTime) + ' of ' + formatTime(duration));
        seek.parentElement.style.setProperty('--seek-progress', progress + '%');
      }
    }

    function updateAudioState() {
      var isMuted = video.muted;
      toggle.classList.toggle('is-unmuted', !isMuted);
      toggle.setAttribute('aria-label', isMuted ? 'Unmute video' : 'Mute video');
      toggle.setAttribute('aria-pressed', String(!isMuted));
      label.textContent = isMuted ? 'Unmute video' : 'Mute video';
    }

    function updatePlaybackState() {
      var isPaused = video.paused;
      playToggle.classList.toggle('is-paused', isPaused);
      playToggle.setAttribute('aria-label', isPaused ? 'Play video' : 'Pause video');
      playToggle.setAttribute('aria-pressed', String(!isPaused));
      screen.classList.toggle('is-playing', !isPaused);
    }

    function startPlayback() {
      if (playbackObserver) {
        playbackObserver.disconnect();
        playbackObserver = null;
      }
      var playback = video.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch(function () {
          updatePlaybackState();
          if (status) status.textContent = 'Playback is blocked by this browser. Press play to start the overview.';
        });
      }
    }

    function seekBy(seconds) {
      if (!Number.isFinite(video.duration)) return;
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
      updateSeekState();
    }

    playToggle.addEventListener('click', function (event) {
      event.stopPropagation();
      if (video.paused) startPlayback();
      else {
        video.pause();
        updatePlaybackState();
      }
    });

    video.addEventListener('playing', function () {
      updatePlaybackState();
      player.classList.add('is-playing');
      updateSeekState();
      if (status) status.textContent = video.muted ? 'Overview playing with sound off.' : 'Overview playing with sound on.';
    });
    video.addEventListener('pause', function () {
      updatePlaybackState();
      player.classList.remove('is-playing');
      if (status) status.textContent = 'Overview paused. Press play to continue.';
    });
    video.addEventListener('timeupdate', updateSeekState);
    video.addEventListener('durationchange', updateSeekState);
    video.addEventListener('loadedmetadata', updateSeekState);
    video.addEventListener('seeked', updateSeekState);
    video.addEventListener('error', function () {
      updatePlaybackState();
      player.classList.remove('is-playing');
      updateSeekState();
      if (status) status.textContent = 'The video could not load. Check that media/salestrat-system.mp4 is present.';
    });
    screen.addEventListener('click', function (event) {
      if (event.target.closest('.system-video-controls')) return;
      if (video.paused) startPlayback();
      else {
        video.pause();
        updatePlaybackState();
      }
    });
    if (seek) {
      seek.addEventListener('input', function () {
        if (!Number.isFinite(video.duration)) return;
        video.currentTime = video.duration * (Number(seek.value) / 1000);
        updateSeekState();
      });
    }
    if (backToggle) backToggle.addEventListener('click', function () { seekBy(-10); });
    if (forwardToggle) forwardToggle.addEventListener('click', function () { seekBy(10); });
    toggle.addEventListener('click', function () {
      video.muted = !video.muted;
      updateAudioState();
    });
    if (fullscreenToggle) {
      if (!player.requestFullscreen) {
        fullscreenToggle.hidden = true;
      } else {
        fullscreenToggle.addEventListener('click', function () {
          if (document.fullscreenElement === player) {
            document.exitFullscreen();
            return;
          }
          var request = player.requestFullscreen();
          if (request && typeof request.catch === 'function') {
            request.catch(function () {
              if (status) status.textContent = 'Fullscreen is unavailable in this browser.';
            });
          }
        });
        document.addEventListener('fullscreenchange', function () {
          var isFullscreen = document.fullscreenElement === player;
          fullscreenToggle.setAttribute('aria-label', isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen');
          player.classList.toggle('is-fullscreen', isFullscreen);
        });
      }
    }

    updateAudioState();
    updatePlaybackState();
    updateSeekState();
    if ('IntersectionObserver' in window) {
      playbackObserver = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting && entry.intersectionRatio >= 0.25; })) startPlayback();
      }, { threshold: 0.25 });
      playbackObserver.observe(player);
    } else {
      startPlayback();
    }
  });
})();

(function () {
  document.querySelectorAll('[data-xai-explorer]').forEach(function (explorer) {
    var tabs = Array.prototype.slice.call(explorer.querySelectorAll('[role="tab"]'));
    var panel = explorer.querySelector('[role="tabpanel"]');
    var title = explorer.querySelector('[data-xai-benefit-title]');
    var description = explorer.querySelector('[data-xai-benefit-description]');
    if (!tabs.length || !panel || !title || !description) return;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var activeIndex = -1;

    function activate(tab, moveFocus) {
      var selectedIndex = tabs.indexOf(tab);
      if (selectedIndex < 0) return;
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.classList.toggle('is-active', selected);
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      explorer.style.setProperty('--xai-progress', ((selectedIndex + 1) / tabs.length).toFixed(2));
      panel.setAttribute('aria-labelledby', tab.id);
      title.textContent = tab.getAttribute('data-benefit-title');
      description.textContent = tab.getAttribute('data-benefit-description');
      if (window.gsap && !reducedMotion && activeIndex !== selectedIndex) {
        window.gsap.fromTo(panel, { autoAlpha: 0.72, y: 7 }, { autoAlpha: 1, y: 0, duration: 0.28, ease: 'power2.out' });
      }
      activeIndex = selectedIndex;
      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(tab, false);
      });
      tab.addEventListener('keydown', function (event) {
        var nextIndex = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(tabs[nextIndex], true);
      });
    });

    var selectedTab = tabs.find(function (tab) {
      return tab.getAttribute('aria-selected') === 'true';
    }) || tabs[0];
    activate(selectedTab, false);

    if (window.gsap && window.ScrollTrigger && !reducedMotion) {
      window.ScrollTrigger.create({
        trigger: explorer,
        start: 'top 78%',
        end: 'bottom 28%',
        onUpdate: function (self) {
          var index = Math.min(tabs.length - 1, Math.floor(self.progress * tabs.length));
          if (index !== activeIndex) activate(tabs[index], false);
        }
      });
    }
  });
})();

(function () {
  document.querySelectorAll('[data-impact-explorer]').forEach(function (explorer) {
    var tabs = Array.prototype.slice.call(explorer.querySelectorAll('[data-impact-tab]'));
    var panel = explorer.querySelector('[role="tabpanel"]');
    var title = panel && panel.querySelector('[data-impact-title]');
    var description = panel && panel.querySelector('[data-impact-description]');
    var stepLabel = panel && panel.querySelector('[data-impact-step-label]');
    var progress = explorer.querySelector('[data-impact-progress]');
    if (!tabs.length || !panel || !title || !description) return;

    function activate(tab, moveFocus) {
      var selectedIndex = tabs.indexOf(tab);
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.classList.toggle('is-active', selected);
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tab.id);
      title.textContent = tab.getAttribute('data-impact-title');
      description.textContent = tab.getAttribute('data-impact-description');
      if (stepLabel) stepLabel.textContent = tab.getAttribute('data-impact-step-label') || '';
      if (progress) {
        var progressValue = tabs.length > 1 ? selectedIndex / (tabs.length - 1) * 100 : 100;
        progress.style.setProperty('--impact-progress', progressValue + '%');
        progress.setAttribute('aria-valuenow', String(selectedIndex));
      }
      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(tab, false);
      });
      tab.addEventListener('keydown', function (event) {
        var nextIndex = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(tabs[nextIndex], true);
      });
    });

    var selectedTab = tabs.find(function (tab) {
      return tab.getAttribute('aria-selected') === 'true';
    }) || tabs[0];
    activate(selectedTab, false);

    var network = explorer.querySelector('.impact-routes');
    if (network) {
      var networkPaths = Array.prototype.slice.call(network.querySelectorAll('path'));
      var brand = explorer.querySelector('.impact-brand');
      var pulseGroup = network.querySelector('g') || document.createElementNS('http://www.w3.org/2000/svg', 'g');

      if (!pulseGroup.parentNode) {
        network.appendChild(pulseGroup);
      }

      var pulseNodes = [];
      function createPulseNode(index) {
        var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('r', '5');
        circle.setAttribute('class', 'impact-pulse');
        circle.style.animationDelay = (index * 0.7) + 's';
        pulseGroup.appendChild(circle);
        pulseNodes.push(circle);
      }

      for (var i = 0; i < 4; i += 1) {
        if (!pulseNodes[i]) createPulseNode(i);
      }

      function getPointForTab(tabNode) {
        var rect = tabNode.getBoundingClientRect();
        var explorerRect = explorer.getBoundingClientRect();
        return {
          x: ((rect.left - explorerRect.left) + (rect.width / 2)),
          y: ((rect.top - explorerRect.top) + (rect.height / 2))
        };
      }

      function getBrandFocus() {
        if (!brand) {
          var rect = explorer.getBoundingClientRect();
          return { x: rect.width * 0.5, y: rect.height * 0.54 };
        }
        var rect = brand.getBoundingClientRect();
        var explorerRect = explorer.getBoundingClientRect();
        return {
          x: (rect.left - explorerRect.left) + (rect.width / 2),
          y: (rect.top - explorerRect.top) + (rect.height / 2)
        };
      }

      function updateNetwork(pointerX, pointerY) {
        var explorerRect = explorer.getBoundingClientRect();
        var focus = getBrandFocus();
        var pointerDriftX = 0;
        var pointerDriftY = 0;

        if (pointerX !== null && pointerY !== null) {
          pointerDriftX = ((pointerX / explorerRect.width) - 0.5) * 90;
          pointerDriftY = ((pointerY / explorerRect.height) - 0.5) * 60;
          focus.x = Math.min(Math.max(pointerX, 110), explorerRect.width - 110);
          focus.y = Math.min(Math.max(pointerY, 72), explorerRect.height - 72);
        }

        var topLeft = getPointForTab(tabs[0]);
        var topRight = getPointForTab(tabs[1]);
        var bottomLeft = getPointForTab(tabs[2]);
        var bottomRight = getPointForTab(tabs[3]);

        if (networkPaths.length >= 4) {
          networkPaths[0].setAttribute('d', 'M ' + topLeft.x + ' ' + topLeft.y + ' C ' + (topLeft.x + 72) + ' ' + (topLeft.y - 18) + ', ' + (focus.x - 58 + pointerDriftX) + ' ' + (focus.y - 42 + pointerDriftY) + ', ' + focus.x + ' ' + focus.y);
          networkPaths[1].setAttribute('d', 'M ' + topRight.x + ' ' + topRight.y + ' C ' + (topRight.x - 72) + ' ' + (topRight.y - 18) + ', ' + (focus.x + 58 + pointerDriftX) + ' ' + (focus.y - 42 + pointerDriftY) + ', ' + focus.x + ' ' + focus.y);
          networkPaths[2].setAttribute('d', 'M ' + bottomLeft.x + ' ' + bottomLeft.y + ' C ' + (bottomLeft.x + 72) + ' ' + (bottomLeft.y + 18) + ', ' + (focus.x - 58 + pointerDriftX) + ' ' + (focus.y + 42 + pointerDriftY) + ', ' + focus.x + ' ' + focus.y);
          networkPaths[3].setAttribute('d', 'M ' + bottomRight.x + ' ' + bottomRight.y + ' C ' + (bottomRight.x - 72) + ' ' + (bottomRight.y + 18) + ', ' + (focus.x + 58 + pointerDriftX) + ' ' + (focus.y + 42 + pointerDriftY) + ', ' + focus.x + ' ' + focus.y);
        }

        var motionTick = Date.now() * 0.00024;
        networkPaths.forEach(function (path, index) {
          if (!pulseNodes[index]) return;
          var pathLength = path.getTotalLength();
          var distance = (pathLength * ((motionTick + index * 0.24) % 1)) + 8;
          var point = path.getPointAtLength(distance % pathLength);
          pulseNodes[index].setAttribute('cx', point.x);
          pulseNodes[index].setAttribute('cy', point.y);
        });
      }

      explorer.addEventListener('pointermove', function (event) {
        var rect = explorer.getBoundingClientRect();
        var nextX = Math.min(Math.max(event.clientX - rect.left, 100), rect.width - 100);
        var nextY = Math.min(Math.max(event.clientY - rect.top, 70), rect.height - 70);
        explorer.style.setProperty('--pointer-x', (nextX / rect.width * 100) + '%');
        explorer.style.setProperty('--pointer-y', (nextY / rect.height * 100) + '%');
        updateNetwork(nextX, nextY);
      });

      explorer.addEventListener('pointerleave', function () {
        explorer.style.setProperty('--pointer-x', '50%');
        explorer.style.setProperty('--pointer-y', '50%');
        updateNetwork(null, null);
      });

      updateNetwork(null, null);
    }
  });
})();

(function () {
  document.querySelectorAll('.ai-hero-dashboard').forEach(function (dashboard) {
    var steps = Array.prototype.slice.call(dashboard.querySelectorAll('[data-ai-workflow-step]'));
    var detail = dashboard.querySelector('[data-ai-workflow-detail]');
    if (!steps.length || !detail) return;

    steps.forEach(function (step) {
      step.addEventListener('click', function () {
        steps.forEach(function (item) {
          var selected = item === step;
          item.classList.toggle('is-active', selected);
          item.setAttribute('aria-pressed', String(selected));
        });
        detail.textContent = step.getAttribute('data-ai-workflow-copy');
      });
    });
  });
})();

(function () {
  var section = document.querySelector('.home-page #faq');
  if (!section) return;

  var items = Array.prototype.slice.call(section.querySelectorAll('.faq-item'));
  function setOpen(item, open) {
    var button = item.querySelector('.faq-question');
    var answer = item.querySelector('.faq-answer');
    item.classList.toggle('is-open', open);
    if (button) button.setAttribute('aria-expanded', String(open));
    if (answer) answer.setAttribute('aria-hidden', String(!open));
  }

  var initiallyOpen = items.find(function (item) { return item.classList.contains('is-open'); }) || items[0];
  items.forEach(function (item) {
    setOpen(item, item === initiallyOpen);
    var button = item.querySelector('.faq-question');
    if (!button) return;
    button.addEventListener('click', function () {
      var shouldOpen = !item.classList.contains('is-open');
      items.forEach(function (other) { setOpen(other, other === item && shouldOpen); });
    });
  });

  var grid = section.querySelector('.home-faq-contact-grid');
  var list = section.querySelector('.home-faq-list');
  if (!grid || !list) return;
  grid.classList.add('faq-reveal-ready');
  list.classList.add('faq-reveal-ready');

  function reveal() {
    grid.classList.add('is-revealed');
    list.classList.add('is-revealed');
  }
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveal();
    return;
  }
  var observer = new IntersectionObserver(function (entries) {
    if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
    reveal();
    observer.disconnect();
  }, { threshold: 0.12 });
  observer.observe(section);
})();

(function () {
  var footerMailIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
  var footerCalendarIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>';

  document.querySelectorAll('.site-footer-premium').forEach(function (footer) {
    var brand = footer.querySelector('.footer-brand');
    var connect = footer.querySelector('.footer-connect');
    var logo = brand && brand.querySelector('.footer-logo img');
    var logoPath = logo ? logo.getAttribute('src') || '' : '';
    var logoSlash = logoPath.lastIndexOf('/');
    var mediaPrefix = logoSlash >= 0 ? logoPath.slice(0, logoSlash + 1) : '';
    var whatsappIconPath = mediaPrefix + 'media/brand-whatsapp.svg';

    footer.querySelectorAll('.footer-bottom a').forEach(function (link) {
      if (/^Back to top\b/i.test(link.textContent.trim())) {
        link.classList.add('footer-back-to-top-link');
      }
    });

    if (connect) {
      connect.querySelectorAll('a[href]').forEach(function (link) {
        if (link.querySelector('.footer-link-icon')) return;
        var href = link.getAttribute('href') || '';
        var icon = document.createElement('span');
        icon.className = 'footer-link-icon';
        icon.setAttribute('aria-hidden', 'true');
        if (href.indexOf('mailto:') === 0) {
          icon.innerHTML = footerMailIcon;
        } else if (href.indexOf('wa.me') !== -1) {
          var whatsappImage = document.createElement('img');
          whatsappImage.src = whatsappIconPath;
          whatsappImage.alt = '';
          icon.appendChild(whatsappImage);
        } else if (href.indexOf('calendly.com') !== -1) {
          icon.innerHTML = footerCalendarIcon;
        } else {
          return;
        }
        link.insertBefore(icon, link.firstChild);
      });
    }

    if (!brand || !connect || brand.querySelector('.footer-social-links')) return;
    var emailLink = connect.querySelector('a[href^="mailto:"]');
    var whatsappLink = connect.querySelector('a[href*="wa.me"]');
    if (!emailLink && !whatsappLink) return;

    var socialLinks = document.createElement('div');
    socialLinks.className = 'footer-social-links';
    socialLinks.setAttribute('role', 'group');
    socialLinks.setAttribute('aria-label', 'Contact links');
    [
      { source: whatsappLink, label: 'WhatsApp SaleStrat', title: 'WhatsApp', kind: 'whatsapp' },
      { source: emailLink, label: 'Email SaleStrat', title: 'Email', kind: 'email' }
    ].forEach(function (entry) {
      if (!entry.source) return;
      var link = document.createElement('a');
      link.className = 'footer-social-link';
      link.href = entry.source.href;
      link.setAttribute('aria-label', entry.label);
      link.title = entry.title;
      if (entry.source.target) link.target = entry.source.target;
      if (entry.source.rel) link.rel = entry.source.rel;
      if (entry.kind === 'whatsapp') {
        var image = document.createElement('img');
        image.src = whatsappIconPath;
        image.alt = '';
        image.setAttribute('aria-hidden', 'true');
        link.appendChild(image);
      } else {
        link.innerHTML = footerMailIcon;
      }
      socialLinks.appendChild(link);
    });
    brand.appendChild(socialLinks);
  });
})();
