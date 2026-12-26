import {
  loadProjectGalleries,
  PUBLICATION_MODULES,
  PROJECT_MODULES,
  sortTabCards
} from './publications.js';
import { composeTabDocument } from './content-loader.js';

let cachedPublicationsDoc = null;
let cachedProjectsDoc = null;

export async function initResearchThemeView(themeKey) {
  const tasks = [];

  if (!cachedPublicationsDoc) {
    tasks.push(
      loadResearchSourceCache(
        'tabs/publications.html',
        'publications-list',
        PUBLICATION_MODULES,
        (doc) => { cachedPublicationsDoc = doc; },
        'publications'
      )
    );
  }

  if (!cachedProjectsDoc) {
    tasks.push(
      loadResearchSourceCache(
        'tabs/projects.html',
        'projects-list',
        PROJECT_MODULES,
        (doc) => { cachedProjectsDoc = doc; },
        'projects'
      )
    );
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }

  renderThemeCards(themeKey);
}

async function loadResearchSourceCache(baseUrl, listId, moduleUrls, setCache, label) {
  try {
    const doc = await composeTabDocument(baseUrl, listId, moduleUrls);
    sortTabCards(doc, label);
    setCache(doc);
  } catch (e) {
    console.error(`Error prefetching ${label}:`, e);
  }
}

export function filterResearchTheme(themeKey, evt) {
  const section = document.getElementById('research-themes');
  if (!section) return;

  section.querySelectorAll('.filter-controls .filter-btn').forEach((btn) => btn.classList.remove('active'));
  if (evt) evt.currentTarget.classList.add('active');

  renderThemeCards(themeKey);
}

function renderThemeCards(themeKey) {
  const pubDoc = cachedPublicationsDoc;
  const projDoc = cachedProjectsDoc;

  const projectsGroup = document.getElementById('theme-projects-group');
  const projectsList = document.getElementById('theme-projects-list');
  const pubsGroup = document.getElementById('theme-pubs-group');
  const journalsContainer = document.getElementById('theme-journals-container');
  const journalsList = document.getElementById('theme-journals-list');
  const confsContainer = document.getElementById('theme-conferences-container');
  const confsList = document.getElementById('theme-conferences-list');

  if (!projectsList || !journalsList || !confsList) return;

  projectsList.innerHTML = '';
  journalsList.innerHTML = '';
  confsList.innerHTML = '';

  const matchedProjects = projDoc
    ? projDoc.querySelectorAll(`.project-item[data-theme~="${themeKey}"]`)
    : [];
  if (matchedProjects.length > 0) {
    projectsGroup.style.display = 'block';
    matchedProjects.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.style.display = 'block';
      projectsList.appendChild(clone);
    });
    // Load galleries only for the currently visible projects, non-blocking
    loadProjectGalleries(projectsList, true);
  } else {
    projectsGroup.style.display = 'none';
  }

  const matchedJournals = pubDoc
    ? pubDoc.querySelectorAll(`.journal-item[data-theme~="${themeKey}"]`)
    : [];
  if (matchedJournals.length > 0) {
    journalsContainer.style.display = 'block';
    matchedJournals.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.style.display = 'block';
      journalsList.appendChild(clone);
    });
  } else {
    journalsContainer.style.display = 'none';
  }

  const matchedConfs = pubDoc
    ? pubDoc.querySelectorAll(`.conf-item[data-theme~="${themeKey}"]`)
    : [];
  if (matchedConfs.length > 0) {
    confsContainer.style.display = 'block';
    matchedConfs.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.style.display = 'block';
      confsList.appendChild(clone);
    });
  } else {
    confsContainer.style.display = 'none';
  }

  pubsGroup.style.display = matchedJournals.length + matchedConfs.length > 0 ? 'block' : 'none';
}