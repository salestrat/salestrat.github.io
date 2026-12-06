/**
 * SaleStrat - Homepage Hero Typewriter Revealing Effect
 * 
 * Reveals the two-line hero headline with an organic typewriter sequence.
 * 
 * Features:
 * - Natural word-by-word cadence with micro-jitter
 * - Blinking glowing typewriter caret (|)
 * - Seamlessly triggers staggered reveal of context lede, CTAs, and trust metrics
 * - Respects prefers-reduced-motion (instant display for accessibility)
 * - Keeps the full headline in the heading's accessible label
 */

(function () {
  'use strict';

  function initTypewriter() {
    var heading = document.querySelector('.hero-typewriter-h1');
    if (!heading) return;

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hero = document.querySelector('.home-hero');

    if (reducedMotion) {
      if (hero) hero.classList.add('hero-headline-typed');
      return;
    }

    var words = heading.querySelectorAll('.typewriter-word');
    var caret = heading.querySelector('.typewriter-caret');

    if (!words.length || !caret) return;

    words.forEach(function (word) {
      word.style.visibility = 'hidden';
    });

    var index = 0;

    function revealWord() {
      var word = words[index];
      word.style.visibility = 'visible';
      word.appendChild(caret);
      index++;

      if (index < words.length) {
        setTimeout(revealWord, 180 + Math.random() * 45);
      } else if (hero) {
        setTimeout(function () {
          hero.classList.add('hero-headline-typed');
        }, 220);
      }
    }

    setTimeout(revealWord, 320);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initTypewriter);
    } else {
      initTypewriter();
    }
  }
})();
