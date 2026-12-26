export function setupMobileMenu() {
  const menuBtn = document.getElementById('menu-toggle');
  const navTabs = document.getElementById('nav-tabs');

  if (menuBtn && navTabs) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      navTabs.classList.toggle('is-active');
    });

    document.addEventListener('click', (e) => {
      if (!navTabs.contains(e.target) && !menuBtn.contains(e.target)) {
        navTabs.classList.remove('is-active');
      }
    });
  }
}

export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
  }
}

export function closeModalOutside(event, modalId) {
  if (event.target === document.getElementById(modalId)) {
    closeModal(modalId);
  }
}

export function setupContactForm() {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('contact-form-status');
  const submitBtn = document.getElementById('contact-submit-btn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (statusEl) {
      statusEl.textContent = '';
      statusEl.className = 'form-status';
    }
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    try {
      const payload = new URLSearchParams(new FormData(form));
      const response = await fetch(form.action, {
        method: 'POST',
        body: payload
      });

      let result = null;
      try {
        result = await response.json();
      } catch {
        // Ignore JSON parse errors if response is opaque
      }

      if (response.ok && (!result || result.status !== 'error')) {
        form.reset();
        if (statusEl) {
          statusEl.textContent = 'Thank you! Your message has been sent.';
          statusEl.classList.add('success');
        }
      } else {
        throw new Error(result?.message || 'Submission failed');
      }
    } catch (err) {
      console.error('Contact form error:', err);
      if (statusEl) {
        statusEl.textContent = 'Could not send right now. Please email vermavk@tcd.ie directly.';
        statusEl.classList.add('error');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Message';
      }
    }
  });
}