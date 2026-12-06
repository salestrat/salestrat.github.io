(function () {
  'use strict';

  function initHeadlineReveal() {
    var heading = document.querySelector('.hero-bubbly-headline');
    if (!heading) return;

    var hero = document.querySelector('.home-hero');
    var words = heading.querySelectorAll('.headline-word');
    if (!hero || !words.length) return;

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    words.forEach(function (word, index) {
      word.style.setProperty('--i', index);
    });

    hero.classList.add('hero-bubble-reveal-ready');
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initHeadlineReveal);
    } else {
      initHeadlineReveal();
    }
  }
})();
