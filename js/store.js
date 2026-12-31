import {
  DEFAULT_PORTFOLIO_DATA,
  MAX_COLLECTION_ITEMS,
  VALID_THEME_IDS,
  normalizePortfolioData,
} from './default-data.js';
import { clamp, deepClone, slugify } from './utils.js';

const STORAGE_DATA_KEY = 'sridhar_portfolio_v2_data';
const STORAGE_THEME_KEY = 'sridhar_portfolio_v2_theme';
const STORAGE_GH_CACHE_KEY = 'sridhar_portfolio_v2_gh_cache';
const GH_CACHE_TTL_MS = 10 * 60 * 1000;

function readStorage(storage, key) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(storage, key, value) {
  try {
    storage?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeStorage(storage, key) {
  try {
    storage?.removeItem(key);
  } catch {
    // Ignore restricted storage mode
  }
}

export class PortfolioStore {
  constructor(options = {}) {
    this.storage = options.storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);
    this.session = options.session ?? (typeof globalThis.sessionStorage !== 'undefined' ? globalThis.sessionStorage : null);
    this.fetchImpl = options.fetch ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);

    this.baseData = deepClone(DEFAULT_PORTFOLIO_DATA);
    this.listeners = new Set();
    this.activeControllers = new Set();

    const savedTheme = readStorage(this.storage, STORAGE_THEME_KEY);
    this.state = {
      data: deepClone(DEFAULT_PORTFOLIO_DATA),
      theme: VALID_THEME_IDS.has(savedTheme) ? savedTheme : DEFAULT_PORTFOLIO_DATA.meta.defaultTheme,
      roleLens: 'all',
      activeLab: 'architecture',
      activeArchId: DEFAULT_PORTFOLIO_DATA.architectures[0].id,
      activeArchNodeId: DEFAULT_PORTFOLIO_DATA.architectures[0].nodes[0].id,
      activeSkillGroup: 'all',
      skillSearch: '',
      projectCategory: 'all',
      projectSearch: '',
      hasLocalOverrides: false,
      dataSource: 'embedded',
      github: {
        status: 'idle',
        profile: null,
        repos: [],
        error: null,
      },
    };
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(changedKeys = ['all']) {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(snapshot, changedKeys);
      } catch (err) {
        console.error('[PortfolioStore] Subscriber failed:', err);
      }
    }
  }

  getState() {
    return this.state;
  }

  async hydrate(jsonUrl = './data/portfolio.json') {
    let loadedFromJson = null;
    if (this.fetchImpl) {
      const controller = new AbortController();
      this.activeControllers.add(controller);
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await this.fetchImpl(jsonUrl, { cache: 'no-cache', signal: controller.signal });
        if (res.ok) {
          const parsed = await res.json();
          loadedFromJson = normalizePortfolioData(parsed);
          this.baseData = deepClone(loadedFromJson);
        }
      } catch {
        // Fallback to embedded snapshot cleanly (e.g. file:// or offline)
      } finally {
        clearTimeout(timer);
        this.activeControllers.delete(controller);
      }
    }

    const savedRaw = readStorage(this.storage, STORAGE_DATA_KEY);
    if (savedRaw) {
      try {
        const parsedOverride = normalizePortfolioData(JSON.parse(savedRaw));
        this.state.data = parsedOverride;
        this.state.hasLocalOverrides = true;
        this.state.dataSource = 'studio-override';
      } catch {
        removeStorage(this.storage, STORAGE_DATA_KEY);
        this.state.data = deepClone(loadedFromJson ?? this.baseData);
        this.state.dataSource = loadedFromJson ? 'json' : 'embedded';
      }
    } else {
      this.state.data = deepClone(loadedFromJson ?? this.baseData);
      this.state.dataSource = loadedFromJson ? 'json' : 'embedded';
    }

    const firstArch = this.state.data.architectures[0];
    if (firstArch) {
      this.state.activeArchId = firstArch.id;
      this.state.activeArchNodeId = firstArch.nodes[0]?.id ?? '';
    }

    this.emit(['data', 'theme']);
    return this.state.data;
  }

  async syncGitHub(forceRefresh = false) {
    const username = (this.state.data.meta.githubUsername || '').trim();
    if (!username || !this.fetchImpl) return;

    if (!forceRefresh) {
      const cachedRaw = readStorage(this.session, STORAGE_GH_CACHE_KEY);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          if (
            cached?.username === username &&
            Date.now() - cached.fetchedAt < GH_CACHE_TTL_MS &&
            Array.isArray(cached.repos)
          ) {
            this.state.github = {
              status: 'ready',
              profile: cached.profile,
              repos: cached.repos,
              error: null,
            };
            this.emit(['github']);
            return;
          }
        } catch {
          removeStorage(this.session, STORAGE_GH_CACHE_KEY);
        }
      }
    }

    this.state.github = { ...this.state.github, status: 'loading', error: null };
    this.emit(['github']);

    const controller = new AbortController();
    this.activeControllers.add(controller);
    const timer = setTimeout(() => controller.abort(), 7000);

    try {
      const headers = { Accept: 'application/vnd.github+json' };
      const [userRes, reposRes] = await Promise.all([
        this.fetchImpl(`https://api.github.com/users/${encodeURIComponent(username)}`, {
          headers,
          signal: controller.signal,
        }),
        this.fetchImpl(
          `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12`,
          { headers, signal: controller.signal }
        ),
      ]);

      if (!userRes.ok || !reposRes.ok) {
        throw new Error(`GitHub API responded with status ${userRes.status}/${reposRes.status}`);
      }

      const [userJson, reposJson] = await Promise.all([userRes.json(), reposRes.json()]);
      const profile = {
        login: String(userJson.login || username),
        publicRepos: Number(userJson.public_repos) || 0,
        followers: Number(userJson.followers) || 0,
        following: Number(userJson.following) || 0,
        htmlUrl: String(userJson.html_url || `https://github.com/${username}`),
      };

      const repos = (Array.isArray(reposJson) ? reposJson : [])
        .filter((r) => r && !r.fork)
        .slice(0, 6)
        .map((r) => ({
          id: r.id,
          name: String(r.name || 'repository'),
          description: String(r.description || 'Production code repository & engineering artifacts.'),
          language: String(r.language || 'Code'),
          stars: Number(r.stargazers_count) || 0,
          forks: Number(r.forks_count) || 0,
          updatedAt: r.updated_at || null,
          htmlUrl: String(r.html_url || `https://github.com/${username}`),
          homepage: r.homepage ? String(r.homepage) : '',
          topics: Array.isArray(r.topics) ? r.topics.slice(0, 4) : [],
        }));

      this.state.github = { status: 'ready', profile, repos, error: null };
      writeStorage(
        this.session,
        STORAGE_GH_CACHE_KEY,
        JSON.stringify({ username, fetchedAt: Date.now(), profile, repos })
      );
    } catch (err) {
      this.state.github = {
        status: 'offline',
        profile: null,
        repos: [],
        error: err?.name === 'AbortError' ? 'GitHub request timed out' : String(err?.message || 'Unable to reach GitHub API'),
      };
    } finally {
      clearTimeout(timer);
      this.activeControllers.delete(controller);
      this.emit(['github']);
    }
  }

  persistData() {
    this.state.hasLocalOverrides = true;
    this.state.dataSource = 'studio-override';
    writeStorage(this.storage, STORAGE_DATA_KEY, JSON.stringify(this.state.data));
  }

  setTheme(themeId) {
    if (!VALID_THEME_IDS.has(themeId)) return;
    this.state.theme = themeId;
    writeStorage(this.storage, STORAGE_THEME_KEY, themeId);
    this.emit(['theme']);
  }

  cycleTheme() {
    const ids = [...VALID_THEME_IDS];
    const nextIdx = (ids.indexOf(this.state.theme) + 1) % ids.length;
    this.setTheme(ids[nextIdx]);
    return ids[nextIdx];
  }

  setRoleLens(roleId) {
    const valid = this.state.data.profile.roles.some((r) => r.id === roleId);
    if (!valid) return;
    this.state.roleLens = roleId;
    this.emit(['roleLens']);
  }

  setActiveLab(labId) {
    if (!['architecture', 'api-sandbox', 'rag-demo'].includes(labId)) return;
    this.state.activeLab = labId;
    this.emit(['lab']);
  }

  setActiveArchitecture(archId, nodeId = null) {
    const arch = this.state.data.architectures.find((a) => a.id === archId);
    if (!arch) return;
    this.state.activeArchId = arch.id;
    const validNode = nodeId && arch.nodes.some((n) => n.id === nodeId);
    this.state.activeArchNodeId = validNode ? nodeId : arch.nodes[0]?.id ?? '';
    this.emit(['architecture']);
  }

  setSkillFilter({ group, search }) {
    if (group !== undefined) this.state.activeSkillGroup = group;
    if (search !== undefined) this.state.skillSearch = String(search).slice(0, 80);
    this.emit(['skills']);
  }

  setProjectFilter({ category, search }) {
    if (category !== undefined) this.state.projectCategory = category;
    if (search !== undefined) this.state.projectSearch = String(search).slice(0, 80);
    this.emit(['projects']);
  }

  updateProfile(patch) {
    if (!patch || typeof patch !== 'object') return;
    const allowed = [
      'name',
      'roleTitle',
      'headlineLead',
      'headlineItalic',
      'headlineTrail',
      'availability',
      'location',
      'summary',
      'currentCompany',
      'avatar',
    ];
    for (const key of allowed) {
      if (typeof patch[key] === 'string') {
        this.state.data.profile[key] = patch[key].trim();
      }
    }
    if (Array.isArray(patch.stats)) {
      this.state.data.profile.stats = patch.stats.slice(0, 6).map((s) => ({
        value: clamp(s.value, 0, 999999),
        suffix: String(s.suffix ?? '').slice(0, 8),
        label: String(s.label ?? '').trim().slice(0, 60) || 'Metric',
      }));
    }
    this.persistData();
    this.emit(['data']);
  }

  updateContact(patch) {
    if (!patch || typeof patch !== 'object') return;
    const allowed = ['headline', 'subheadline', 'email', 'phone', 'linkedin', 'linkedinLabel', 'github', 'githubLabel', 'location'];
    for (const key of allowed) {
      if (typeof patch[key] === 'string') {
        this.state.data.contact[key] = patch[key].trim();
      }
    }
    this.persistData();
    this.emit(['data']);
  }

  addProject(input) {
    if (this.state.data.projects.length >= MAX_COLLECTION_ITEMS) return null;
    const title = String(input?.title ?? '').trim();
    if (!title) return null;
    const project = {
      id: slugify(title, 'proj'),
      featured: Boolean(input.featured),
      badge: String(input.badge || 'Custom Build').trim().slice(0, 32),
      category: ['ai', 'backend', 'fullstack', 'devops'].includes(input.category) ? input.category : 'ai',
      icon: String(input.icon || 'fa-solid fa-cube').trim(),
      title,
      tagline: String(input.tagline || 'Production Software Engineering').trim(),
      summary: String(input.summary || '').trim(),
      impact: String(input.impact || 'Production Ready').trim(),
      highlights: Array.isArray(input.highlights)
        ? input.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 8)
        : [],
      stack: Array.isArray(input.stack)
        ? input.stack.map((s) => String(s).trim()).filter(Boolean).slice(0, 12)
        : [],
      codeSnippet: String(input.codeSnippet || '# Production implementation snippet').trim(),
    };
    this.state.data.projects.unshift(project);
    this.persistData();
    this.emit(['data']);
    return project;
  }

  deleteProject(projectId) {
    const before = this.state.data.projects.length;
    this.state.data.projects = this.state.data.projects.filter((p) => p.id !== projectId);
    if (this.state.data.projects.length !== before) {
      this.persistData();
      this.emit(['data']);
      return true;
    }
    return false;
  }

  addSkill(input) {
    if (this.state.data.skills.length >= MAX_COLLECTION_ITEMS) return null;
    const name = String(input?.name ?? '').trim();
    if (!name) return null;
    const skill = {
      id: slugify(name, 'sk'),
      name,
      group: String(input.group || 'backend'),
      role: ['ai', 'backend', 'fullstack', 'devops'].includes(input.role) ? input.role : 'backend',
      level: String(input.level || 'Production').trim().slice(0, 24),
      proficiency: clamp(input.proficiency ?? 85, 10, 100),
      icon: String(input.icon || 'fa-solid fa-code').trim(),
    };
    this.state.data.skills.unshift(skill);
    this.persistData();
    this.emit(['data']);
    return skill;
  }

  deleteSkill(skillId) {
    const before = this.state.data.skills.length;
    this.state.data.skills = this.state.data.skills.filter((s) => s.id !== skillId);
    if (this.state.data.skills.length !== before) {
      this.persistData();
      this.emit(['data']);
      return true;
    }
    return false;
  }

  addExperience(input) {
    if (this.state.data.experience.length >= MAX_COLLECTION_ITEMS) return null;
    const role = String(input?.role ?? '').trim();
    const company = String(input?.company ?? '').trim();
    if (!role || !company) return null;
    const entry = {
      id: slugify(`${company}-${role}`, 'exp'),
      role,
      company,
      location: String(input.location || 'Remote').trim(),
      period: String(input.period || 'Present').trim(),
      category: ['ai', 'backend', 'fullstack', 'devops'].includes(input.category) ? input.category : 'backend',
      tags: Array.isArray(input.tags) ? input.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 14) : [],
      bullets: Array.isArray(input.bullets) ? input.bullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 10) : [],
    };
    this.state.data.experience.unshift(entry);
    this.persistData();
    this.emit(['data']);
    return entry;
  }

  deleteExperience(expId) {
    const before = this.state.data.experience.length;
    this.state.data.experience = this.state.data.experience.filter((e) => e.id !== expId);
    if (this.state.data.experience.length !== before) {
      this.persistData();
      this.emit(['data']);
      return true;
    }
    return false;
  }

  addCertification(input) {
    if (this.state.data.certifications.length >= MAX_COLLECTION_ITEMS) return null;
    const title = String(input?.title ?? '').trim();
    if (!title) return null;
    const cert = {
      id: slugify(title, 'cert'),
      title,
      issuer: String(input.issuer || 'Verified Credential').trim(),
      icon: String(input.icon || 'fa-solid fa-certificate').trim(),
      accent: String(input.accent || '#f59e0b').trim(),
    };
    this.state.data.certifications.unshift(cert);
    this.persistData();
    this.emit(['data']);
    return cert;
  }

  deleteCertification(certId) {
    const before = this.state.data.certifications.length;
    this.state.data.certifications = this.state.data.certifications.filter((c) => c.id !== certId);
    if (this.state.data.certifications.length !== before) {
      this.persistData();
      this.emit(['data']);
      return true;
    }
    return false;
  }

  importJson(jsonText) {
    const parsed = JSON.parse(String(jsonText));
    const normalized = normalizePortfolioData(parsed);
    this.state.data = normalized;
    this.persistData();
    this.emit(['data']);
    return normalized;
  }

  exportJson() {
    return JSON.stringify(this.state.data, null, 2);
  }

  resetToDefaults() {
    removeStorage(this.storage, STORAGE_DATA_KEY);
    this.state.data = deepClone(this.baseData);
    this.state.hasLocalOverrides = false;
    this.state.dataSource = 'json';
    const firstArch = this.state.data.architectures[0];
    if (firstArch) {
      this.state.activeArchId = firstArch.id;
      this.state.activeArchNodeId = firstArch.nodes[0]?.id ?? '';
    }
    this.emit(['data']);
  }

  destroy() {
    for (const controller of this.activeControllers) {
      controller.abort();
    }
    this.activeControllers.clear();
    this.listeners.clear();
  }
}
