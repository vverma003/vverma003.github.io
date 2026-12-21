import { fetchHtmlModules } from './content-loader.js';

export const PUBLICATION_MODULES = [
  'tabs/publications/journals-sci.html',
  'tabs/publications/journals-scopus.html',
  'tabs/publications/journals-working.html',
  'tabs/publications/conferences-international.html',
  'tabs/publications/conference-national.html',
  'tabs/publications/codes.html',
  'tabs/publications/dissertation.html'
];

export const PROJECT_MODULES = [
  'tabs/projects/academic.html',
  'tabs/projects/industry.html'
];

export async function loadProjectModules() {
  const projectSection = document.getElementById('projects');
  const listContainer = document.getElementById('projects-list');
  if (!projectSection || !listContainer) return;

  if (listContainer.dataset.loaded === 'true') {
    sortTabCards(document, 'projects');
    filterItems('projects', 'all');
    updateProjectCounts();
    return;
  }

  try {
    const htmlChunks = await fetchHtmlModules(PROJECT_MODULES);

    listContainer.innerHTML = htmlChunks.join('\n');
    listContainer.dataset.loaded = 'true';
    sortTabCards(document, 'projects');
    filterItems('projects', 'all');
    updateProjectCounts();
    await loadProjectGalleries();
  } catch (err) {
    console.error('Error loading project modules:', err);
    listContainer.innerHTML = '<p class="desc">Unable to load projects right now.</p>';
  }
}

export function updateProjectCounts() {
  const cards = Array.from(document.querySelectorAll('#projects-list .project-item'));
  const counts = {
    all: cards.length,
    academic: cards.filter((card) => card.dataset.category === 'academic').length,
    industrial: cards.filter((card) => card.dataset.category === 'industrial').length
  };

  Object.entries(counts).forEach(([filter, count]) => {
    const countElement = document.getElementById(`count-projects-${filter}`);
    if (countElement) countElement.textContent = `(${count})`;
  });
}

export async function loadProjectGalleries(root = document, initializeSlideshows = true) {
  const projectCards = root.querySelectorAll('.project-item[data-project-folder]');

  await Promise.all(Array.from(projectCards).map(async (card) => {
    const folder = card.dataset.projectFolder;
    const gallery = card.querySelector('.project-gallery');
    if (!folder || !gallery) return;

    try {
      const response = await fetch(`${folder}/index.json`);
      if (!response.ok) return;

      const items = await response.json();
      if (!Array.isArray(items) || items.length === 0) return;

      const ownerDocument = card.ownerDocument;
      const slideshow = ownerDocument.createElement('div');
      slideshow.className = 'project-slideshow';

      items.forEach((item, index) => {
        const slide = ownerDocument.createElement('figure');
        slide.className = `project-slide${index === 0 ? ' active' : ''}`;

        const image = ownerDocument.createElement('img');
        image.src = `${folder}/${encodeURI(item.src)}`;
        image.alt = item.alt || item.caption || '';
        image.loading = 'lazy';
        slide.appendChild(image);

        if (item.caption) {
          const caption = ownerDocument.createElement('figcaption');
          caption.textContent = item.caption;
          slide.appendChild(caption);
        }

        slideshow.appendChild(slide);
      });

      gallery.replaceChildren(slideshow);
      gallery.classList.add('has-items');
      if (initializeSlideshows) initProjectSlideshows(gallery);
    } catch (err) {
      console.warn(`Unable to load project gallery from ${folder}`, err);
    }
  }));
}

const initializedProjectGalleries = new WeakSet();

export function initProjectSlideshows(root = document) {
  const galleries = [];
  if (root.nodeType === 1 && root.matches('.project-gallery.has-items')) {
    galleries.push(root);
  }
  root.querySelectorAll('.project-gallery.has-items').forEach((gallery) => galleries.push(gallery));

  galleries.forEach((gallery) => {
    if (initializedProjectGalleries.has(gallery)) return;

    const slides = Array.from(gallery.querySelectorAll('.project-slide'));
    if (slides.length === 0) return;
    initializedProjectGalleries.add(gallery);

    const slideshow = gallery.querySelector('.project-slideshow');
    let activeIndex = 0;
    let timer;

    const showSlide = (index) => {
      activeIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        slide.classList.toggle('active', slideIndex === activeIndex);
      });
      gallery.querySelectorAll('.project-slide-dot').forEach((dot, dotIndex) => {
        dot.classList.toggle('active', dotIndex === activeIndex);
        dot.setAttribute('aria-current', dotIndex === activeIndex ? 'true' : 'false');
      });
    };

    const startTimer = () => {
      if (slides.length < 2) return;
      window.clearInterval(timer);
      timer = window.setInterval(() => showSlide(activeIndex + 1), 5000);
    };

    if (slides.length > 1) {
      let dots = slideshow.querySelector('.project-slide-dots');
      if (!dots) {
        dots = document.createElement('div');
        dots.className = 'project-slide-dots';
        slides.forEach((_, index) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = `project-slide-dot${index === 0 ? ' active' : ''}`;
          dot.setAttribute('aria-label', `Show project image ${index + 1}`);
          dot.setAttribute('aria-current', index === 0 ? 'true' : 'false');
          dots.appendChild(dot);
        });
        slideshow.append(dots);
      }

      dots.querySelectorAll('.project-slide-dot').forEach((dot, index) => {
        dot.addEventListener('click', () => {
          showSlide(index);
          startTimer();
        });
      });
    }

    gallery.addEventListener('mouseenter', () => window.clearInterval(timer));
    gallery.addEventListener('mouseleave', startTimer);
    gallery.addEventListener('focusin', () => window.clearInterval(timer));
    gallery.addEventListener('focusout', startTimer);
    startTimer();
  });
}

export async function loadPublicationModules() {
  const pubSection = document.getElementById('publications');
  const listContainer = document.getElementById('publications-list');
  if (!pubSection || !listContainer) return;

  // Avoid duplicating cards if the user switches away and back to Publications
  if (listContainer.dataset.loaded === 'true') {
    updatePublicationCounts();
    selectPublicationType('journals');
    return;
  }

  try {
    const htmlChunks = await fetchHtmlModules(PUBLICATION_MODULES);

    listContainer.innerHTML = htmlChunks.join('\n');
    listContainer.dataset.loaded = 'true';

    // Ensure non-journal items start hidden before initial filter/sort
    listContainer
      .querySelectorAll('.conf-item, .code-item, .dissertation-item')
      .forEach((item) => (item.style.display = 'none'));

    updatePublicationCounts();
    selectPublicationType('journals');
  } catch (err) {
    console.error('Error loading publication modules:', err);
    listContainer.innerHTML = '<p class="desc">Unable to load publications right now.</p>';
  }
}

export function filterItems(sectionId, filterGroup, evt) {
  const section = document.getElementById(sectionId);
  if (!section) return;

  section.querySelectorAll('.filter-btn').forEach((btn) => btn.classList.remove('active'));
  if (evt) {
    evt.currentTarget.classList.add('active');
  } else {
    section.querySelector(`.filter-btn[data-filter="${filterGroup}"]`)?.classList.add('active');
  }

  section.querySelectorAll('.project-item').forEach((item) => {
    const itemCat = item.getAttribute('data-category');
    item.style.display = filterGroup === 'all' || itemCat === filterGroup ? 'block' : 'none';
  });
}

export function sortProjectsByYear(root = document) {
  const projectSection = root.getElementById ? root.getElementById('projects') : root;
  const listContainer = (root.getElementById ? root.getElementById('projects-list') : null) || projectSection;
  if (!projectSection || !listContainer) return;

  const projectCards = Array.from(projectSection.querySelectorAll('.project-item'));

  projectCards.sort((a, b) => {
    const getTime = (card) => {
      const dataDate = card.getAttribute('data-date');
      if (dataDate) return new Date(dataDate).getTime();

      const dateText = card.querySelector('.date-inline')?.textContent?.trim() || '';
      const startDateStr = dateText.split('-')[0].trim();
      const parsedDate = new Date(startDateStr);

      if (!isNaN(parsedDate.getTime())) return parsedDate.getTime();

      const yearMatch = dateText.match(/\b(19|20)\d{2}\b/);
      return yearMatch ? new Date(parseInt(yearMatch[0], 10), 0, 1).getTime() : 0;
    };

    return getTime(b) - getTime(a);
  });

  projectCards.forEach((card) => listContainer.appendChild(card));
}

export function sortPublicationsByYear(root = document) {
  const pubSection = root.getElementById ? root.getElementById('publications') : root;
  const listContainer = (root.getElementById ? root.getElementById('publications-list') : null) || pubSection;
  if (!pubSection || !listContainer) return;

  const pubCards = Array.from(pubSection.querySelectorAll('.pub-item'));

  pubCards.sort((a, b) => {
    const scopeA = a.getAttribute('data-scope');
    const scopeB = b.getAttribute('data-scope');

    if (scopeA === 'working' && scopeB !== 'working') return -1;
    if (scopeA !== 'working' && scopeB === 'working') return 1;

    const getTime = (card) => {
      const dataDate = card.getAttribute('data-date');
      if (dataDate) return new Date(dataDate).getTime();

      const dateText = card.querySelector('.date-inline')?.textContent?.trim() || '';
      const cleanedDateStr = dateText.replace(/-(\d+)/, '');
      const parsedDate = new Date(cleanedDateStr);

      if (!isNaN(parsedDate.getTime())) return parsedDate.getTime();

      const yearOnly = parseInt(dateText, 10);
      return !isNaN(yearOnly) ? new Date(yearOnly, 0, 1).getTime() : 0;
    };

    return getTime(b) - getTime(a);
  });

  pubCards.forEach((card) => listContainer.appendChild(card));
}

export function sortTabCards(root = document, tabName) {
  if (tabName === 'projects') {
    sortProjectsByYear(root);
  } else if (tabName === 'publications') {
    sortPublicationsByYear(root);
  }
}

export function updatePublicationCounts() {
  const pubSection = document.getElementById('publications');
  if (!pubSection) return;

  const setBadge = (id, count) => {
    const el = document.getElementById(id);
    if (el) el.textContent = `(${count})`;
  };

  const journalCards = pubSection.querySelectorAll('.pub-item[data-type="journals"]');
  const conferenceCards = pubSection.querySelectorAll('.pub-item[data-type="conferences"]');
  const codeCards = pubSection.querySelectorAll('.pub-item[data-type="codes"]');
  const dissertationCards = pubSection.querySelectorAll('.pub-item[data-type="dissertation"]');

  setBadge('count-journals', journalCards.length);
  setBadge('count-conferences', conferenceCards.length);
  setBadge('count-codes', codeCards.length);
  setBadge('count-dissertation', dissertationCards.length);

  const sciJournals = pubSection.querySelectorAll('.pub-item[data-type="journals"][data-scope="sci"]');
  const scopusJournals = pubSection.querySelectorAll('.pub-item[data-type="journals"][data-scope="scopus"]');
  const workingJournals = pubSection.querySelectorAll('.pub-item[data-type="journals"][data-scope="working"]');

  setBadge('count-journals-all', journalCards.length);
  setBadge('count-journals-sci', sciJournals.length);
  setBadge('count-journals-scopus', scopusJournals.length);
  setBadge('count-journals-working', workingJournals.length);

  const intConferences = pubSection.querySelectorAll('.pub-item[data-type="conferences"][data-scope="international"]');
  const natConferences = pubSection.querySelectorAll('.pub-item[data-type="conferences"][data-scope="national"]');

  setBadge('count-conferences-all', conferenceCards.length);
  setBadge('count-conferences-international', intConferences.length);
  setBadge('count-conferences-national', natConferences.length);
}

export function selectPublicationType(type, evt) {
  const pubSection = document.getElementById('publications');
  if (!pubSection) return;

  pubSection.querySelectorAll('.filter-controls .filter-btn').forEach((btn) => btn.classList.remove('active'));
  if (evt) evt.currentTarget.classList.add('active');

  const jSub = document.getElementById('journal-subfilters');
  const cSub = document.getElementById('conference-subfilters');
  const allPubs = pubSection.querySelectorAll('.pub-item');

  if (type === 'journals') {
    if (jSub) jSub.style.display = 'flex';
    if (cSub) cSub.style.display = 'none';
    filterJournals('all');
  } else if (type === 'conferences') {
    if (jSub) jSub.style.display = 'none';
    if (cSub) cSub.style.display = 'flex';
    filterConferences('all');
  } else {
    if (jSub) jSub.style.display = 'none';
    if (cSub) cSub.style.display = 'none';

    allPubs.forEach((pub) => {
      pub.style.display = pub.getAttribute('data-type') === type ? 'block' : 'none';
    });
    sortTabCards(document, 'publications');
  }
}

export function filterJournals(scope, evt) {
  const subContainer = document.getElementById('journal-subfilters');
  if (!subContainer) return;

  const btns = subContainer.querySelectorAll('.sub-filter-btn');
  btns.forEach((b) => b.classList.remove('active'));
  if (evt) evt.currentTarget.classList.add('active');
  else if (btns[0]) btns[0].classList.add('active');

  document.querySelectorAll('.conf-item, .code-item, .dissertation-item').forEach((i) => (i.style.display = 'none'));
  document.querySelectorAll('.journal-item').forEach((item) => {
    item.style.display = scope === 'all' || item.getAttribute('data-scope') === scope ? 'block' : 'none';
  });

  sortTabCards(document, 'publications');
}

export function filterConferences(scope, evt) {
  const subContainer = document.getElementById('conference-subfilters');
  if (!subContainer) return;

  const btns = subContainer.querySelectorAll('.sub-filter-btn');
  btns.forEach((b) => b.classList.remove('active'));
  if (evt) evt.currentTarget.classList.add('active');
  else if (btns[0]) btns[0].classList.add('active');

  document.querySelectorAll('.journal-item, .code-item, .dissertation-item').forEach((i) => (i.style.display = 'none'));
  document.querySelectorAll('.conf-item').forEach((item) => {
    item.style.display = scope === 'all' || item.getAttribute('data-scope') === scope ? 'block' : 'none';
  });

  sortTabCards(document, 'publications');
}