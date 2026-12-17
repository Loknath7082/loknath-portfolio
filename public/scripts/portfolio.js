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

  function initPortfolio() {
    initModalTriggers();
    initCopyEmail();
    initScrollReveal();
    initShowcaseTabs();
    initLiquidRipple();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortfolio);
  } else {
    initPortfolio();
  }
})();