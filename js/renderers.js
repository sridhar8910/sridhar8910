import {
  escapeHtml,
  formatIstTime,
  formatRelativeDate,
  sanitizeUrl,
} from './utils.js';

/**
 * Generates a crisp, bespoke architectural SVG blueprint schematic for each
 * enterprise platform (or dynamically created Studio project) instead of
 * generic icon boxes.
 */
function renderProjectBlueprintSvg(project) {
  const stack = (project.stack || []).map((s) => String(s));
  const pick = (regex, fallback) => stack.find((s) => regex.test(s)) || fallback;

  const clientLabel = pick(/flutter|react|mobile|web/i, stack[0] || 'Client')
    .replace('Flutter & Dart', 'Flutter App')
    .replace('React.js', 'React Suite')
    .slice(0, 12);
  const coreLabel = pick(/django|fastapi|python/i, stack[1] || 'Django DRF')
    .replace('Django REST', 'Django DRF')
    .slice(0, 12);
  const aiDataLabel = pick(/chroma|rag|llm|postgres/i, stack[2] || 'PostgreSQL')
    .replace('ChromaDB', 'ChromaDB RAG')
    .slice(0, 13);
  const infraLabel = pick(/azure|docker|websocket/i, stack[3] || 'Azure VM')
    .replace('Azure VM', 'Docker/Azure')
    .slice(0, 12);

  return `
    <svg class="project-schematic" viewBox="0 0 320 132" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <line x1="12" y1="24" x2="308" y2="24" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="2 3"/>
      <line x1="12" y1="108" x2="308" y2="108" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="2 3"/>

      <rect x="12" y="42" width="76" height="48" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>
      <text x="50" y="62" text-anchor="middle" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="7" opacity="0.55">CLIENT</text>
      <text x="50" y="76" text-anchor="middle" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="7.5" font-weight="600">${escapeHtml(clientLabel)}</text>

      <line x1="88" y1="66" x2="106" y2="66" stroke="var(--accent)" stroke-width="1.2"/>
      <polygon points="106,63 112,66 106,69" fill="var(--accent)"/>

      <rect x="112" y="36" width="96" height="60" stroke="var(--accent)" stroke-width="1.2"/>
      <text x="160" y="56" text-anchor="middle" fill="var(--accent)" font-family="IBM Plex Mono, monospace" font-size="7">CORE ENGINE</text>
      <text x="160" y="71" text-anchor="middle" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="8" font-weight="600">${escapeHtml(coreLabel)}</text>
      <text x="160" y="84" text-anchor="middle" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="7" opacity="0.65">${escapeHtml(aiDataLabel)}</text>

      <line x1="208" y1="66" x2="226" y2="66" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>
      <polygon points="226,63 232,66 226,69" fill="currentColor" fill-opacity="0.55"/>

      <rect x="232" y="42" width="76" height="48" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>
      <text x="270" y="62" text-anchor="middle" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="7" opacity="0.55">INFRA</text>
      <text x="270" y="76" text-anchor="middle" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="7.5" font-weight="600">${escapeHtml(infraLabel)}</text>

      <text x="12" y="16" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="7" opacity="0.45">SYS // ${escapeHtml((project.badge || 'ARCH').toUpperCase())}</text>
      <text x="308" y="16" text-anchor="end" fill="var(--accent)" font-family="IBM Plex Mono, monospace" font-size="7">LIVE PROD</text>
      <text x="12" y="124" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="7" opacity="0.45">LATENCY &lt;45MS · MULTI-TENANT</text>
    </svg>
  `;
}

export function renderHeaderBrand(state) {
  const brandEl = document.getElementById('brand-mount');
  if (brandEl) {
    brandEl.innerHTML = `
      <span class="masthead-wordmark">${escapeHtml(state.data.profile.name)}</span>
    `;
  }

  const clockWrap = document.getElementById('masthead-clock-mount');
  if (clockWrap) {
    clockWrap.innerHTML = `
      <span class="coord-text">HYDERABAD, IN</span>
      <span class="meta-sep">/</span>
      <span id="live-ist-clock">${escapeHtml(formatIstTime(new Date(), state.data.profile.timezone))}</span>
      <span class="coord-tz">IST</span>
    `;
  }

  document.title = state.data.meta.siteTitle || `${state.data.profile.name} — Portfolio`;
}

export function renderHero(state) {
  const mount = document.getElementById('hero-mount');
  if (!mount) return;

  const { profile, contact } = state.data;
  const activeRole =
    profile.roles.find((r) => r.id === state.roleLens) || profile.roles[0];

  const nameParts = String(profile.name || 'Sridhar Reddy Guda').trim().split(/\s+/);
  const firstWord = nameParts[0] || 'Sridhar';
  const restWords = nameParts.slice(1).join(' ') || 'Reddy Guda';

  const ghLabel =
    state.github.status === 'ready' && state.github.profile
      ? `${state.github.profile.publicRepos} Public Repos`
      : 'GitHub Synced';

  const roleTabsHtml = profile.roles
    .map(
      (role) => `
      <button
        type="button"
        class="lens-tab ${role.id === state.roleLens ? 'is-active' : ''}"
        data-action="set-role-lens"
        data-role-id="${escapeHtml(role.id)}"
        aria-pressed="${role.id === state.roleLens ? 'true' : 'false'}"
      >
        ${escapeHtml(role.label)}
      </button>
    `
    )
    .join('');

  const metricsHtml = profile.stats
    .map(
      (stat) => `
      <div class="metric-row">
        <span class="metric-label">${escapeHtml(stat.label)}</span>
        <span class="metric-num">${escapeHtml(stat.value)}<span class="metric-accent">${escapeHtml(stat.suffix)}</span></span>
      </div>
    `
    )
    .join('');

  mount.innerHTML = `
    <div class="hero-meta-strip">
      <span class="mono-label">${escapeHtml(activeRole?.eyebrow || profile.roleTitle)}</span>
      <span class="availability-tag">
        <span class="avail-square" aria-hidden="true"></span>
        ${escapeHtml(profile.availability)}
      </span>
    </div>

    <div class="hero-spread">
      <div class="hero-type-col">
        <h1 class="hero-display">
          <span class="display-line">${escapeHtml(firstWord)}</span>
          <span class="display-line display-line-sub">${escapeHtml(restWords)}<span class="display-period">.</span></span>
        </h1>
        <p class="hero-role-kicker">${escapeHtml(profile.headlineLead)} ${escapeHtml(profile.headlineItalic)} ${escapeHtml(profile.headlineTrail)}</p>
      </div>

      <figure class="hero-portrait-col">
        <div class="editorial-frame">
          <img
            src="${escapeHtml(sanitizeUrl(profile.avatar, './avatar.jpg'))}"
            alt="${escapeHtml(profile.name)}"
            class="editorial-photo"
            loading="eager"
          />
        </div>
        <figcaption class="portrait-meta">
          <span>FIG. 01 — ${escapeHtml(profile.currentCompany)}</span>
          <span id="hero-gh-stat">${escapeHtml(ghLabel)}</span>
        </figcaption>
      </figure>
    </div>

    <div class="hero-ledger">
      <div class="ledger-col ledger-lens">
        <span class="ledger-heading">Perspective Lens</span>
        <div class="lens-tabs" role="group" aria-label="Filter portfolio by specialty">${roleTabsHtml}</div>
      </div>

      <div class="ledger-col ledger-bio">
        <span class="ledger-heading">Overview</span>
        <p class="hero-statement">${escapeHtml(activeRole?.pitch || profile.summary)}</p>
        <div class="hero-action-row">
          <a href="#projects" class="btn-arch btn-arch-primary">Selected Work <span aria-hidden="true">↓</span></a>
          <a href="#architecture" class="btn-arch btn-arch-outline">Engineering Labs</a>
          <button type="button" class="btn-arch btn-arch-ghost" data-action="open-resume">ATS Resume ↗</button>
          <button type="button" class="btn-arch btn-arch-ghost" data-action="copy-text" data-copy-value="${escapeHtml(contact.email)}" data-copy-label="Email">Copy Email</button>
        </div>
      </div>

      <div class="ledger-col ledger-metrics">
        <span class="ledger-heading">Production Record</span>
        <div class="metrics-table">${metricsHtml}</div>
      </div>
    </div>
  `;
}

export function renderPillars(state) {
  const mount = document.getElementById('pillars-mount');
  if (!mount) return;
  const lens = state.roleLens;

  mount.innerHTML = state.data.pillars
    .map((pillar, idx) => {
      const isMatch = lens === 'all' || pillar.category === lens;
      const tags = (pillar.highlights || [])
        .map((t) => `<span class="spec-inline-tag">${escapeHtml(t)}</span>`)
        .join('');
      return `
        <article class="pillar-column ${isMatch ? '' : 'is-dimmed'}">
          <div class="pillar-top">
            <span class="mono-index">0${idx + 1}</span>
            <span class="mono-accent">${escapeHtml(pillar.metric)}</span>
          </div>
          <h3>${escapeHtml(pillar.title)}</h3>
          <p>${escapeHtml(pillar.description)}</p>
          <div class="pillar-tags">${tags}</div>
        </article>
      `;
    })
    .join('');
}

export function renderProjects(state) {
  const controlsMount = document.getElementById('projects-controls-mount');
  const gridMount = document.getElementById('projects-mount');
  if (!gridMount) return;

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'ai', label: 'AI & RAG' },
    { id: 'backend', label: 'Backend & Security' },
    { id: 'fullstack', label: 'Mobile & Web' },
    { id: 'devops', label: 'DevOps' },
  ];

  if (controlsMount && !controlsMount.dataset.bound) {
    controlsMount.dataset.bound = 'true';
    controlsMount.innerHTML = `
      <div class="filter-bar-tabs" id="project-cat-pills"></div>
      <div class="inline-search-wrap">
        <span class="search-prefix">FILTER /</span>
        <input
          type="search"
          id="project-search-input"
          class="underline-search"
          placeholder="Search platform, ChromaDB, Flutter, React..."
          aria-label="Filter projects"
        />
      </div>
    `;
  }

  const pillsEl = document.getElementById('project-cat-pills');
  if (pillsEl) {
    pillsEl.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="filter-tab ${state.projectCategory === cat.id ? 'is-active' : ''}"
          data-action="set-project-cat"
          data-category="${escapeHtml(cat.id)}"
        >
          ${escapeHtml(cat.label)}
        </button>
      `
      )
      .join('');
  }

  const query = state.projectSearch.trim().toLowerCase();
  const filtered = state.data.projects.filter((proj) => {
    const catMatch = state.projectCategory === 'all' || proj.category === state.projectCategory;
    if (!catMatch) return false;
    if (!query) return true;
    const haystack = `${proj.title} ${proj.tagline} ${proj.summary} ${proj.badge} ${(proj.stack || []).join(' ')}`.toLowerCase();
    return haystack.includes(query);
  });

  if (filtered.length === 0) {
    gridMount.innerHTML = `
      <div class="empty-ledger">
        <p>No enterprise platforms match that filter.</p>
        <button type="button" class="btn-arch btn-arch-outline" data-action="clear-project-filters">Clear Filters</button>
      </div>
    `;
    return;
  }

  gridMount.innerHTML = filtered
    .map((proj, idx) => {
      const lensDimmed = state.roleLens !== 'all' && proj.category !== state.roleLens;
      const stackText = (proj.stack || []).slice(0, 7).join(' · ');
      const bulletsHtml = (proj.highlights || [])
        .slice(0, 3)
        .map((h) => `<li>${escapeHtml(h)}</li>`)
        .join('');

      return `
        <article
          class="dossier-row ${lensDimmed ? 'is-dimmed' : ''}"
          data-action="open-project-modal"
          data-project-id="${escapeHtml(proj.id)}"
          tabindex="0"
          role="button"
          aria-label="Open case study for ${escapeHtml(proj.title)}"
        >
          <div class="dossier-index-col">
            <span class="dossier-num">0${idx + 1}</span>
            <span class="dossier-domain">${escapeHtml(proj.badge)}</span>
            ${proj.impact ? `<span class="dossier-impact">${escapeHtml(proj.impact)}</span>` : ''}
          </div>

          <div class="dossier-main-col">
            <div class="dossier-title-group">
              <h3>${escapeHtml(proj.title)}</h3>
              <span class="dossier-quote">"${escapeHtml(proj.tagline)}"</span>
            </div>
            <p class="dossier-summary">${escapeHtml(proj.summary)}</p>
            <ul class="dossier-highlights">${bulletsHtml}</ul>
            <div class="dossier-stack-line">${escapeHtml(stackText)}</div>
          </div>

          <div class="dossier-visual-col">
            ${renderProjectBlueprintSvg(proj)}
            <span class="dossier-cta">Read Technical Dossier <span aria-hidden="true">↗</span></span>
          </div>
        </article>
      `;
    })
    .join('');
}

export function renderGitHubRepos(state) {
  const mount = document.getElementById('github-repos-mount');
  const statusEl = document.getElementById('github-sync-status');
  if (!mount) return;

  const { status, profile, repos, error } = state.github;

  if (statusEl) {
    if (status === 'ready' && profile) {
      statusEl.innerHTML = `
        <span class="sync-note">LIVE GITHUB · ${escapeHtml(profile.publicRepos)} REPOS · ${escapeHtml(profile.followers)} FOLLOWERS</span>
        <button type="button" class="text-action-btn" data-action="refresh-github">Refresh ↻</button>
      `;
    } else if (status === 'loading') {
      statusEl.innerHTML = `<span class="sync-note">SYNCING GITHUB.COM/${escapeHtml(state.data.meta.githubUsername.toUpperCase())}...</span>`;
    } else {
      statusEl.innerHTML = `
        <span class="sync-note">OFFLINE (${escapeHtml(error || 'Rate-limited')})</span>
        <button type="button" class="text-action-btn" data-action="refresh-github">Retry ↻</button>
      `;
    }
  }

  if (status === 'loading' && repos.length === 0) {
    mount.innerHTML = `<div class="repo-table-empty">Fetching latest repositories from GitHub API...</div>`;
    return;
  }

  if (repos.length === 0) {
    const ghUrl = sanitizeUrl(state.data.contact.github, 'https://github.com/sridhar8910');
    mount.innerHTML = `
      <div class="repo-table-empty">
        <span>GitHub API unavailable right now.</span>
        <a href="${escapeHtml(ghUrl)}" target="_blank" rel="noopener noreferrer" class="text-action-btn">Visit GitHub Profile ↗</a>
      </div>
    `;
    return;
  }

  mount.innerHTML = `
    <div class="repo-ledger">
      ${repos
        .map(
          (repo) => `
        <a
          href="${escapeHtml(sanitizeUrl(repo.htmlUrl, '#'))}"
          target="_blank"
          rel="noopener noreferrer"
          class="repo-ledger-row"
        >
          <span class="repo-col-name">${escapeHtml(repo.name)}</span>
          <span class="repo-col-desc">${escapeHtml(repo.description)}</span>
          <span class="repo-col-lang">${escapeHtml(repo.language)}</span>
          <span class="repo-col-meta">★ ${escapeHtml(repo.stars)} · ${escapeHtml(formatRelativeDate(repo.updatedAt))}</span>
          <span class="repo-col-arrow" aria-hidden="true">↗</span>
        </a>
      `
        )
        .join('')}
    </div>
  `;
}

export function renderSkills(state) {
  const controlsMount = document.getElementById('skills-controls-mount');
  const gridMount = document.getElementById('skills-mount');
  if (!gridMount) return;

  if (controlsMount && !controlsMount.dataset.bound) {
    controlsMount.dataset.bound = 'true';
    controlsMount.innerHTML = `
      <div class="filter-bar-tabs" id="skill-group-pills"></div>
      <div class="inline-search-wrap">
        <span class="search-prefix">SEARCH /</span>
        <input
          type="search"
          id="skill-search-input"
          class="underline-search"
          placeholder="Python, ChromaDB, Celery, Docker, Flutter..."
          aria-label="Filter technical skills"
        />
      </div>
    `;
  }

  const pillsEl = document.getElementById('skill-group-pills');
  if (pillsEl) {
    pillsEl.innerHTML = state.data.skillGroups
      .map(
        (grp) => `
        <button
          type="button"
          class="filter-tab ${state.activeSkillGroup === grp.id ? 'is-active' : ''}"
          data-action="set-skill-group"
          data-group="${escapeHtml(grp.id)}"
        >
          ${escapeHtml(grp.label)}
        </button>
      `
      )
      .join('');
  }

  const groupLabels = new Map(state.data.skillGroups.map((g) => [g.id, g.label]));
  const query = state.skillSearch.trim().toLowerCase();
  const filtered = state.data.skills.filter((sk) => {
    const groupOk = state.activeSkillGroup === 'all' || sk.group === state.activeSkillGroup;
    if (!groupOk) return false;
    if (!query) return true;
    return `${sk.name} ${sk.level} ${sk.group} ${sk.role}`.toLowerCase().includes(query);
  });

  if (filtered.length === 0) {
    gridMount.innerHTML = `<div class="empty-ledger"><p>No matching skills found. Add custom technologies via Edit Portfolio.</p></div>`;
    return;
  }

  gridMount.innerHTML = `
    <div class="spec-matrix">
      ${filtered
        .map((sk) => {
          const dimmed = state.roleLens !== 'all' && sk.role !== state.roleLens;
          return `
            <div class="spec-row ${dimmed ? 'is-dimmed' : ''}">
              <span class="spec-name">${escapeHtml(sk.name)}</span>
              <span class="spec-domain">${escapeHtml(groupLabels.get(sk.group) || sk.group)}</span>
              <span class="spec-tier">${escapeHtml(sk.level)}</span>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderExperienceAndCredentials(state) {
  const expMount = document.getElementById('experience-mount');
  const eduMount = document.getElementById('credentials-mount');

  if (expMount) {
    expMount.innerHTML = state.data.experience
      .map(
        (exp, idx) => `
        <article class="career-entry">
          <div class="career-entry-meta">
            <span class="mono-index">0${idx + 1}</span>
            <span class="career-period">${escapeHtml(exp.period)}</span>
            <span class="career-loc">${escapeHtml(exp.location)}</span>
          </div>
          <div class="career-entry-body">
            <h3>${escapeHtml(exp.role)}</h3>
            <div class="career-org">${escapeHtml(exp.company)}</div>
            <ul class="career-bullets">
              ${(exp.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
            </ul>
            <div class="career-stack-line">${escapeHtml((exp.tags || []).join(' · '))}</div>
          </div>
        </article>
      `
      )
      .join('');
  }

  if (eduMount) {
    const eduHtml = state.data.education
      .map(
        (edu) => `
        <div class="cred-row">
          <div class="cred-left">
            <span class="mono-label">${escapeHtml(edu.period)}</span>
            <span class="cred-sub">${escapeHtml(edu.badge)}</span>
          </div>
          <div class="cred-right">
            <h4>${escapeHtml(edu.degree)}</h4>
            <div class="cred-org">${escapeHtml(edu.institution)}</div>
            <p>${escapeHtml(edu.summary)}</p>
          </div>
        </div>
      `
      )
      .join('');

    const certsHtml = state.data.certifications
      .map(
        (cert) => `
        <li class="cert-ledger-row">
          <strong>${escapeHtml(cert.title)}</strong>
          <span>${escapeHtml(cert.issuer)}</span>
        </li>
      `
      )
      .join('');

    eduMount.innerHTML = `
      <div class="cred-section">
        <div class="sub-rule-head"><span>EDUCATION</span></div>
        ${eduHtml}
      </div>
      <div class="cred-section">
        <div class="sub-rule-head"><span>VERIFIED CERTIFICATIONS</span><span>${state.data.certifications.length} CREDENTIALS</span></div>
        <ul class="cert-ledger">${certsHtml}</ul>
      </div>
    `;
  }
}

export function renderContactAndFooter(state) {
  const contactMount = document.getElementById('contact-mount');
  const footerMount = document.getElementById('footer-mount');
  const { contact, profile, meta } = state.data;

  if (contactMount) {
    contactMount.innerHTML = `
      <div class="contact-spread">
        <div class="contact-editorial">
          <span class="mono-label">05 / DIRECT CONTACT</span>
          <h2 class="contact-display">${escapeHtml(contact.headline)}</h2>
          <p class="contact-lead">${escapeHtml(contact.subheadline)}</p>

          <div class="direct-links-ledger">
            <div class="direct-row">
              <span class="direct-key">Email</span>
              <a href="${escapeHtml(sanitizeUrl(`mailto:${contact.email}`, '#'))}" class="direct-val">${escapeHtml(contact.email)}</a>
              <button type="button" class="text-action-btn" data-action="copy-text" data-copy-value="${escapeHtml(contact.email)}" data-copy-label="Email">Copy</button>
            </div>
            <div class="direct-row">
              <span class="direct-key">Phone</span>
              <a href="${escapeHtml(sanitizeUrl(`tel:${contact.phone.replace(/\s+/g, '')}`, '#'))}" class="direct-val">${escapeHtml(contact.phone)}</a>
              <button type="button" class="text-action-btn" data-action="copy-text" data-copy-value="${escapeHtml(contact.phone)}" data-copy-label="Phone">Copy</button>
            </div>
            <div class="direct-row">
              <span class="direct-key">LinkedIn</span>
              <a href="${escapeHtml(sanitizeUrl(contact.linkedin, '#'))}" target="_blank" rel="noopener noreferrer" class="direct-val">${escapeHtml(contact.linkedinLabel || contact.linkedin)}</a>
              <span class="mono-arrow" aria-hidden="true">↗</span>
            </div>
            <div class="direct-row">
              <span class="direct-key">GitHub</span>
              <a href="${escapeHtml(sanitizeUrl(contact.github, '#'))}" target="_blank" rel="noopener noreferrer" class="direct-val">${escapeHtml(contact.githubLabel || contact.github)}</a>
              <span class="mono-arrow" aria-hidden="true">↗</span>
            </div>
            <div class="direct-row">
              <span class="direct-key">Location</span>
              <span class="direct-val">${escapeHtml(contact.location)}</span>
              <span class="mono-arrow">IST</span>
            </div>
          </div>
        </div>

        <form class="editorial-form" id="contact-composer-form" novalidate>
          <div class="sub-rule-head">
            <span>SEND DIRECT NOTE</span>
            <span>OPENS MAIL CLIENT OR COPIES DRAFT</span>
          </div>
          <div class="form-grid-2">
            <label class="line-field">
              <span>Name</span>
              <input type="text" name="senderName" placeholder="Priya Sharma" required />
            </label>
            <label class="line-field">
              <span>Email</span>
              <input type="email" name="senderEmail" placeholder="priya@company.com" required />
            </label>
          </div>
          <label class="line-field">
            <span>Role / Topic</span>
            <select name="opportunityType">
              <option value="AI / GenAI / RAG Engineer">AI / GenAI / RAG Engineer</option>
              <option value="Python / Django Backend Engineer">Python / Django Backend Engineer</option>
              <option value="Full-Stack (Python + React / Flutter)">Full-Stack (Python + React / Flutter)</option>
              <option value="Architecture & Consulting">Architecture &amp; Consulting</option>
            </select>
          </label>
          <label class="line-field">
            <span>Message</span>
            <textarea name="message" rows="4" placeholder="Share role scope, stack, or project details..." required></textarea>
          </label>
          <div class="form-btn-row">
            <button type="submit" class="btn-arch btn-arch-primary">Open Email Draft ↗</button>
            <button type="button" class="btn-arch btn-arch-outline" data-action="copy-inquiry-draft">Copy Draft</button>
          </div>
          <div class="form-feedback" id="contact-feedback" role="status" aria-live="polite"></div>
        </form>
      </div>
    `;
  }

  if (footerMount) {
    const year = new Date().getFullYear();
    footerMount.innerHTML = `
      <div class="shell footer-ledger">
        <div class="footer-col-left">
          <strong>${escapeHtml(profile.name)}</strong>
          <span>${escapeHtml(profile.roleTitle)}</span>
        </div>
        <div class="footer-col-mid">
          <a href="#projects">Work</a>
          <a href="#architecture">Labs</a>
          <a href="#skills">Stack</a>
          <a href="#experience">Experience</a>
          <button type="button" class="footer-inline-btn" data-action="open-resume">Resume</button>
          <button type="button" class="footer-inline-btn" data-action="open-studio">Edit Portfolio</button>
        </div>
        <div class="footer-col-right">
          <span>© ${year}</span>
          <a href="${escapeHtml(sanitizeUrl(meta.canonicalUrl, '#'))}">${escapeHtml(meta.canonicalUrl.replace(/^https?:\/\//, ''))}</a>
        </div>
      </div>
    `;
  }
}

export function renderProjectModalContent(project) {
  const body = document.getElementById('project-modal-body');
  if (!body || !project) return;

  body.innerHTML = `
    <div class="case-header">
      <div class="case-meta-line">
        <span>${escapeHtml(project.badge)}</span>
        ${project.impact ? `<span>· ${escapeHtml(project.impact)}</span>` : ''}
      </div>
      <h2>${escapeHtml(project.title)}</h2>
      <p class="case-tagline">"${escapeHtml(project.tagline)}"</p>
      <p class="case-summary">${escapeHtml(project.summary)}</p>
    </div>

    <div class="case-blueprint-wrap">
      ${renderProjectBlueprintSvg(project)}
    </div>

    <div class="case-section">
      <div class="sub-rule-head"><span>ENGINEERING DELIVERABLES</span></div>
      <ul class="career-bullets">
        ${(project.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
      </ul>
    </div>

    <div class="case-section">
      <div class="sub-rule-head">
        <span>PRODUCTION CODE EXCERPT</span>
        <button type="button" class="text-action-btn" data-action="copy-text" data-copy-value="${escapeHtml(project.codeSnippet || '')}" data-copy-label="Code snippet">Copy Code</button>
      </div>
      <pre class="mono-code-block"><code>${escapeHtml(project.codeSnippet || '')}</code></pre>
    </div>

    <div class="case-section">
      <div class="sub-rule-head"><span>PRODUCTION STACK</span></div>
      <div class="dossier-stack-line">${escapeHtml((project.stack || []).join(' · '))}</div>
    </div>
  `;
}

export function renderResumeModalContent(state) {
  const mount = document.getElementById('resume-modal-body');
  if (!mount) return;
  const { profile, contact, experience, projects, skills, education, certifications } = state.data;

  const skillByGroup = new Map();
  for (const sk of skills) {
    const arr = skillByGroup.get(sk.group) || [];
    arr.push(sk.name);
    skillByGroup.set(sk.group, arr);
  }
  const groupLabels = new Map(state.data.skillGroups.map((g) => [g.id, g.label]));

  mount.innerHTML = `
    <div class="resume-sheet" id="printable-resume-sheet">
      <header class="resume-head">
        <div>
          <h1>${escapeHtml(profile.name)}</h1>
          <p class="resume-role">${escapeHtml(profile.roleTitle)}</p>
        </div>
        <div class="resume-contact-lines">
          <span>${escapeHtml(contact.email)}</span>
          <span>${escapeHtml(contact.phone)}</span>
          <span>${escapeHtml(contact.location)}</span>
          <span>${escapeHtml(contact.githubLabel || contact.github)}</span>
        </div>
      </header>

      <section class="resume-block">
        <h2>Professional Summary</h2>
        <p>${escapeHtml(profile.summary)}</p>
      </section>

      <section class="resume-block">
        <h2>Technical Skills</h2>
        <div class="resume-skill-rows">
          ${[...skillByGroup.entries()]
            .map(
              ([grpId, names]) =>
                `<div><strong>${escapeHtml(groupLabels.get(grpId) || grpId)}:</strong> ${escapeHtml(names.join(', '))}</div>`
            )
            .join('')}
        </div>
      </section>

      <section class="resume-block">
        <h2>Experience</h2>
        ${experience
          .map(
            (exp) => `
          <div class="resume-item">
            <div class="resume-item-head">
              <strong>${escapeHtml(exp.role)} — ${escapeHtml(exp.company)}</strong>
              <span>${escapeHtml(exp.period)}</span>
            </div>
            <ul>${(exp.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
          </div>
        `
          )
          .join('')}
      </section>

      <section class="resume-block">
        <h2>Enterprise Platforms</h2>
        ${projects
          .map(
            (p) => `
          <div class="resume-item">
            <div class="resume-item-head">
              <strong>${escapeHtml(p.title)}</strong>
              <span>${escapeHtml((p.stack || []).slice(0, 5).join(' · '))}</span>
            </div>
            <p>${escapeHtml(p.summary)}</p>
          </div>
        `
          )
          .join('')}
      </section>

      <section class="resume-block resume-two-col">
        <div>
          <h2>Education</h2>
          ${education
            .map(
              (edu) =>
                `<p><strong>${escapeHtml(edu.degree)}</strong><br/>${escapeHtml(edu.institution)} (${escapeHtml(edu.period)})</p>`
            )
            .join('')}
        </div>
        <div>
          <h2>Certifications</h2>
          <ul>
            ${certifications.map((c) => `<li>${escapeHtml(c.title)} — ${escapeHtml(c.issuer)}</li>`).join('')}
          </ul>
        </div>
      </section>
    </div>
  `;
}
