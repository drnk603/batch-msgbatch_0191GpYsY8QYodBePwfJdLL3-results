(function() {
  'use strict';

  const STATE = {
    burgerOpen: false,
    formSubmitting: false,
    initialized: false
  };

  const SELECTORS = {
    header: '.l-header',
    burgerToggle: '.navbar-toggler',
    navCollapse: '.navbar-collapse',
    navLinks: '.nav-link',
    forms: '.c-form, .needs-validation',
    scrollTopBtn: '.scroll-to-top',
    modalTriggers: '[data-modal]',
    modalClose: '[data-modal-close]',
    privacyLinks: 'a[href*="privacy"]'
  };

  const PATTERNS = {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    phone: /^[\d\s\+\-\(\)]{10,20}$/,
    name: /^[a-zA-ZÀ-ÿ\s\-']{2,50}$/,
    text: /^.{2,500}$/,
    message: /^.{10,1000}$/
  };

  const MESSAGES = {
    required: 'Dit veld is verplicht',
    emailInvalid: 'Voer een geldig e-mailadres in',
    phoneInvalid: 'Voer een geldig telefoonnummer in',
    nameInvalid: 'Voer een geldige naam in (2-50 tekens)',
    messageShort: 'Bericht moet minimaal 10 tekens bevatten',
    privacyRequired: 'U moet akkoord gaan met het privacybeleid',
    networkError: 'Netwerkfout. Probeer het later opnieuw',
    success: 'Uw bericht is succesvol verzonden!',
    sending: 'Verzenden...'
  };

  function init() {
    if (STATE.initialized) return;
    STATE.initialized = true;

    initBurgerMenu();
    initSmoothScroll();
    initScrollSpy();
    initForms();
    initScrollToTop();
    initModals();
    initPrivacyModal();
    initAccordion();
  }

  function initBurgerMenu() {
    const toggle = document.querySelector(SELECTORS.burgerToggle);
    const collapse = document.querySelector(SELECTORS.navCollapse);
    const navLinks = document.querySelectorAll(SELECTORS.navLinks);

    if (!toggle || !collapse) return;

    const open = () => {
      STATE.burgerOpen = true;
      collapse.classList.add('show');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('u-no-scroll');
    };

    const close = () => {
      STATE.burgerOpen = false;
      collapse.classList.remove('show');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('u-no-scroll');
    };

    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      STATE.burgerOpen ? close() : open();
    });

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth < 1024) close();
      });
    });

    document.addEventListener('click', (e) => {
      if (STATE.burgerOpen && !collapse.contains(e.target) && !toggle.contains(e.target)) {
        close();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && STATE.burgerOpen) close();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && STATE.burgerOpen) close();
    });
  }

  function initSmoothScroll() {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;

      const href = link.getAttribute('href');
      if (!href || href === '#' || href === '#!') return;

      const targetId = href.substring(1);
      const target = document.getElementById(targetId);
      if (!target) return;

      e.preventDefault();

      const header = document.querySelector(SELECTORS.header);
      const offset = header ? header.offsetHeight : 80;
      const top = target.getBoundingClientRect().top + window.pageYOffset - offset;

      window.scrollTo({
        top: top,
        behavior: 'smooth'
      });

      if (target.hasAttribute('tabindex')) {
        target.focus();
      } else {
        target.setAttribute('tabindex', '-1');
        target.focus();
        target.removeAttribute('tabindex');
      }
    });
  }

  function initScrollSpy() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll(SELECTORS.navLinks);
    if (!sections.length || !navLinks.length) return;

    const onScroll = () => {
      const scrollPos = window.pageYOffset + 100;

      sections.forEach(section => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        const id = section.getAttribute('id');

        if (scrollPos >= top && scrollPos < top + height) {
          navLinks.forEach(link => {
            link.classList.remove('active');
            link.removeAttribute('aria-current');
            if (link.getAttribute('href') === `#${id}`) {
              link.classList.add('active');
              link.setAttribute('aria-current', 'page');
            }
          });
        }
      });
    };

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          onScroll();
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  function initForms() {
    const forms = document.querySelectorAll(SELECTORS.forms);
    forms.forEach(form => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleFormSubmit(form);
      });
    });
  }

  function handleFormSubmit(form) {
    if (STATE.formSubmitting) return;

    clearFormErrors(form);
    const isValid = validateForm(form);

    if (!isValid) {
      form.classList.add('was-validated');
      return;
    }

    const submitBtn = form.querySelector('[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : '';

    STATE.formSubmitting = true;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${MESSAGES.sending}`;
    }

    const formData = new FormData(form);
    const data = {};
    formData.forEach((value, key) => {
      data[key] = sanitizeInput(value);
    });

    setTimeout(() => {
      fetch('/process.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      .then(response => response.json())
      .then(result => {
        if (result.success) {
          showNotification(MESSAGES.success, 'success');
          setTimeout(() => {
            window.location.href = '/thank_you.html';
          }, 1000);
        } else {
          showNotification(result.message || MESSAGES.networkError, 'danger');
        }
      })
      .catch(() => {
        showNotification(MESSAGES.networkError, 'danger');
      })
      .finally(() => {
        STATE.formSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      });
    }, 800);
  }

  function validateForm(form) {
    let isValid = true;

    const firstName = form.querySelector('#firstName, #contactName');
    const lastName = form.querySelector('#lastName');
    const email = form.querySelector('#email, #contactEmail');
    const phone = form.querySelector('#phone, #contactPhone');
    const subject = form.querySelector('#contactSubject');
    const message = form.querySelector('#message, #contactMessage');
    const privacy = form.querySelector('#privacy, #contactPrivacy');

    if (firstName && !validateField(firstName, PATTERNS.name, MESSAGES.nameInvalid)) {
      isValid = false;
    }

    if (lastName && !validateField(lastName, PATTERNS.name, MESSAGES.nameInvalid)) {
      isValid = false;
    }

    if (email && !validateField(email, PATTERNS.email, MESSAGES.emailInvalid)) {
      isValid = false;
    }

    if (phone && phone.hasAttribute('required') && !validateField(phone, PATTERNS.phone, MESSAGES.phoneInvalid)) {
      isValid = false;
    }

    if (subject && !validateField(subject, PATTERNS.text, MESSAGES.required)) {
      isValid = false;
    }

    if (message && !validateField(message, PATTERNS.message, MESSAGES.messageShort)) {
      isValid = false;
    }

    if (privacy && !privacy.checked) {
      showFieldError(privacy, MESSAGES.privacyRequired);
      isValid = false;
    }

    return isValid;
  }

  function validateField(field, pattern, errorMsg) {
    const value = field.value.trim();

    if (field.hasAttribute('required') && !value) {
      showFieldError(field, MESSAGES.required);
      return false;
    }

    if (value && !pattern.test(value)) {
      showFieldError(field, errorMsg);
      return false;
    }

    clearFieldError(field);
    return true;
  }

  function showFieldError(field, message) {
    field.classList.add('is-invalid');
    field.classList.add('has-error');

    let feedback = field.parentElement.querySelector('.invalid-feedback');
    if (!feedback) {
      feedback = document.createElement('div');
      feedback.className = 'invalid-feedback';
      field.parentElement.appendChild(feedback);
    }
    feedback.textContent = message;
    feedback.style.display = 'block';
  }

  function clearFieldError(field) {
    field.classList.remove('is-invalid');
    field.classList.remove('has-error');
    const feedback = field.parentElement.querySelector('.invalid-feedback');
    if (feedback) {
      feedback.style.display = 'none';
    }
  }

  function clearFormErrors(form) {
    const fields = form.querySelectorAll('.is-invalid, .has-error');
    fields.forEach(field => clearFieldError(field));
    form.classList.remove('was-validated');
  }

  function sanitizeInput(value) {
    if (typeof value !== 'string') return value;
    return value.trim().replace(/[<>]/g, '');
  }

  function showNotification(message, type) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;min-width:250px;max-width:350px;';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `alert alert-${type} alert-dismissible fade show`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `${message}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>`;
    container.appendChild(toast);

    const closeBtn = toast.querySelector('.btn-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 150);
      });
    }

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 150);
    }, 5000);
  }

  function initScrollToTop() {
    let btn = document.querySelector(SELECTORS.scrollTopBtn);

    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'scroll-to-top';
      btn.setAttribute('aria-label', 'Scroll naar boven');
      btn.innerHTML = '↑';
      btn.style.cssText = 'position:fixed;bottom:20px;right:20px;width:48px;height:48px;border-radius:50%;background:var(--color-primary);color:#fff;border:none;cursor:pointer;opacity:0;visibility:hidden;transition:all 0.3s;z-index:999;font-size:24px;';
      document.body.appendChild(btn);
    }

    const toggleBtn = () => {
      if (window.pageYOffset > 300) {
        btn.style.opacity = '1';
        btn.style.visibility = 'visible';
      } else {
        btn.style.opacity = '0';
        btn.style.visibility = 'hidden';
      }
    };

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          toggleBtn();
          ticking = false;
        });
        ticking = true;
      }
    });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function initModals() {
    const triggers = document.querySelectorAll(SELECTORS.modalTriggers);
    const closeButtons = document.querySelectorAll(SELECTORS.modalClose);

    triggers.forEach(trigger => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        const modalId = trigger.getAttribute('data-modal');
        const modal = document.getElementById(modalId);
        if (modal) openModal(modal);
      });
    });

    closeButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const modal = btn.closest('.modal');
        if (modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openModal = document.querySelector('.modal.is-open');
        if (openModal) closeModal(openModal);
      }
    });
  }

  function openModal(modal) {
    modal.classList.add('is-open');
    document.body.classList.add('u-no-scroll');
    createBackdrop();
  }

  function closeModal(modal) {
    modal.classList.remove('is-open');
    document.body.classList.remove('u-no-scroll');
    removeBackdrop();
  }

  function createBackdrop() {
    let backdrop = document.querySelector('.modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:1050;';
      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', () => {
        const openModal = document.querySelector('.modal.is-open');
        if (openModal) closeModal(openModal);
      });
    }
  }

  function removeBackdrop() {
    const backdrop = document.querySelector('.modal-backdrop');
    if (backdrop) backdrop.remove();
  }

  function initPrivacyModal() {
    const privacyLinks = document.querySelectorAll('a[href*="privacy"], a[href*="cookie"]');
    
    privacyLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (href && (href.includes('privacy.html') || href.includes('cookie_policy.html'))) {
        link.addEventListener('click', (e) => {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            window.location.href = href;
          }
        });
      }
    });
  }

  function initAccordion() {
    const accordionButtons = document.querySelectorAll('.accordion-button');

    accordionButtons.forEach(button => {
      button.addEventListener('click', () => {
        const target = button.getAttribute('data-bs-target');
        const targetId = target ? target.substring(1) : null;
        const collapse = targetId ? document.getElementById(targetId) : null;

        if (!collapse) return;

        const isExpanded = button.getAttribute('aria-expanded') === 'true';

        if (isExpanded) {
          collapse.classList.remove('show');
          button.setAttribute('aria-expanded', 'false');
          button.classList.add('collapsed');
        } else {
          collapse.classList.add('show');
          button.setAttribute('aria-expanded', 'true');
          button.classList.remove('collapsed');
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
