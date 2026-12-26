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

export function openVideoModal(embedUrl, title = 'Video Presentation', watchUrl = '') {
  const titleEl = document.getElementById('video-modal-title');
  const iframe = document.getElementById('video-modal-iframe');
  const externalLink = document.getElementById('video-modal-external');

  if (titleEl) {
    titleEl.innerHTML = `<i class="fa-brands fa-youtube" style="color: #ff0000;"></i> `;
    titleEl.appendChild(document.createTextNode(title));
  }
  if (iframe) {
    iframe.src = embedUrl;
  }
  if (externalLink) {
    externalLink.href = watchUrl || embedUrl;
    externalLink.style.display = watchUrl || embedUrl ? 'flex' : 'none';
  }

  openModal('video-modal');
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    if (modalId === 'video-modal') {
      const iframe = document.getElementById('video-modal-iframe');
      if (iframe) iframe.src = '';
    }
    modal.style.display = 'none';
    const anyOpen = Array.from(document.querySelectorAll('.modal-overlay'))
      .some((m) => m.style.display === 'flex');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }
}

export function closeModalOutside(event, modalId) {
  if (event.target === document.getElementById(modalId)) {
    closeModal(modalId);
  }
}

let lightboxItems = [];
let lightboxIndex = 0;

function renderLightboxSlide() {
  const img = document.getElementById('lightbox-img');
  const caption = document.getElementById('lightbox-caption-text');
  const counter = document.getElementById('lightbox-counter');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  if (!img || lightboxItems.length === 0) return;

  const item = lightboxItems[lightboxIndex];
  img.src = item.src;
  img.alt = item.alt || item.caption || 'Project image';
  if (caption) caption.textContent = item.caption || item.alt || '';
  if (counter) {
    counter.textContent = lightboxItems.length > 1 ? `${lightboxIndex + 1} / ${lightboxItems.length}` : '';
  }

  const showNav = lightboxItems.length > 1;
  if (prevBtn) prevBtn.style.display = showNav ? 'flex' : 'none';
  if (nextBtn) nextBtn.style.display = showNav ? 'flex' : 'none';
}

export function openLightbox(items, startIndex = 0) {
  if (!Array.isArray(items) || items.length === 0) return;
  lightboxItems = items;
  lightboxIndex = Math.max(0, Math.min(startIndex, items.length - 1));
  renderLightboxSlide();
  openModal('image-lightbox-modal');
}

function stepLightbox(delta) {
  if (lightboxItems.length < 2) return;
  lightboxIndex = (lightboxIndex + delta + lightboxItems.length) % lightboxItems.length;
  renderLightboxSlide();
}

export function setupModalAccessibility() {
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(-1); });
  if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(1); });

  document.addEventListener('keydown', (e) => {
    const lightbox = document.getElementById('image-lightbox-modal');
    const isLightboxOpen = lightbox && lightbox.style.display === 'flex';

    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay').forEach((modal) => {
        if (modal.style.display === 'flex') {
          closeModal(modal.id);
        }
      });
    } else if (isLightboxOpen && e.key === 'ArrowLeft') {
      stepLightbox(-1);
    } else if (isLightboxOpen && e.key === 'ArrowRight') {
      stepLightbox(1);
    }
  });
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