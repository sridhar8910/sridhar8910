import { LabsController } from './labs-renderer.js';
import {
  renderContactAndFooter,
  renderExperienceAndCredentials,
  renderGitHubRepos,
  renderHeaderBrand,
  renderHero,
  renderPillars,
  renderProjectModalContent,
  renderProjects,
  renderResumeModalContent,
  renderSkills,
} from './renderers.js';
import { PortfolioStore } from './store.js';
import { StudioController } from './studio.js';
import { formatIstTime, sanitizeUrl } from './utils.js';

const LAB_HASHES = new Set(['architecture', 'api-sandbox', 'rag-demo']);

export function initApp() {
  const store = new PortfolioStore();
  const cleanups = [];
  let toastTimer = null;

  function notify(message, tone = 'info') {
    const toast = document.getElementById('toast-banner');
    if (!toast) return;
    toast.textContent = message;
    toast.dataset.tone = tone;
    toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      toastTimer = null;
    }, 3000);
  }

  async function copyToClipboard(text, label = 'Text') {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = text;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      notify(`${label} copied to clipboard`, 'ok');
    } catch {
      notify(`Unable to copy ${label}. Please copy manually.`, 'warn');
    }
  }

  function applyTheme(themeId) {
    document.documentElement.setAttribute('data-theme', themeId);
    const toggleBtn = document.getElementById('theme-mode-label');
    if (toggleBtn) {
      toggleBtn.textContent = themeId === 'noir-ink' || themeId === 'slate-blueprint' ? 'Light' : 'Dark';
    }
  }

  function openProjectModal(projectId) {
    const project = store.getState().data.projects.find((p) => p.id === projectId);
    const modal = document.getElementById('project-modal');
    if (!project || !modal) return;
    renderProjectModalContent(project);
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeProjectModal() {
    const modal = document.getElementById('project-modal');
    if (modal) modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
  }

  function openResumeModal() {
    const modal = document.getElementById('resume-modal');
    if (!modal) return;
    renderResumeModalContent(store.getState());
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeResumeModal() {
    const modal = document.getElementById('resume-modal');
    if (modal) modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
  }

  function syncLabFromHash(hashString) {
    const id = String(hashString || '').replace(/^#/, '');
    if (LAB_HASHES.has(id)) {
      store.setActiveLab(id);
    }
  }

  function jumpToSection(hash) {
    syncLabFromHash(hash);
    const el = document.querySelector(hash) || document.getElementById('workbench-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const labs = new LabsController(store, notify);
  const studio = new StudioController(store, {
    notify,
    openResume: openResumeModal,
    jumpToSection,
  });

  function renderAll(state, changedKeys = ['all']) {
    const all = changedKeys.includes('all') || changedKeys.includes('data');
    if (all || changedKeys.includes('theme')) {
      applyTheme(state.theme);
    }
    if (all) {
      renderHeaderBrand(state);
      renderHero(state);
      renderPillars(state);
      labs.renderAll(state);
      renderProjects(state);
      renderGitHubRepos(state);
      renderSkills(state);
      renderExperienceAndCredentials(state);
      renderContactAndFooter(state);
      studio.renderStudio();
      return;
    }
    if (changedKeys.includes('roleLens')) {
      renderHero(state);
      renderPillars(state);
      renderProjects(state);
      renderSkills(state);
    }
    if (changedKeys.includes('lab')) {
      labs.renderWorkbenchChrome(state);
    }
    if (changedKeys.includes('architecture')) {
      labs.renderArchitecture(state);
    }
    if (changedKeys.includes('projects')) {
      renderProjects(state);
    }
    if (changedKeys.includes('skills')) {
      renderSkills(state);
    }
    if (changedKeys.includes('github')) {
      renderGitHubRepos(state);
      const ghStat = document.getElementById('hero-gh-stat');
      if (ghStat && state.github.status === 'ready' && state.github.profile) {
        ghStat.textContent = `${state.github.profile.publicRepos} Public Repos`;
      }
    }
    if (changedKeys.includes('theme')) {
      studio.renderStudio();
    }
  }

  const unsubscribe = store.subscribe(renderAll);
  cleanups.push(unsubscribe);

  // Delegated click handler
  const onDocumentClick = (e) => {
    const hashAnchor = e.target.closest('a[href^="#"]');
    if (hashAnchor) {
      const hash = hashAnchor.getAttribute('href');
      if (hash && LAB_HASHES.has(hash.slice(1))) {
        syncLabFromHash(hash);
      }
    }

    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      case 'toggle-paper-ink': {
        const cur = store.getState().theme;
        const next = cur === 'noir-ink' ? 'swiss-paper' : 'noir-ink';
        store.setTheme(next);
        notify(next === 'noir-ink' ? 'Noir Ink (Dark)' : 'Swiss Paper (Light)', 'ok');
        break;
      }
      case 'set-theme': {
        store.setTheme(target.dataset.themeId);
        notify('Theme applied', 'ok');
        break;
      }
      case 'set-role-lens': {
        store.setRoleLens(target.dataset.roleId);
        break;
      }
      case 'set-active-lab': {
        store.setActiveLab(target.dataset.labId);
        break;
      }
      case 'select-arch': {
        store.setActiveArchitecture(target.dataset.archId);
        break;
      }
      case 'select-arch-node': {
        store.setActiveArchitecture(target.dataset.archId, target.dataset.nodeId);
        break;
      }
      case 'simulate-arch-flow': {
        labs.simulateArchitectureFlow();
        break;
      }
      case 'execute-api-sandbox': {
        labs.executeApiSandbox();
        break;
      }
      case 'copy-curl': {
        copyToClipboard(labs.buildCurlCommand(), 'cURL command');
        break;
      }
      case 'fill-rag-preset': {
        labs.runRagQuery(target.dataset.query || '');
        break;
      }
      case 'set-project-cat': {
        store.setProjectFilter({ category: target.dataset.category });
        break;
      }
      case 'clear-project-filters': {
        const input = document.getElementById('project-search-input');
        if (input) input.value = '';
        store.setProjectFilter({ category: 'all', search: '' });
        break;
      }
      case 'open-project-modal': {
        openProjectModal(target.dataset.projectId);
        break;
      }
      case 'close-project-modal': {
        closeProjectModal();
        break;
      }
      case 'set-skill-group': {
        store.setSkillFilter({ group: target.dataset.group });
        break;
      }
      case 'refresh-github': {
        store.syncGitHub(true);
        break;
      }
      case 'open-studio': {
        studio.openStudio();
        break;
      }
      case 'close-studio': {
        studio.closeStudio();
        break;
      }
      case 'studio-tab': {
        studio.setStudioTab(target.dataset.tab);
        break;
      }
      case 'studio-delete-project': {
        store.deleteProject(target.dataset.id);
        notify('Project removed', 'info');
        studio.renderStudio();
        break;
      }
      case 'studio-delete-skill': {
        store.deleteSkill(target.dataset.id);
        notify('Skill removed', 'info');
        studio.renderStudio();
        break;
      }
      case 'studio-download-json': {
        studio.downloadPortfolioJson();
        break;
      }
      case 'studio-copy-json': {
        copyToClipboard(store.exportJson(), 'portfolio.json');
        break;
      }
      case 'studio-reset-defaults': {
        store.resetToDefaults();
        notify('Restored repository defaults', 'ok');
        studio.renderStudio();
        break;
      }
      case 'open-palette': {
        studio.openPalette();
        break;
      }
      case 'close-palette': {
        studio.closePalette();
        break;
      }
      case 'run-cmd': {
        const idx = Number(target.dataset.cmdIndex);
        const cmds = studio.getFilteredCommands();
        if (cmds[idx]) {
          studio.closePalette();
          cmds[idx].run();
        }
        break;
      }
      case 'open-resume': {
        openResumeModal();
        break;
      }
      case 'close-resume': {
        closeResumeModal();
        break;
      }
      case 'print-resume': {
        window.print();
        break;
      }
      case 'copy-text': {
        copyToClipboard(target.dataset.copyValue || '', target.dataset.copyLabel || 'Text');
        break;
      }
      case 'copy-inquiry-draft': {
        const form = document.getElementById('contact-composer-form');
        if (!form) break;
        const fd = new FormData(form);
        const draft = `To: ${store.getState().data.contact.email}\nSubject: ${fd.get('opportunityType') || 'Opportunity'} — ${fd.get('senderName') || 'Recruiter'}\n\n${fd.get('message') || ''}\n\nReply-To: ${fd.get('senderEmail') || ''}`;
        copyToClipboard(draft, 'Inquiry draft');
        break;
      }
      case 'toggle-mobile-nav': {
        const nav = document.getElementById('primary-nav');
        if (nav) {
          const open = nav.classList.toggle('is-open');
          target.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
        break;
      }
      default:
        break;
    }
  };
  document.addEventListener('click', onDocumentClick);
  cleanups.push(() => document.removeEventListener('click', onDocumentClick));

  // Hash navigation sync for direct README links (#api-sandbox, #rag-demo, #architecture)
  const onHashChange = () => syncLabFromHash(window.location.hash);
  window.addEventListener('hashchange', onHashChange);
  cleanups.push(() => window.removeEventListener('hashchange', onHashChange));

  // Global keyboard shortcuts & accessibility
  const onKeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (studio.paletteOpen) studio.closePalette();
      else studio.openPalette();
      return;
    }
    if (studio.paletteOpen) {
      studio.handlePaletteKeydown(e);
      return;
    }
    if (e.key === 'Escape') {
      closeProjectModal();
      closeResumeModal();
      studio.closeStudio();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target?.dataset?.action === 'open-project-modal') {
      e.preventDefault();
      openProjectModal(e.target.dataset.projectId);
    }
  };
  document.addEventListener('keydown', onKeydown);
  cleanups.push(() => document.removeEventListener('keydown', onKeydown));

  // Live search inputs
  const onInput = (e) => {
    const id = e.target?.id;
    if (id === 'project-search-input') {
      store.setProjectFilter({ search: e.target.value });
    } else if (id === 'skill-search-input') {
      store.setSkillFilter({ search: e.target.value });
    } else if (id === 'cmd-palette-input') {
      studio.paletteQuery = e.target.value;
      studio.paletteIndex = 0;
      studio.renderPaletteList();
    }
  };
  document.addEventListener('input', onInput);
  cleanups.push(() => document.removeEventListener('input', onInput));

  // Direct mailto composer submit
  const onSubmit = (e) => {
    if (e.target?.id !== 'contact-composer-form') return;
    e.preventDefault();
    const form = e.target;
    const fd = new FormData(form);
    const name = String(fd.get('senderName') || '').trim();
    const email = String(fd.get('senderEmail') || '').trim();
    const roleType = String(fd.get('opportunityType') || 'Engineering Opportunity').trim();
    const message = String(fd.get('message') || '').trim();
    const feedback = document.getElementById('contact-feedback');

    if (!name || !email || !email.includes('@') || !message) {
      if (feedback) {
        feedback.textContent = 'Enter your name, a valid email, and a short message.';
        feedback.dataset.tone = 'warn';
      }
      return;
    }

    const to = store.getState().data.contact.email;
    const subject = encodeURIComponent(`[Portfolio] ${roleType} — ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    const mailtoHref = sanitizeUrl(`mailto:${to}?subject=${subject}&body=${body}`, '#');

    if (feedback) {
      feedback.textContent = `Draft prepared for ${to}. Your default mail client will open, or use "Copy Draft".`;
      feedback.dataset.tone = 'ok';
    }
    window.location.href = mailtoHref;
  };
  document.addEventListener('submit', onSubmit);
  cleanups.push(() => document.removeEventListener('submit', onSubmit));

  // Live Hyderabad IST clock
  const clockInterval = setInterval(() => {
    const el = document.getElementById('live-ist-clock');
    if (el) {
      el.textContent = formatIstTime(new Date(), store.getState().data.profile.timezone);
    }
  }, 1000);
  cleanups.push(() => clearInterval(clockInterval));

  // Scroll-spy for masthead navigation links
  const onScroll = () => {
    const progressEl = document.getElementById('scroll-progress-bar');
    if (progressEl) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
      progressEl.style.width = `${pct}%`;
    }

    const navSections = ['about', 'projects', 'workbench-section', 'skills', 'experience', 'contact'];
    let current = 'about';
    for (const id of navSections) {
      const sec = document.getElementById(id);
      if (sec && window.scrollY >= sec.offsetTop - 180) {
        current = id === 'workbench-section' ? 'architecture' : id;
      }
    }
    document.querySelectorAll('.masthead-link').forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${current}`);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));

  const onNavLinkClick = (e) => {
    if (e.target.closest('.masthead-link')) {
      document.getElementById('primary-nav')?.classList.remove('is-open');
    }
  };
  document.addEventListener('click', onNavLinkClick);
  cleanups.push(() => document.removeEventListener('click', onNavLinkClick));

  // Initial sync & hydration
  syncLabFromHash(window.location.hash);
  renderAll(store.getState(), ['all']);
  store.hydrate('./data/portfolio.json').then(() => {
    syncLabFromHash(window.location.hash);
    store.syncGitHub(false);
  });

  const destroy = () => {
    if (toastTimer) clearTimeout(toastTimer);
    labs.destroy();
    store.destroy();
    for (const fn of cleanups) {
      try {
        fn();
      } catch {
        // Safe cleanup
      }
    }
    cleanups.length = 0;
  };

  window.addEventListener('pagehide', destroy, { once: true });

  return { store, labs, studio, destroy };
}
