(function () {
  var page = document.querySelector('body.home-page');
  if (!page) return;

  var motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reducedMotion = motionPreference.matches;
  var ecomnomics = page.querySelector('#ecomnomics');
  var flywheel = page.querySelector('[data-home-flywheel]');
  var leverItems = flywheel ? Array.prototype.slice.call(flywheel.querySelectorAll('[data-lever-index]')) : [];
  var flywheelTitle = flywheel ? flywheel.querySelector('[data-flywheel-title]') : null;
  var flywheelDescription = flywheel ? flywheel.querySelector('[data-flywheel-description]') : null;
  var flywheelIcon = flywheel ? flywheel.querySelector('[data-flywheel-icon]') : null;
  var flywheelCount = flywheel ? flywheel.querySelector('[data-flywheel-count]') : null;
  var flywheelNext = flywheel ? flywheel.querySelector('[data-flywheel-next]') : null;
  var detailPanel = ecomnomics ? ecomnomics.querySelector('#ecom-detail-panel') : null;
  var panelTitle = detailPanel ? detailPanel.querySelector('[data-ecom-panel-title]') : null;
  var panelCount = detailPanel ? detailPanel.querySelector('[data-ecom-panel-count]') : null;
  var panelIcon = detailPanel ? detailPanel.querySelector('[data-ecom-panel-icon]') : null;
  var panelContent = detailPanel ? detailPanel.querySelector('[data-ecom-panel-content]') : null;
  var ringProgress = flywheel ? flywheel.querySelector('[data-ecom-ring-progress]') : null;
  var activeBeam = flywheel ? flywheel.querySelector('[data-ecom-active-beam]') : null;
  var progressDot = flywheel ? flywheel.querySelector('[data-ecom-progress-dot]') : null;
  var mobileProgress = ecomnomics ? ecomnomics.querySelector('[data-ecom-mobile-progress]') : null;
  var activeLeverIndex = -1;
  var desktopPinned = false;
  var pausedBySelection = false;
  var resumeClickAvailable = false;

  function hideScrollHint() {
    if (ecomnomics) ecomnomics.classList.add('has-interacted');
  }

  function updatePanelContent(item) {
    if (!panelContent) return;
    var details = item.querySelector('.ecom-lever-details');
    if (!details) return;
    var content = details.cloneNode(true);
    content.removeAttribute('id');
    content.removeAttribute('aria-hidden');
    content.classList.remove('ecom-lever-details');
    content.classList.add('ecom-panel-copy');
    while (panelContent.firstChild) panelContent.removeChild(panelContent.firstChild);
    panelContent.appendChild(content);
  }

  function activateLever(item, animate) {
    if (!item) return;
    var index = Number(item.getAttribute('data-lever-index'));
    var changed = index !== activeLeverIndex;
    if (!changed) return;
    activeLeverIndex = index;

    leverItems.forEach(function (lever) {
      var isActive = lever === item;
      lever.classList.toggle('is-active', isActive);
      var button = lever.querySelector('[data-ecom-node]');
      var details = lever.querySelector('.ecom-lever-details');
      if (button) {
        button.setAttribute('aria-expanded', String(isActive));
        if (isActive) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      }
      if (details) details.setAttribute('aria-hidden', String(!isActive));
    });

    var render = function () {
      var title = item.querySelector('.ecom-node-name');
      var icon = item.querySelector('.ecom-node-icon');
      var nextItem = leverItems[(index + 1) % leverItems.length];
      var nextTitle = nextItem ? nextItem.querySelector('.ecom-node-name') : null;
      var tone = index % 2 === 0 ? 'orange' : 'green';
      var nodeCount = index + 1;
      var progress = nodeCount / leverItems.length;

      if (flywheelTitle && title) flywheelTitle.textContent = title.textContent;
      if (flywheelDescription) flywheelDescription.textContent = item.getAttribute('data-description') || '';
      if (flywheelIcon && icon) {
        flywheelIcon.innerHTML = icon.innerHTML;
        flywheelIcon.setAttribute('data-tone', tone);
      }
      if (flywheelCount) flywheelCount.textContent = nodeCount + ' of ' + leverItems.length;
      if (flywheelNext && nextTitle) flywheelNext.textContent = nextTitle.textContent;
      if (panelTitle && title) panelTitle.textContent = title.textContent;
      if (panelCount) panelCount.textContent = nodeCount + ' of ' + leverItems.length;
      if (panelIcon && icon) {
        panelIcon.innerHTML = icon.innerHTML;
        panelIcon.setAttribute('data-tone', tone);
      }
      updatePanelContent(item);

      if (ringProgress) ringProgress.style.strokeDashoffset = String(1000 * (1 - progress));
      if (activeBeam) activeBeam.style.transform = 'rotate(' + (index * 60) + 'deg)';
      if (progressDot) progressDot.style.transform = 'rotate(' + (nodeCount * 60 - 14) + 'deg)';
      if (mobileProgress) mobileProgress.style.transform = 'scaleX(' + progress + ')';

      Array.prototype.slice.call(ecomnomics.querySelectorAll('[data-ecom-dot]')).forEach(function (dot) {
        var isCurrent = Number(dot.getAttribute('data-ecom-dot')) === index;
        if (isCurrent) dot.setAttribute('aria-current', 'step');
        else dot.removeAttribute('aria-current');
      });
    };

    var gsap = window.gsap;
    var animatedContent = [panelContent, flywheel && flywheel.querySelector('.ecom-wheel-hub')].filter(Boolean);
    if (animate && changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && gsap && animatedContent.length) {
      gsap.killTweensOf(animatedContent);
      gsap.to(animatedContent, {
        y: -5,
        opacity: 0,
        duration: 0.16,
        ease: 'power1.in',
        onComplete: function () {
          render();
          gsap.fromTo(animatedContent, { y: 6, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: 0.26,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        }
      });
    } else {
      render();
    }
  }

  function selectLever(index, source) {
    if (!leverItems[index]) return;
    if (source !== 'scroll') hideScrollHint();

    if (source === 'hover' && desktopPinned) {
      if (!pausedBySelection || index !== activeLeverIndex) {
        pausedBySelection = true;
        resumeClickAvailable = false;
      }
    } else if (source === 'click' && desktopPinned) {
      if (pausedBySelection && index === activeLeverIndex && resumeClickAvailable) {
        pausedBySelection = false;
        resumeClickAvailable = false;
        if (window.ScrollTrigger) window.ScrollTrigger.update();
        return;
      }
      pausedBySelection = true;
      resumeClickAvailable = true;
    } else if ((source === 'keyboard' || source === 'dot') && desktopPinned) {
      pausedBySelection = true;
      resumeClickAvailable = true;
    }

    activateLever(leverItems[index], true);
  }

  leverItems.forEach(function (item, index) {
    var button = item.querySelector('[data-ecom-node]');
    if (!button) return;
    button.addEventListener('click', function () {
      selectLever(index, 'click');
    });
    button.addEventListener('focus', hideScrollHint);
    button.addEventListener('pointerenter', function () {
      if (window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) {
        selectLever(index, 'hover');
      }
    });
    button.addEventListener('pointerleave', function () {
      if (desktopPinned && pausedBySelection && index === activeLeverIndex) {
        resumeClickAvailable = true;
      }
    });
    button.addEventListener('keydown', function (event) {
      var nextIndex = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % leverItems.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + leverItems.length) % leverItems.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = leverItems.length - 1;
      else return;
      event.preventDefault();
      var nextButton = leverItems[nextIndex].querySelector('[data-ecom-node]');
      if (nextButton) nextButton.focus();
      selectLever(nextIndex, 'keyboard');
    });
  });

  if (ecomnomics) {
    Array.prototype.slice.call(ecomnomics.querySelectorAll('[data-ecom-dot]')).forEach(function (dot) {
      dot.addEventListener('click', function () {
        selectLever(Number(dot.getAttribute('data-ecom-dot')), 'dot');
      });
    });
    ecomnomics.addEventListener('wheel', hideScrollHint, { passive: true });
    ecomnomics.addEventListener('touchstart', hideScrollHint, { passive: true });
  }

  if (leverItems.length) activateLever(leverItems[0], false);

  if (!reducedMotion && leverItems.length && 'IntersectionObserver' in window && window.matchMedia('(max-width: 767px)').matches) {
    var leverObserver = new IntersectionObserver(function (entries) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var inView = entries.filter(function (entry) { return entry.isIntersecting; });
      if (!inView.length) return;
      inView.sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
      activateLever(inView[0].target, true);
    }, { rootMargin: '-30% 0px -45% 0px', threshold: [0.1, 0.35, 0.65] });
    leverItems.forEach(function (item) { leverObserver.observe(item); });
  }

  if (reducedMotion) return;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) {
    console.warn('Homepage section motion is unavailable because GSAP or ScrollTrigger did not load.');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  var isTouch = window.matchMedia('(pointer: coarse)').matches;
  var lenis = null;

  function rafLenis(time) {
    if (lenis) lenis.raf(time * 1000);
  }

  function startLenis() {
    if (isTouch || !window.Lenis || lenis) return;
    lenis = new window.Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      anchors: true
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(rafLenis);
    gsap.ticker.lagSmoothing(0);
  }

  function stopLenis() {
    if (!lenis) return;
    gsap.ticker.remove(rafLenis);
    lenis.destroy();
    lenis = null;
  }

  if (!isTouch && window.Lenis) {
    startLenis();
    var onMotionPreferenceChange = function (event) {
      if (event.matches) stopLenis();
      else startLenis();
    };
    if (motionPreference.addEventListener) motionPreference.addEventListener('change', onMotionPreferenceChange);
    else if (motionPreference.addListener) motionPreference.addListener(onMotionPreferenceChange);
  } else if (!isTouch) {
    console.warn('Lenis did not load; homepage navigation is using native scrolling.');
  }

  var headings = gsap.utils.toArray('main > .home-compact-section .home-reveal-heading');
  headings.forEach(function (heading) {
    var lines = heading.querySelectorAll('.home-heading-line > span');
    if (!lines.length) return;
    gsap.fromTo(lines, { yPercent: 110, opacity: 0 }, {
      yPercent: 0,
      opacity: 1,
      duration: 0.72,
      ease: 'power3.out',
      stagger: 0.1,
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: heading,
        start: 'top 86%',
        once: true
      }
    });
  });

  var sectionCardStagger = Object.create(null);
  gsap.utils.toArray('main > .home-compact-section [data-motion-card]').forEach(function (card) {
    var section = card.closest('.home-compact-section');
    var sectionId = section ? section.id : 'home';
    var cardIndex = sectionCardStagger[sectionId] || 0;
    sectionCardStagger[sectionId] = cardIndex + 1;
    gsap.fromTo(card, { y: 22, opacity: 0 }, {
      y: 0,
      opacity: 1,
      delay: cardIndex * 0.09,
      duration: 0.65,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      onStart: function () { card.style.willChange = 'transform, opacity'; },
      onComplete: function () { card.style.willChange = ''; },
      scrollTrigger: {
        trigger: card,
        start: 'top 88%',
        once: true
      }
    });
  });

  var timeline = page.querySelector('[data-home-timeline]');
  if (timeline) {
    var progress = timeline.querySelector('.home-timeline-progress');
    var steps = Array.prototype.slice.call(timeline.querySelectorAll('[data-timeline-step]'));
    var isNarrowTimeline = window.matchMedia('(max-width: 767px)').matches;

    if (progress) {
      gsap.fromTo(progress, isNarrowTimeline ? { scaleY: 0 } : { scaleX: 0 }, isNarrowTimeline ? {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: timeline,
          start: 'top 72%',
          end: 'bottom 70%',
          scrub: 0.5
        }
      } : {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: timeline,
          start: 'top 72%',
          end: 'bottom 70%',
          scrub: 0.5
        }
      });
    }

    steps.forEach(function (step) {
      gsap.fromTo(step, { y: 16, opacity: 0 }, {
        y: 0,
        opacity: 1,
        duration: 0.55,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: step,
          start: 'top 84%',
          once: true,
          onEnter: function () { step.classList.add('is-active'); }
        }
      });
    });
  }

  var interactionMedia = gsap.matchMedia();
  interactionMedia.add('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', function () {
    var cleanups = [];
    var workCards = Array.prototype.slice.call(page.querySelectorAll('[data-work-card]'));
    workCards.forEach(function (card) {
      var onMove = function (event) {
        var bounds = card.getBoundingClientRect();
        var x = (event.clientX - bounds.left) / bounds.width - 0.5;
        var y = (event.clientY - bounds.top) / bounds.height - 0.5;
        gsap.to(card, {
          rotateY: x * 2.4,
          rotateX: y * -2.4,
          duration: 0.35,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      };
      var onLeave = function () {
        gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.45, ease: 'power2.out', overwrite: 'auto' });
      };
      card.addEventListener('mousemove', onMove);
      card.addEventListener('mouseleave', onLeave);
      cleanups.push(function () {
        card.removeEventListener('mousemove', onMove);
        card.removeEventListener('mouseleave', onLeave);
      });
    });

    gsap.utils.toArray('.service-illustration, .home-work-visual img').forEach(function (visual) {
      gsap.to(visual, {
        y: -14,
        ease: 'none',
        scrollTrigger: {
          trigger: visual,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6
        }
      });
    });

    Array.prototype.slice.call(page.querySelectorAll('main .btn, main .btn-text')).forEach(function (button) {
      var onMove = function (event) {
        var bounds = button.getBoundingClientRect();
        var x = event.clientX - bounds.left - bounds.width / 2;
        var y = event.clientY - bounds.top - bounds.height / 2;
        gsap.to(button, { x: x * 0.08, y: y * 0.12, duration: 0.28, ease: 'power2.out', overwrite: 'auto' });
      };
      var onLeave = function () {
        gsap.to(button, { x: 0, y: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      };
      button.addEventListener('mousemove', onMove);
      button.addEventListener('mouseleave', onLeave);
      cleanups.push(function () {
        button.removeEventListener('mousemove', onMove);
        button.removeEventListener('mouseleave', onLeave);
      });
    });

    return function () {
      cleanups.forEach(function (cleanup) { cleanup(); });
    };
  });

  var motionMedia = gsap.matchMedia();
  motionMedia.add('(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', function () {
    var serviceCards = gsap.utils.toArray('#services .home-service-card');
    serviceCards.forEach(function (card, index) {
      card.style.zIndex = String(index + 1);
    });

    var flywheelLayout = ecomnomics ? ecomnomics.querySelector('[data-ecom-layout]') : null;
    if (!flywheelLayout || !flywheel || !leverItems.length) return;
    desktopPinned = true;

    var pinTrigger = ScrollTrigger.create({
      trigger: flywheelLayout,
      start: 'top 90px',
      end: function () { return '+=' + (leverItems.length * 450); },
      pin: flywheelLayout,
      pinSpacing: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        if (self.progress > 0) hideScrollHint();
        if (pausedBySelection) return;
        var index = Math.min(leverItems.length - 1, Math.floor(self.progress * leverItems.length));
        activateLever(leverItems[index], true);
      }
    });

    return function () {
      pinTrigger.kill();
      desktopPinned = false;
      pausedBySelection = false;
      resumeClickAvailable = false;
      serviceCards.forEach(function (card) { card.style.zIndex = ''; });
    };
  });

  window.addEventListener('load', function () {
    ScrollTrigger.refresh();
  }, { once: true });

  window.addEventListener('pagehide', function () {
    stopLenis();
  }, { once: true });
})();
