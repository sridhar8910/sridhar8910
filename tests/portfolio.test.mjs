import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { DEFAULT_PORTFOLIO_DATA, normalizePortfolioData } from '../js/default-data.js';
import { evaluateApiSandboxRequest, runVectorRagQuery } from '../js/rag-engine.js';
import { PortfolioStore } from '../js/store.js';
import { escapeHtml, sanitizeIconClass, sanitizeUrl } from '../js/utils.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('portfolio.json is valid, schema-normalized, and GitHub Pages subpath safe', async () => {
  const raw = await fs.readFile(path.join(ROOT_DIR, 'data', 'portfolio.json'), 'utf8');
  const parsed = JSON.parse(raw);
  const normalized = normalizePortfolioData(parsed);

  assert.equal(normalized.meta.canonicalUrl, 'https://sridhar8910.github.io/sridhar8910/');
  assert.equal(normalized.profile.avatar, './avatar.jpg');
  assert.ok(normalized.projects.length >= 3);
  assert.ok(normalized.skills.length >= 20);
  assert.ok(normalized.architectures.length >= 3);
  assert.equal(normalized.profile.name, DEFAULT_PORTFOLIO_DATA.profile.name);
});

test('index.html preserves all README deep-link anchors and uses relative asset paths', async () => {
  const html = await fs.readFile(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const requiredIds = [
    'about',
    'snapshot',
    'architecture',
    'api-sandbox',
    'rag-demo',
    'projects',
    'skills',
    'experience',
    'certifications',
    'contact',
  ];
  for (const id of requiredIds) {
    assert.match(html, new RegExp(`id="${id}"`), `Missing anchor id="${id}" in index.html`);
  }

  // Must not use root-absolute local asset links that break on /sridhar8910/ subpath
  assert.doesNotMatch(html, /(href|src)="\/(?!\/)/, 'Found root-absolute path that breaks GitHub Pages subpath');
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/script\.js"/);
  assert.match(html, /https:\/\/sridhar8910\.github\.io\/sridhar8910\//);
});

test('strict XSS escaping and URL sanitization block malicious payloads', () => {
  assert.equal(
    escapeHtml('<img src=x onerror="alert(1)">'),
    '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'
  );
  assert.equal(sanitizeUrl('javascript:alert(1)', '#'), '#');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>', '#'), '#');
  assert.equal(sanitizeUrl('https://sridhar8910.github.io/sridhar8910/#', '#'), 'https://sridhar8910.github.io/sridhar8910/#');
  assert.equal(sanitizeUrl('./avatar.jpg', '#'), './avatar.jpg');
  assert.equal(sanitizeUrl('mailto:gudasridharreddy2002@gmail.com', '#'), 'mailto:gudasridharreddy2002@gmail.com');
  assert.equal(sanitizeIconClass('fa-solid fa-code" onclick="x'), 'fa-solid fa-code onclickx');
});

test('PortfolioStore supports live CRUD, JSON import/export, theme switching, and reset', async () => {
  const storage = createMemoryStorage();
  const session = createMemoryStorage();
  const store = new PortfolioStore({
    storage,
    session,
    fetch: async () => ({ ok: true, json: async () => DEFAULT_PORTFOLIO_DATA }),
  });

  await store.hydrate('./data/portfolio.json');
  assert.equal(store.getState().dataSource, 'json');

  store.setTheme('noir-ink');
  assert.equal(store.getState().theme, 'noir-ink');

  store.setActiveLab('rag-demo');
  assert.equal(store.getState().activeLab, 'rag-demo');

  store.updateProfile({ name: 'Sridhar R. Guda', availability: 'Hiring Demo Ready' });
  assert.equal(store.getState().data.profile.name, 'Sridhar R. Guda');
  assert.equal(store.getState().hasLocalOverrides, true);

  const createdProj = store.addProject({
    title: 'QuantumRAG Orchestrator',
    badge: 'GenAI',
    category: 'ai',
    summary: 'Real-time multi-agent orchestrator built with FastAPI and ChromaDB.',
    stack: ['Python', 'FastAPI', 'ChromaDB'],
    highlights: ['Sub-50ms routing'],
  });
  assert.ok(createdProj?.id);
  assert.equal(store.getState().data.projects[0].title, 'QuantumRAG Orchestrator');

  // Dynamic RAG index must immediately retrieve the newly created Studio project
  const ragRes = runVectorRagQuery('Tell me about QuantumRAG Orchestrator', store.getState().data, 3);
  assert.equal(ragRes.ok, true);
  assert.match(ragRes.matches[0].source, /QuantumRAG Orchestrator/);

  const exported = store.exportJson();
  store.resetToDefaults();
  assert.equal(store.getState().data.profile.name, 'Sridhar Reddy Guda');

  store.importJson(exported);
  assert.equal(store.getState().data.profile.name, 'Sridhar R. Guda');
  assert.throws(() => store.importJson('[]'), /JSON object/);

  store.destroy();
});

test('PortfolioStore syncGitHub caches repos and handles network failure gracefully', async () => {
  let fetchCalls = 0;
  const mockFetch = async (url) => {
    fetchCalls += 1;
    if (url.endsWith('/repos?sort=updated&per_page=12')) {
      return {
        ok: true,
        json: async () => [
          {
            id: 1,
            name: 'sridhar8910',
            description: 'Dynamic AI Engineering Portfolio',
            language: 'JavaScript',
            stargazers_count: 5,
            forks_count: 1,
            fork: false,
            updated_at: new Date().toISOString(),
            html_url: 'https://github.com/sridhar8910/sridhar8910',
          },
        ],
      };
    }
    return {
      ok: true,
      json: async () => ({ login: 'sridhar8910', public_repos: 14, followers: 12, following: 8 }),
    };
  };

  const store = new PortfolioStore({
    storage: createMemoryStorage(),
    session: createMemoryStorage(),
    fetch: mockFetch,
  });

  await store.syncGitHub(false);
  assert.equal(store.getState().github.status, 'ready');
  assert.equal(store.getState().github.profile.publicRepos, 14);
  assert.equal(store.getState().github.repos.length, 1);
  assert.equal(fetchCalls, 2);

  // Second call hits sessionStorage cache (no additional fetches)
  await store.syncGitHub(false);
  assert.equal(fetchCalls, 2);
  store.destroy();
});

test('Vector RAG engine retrieves domain-accurate top chunks', () => {
  const neev = runVectorRagQuery('How does NeevPath use ChromaDB for student doubt clarification?', DEFAULT_PORTFOLIO_DATA);
  assert.equal(neev.ok, true);
  assert.equal(neev.matches[0].collection, 'neevpath_curriculum');

  const vh = runVectorRagQuery('How does VerifiHireAI calculate ATS resume fit scores?', DEFAULT_PORTFOLIO_DATA);
  assert.equal(vh.ok, true);
  assert.equal(vh.matches[0].collection, 'hr_jd_embeddings');

  const ss = runVectorRagQuery('How does SoulSupport enforce RBAC and JWT permissions?', DEFAULT_PORTFOLIO_DATA);
  assert.equal(ss.ok, true);
  assert.equal(ss.matches[0].collection, 'security_rbac');

  const empty = runVectorRagQuery('   ', DEFAULT_PORTFOLIO_DATA);
  assert.equal(empty.ok, false);
});

test('API Sandbox evaluator responds accurately to 200, 400, and 401 paths', () => {
  const badJson = evaluateApiSandboxRequest({
    endpointId: 'rag_query',
    rawJson: '{invalid-json',
    includeAuth: true,
    portfolioData: DEFAULT_PORTFOLIO_DATA,
  });
  assert.equal(badJson.statusCode, 400);

  const unauth = evaluateApiSandboxRequest({
    endpointId: 'ats_score',
    rawJson: '{"skills":["Python"]}',
    includeAuth: false,
    portfolioData: DEFAULT_PORTFOLIO_DATA,
  });
  assert.equal(unauth.statusCode, 401);

  const okAts = evaluateApiSandboxRequest({
    endpointId: 'ats_score',
    rawJson: '{"candidate":"Sridhar","skills":["Python","Django","ChromaDB","Docker"]}',
    includeAuth: true,
    portfolioData: DEFAULT_PORTFOLIO_DATA,
  });
  assert.equal(okAts.statusCode, 200);
  assert.ok(okAts.body.ats_fit_score >= 85);
  assert.equal(okAts.body.recommendation, 'STRONG_MATCH');
});
