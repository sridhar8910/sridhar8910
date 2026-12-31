import { THEME_PRESETS } from './default-data.js';
import { escapeHtml } from './utils.js';

/**
 * Live Studio CMS Drawer + Command Palette (Ctrl/Cmd + K).
 * Lets the portfolio owner dynamically customize themes, profile, projects,
 * skills, certifications, and export/import `portfolio.json` directly in the UI.
 */
export class StudioController {
  constructor(store, { notify, openResume, jumpToSection }) {
    this.store = store;
    this.notify = notify;
    this.openResume = openResume;
    this.jumpToSection = jumpToSection;
    this.activeTab = 'theme';
    this.studioOpen = false;
    this.paletteOpen = false;
    this.paletteQuery = '';
    this.paletteIndex = 0;
  }

  openStudio(tab = null) {
    if (tab) this.activeTab = tab;
    this.studioOpen = true;
    const drawer = document.getElementById('studio-drawer');
    const backdrop = document.getElementById('studio-backdrop');
    if (drawer) drawer.classList.add('is-open');
    if (backdrop) backdrop.classList.add('is-open');
    document.body.classList.add('drawer-open');
    this.renderStudio();
  }

  closeStudio() {
    this.studioOpen = false;
    const drawer = document.getElementById('studio-drawer');
    const backdrop = document.getElementById('studio-backdrop');
    if (drawer) drawer.classList.remove('is-open');
    if (backdrop) backdrop.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
  }

  setStudioTab(tab) {
    this.activeTab = tab;
    this.renderStudio();
  }

  renderStudio() {
    if (!this.studioOpen) return;
    const body = document.getElementById('studio-body');
    const tabsEl = document.getElementById('studio-tabs');
    if (!body || !tabsEl) return;

    const state = this.store.getState();
    const tabs = [
      { id: 'theme', label: 'Themes' },
      { id: 'profile', label: 'Profile' },
      { id: 'projects', label: 'Projects' },
      { id: 'skills', label: 'Skills' },
      { id: 'data', label: 'JSON Sync' },
    ];

    tabsEl.innerHTML = tabs
      .map(
        (t) => `
        <button
          type="button"
          class="studio-tab-btn ${this.activeTab === t.id ? 'is-active' : ''}"
          data-action="studio-tab"
          data-tab="${t.id}"
        >${t.label}</button>
      `
      )
      .join('');

    if (this.activeTab === 'theme') {
      body.innerHTML = `
        <div class="studio-section">
          <h4>Live Visual Themes</h4>
          <p class="studio-hint">Switch the complete color architecture instantaneously. Saved to your browser automatically.</p>
          <div class="theme-cards-grid">
            ${THEME_PRESETS.map(
              (t) => `
              <button
                type="button"
                class="theme-preset-card ${state.theme === t.id ? 'is-active' : ''}"
                data-action="set-theme"
                data-theme-id="${escapeHtml(t.id)}"
              >
                <span class="swatch-row">
                  ${t.swatches.map((hex) => `<span class="swatch-dot" style="background:${escapeHtml(hex)}"></span>`).join('')}
                </span>
                <strong>${escapeHtml(t.label)}</strong>
              </button>
            `
            ).join('')}
          </div>
        </div>

        <div class="studio-section">
          <h4>Active Data Source</h4>
          <div class="studio-info-box">
            <div><strong>Mode:</strong> ${state.hasLocalOverrides ? 'Custom Live Studio Edits (localStorage)' : 'Repository JSON (./data/portfolio.json)'}</div>
            <div><strong>GitHub Pages Target:</strong> ${escapeHtml(state.data.meta.canonicalUrl)}</div>
          </div>
          <p class="studio-hint">To publish Live Studio edits permanently to your live GitHub Pages URL, download <code>portfolio.json</code> in the <strong>JSON Sync</strong> tab, replace <code>data/portfolio.json</code>, and push to <code>main</code>.</p>
        </div>
      `;
      return;
    }

    if (this.activeTab === 'profile') {
      const { profile, contact } = state.data;
      body.innerHTML = `
        <form id="studio-profile-form" class="studio-form">
          <h4>Hero & Identity</h4>
          <label class="field-group"><span>Full Name</span><input name="name" class="field-input" value="${escapeHtml(profile.name)}" required /></label>
          <label class="field-group"><span>Role Title</span><input name="roleTitle" class="field-input" value="${escapeHtml(profile.roleTitle)}" required /></label>
          <div class="form-row-2">
            <label class="field-group"><span>Headline Start</span><input name="headlineLead" class="field-input" value="${escapeHtml(profile.headlineLead)}" /></label>
            <label class="field-group"><span>Italic Emphasis</span><input name="headlineItalic" class="field-input" value="${escapeHtml(profile.headlineItalic)}" /></label>
          </div>
          <label class="field-group"><span>Headline Ending</span><input name="headlineTrail" class="field-input" value="${escapeHtml(profile.headlineTrail)}" /></label>
          <label class="field-group"><span>Availability Badge</span><input name="availability" class="field-input" value="${escapeHtml(profile.availability)}" /></label>
          <label class="field-group"><span>Location</span><input name="location" class="field-input" value="${escapeHtml(profile.location)}" /></label>
          <label class="field-group"><span>Current Company</span><input name="currentCompany" class="field-input" value="${escapeHtml(profile.currentCompany)}" /></label>
          <label class="field-group"><span>Avatar Path or URL</span><input name="avatar" class="field-input" value="${escapeHtml(profile.avatar)}" /></label>
          <label class="field-group"><span>Executive Summary</span><textarea name="summary" class="field-input field-textarea">${escapeHtml(profile.summary)}</textarea></label>
          <label class="field-group"><span>Direct Email</span><input name="email" type="email" class="field-input" value="${escapeHtml(contact.email)}" /></label>
          <button type="submit" class="btn btn-accent">Save Profile Live</button>
        </form>
      `;

      const form = document.getElementById('studio-profile-form');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          this.store.updateProfile({
            name: String(fd.get('name') || ''),
            roleTitle: String(fd.get('roleTitle') || ''),
            headlineLead: String(fd.get('headlineLead') || ''),
            headlineItalic: String(fd.get('headlineItalic') || ''),
            headlineTrail: String(fd.get('headlineTrail') || ''),
            availability: String(fd.get('availability') || ''),
            location: String(fd.get('location') || ''),
            currentCompany: String(fd.get('currentCompany') || ''),
            avatar: String(fd.get('avatar') || './avatar.jpg'),
            summary: String(fd.get('summary') || ''),
          });
          this.store.updateContact({ email: String(fd.get('email') || '') });
          this.notify('Profile updated live across the page & resume!', 'ok');
        });
      }
      return;
    }

    if (this.activeTab === 'projects') {
      const listHtml = state.data.projects
        .map(
          (p) => `
          <div class="studio-list-row">
            <div>
              <strong>${escapeHtml(p.title)}</strong>
              <small>${escapeHtml(p.badge)} · ${escapeHtml(p.category)}</small>
            </div>
            <button type="button" class="icon-btn-sm is-danger" data-action="studio-delete-project" data-id="${escapeHtml(p.id)}" title="Delete project">✕</button>
          </div>
        `
        )
        .join('');

      body.innerHTML = `
        <form id="studio-add-project-form" class="studio-form">
          <h4>Add New Project Dynamically</h4>
          <label class="field-group"><span>Project Title</span><input name="title" class="field-input" placeholder="e.g., AgentFlow — Multi-Agent Orchestrator" required /></label>
          <div class="form-row-2">
            <label class="field-group"><span>Domain Badge</span><input name="badge" class="field-input" placeholder="GenAI SaaS" /></label>
            <label class="field-group">
              <span>Role Lens</span>
              <select name="category" class="field-input">
                <option value="ai">AI & RAG</option>
                <option value="backend">Backend & Security</option>
                <option value="fullstack">Mobile & Web</option>
                <option value="devops">Cloud & DevOps</option>
              </select>
            </label>
          </div>
          <label class="field-group"><span>Tagline</span><input name="tagline" class="field-input" placeholder="Autonomous pipelines built for scale" /></label>
          <label class="field-group"><span>Impact Highlight</span><input name="impact" class="field-input" placeholder="99.9% Uptime · 10k req/min" /></label>
          <label class="field-group"><span>Summary</span><textarea name="summary" class="field-input field-textarea" placeholder="Concise architectural summary..." required></textarea></label>
          <label class="field-group"><span>Stack (comma-separated)</span><input name="stack" class="field-input" placeholder="Python, FastAPI, ChromaDB, Docker" /></label>
          <label class="field-group"><span>Key Highlights (one per line)</span><textarea name="highlights" class="field-input field-textarea" placeholder="Built vector retrieval API&#10;Deployed with Docker on Azure"></textarea></label>
          <button type="submit" class="btn btn-accent">+ Add Project Live</button>
        </form>

        <div class="studio-section">
          <h4>Active Projects (${state.data.projects.length})</h4>
          <div class="studio-list">${listHtml}</div>
        </div>
      `;

      const form = document.getElementById('studio-add-project-form');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const created = this.store.addProject({
            title: String(fd.get('title') || ''),
            badge: String(fd.get('badge') || 'Custom Build'),
            category: String(fd.get('category') || 'ai'),
            tagline: String(fd.get('tagline') || 'Engineered for Production'),
            impact: String(fd.get('impact') || 'Production Build'),
            summary: String(fd.get('summary') || ''),
            stack: String(fd.get('stack') || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            highlights: String(fd.get('highlights') || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
          });
          if (created) {
            this.notify(`Added "${created.title}" — now live in Projects & RAG index!`, 'ok');
            this.renderStudio();
          }
        });
      }
      return;
    }

    if (this.activeTab === 'skills') {
      const skillRows = state.data.skills
        .slice(0, 20)
        .map(
          (sk) => `
          <div class="studio-list-row">
            <div>
              <strong>${escapeHtml(sk.name)}</strong>
              <small>${escapeHtml(sk.level)} · ${Number(sk.proficiency)}%</small>
            </div>
            <button type="button" class="icon-btn-sm is-danger" data-action="studio-delete-skill" data-id="${escapeHtml(sk.id)}" title="Remove skill">✕</button>
          </div>
        `
        )
        .join('');

      body.innerHTML = `
        <form id="studio-add-skill-form" class="studio-form">
          <h4>Add Skill Dynamically</h4>
          <label class="field-group"><span>Skill Name</span><input name="name" class="field-input" placeholder="e.g., LangGraph / vLLM" required /></label>
          <div class="form-row-2">
            <label class="field-group">
              <span>Category</span>
              <select name="group" class="field-input">
                <option value="ai-llm">AI & LLMs</option>
                <option value="backend">Backend & APIs</option>
                <option value="frontend-realtime">Mobile & Web</option>
                <option value="databases">Data & Async</option>
                <option value="devops-cloud">DevOps & Cloud</option>
              </select>
            </label>
            <label class="field-group"><span>Proficiency (10–100)</span><input name="proficiency" type="number" min="10" max="100" value="90" class="field-input" /></label>
          </div>
          <label class="field-group"><span>Badge Label</span><input name="level" class="field-input" value="Production" /></label>
          <button type="submit" class="btn btn-accent">+ Add Skill Live</button>
        </form>

        <div class="studio-section">
          <h4>Skills (${state.data.skills.length} total)</h4>
          <div class="studio-list">${skillRows}</div>
        </div>
      `;

      const form = document.getElementById('studio-add-skill-form');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const group = String(fd.get('group') || 'backend');
          const roleMap = {
            'ai-llm': 'ai',
            backend: 'backend',
            'frontend-realtime': 'fullstack',
            databases: 'backend',
            'devops-cloud': 'devops',
          };
          const created = this.store.addSkill({
            name: String(fd.get('name') || ''),
            group,
            role: roleMap[group] || 'backend',
            level: String(fd.get('level') || 'Production'),
            proficiency: Number(fd.get('proficiency') || 90),
          });
          if (created) {
            this.notify(`Added skill "${created.name}" live!`, 'ok');
            this.renderStudio();
          }
        });
      }
      return;
    }

    // Data / JSON Sync tab
    body.innerHTML = `
      <div class="studio-section">
        <h4>Export / Publish to GitHub Pages</h4>
        <p class="studio-hint">Download your customized JSON and drop it into <code>data/portfolio.json</code> in your repo to permanently update <code>https://sridhar8910.github.io/sridhar8910/</code>.</p>
        <div class="studio-btn-stack">
          <button type="button" class="btn btn-accent" data-action="studio-download-json">↓ Download portfolio.json</button>
          <button type="button" class="btn btn-surface" data-action="studio-copy-json">Copy JSON to Clipboard</button>
          <label class="btn btn-surface file-upload-btn">
            ↑ Import portfolio.json
            <input type="file" id="studio-import-file" accept=".json,application/json" hidden />
          </label>
          <button type="button" class="btn btn-ghost is-danger-text" data-action="studio-reset-defaults">↻ Reset to Repository Defaults</button>
        </div>
      </div>
    `;

    const fileInput = document.getElementById('studio-import-file');
    if (fileInput) {
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (file.size > 1_000_000) {
          this.notify('JSON file exceeds 1MB safety limit.', 'warn');
          return;
        }
        try {
          const text = await file.text();
          this.store.importJson(text);
          this.notify('Portfolio JSON imported and applied live!', 'ok');
          this.renderStudio();
        } catch (err) {
          this.notify(`Invalid portfolio JSON: ${err?.message || 'parse error'}`, 'warn');
        } finally {
          fileInput.value = '';
        }
      });
    }
  }

  downloadPortfolioJson() {
    const json = this.store.exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.notify('Downloaded portfolio.json — ready to commit to data/portfolio.json.', 'ok');
  }

  // ============================================================================
  // COMMAND PALETTE (Ctrl+K / Cmd+K)
  // ============================================================================
  buildCommands() {
    const state = this.store.getState();
    return [
      { id: 'nav-about', group: 'Navigate', label: 'Overview & Hero', icon: 'fa-solid fa-house', run: () => this.jumpToSection('#about') },
      { id: 'nav-arch', group: 'Navigate', label: 'System Architecture Simulator', icon: 'fa-solid fa-diagram-project', run: () => this.jumpToSection('#architecture') },
      { id: 'nav-api', group: 'Navigate', label: 'Live API Sandbox', icon: 'fa-solid fa-terminal', run: () => this.jumpToSection('#api-sandbox') },
      { id: 'nav-rag', group: 'Navigate', label: 'Interactive Vector RAG Studio', icon: 'fa-solid fa-wand-magic-sparkles', run: () => this.jumpToSection('#rag-demo') },
      { id: 'nav-projects', group: 'Navigate', label: 'Enterprise Projects & GitHub', icon: 'fa-solid fa-cubes', run: () => this.jumpToSection('#projects') },
      { id: 'nav-skills', group: 'Navigate', label: 'Technical Skills Matrix', icon: 'fa-solid fa-layer-group', run: () => this.jumpToSection('#skills') },
      { id: 'nav-exp', group: 'Navigate', label: 'Experience & Certifications', icon: 'fa-solid fa-briefcase', run: () => this.jumpToSection('#experience') },
      { id: 'nav-contact', group: 'Navigate', label: 'Contact Sridhar', icon: 'fa-solid fa-envelope', run: () => this.jumpToSection('#contact') },
      { id: 'act-studio', group: 'Dynamic UI', label: 'Open Live Studio (Edit Portfolio & Themes)', icon: 'fa-solid fa-sliders', run: () => this.openStudio('theme') },
      { id: 'act-resume', group: 'Dynamic UI', label: 'Open Printable Live ATS Resume', icon: 'fa-regular fa-file-lines', run: () => this.openResume() },
      { id: 'act-gh', group: 'Dynamic UI', label: 'Sync Live GitHub Repositories', icon: 'fa-brands fa-github', run: () => this.store.syncGitHub(true) },
      ...THEME_PRESETS.map((t) => ({
        id: `theme-${t.id}`,
        group: 'Themes',
        label: `Switch Theme: ${t.label}`,
        icon: 'fa-solid fa-palette',
        run: () => {
          this.store.setTheme(t.id);
          this.notify(`Switched theme to ${t.label}`, 'ok');
        },
      })),
      ...state.data.profile.roles.map((r) => ({
        id: `lens-${r.id}`,
        group: 'View Lens',
        label: `Focus Portfolio on: ${r.label}`,
        icon: 'fa-solid fa-filter',
        run: () => {
          this.store.setRoleLens(r.id);
          this.notify(`View tailored for ${r.label}`, 'ok');
        },
      })),
    ];
  }

  openPalette() {
    this.paletteOpen = true;
    this.paletteQuery = '';
    this.paletteIndex = 0;
    const modal = document.getElementById('cmd-palette');
    const input = document.getElementById('cmd-palette-input');
    if (modal) modal.classList.add('is-open');
    this.renderPaletteList();
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 30);
    }
  }

  closePalette() {
    this.paletteOpen = false;
    const modal = document.getElementById('cmd-palette');
    if (modal) modal.classList.remove('is-open');
  }

  getFilteredCommands() {
    const q = this.paletteQuery.trim().toLowerCase();
    const all = this.buildCommands();
    if (!q) return all;
    return all.filter((c) => `${c.group} ${c.label}`.toLowerCase().includes(q));
  }

  renderPaletteList() {
    const list = document.getElementById('cmd-palette-list');
    if (!list) return;
    const items = this.getFilteredCommands();
    if (this.paletteIndex >= items.length) this.paletteIndex = 0;

    if (items.length === 0) {
      list.innerHTML = `<div class="cmd-empty">No commands matching "${escapeHtml(this.paletteQuery)}"</div>`;
      return;
    }

    list.innerHTML = items
      .map(
        (cmd, idx) => `
        <button
          type="button"
          class="cmd-item ${idx === this.paletteIndex ? 'is-selected' : ''}"
          data-action="run-cmd"
          data-cmd-index="${idx}"
        >
          <span class="cmd-left">
            <span>→ ${escapeHtml(cmd.label)}</span>
          </span>
          <span class="cmd-group">${escapeHtml(cmd.group)}</span>
        </button>
      `
      )
      .join('');
  }

  handlePaletteKeydown(e) {
    if (!this.paletteOpen) return;
    const items = this.getFilteredCommands();
    if (e.key === 'Escape') {
      e.preventDefault();
      this.closePalette();
    } else if (e.key === 'ArrowDown' && items.length) {
      e.preventDefault();
      this.paletteIndex = (this.paletteIndex + 1) % items.length;
      this.renderPaletteList();
    } else if (e.key === 'ArrowUp' && items.length) {
      e.preventDefault();
      this.paletteIndex = (this.paletteIndex - 1 + items.length) % items.length;
      this.renderPaletteList();
    } else if (e.key === 'Enter' && items[this.paletteIndex]) {
      e.preventDefault();
      const target = items[this.paletteIndex];
      this.closePalette();
      target.run();
    }
  }
}
