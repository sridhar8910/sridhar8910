import { evaluateApiSandboxRequest, runVectorRagQuery } from './rag-engine.js';
import { escapeHtml } from './utils.js';

/**
 * Unified Precision Engineering Workbench.
 * Combines Architecture Topology Simulator (#architecture), Live Editable API Console (#api-sandbox),
 * and Live Client-Side Vector RAG Engine (#rag-demo) into one tactile, cohesive instrument
 * without cluttering the page with repetitive boxed widgets.
 */
export class LabsController {
  constructor(store, notify) {
    this.store = store;
    this.notify = notify;
    this.timers = new Set();
    this.simRunning = false;
    this.ragRunning = false;
    this.selectedEndpointId = null;
    this.authEnabled = true;
    this.apiRequestDrafts = new Map();
  }

  schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  clearTimers() {
    for (const id of this.timers) {
      clearTimeout(id);
    }
    this.timers.clear();
  }

  renderAll(state) {
    this.renderWorkbenchChrome(state);
    this.renderArchitecture(state);
    this.renderApiSandbox(state);
    this.renderRagStudio(state);
  }

  renderWorkbenchChrome(state) {
    const tabsMount = document.getElementById('workbench-tabs-mount');
    if (tabsMount) {
      const tabs = [
        { id: 'architecture', num: '01', label: 'System Topology', sub: 'Live Request Trace' },
        { id: 'api-sandbox', num: '02', label: 'Live API Console', sub: 'Editable JSON + Auth' },
        { id: 'rag-demo', num: '03', label: 'Vector RAG Engine', sub: 'Cosine Search + Citations' },
      ];
      tabsMount.innerHTML = tabs
        .map(
          (t) => `
          <button
            type="button"
            class="wb-mode-btn ${state.activeLab === t.id ? 'is-active' : ''}"
            data-action="set-active-lab"
            data-lab-id="${t.id}"
            role="tab"
            aria-selected="${state.activeLab === t.id ? 'true' : 'false'}"
          >
            <span class="wb-mode-num">${t.num}</span>
            <span class="wb-mode-title">${t.label}</span>
            <span class="wb-mode-sub">${t.sub}</span>
          </button>
        `
        )
        .join('');
    }

    for (const panelId of ['architecture', 'api-sandbox', 'rag-demo']) {
      const panel = document.getElementById(`wb-panel-${panelId}`);
      if (panel) {
        panel.classList.toggle('is-active', state.activeLab === panelId);
      }
    }
  }

  renderArchitecture(state) {
    const mount = document.getElementById('architecture-mount');
    if (!mount) return;
    const archs = state.data.architectures || [];
    if (archs.length === 0) return;

    const activeArch = archs.find((a) => a.id === state.activeArchId) || archs[0];
    const activeNode =
      activeArch.nodes.find((n) => n.id === state.activeArchNodeId) || activeArch.nodes[0];
    const totalRtt = activeArch.nodes.reduce((sum, n) => sum + (Number(n.latencyMs) || 10), 0);

    const tabsHtml = archs
      .map(
        (arch) => `
        <button
          type="button"
          class="wb-subtab ${arch.id === activeArch.id ? 'is-active' : ''}"
          data-action="select-arch"
          data-arch-id="${escapeHtml(arch.id)}"
        >
          ${escapeHtml(arch.name)}
          <span>${escapeHtml(arch.subtitle)}</span>
        </button>
      `
      )
      .join('');

    const nodesHtml = activeArch.nodes
      .map(
        (node, idx) => `
        <button
          type="button"
          class="topo-node ${node.id === activeNode.id ? 'is-active' : ''}"
          data-action="select-arch-node"
          data-arch-id="${escapeHtml(activeArch.id)}"
          data-node-id="${escapeHtml(node.id)}"
          id="arch-node-${escapeHtml(node.id)}"
        >
          <div class="topo-node-top">
            <span class="topo-step">0${idx + 1}</span>
            <span class="topo-ms">${Number(node.latencyMs) || 12}ms</span>
          </div>
          <div class="topo-title">${escapeHtml(node.title)}</div>
          <div class="topo-sub">${escapeHtml(node.badge)} · ${escapeHtml(node.sub)}</div>
        </button>
        ${idx < activeArch.nodes.length - 1 ? `<div class="topo-arrow" id="arch-wire-${idx}" aria-hidden="true">→</div>` : ''}
      `
      )
      .join('');

    const metricsHtml = (activeNode.metrics || [])
      .map(
        (m) => `
        <div class="wb-kv">
          <span>${escapeHtml(m.label)}</span>
          <strong>${escapeHtml(m.value)}</strong>
        </div>
      `
      )
      .join('');

    mount.innerHTML = `
      <div class="wb-bar">
        <div class="wb-subtabs">${tabsHtml}</div>
        <button type="button" class="btn-arch btn-arch-primary btn-compact" id="simulate-flow-btn" data-action="simulate-arch-flow">
          Trace Live Request ▸
        </button>
      </div>

      <div class="topo-strip">${nodesHtml}</div>

      <div class="wb-trace-line" id="arch-trace-bar" aria-live="polite">
        <span>${escapeHtml(activeArch.summary)}</span>
        <span class="mono-accent">EST. END-TO-END ${totalRtt}MS</span>
      </div>

      <div class="wb-split">
        <div class="wb-inspector-meta">
          <span class="mono-label">${escapeHtml(activeNode.badge)}</span>
          <h3>${escapeHtml(activeNode.detailTitle || activeNode.title)}</h3>
          <p>${escapeHtml(activeNode.description)}</p>
          <div class="wb-kv-grid">${metricsHtml}</div>
        </div>

        <div class="wb-code-pane">
          <div class="wb-code-head">
            <span>${escapeHtml(activeNode.filename)}</span>
            <button type="button" class="text-action-btn" data-action="copy-text" data-copy-value="${escapeHtml(activeNode.code)}" data-copy-label="Code">Copy</button>
          </div>
          <pre class="mono-code-block"><code>${escapeHtml(activeNode.code)}</code></pre>
        </div>
      </div>
    `;
  }

  simulateArchitectureFlow() {
    if (this.simRunning) return;
    const state = this.store.getState();
    const arch =
      state.data.architectures.find((a) => a.id === state.activeArchId) ||
      state.data.architectures[0];
    if (!arch || !arch.nodes.length) return;

    this.simRunning = true;
    const btn = document.getElementById('simulate-flow-btn');
    const bar = document.getElementById('arch-trace-bar');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Tracing...';
    }

    let cumulativeMs = 0;
    arch.nodes.forEach((node, idx) => {
      this.schedule(() => {
        document.querySelectorAll('.topo-node').forEach((el) => el.classList.remove('is-tracing'));
        document.querySelectorAll('.topo-arrow').forEach((el) => el.classList.remove('is-firing'));

        document.getElementById(`arch-node-${node.id}`)?.classList.add('is-tracing');
        if (idx > 0) {
          document.getElementById(`arch-wire-${idx - 1}`)?.classList.add('is-firing');
        }

        cumulativeMs += Number(node.latencyMs) || 12;
        if (bar) {
          bar.innerHTML = `
            <span>HOP ${idx + 1}/${arch.nodes.length} · <strong>${escapeHtml(node.title)}</strong> (${escapeHtml(node.badge)})</span>
            <span class="mono-accent">ELAPSED ${cumulativeMs}MS</span>
          `;
        }
      }, idx * 380);
    });

    this.schedule(() => {
      document.querySelectorAll('.topo-node').forEach((el) => el.classList.remove('is-tracing'));
      document.querySelectorAll('.topo-arrow').forEach((el) => el.classList.remove('is-firing'));
      this.simRunning = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Trace Live Request ▸';
      }
      if (bar) {
        bar.innerHTML = `
          <span>TRACE COMPLETE · ${escapeHtml(arch.name)} responded across all ${arch.nodes.length} production tiers.</span>
          <span class="mono-accent">200 OK · ${cumulativeMs}MS</span>
        `;
      }
    }, arch.nodes.length * 380 + 220);
  }

  renderApiSandbox(state) {
    const mount = document.getElementById('api-sandbox-mount');
    if (!mount) return;
    const endpoints = state.data.apiSandbox || [];
    if (endpoints.length === 0) return;

    if (!this.selectedEndpointId || !endpoints.some((e) => e.id === this.selectedEndpointId)) {
      this.selectedEndpointId = endpoints[0].id;
    }

    const activeEp = endpoints.find((e) => e.id === this.selectedEndpointId) || endpoints[0];
    const currentDraft =
      this.apiRequestDrafts.get(activeEp.id) ?? JSON.stringify(activeEp.defaultPayload, null, 2);

    const initialResult = evaluateApiSandboxRequest({
      endpointId: activeEp.id,
      rawJson: currentDraft,
      includeAuth: this.authEnabled,
      portfolioData: state.data,
    });

    mount.innerHTML = `
      <div class="wb-bar">
        <div class="api-bar-left">
          <span class="verb-tag">${escapeHtml(activeEp.method)}</span>
          <select id="sandbox-endpoint-select" class="wb-select" aria-label="Choose API endpoint">
            ${endpoints
              .map(
                (ep) => `
              <option value="${escapeHtml(ep.id)}" ${ep.id === activeEp.id ? 'selected' : ''}>
                ${escapeHtml(ep.path)} — ${escapeHtml(ep.label)}
              </option>
            `
              )
              .join('')}
          </select>
        </div>
        <div class="api-bar-right">
          <label class="auth-check">
            <input type="checkbox" id="sandbox-auth-toggle" ${this.authEnabled ? 'checked' : ''} />
            <span>JWT Bearer</span>
          </label>
          <button type="button" class="btn-arch btn-arch-outline btn-compact" data-action="copy-curl">Copy cURL</button>
          <button type="button" class="btn-arch btn-arch-primary btn-compact" id="sandbox-send-btn" data-action="execute-api-sandbox">Execute ▸</button>
        </div>
      </div>

      <div class="wb-split">
        <div class="wb-code-pane">
          <div class="wb-code-head">
            <span>REQUEST PAYLOAD (EDITABLE JSON)</span>
            <span>${escapeHtml(activeEp.service)}</span>
          </div>
          <textarea
            id="sandbox-payload-editor"
            class="wb-json-editor"
            spellcheck="false"
            aria-label="Editable JSON request payload"
          >${escapeHtml(currentDraft)}</textarea>
        </div>

        <div class="wb-code-pane">
          <div class="wb-code-head">
            <span class="resp-meta">
              <strong id="sandbox-status-pill" class="status-flag ${initialResult.statusCode < 300 ? 'is-ok' : 'is-err'}">${escapeHtml(initialResult.statusText)}</strong>
              <span id="sandbox-latency-pill">${initialResult.latencyMs}ms</span>
            </span>
            <span>application/json · DRF</span>
          </div>
          <pre class="mono-code-block wb-resp-pre"><code id="sandbox-response-code">${escapeHtml(JSON.stringify(initialResult.body, null, 2))}</code></pre>
        </div>
      </div>
    `;

    const selectEl = document.getElementById('sandbox-endpoint-select');
    const authEl = document.getElementById('sandbox-auth-toggle');
    const editorEl = document.getElementById('sandbox-payload-editor');

    if (selectEl) {
      selectEl.addEventListener('change', () => {
        if (editorEl) this.apiRequestDrafts.set(this.selectedEndpointId, editorEl.value);
        this.selectedEndpointId = selectEl.value;
        this.renderApiSandbox(this.store.getState());
      });
    }
    if (authEl) {
      authEl.addEventListener('change', () => {
        this.authEnabled = authEl.checked;
        this.executeApiSandbox(true);
      });
    }
    if (editorEl) {
      editorEl.addEventListener('input', () => {
        this.apiRequestDrafts.set(this.selectedEndpointId, editorEl.value);
      });
    }
  }

  executeApiSandbox(immediate = false) {
    const editorEl = document.getElementById('sandbox-payload-editor');
    const statusPill = document.getElementById('sandbox-status-pill');
    const latencyPill = document.getElementById('sandbox-latency-pill');
    const codeEl = document.getElementById('sandbox-response-code');
    const sendBtn = document.getElementById('sandbox-send-btn');
    if (!editorEl || !codeEl) return;

    const rawJson = editorEl.value;
    this.apiRequestDrafts.set(this.selectedEndpointId, rawJson);

    const applyResult = () => {
      const result = evaluateApiSandboxRequest({
        endpointId: this.selectedEndpointId,
        rawJson,
        includeAuth: this.authEnabled,
        portfolioData: this.store.getState().data,
      });

      if (statusPill) {
        statusPill.textContent = result.statusText;
        statusPill.className = `status-flag ${result.statusCode < 300 ? 'is-ok' : 'is-err'}`;
      }
      if (latencyPill) latencyPill.textContent = `${result.latencyMs}ms`;
      codeEl.textContent = JSON.stringify(result.body, null, 2);

      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = 'Execute ▸';
      }
    };

    if (immediate) {
      applyResult();
      return;
    }

    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = 'Executing...';
    }
    this.schedule(applyResult, 180);
  }

  buildCurlCommand() {
    const state = this.store.getState();
    const ep =
      state.data.apiSandbox.find((e) => e.id === this.selectedEndpointId) ||
      state.data.apiSandbox[0];
    const editorEl = document.getElementById('sandbox-payload-editor');
    const payload = (editorEl?.value || JSON.stringify(ep.defaultPayload)).replace(/\s+/g, ' ').trim();
    const authHeader = this.authEnabled ? ` \\\n  -H "Authorization: Bearer <JWT_ACCESS_TOKEN>"` : '';
    return `curl -X ${ep.method} "https://api.sridhar.dev${ep.path}" \\\n  -H "Content-Type: application/json"${authHeader} \\\n  -d '${payload}'`;
  }

  renderRagStudio(state) {
    const mount = document.getElementById('rag-demo-mount');
    if (!mount) return;
    const presets = state.data.ragPresets || [];
    const defaultQuery = presets[0] || 'How does VerifiHireAI compute candidate ATS fit scores?';

    mount.innerHTML = `
      <form class="rag-cmd-bar" id="rag-query-form">
        <span class="rag-prompt-prefix">QUERY //</span>
        <input
          type="text"
          id="rag-custom-input"
          class="rag-line-input"
          value="${escapeHtml(defaultQuery)}"
          placeholder="Ask any question about NeevPath, VerifiHireAI, ChromaDB, Django, Azure..."
          aria-label="Enter question for RAG vector retrieval"
        />
        <button type="submit" class="btn-arch btn-arch-primary btn-compact" id="rag-run-btn">Run Search ▸</button>
      </form>

      <div class="rag-presets-line">
        <span class="mono-label">SAMPLES:</span>
        ${presets
          .map(
            (q) => `
          <button type="button" class="rag-preset-link" data-action="fill-rag-preset" data-query="${escapeHtml(q)}">
            ${escapeHtml(q.length > 56 ? `${q.slice(0, 56)}…` : q)}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="rag-pipeline-strip">
        <span class="rag-step-item" id="rag-stage-1">01 Tokenize (384-d)</span>
        <span class="rag-step-item" id="rag-stage-2">02 Cosine Retrieval</span>
        <span class="rag-step-item" id="rag-stage-3">03 Context Prompt</span>
        <span class="rag-step-item" id="rag-stage-4">04 Grounded Synthesis</span>
      </div>

      <div class="rag-results-split" id="rag-output-grid">
        <div class="rag-idle-note">
          Type any custom question above or pick a sample prompt to run live cosine similarity retrieval across Sridhar's architecture &amp; live portfolio store.
        </div>
      </div>
    `;

    const form = document.getElementById('rag-query-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.runRagQuery();
      });
    }
  }

  runRagQuery(overrideQuery = null) {
    if (this.ragRunning) return;
    const inputEl = document.getElementById('rag-custom-input');
    const outputEl = document.getElementById('rag-output-grid');
    const runBtn = document.getElementById('rag-run-btn');
    if (!inputEl || !outputEl) return;

    if (typeof overrideQuery === 'string') {
      inputEl.value = overrideQuery;
    }

    const result = runVectorRagQuery(inputEl.value, this.store.getState().data, 3);
    if (!result.ok) {
      this.notify?.(result.error, 'warn');
      return;
    }

    this.ragRunning = true;
    if (runBtn) {
      runBtn.disabled = true;
      runBtn.textContent = 'Retrieving...';
    }

    const setStage = (activeIdx) => {
      for (let i = 1; i <= 4; i++) {
        const el = document.getElementById(`rag-stage-${i}`);
        if (!el) continue;
        el.classList.toggle('is-done', i < activeIdx);
        el.classList.toggle('is-active', i === activeIdx);
      }
    };

    setStage(1);
    outputEl.innerHTML = `<div class="rag-idle-note">Computing 384-d cosine distances against live portfolio corpus...</div>`;

    this.schedule(() => setStage(2), 140);
    this.schedule(() => setStage(3), 290);
    this.schedule(() => {
      setStage(5);
      const chunksHtml = result.matches
        .map(
          (m, idx) => `
          <div class="rag-cite-row">
            <div class="rag-cite-head">
              <span class="mono-accent">CHUNK 0${idx + 1} · ${escapeHtml(m.collection)}</span>
              <span class="mono-label">SIM ${m.similarity.toFixed(2)} · DIST ${m.distance.toFixed(2)}</span>
            </div>
            <div class="rag-cite-src">${escapeHtml(m.source)}</div>
            <p>${escapeHtml(m.content)}</p>
          </div>
        `
        )
        .join('');

      outputEl.innerHTML = `
        <div class="rag-synthesis-col">
          <div class="sub-rule-head">
            <span>GROUNDED RESPONSE</span>
            <span>${result.elapsedMs}MS · TOP-${result.matches.length}</span>
          </div>
          <p class="rag-answer-copy">${escapeHtml(result.answer)}</p>
          <details class="rag-prompt-toggle">
            <summary>Inspect Augmented Prompt Payload</summary>
            <pre class="mono-code-block"><code>${escapeHtml(result.augmentedPrompt)}</code></pre>
          </details>
        </div>
        <div class="rag-cites-col">${chunksHtml}</div>
      `;

      this.ragRunning = false;
      if (runBtn) {
        runBtn.disabled = false;
        runBtn.textContent = 'Run Search ▸';
      }
    }, 460);
  }

  destroy() {
    this.clearTimers();
  }
}
