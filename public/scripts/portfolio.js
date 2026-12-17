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
    var tabs = document.querySelectorAll('.project-tab');
    if (!tabs.length) {
      return;
    }

    var panels = document.querySelectorAll('.showcase-panel');

    function activateTab(index) {
      tabs.forEach(function (tab, i) {
        var isActive = i === index;
        tab.setAttribute('aria-selected', isActive);
        if (panels[i]) {
          panels[i].setAttribute('aria-hidden', !isActive);
          // Toggle hidden attribute for CSS display control
          if (isActive) {
            panels[i].removeAttribute('hidden');
          } else {
            panels[i].setAttribute('hidden', '');
          }
        }
      });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateTab(index);
      });

      tab.addEventListener('keydown', function (event) {
        var newIndex = index;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          event.preventDefault();
          newIndex = (index + 1) % tabs.length;
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault();
          newIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
          event.preventDefault();
          newIndex = 0;
        } else if (event.key === 'End') {
          event.preventDefault();
          newIndex = tabs.length - 1;
        } else {
          return;
        }
        activateTab(newIndex);
        tabs[newIndex].focus();
      });
    });
  }

  function initPortfolio() {
    initModalTriggers();
    initCopyEmail();
    initScrollReveal();
    initShowcaseTabs();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortfolio);
  } else {
    initPortfolio();
  }
})();
