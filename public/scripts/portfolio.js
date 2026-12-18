// Portfolio interactions - CSP-safe external script
(function () {
  'use strict';

  var activeModal = null;

  function closeModal() {
    if (!activeModal) {
      return;
    }

    var state = activeModal;
    activeModal = null;
    var overlay = state.overlay;
    var trigger = state.trigger;

    overlay.classList.add('fade-out');
    setTimeout(function () {
      overlay.remove();
      if (trigger && typeof trigger.focus === 'function') {
        trigger.focus();
      }
    }, 200);
  }

  function openModal(content, trigger) {
    if (activeModal) {
      activeModal.overlay.remove();
      activeModal = null;
    }

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'modal-title');

    var modalContent = document.createElement('div');
    modalContent.className = 'modal-content';
    modalContent.innerHTML = content;

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'modal-close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.textContent = '\u00D7';
    closeBtn.addEventListener('click', closeModal);

    modalContent.appendChild(closeBtn);
    overlay.appendChild(modalContent);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) {
        closeModal();
      }
    });

    document.body.appendChild(overlay);
    activeModal = {
      overlay: overlay,
      trigger: trigger || null,
    };

    closeBtn.focus();
  }

  document.addEventListener('keydown', function (event) {
    if (!activeModal) {
      return;
    }
    if (event.key === 'Escape') {
      closeModal();
    }
  });

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.className = 'clipboard-fallback';
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
  }

  function initModalTriggers() {
    document.querySelectorAll('[data-modal-trigger]').forEach(function (trigger) {
      var open = function () {
        var modalId = trigger.getAttribute('data-modal-trigger');
        if (!modalId) {
          return;
        }
        var source = document.getElementById(modalId);
        if (source instanceof HTMLTemplateElement) {
          openModal(source.innerHTML, trigger);
        }
      };

      trigger.addEventListener('click', function (event) {
        if (trigger.tagName.toLowerCase() === 'a') {
          event.preventDefault();
        }
        open();
      });

      trigger.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      });
    });
  }

  function initCopyEmail() {
    document.querySelectorAll('[data-copy-email]').forEach(function (button) {
      var label = button.querySelector('[data-copy-label]') || button;
      var originalLabel = (label.textContent || '').trim();
      var resetTimer = null;

      button.addEventListener('click', async function (event) {
        event.preventDefault();
        var email = button.getAttribute('data-copy-email');
        if (!email) {
          return;
        }

        try {
          await navigator.clipboard.writeText(email);
        } catch {
          fallbackCopy(email);
        }

        label.textContent = 'COPIED!';
        button.classList.add('copied');

        if (resetTimer) {
          clearTimeout(resetTimer);
        }
        resetTimer = setTimeout(function () {
          label.textContent = originalLabel;
          button.classList.remove('copied');
        }, 2000);
      });
    });
  }

  function initScrollReveal() {
    var revealEls = document.querySelectorAll('.reveal');
    if (!revealEls.length) {
      return;
    }
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -10px 0px' });
    revealEls.forEach(function (el) { observer.observe(el); });
  }

  function initShowcaseTabs() {
    // Desktop tabs and panels
    var desktopTabs = document.querySelectorAll('.showcase-desktop .project-tab');
    var desktopPanels = document.querySelectorAll('.showcase-desktop .showcase-panel');

    // Mobile tabs and panels
    var mobileTabs = document.querySelectorAll('.showcase-mobile .project-tab');
    var mobilePanels = document.querySelectorAll('.showcase-mobile .showcase-panel');

    var isMobile = window.matchMedia('(max-width: 767px)').matches;

    function activateDesktopTab(index) {
      desktopTabs.forEach(function (tab, i) {
        var isActive = i === index;
        tab.setAttribute('aria-selected', isActive);
        if (desktopPanels[i]) {
          desktopPanels[i].setAttribute('aria-hidden', !isActive);
          if (isActive) {
            desktopPanels[i].removeAttribute('hidden');
          } else {
            desktopPanels[i].setAttribute('hidden', '');
          }
        }
      });
    }

    function activateMobileTab(index) {
      mobileTabs.forEach(function (tab, i) {
        var isActive = i === index;
        var panel = mobilePanels[i];
        if (isActive) {
          // Check if this panel is already open
          var wasOpen = panel.classList.contains('is-open');
          if (wasOpen) {
            // Close it
            panel.classList.remove('is-open');
            panel.setAttribute('aria-hidden', 'true');
            panel.setAttribute('hidden', '');
            tab.setAttribute('aria-selected', 'false');
          } else {
            // Close all other panels first
            mobilePanels.forEach(function (p, pi) {
              if (pi !== i) {
                p.classList.remove('is-open');
                p.setAttribute('aria-hidden', 'true');
                p.setAttribute('hidden', '');
                mobileTabs[pi].setAttribute('aria-selected', 'false');
              }
            });
            // Open this panel
            panel.classList.add('is-open');
            panel.removeAttribute('hidden');
            panel.setAttribute('aria-hidden', 'false');
            tab.setAttribute('aria-selected', 'true');
          }
        }
      });
    }

    // Desktop tab handlers
    desktopTabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        if (!isMobile) {
          activateDesktopTab(index);
        }
      });

      tab.addEventListener('keydown', function (event) {
        if (isMobile) return;
        var newIndex = index;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          event.preventDefault();
          newIndex = (index + 1) % desktopTabs.length;
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault();
          newIndex = (index - 1 + desktopTabs.length) % desktopTabs.length;
        } else if (event.key === 'Home') {
          event.preventDefault();
          newIndex = 0;
        } else if (event.key === 'End') {
          event.preventDefault();
          newIndex = desktopTabs.length - 1;
        } else {
          return;
        }
        activateDesktopTab(newIndex);
        desktopTabs[newIndex].focus();
      });
    });

    // Mobile tab handlers
    mobileTabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        if (isMobile) {
          activateMobileTab(index);
        }
      });

      tab.addEventListener('keydown', function (event) {
        if (!isMobile) return;
        var newIndex = index;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          event.preventDefault();
          newIndex = (index + 1) % mobileTabs.length;
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault();
          newIndex = (index - 1 + mobileTabs.length) % mobileTabs.length;
        } else if (event.key === 'Home') {
          event.preventDefault();
          newIndex = 0;
        } else if (event.key === 'End') {
          event.preventDefault();
          newIndex = mobileTabs.length - 1;
        } else {
          return;
        }
        activateMobileTab(newIndex);
        mobileTabs[newIndex].focus();
      });
    });

    // Handle resize to switch between desktop/mobile mode
    var resizeHandler = function () {
      var newIsMobile = window.matchMedia('(max-width: 767px)').matches;
      if (newIsMobile !== isMobile) {
        isMobile = newIsMobile;
        // Reset all states on resize
        desktopTabs.forEach(function (tab, i) {
          tab.setAttribute('aria-selected', i === 0);
          if (desktopPanels[i]) {
            desktopPanels[i].setAttribute('aria-hidden', i !== 0);
            if (i === 0) {
              desktopPanels[i].removeAttribute('hidden');
            } else {
              desktopPanels[i].setAttribute('hidden', '');
            }
          }
        });
        mobileTabs.forEach(function (tab, i) {
          tab.setAttribute('aria-selected', 'false');
          if (mobilePanels[i]) {
            mobilePanels[i].classList.remove('is-open');
            mobilePanels[i].setAttribute('aria-hidden', 'true');
            mobilePanels[i].setAttribute('hidden', '');
          }
        });
      }
    };

    window.addEventListener('resize', resizeHandler);
  }

  // Cursor-aware liquid ripple for buttons
  function initLiquidRipple() {
    var buttons = document.querySelectorAll('.liquid-btn');
    if (!buttons.length) {
      return;
    }

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      return;
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('pointerenter', function (e) {
        var rect = btn.getBoundingClientRect();
        var rx = e.clientX - rect.left;
        var ry = e.clientY - rect.top;
        btn.style.setProperty('--rx', rx + 'px');
        btn.style.setProperty('--ry', ry + 'px');
      });

      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        var rx = e.clientX - rect.left;
        var ry = e.clientY - rect.top;
        btn.style.setProperty('--rx', rx + 'px');
        btn.style.setProperty('--ry', ry + 'px');
      });
    });
  }

  // Active-section pill in the sticky navbar (scroll-spy)
  function initNavScrollSpy() {
    var nav = document.querySelector('.site-nav');
    if (!nav) {
      return;
    }

    var links = Array.prototype.slice.call(nav.querySelectorAll('.site-nav-link'));
    if (!links.length) {
      return;
    }

    // Resolve every navbar href to its section, keeping navbar order:
    // WORK (#shipped-work), AUDITS (#writing), STACK (#philosophy), CONTACT (#contact).
    var sections = links.map(function (link) {
      var href = link.getAttribute('href') || '';
      if (href.charAt(0) !== '#' || href.length < 2) {
        return null;
      }
      return document.getElementById(href.slice(1));
    });

    var hasSections = sections.some(function (section) {
      return section !== null;
    });
    if (!hasSections) {
      return;
    }

    var activeLink = null;
    var intersecting = [];
    var lockedUntil = 0;
    var frame = 0;

    function setActive(link) {
      if (link === activeLink) {
        return;
      }
      activeLink = link;
      links.forEach(function (item) {
        var isActive = item === link;
        item.classList.toggle('is-active', isActive);
        if (isActive) {
          item.setAttribute('aria-current', 'location');
        } else {
          item.removeAttribute('aria-current');
        }
      });
    }

    function scrollY() {
      return window.pageYOffset || document.documentElement.scrollTop || 0;
    }

    function atHeroTop() {
      return scrollY() <= 1;
    }

    function atPageBottom() {
      var doc = document.documentElement;
      return scrollY() + window.innerHeight >= doc.scrollHeight - 2;
    }

    function resolveActive() {
      if (Date.now() < lockedUntil) {
        return;
      }
      // Back at the hero top: no section is active.
      if (atHeroTop()) {
        setActive(null);
        return;
      }
      // Bottom of the page: CONTACT wins even if the observer band misses the footer.
      if (atPageBottom()) {
        setActive(links[links.length - 1]);
        return;
      }
      // Otherwise highlight the first section inside the observer band.
      for (var i = 0; i < sections.length; i += 1) {
        if (sections[i] && intersecting.indexOf(sections[i]) !== -1) {
          setActive(links[i]);
          return;
        }
      }
    }

    function requestResolve() {
      if (frame) {
        return;
      }
      frame = window.requestAnimationFrame(function () {
        frame = 0;
        resolveActive();
      });
    }

    // Instant feedback on click; the short lock keeps the pill from flickering
    // through intermediate sections during the smooth scroll.
    links.forEach(function (link) {
      link.addEventListener('click', function () {
        lockedUntil = Date.now() + 700;
        setActive(link);
        window.setTimeout(function () {
          lockedUntil = 0;
          resolveActive();
        }, 720);
      });
    });

    window.addEventListener('scroll', requestResolve, { passive: true });
    window.addEventListener('resize', requestResolve);

    if (!('IntersectionObserver' in window)) {
      return;
    }

    var header = document.querySelector('.site-header');
    var headerHeight = header ? header.offsetHeight : 64;
    var topOffset = Math.round(headerHeight + 8);

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var position = intersecting.indexOf(entry.target);
        if (entry.isIntersecting && position === -1) {
          intersecting.push(entry.target);
        } else if (!entry.isIntersecting && position !== -1) {
          intersecting.splice(position, 1);
        }
      });
      resolveActive();
    }, {
      rootMargin: '-' + topOffset + 'px 0px -45% 0px',
      threshold: 0
    });

    sections.forEach(function (section) {
      if (section) {
        observer.observe(section);
      }
    });

    resolveActive();
  }

  // Cursor-tracking studio spotlight for .card-3d surfaces (fine pointers only)
  function initCardSpotlight() {
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduceMotion) {
      return;
    }

    var cards = document.querySelectorAll('.card-3d');
    if (!cards.length) {
      return;
    }

    var frame = 0;
    var pending = null;

    function applySpotlight() {
      frame = 0;
      if (!pending) {
        return;
      }
      var card = pending.card;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (pending.x - rect.left) + 'px');
      card.style.setProperty('--my', (pending.y - rect.top) + 'px');
      pending = null;
    }

    cards.forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        pending = { card: card, x: event.clientX, y: event.clientY };
        if (!frame) {
          frame = window.requestAnimationFrame(applySpotlight);
        }
      });

      card.addEventListener('pointerleave', function () {
        pending = null;
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
      });
    });
  }

  function initPortfolio() {
    initModalTriggers();
    initCopyEmail();
    initScrollReveal();
    initShowcaseTabs();
    initLiquidRipple();
    initNavScrollSpy();
    initCardSpotlight();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortfolio);
  } else {
    initPortfolio();
  }
})();