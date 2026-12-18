import { loadScholarMetrics } from './modules/metrics.js';
import {
  loadProjectModules,
  loadPublicationModules
} from './modules/publications.js';
import {
  initResearchThemeView,
  setCachedPublicationsHTML,
  setCachedProjectsHTML
} from './modules/research.js';
import { updateBlogCounts } from './modules/blog.js';

export async function loadTab(tabName, evt) {
  const contentArea = document.getElementById('content-area');
  const navTabs = document.getElementById('nav-tabs');

  if (navTabs) {
    navTabs.classList.remove('is-active');
  }

  if (!contentArea) return;

  document.querySelectorAll('.tab-btn').forEach((btn) => btn.classList.remove('active'));
  if (evt && evt.currentTarget) {
    evt.currentTarget.classList.add('active');
  } else {
    const targetBtn = Array.from(document.querySelectorAll('.tab-btn')).find((btn) => {
      const onclickAttr = btn.getAttribute('onclick') || '';
      return onclickAttr.includes(`'${tabName}'`);
    });
    if (targetBtn) targetBtn.classList.add('active');
  }

  if (window.location.hash !== `#${tabName}`) {
    history.pushState({ tab: tabName }, '', `#${tabName}`);
  }

  try {
    const response = await fetch(`tabs/${tabName}.html`);
    if (!response.ok) throw new Error(`Could not load tabs/${tabName}.html`);
    const html = await response.text();

    contentArea.innerHTML = html;

    if (tabName === 'about') {
      setTimeout(loadScholarMetrics, 50);
    } else if (tabName === 'publications') {
      await loadPublicationModules();
      // Cache the populated HTML (with all modular cards) for other views like Research
      setCachedPublicationsHTML(contentArea.innerHTML);
    } else if (tabName === 'projects') {
      await loadProjectModules();
      setCachedProjectsHTML(contentArea.innerHTML);
    } else if (tabName === 'blog') {
      updateBlogCounts();
    } else if (tabName === 'research') {
      initResearchThemeView('public-transport');
    }
  } catch (err) {
    contentArea.innerHTML = `<div class="card"><p style="color:#ef4444;">Error loading tab: ${err.message}</p></div>`;
  }
}

export function handleHashNavigation() {
  const hash = window.location.hash.replace('#', '').trim();
  const validTabs = ['about', 'publications', 'projects', 'research', 'talks', 'blog', 'news'];
  const targetTab = validTabs.includes(hash) ? hash : 'about';
  loadTab(targetTab);
}