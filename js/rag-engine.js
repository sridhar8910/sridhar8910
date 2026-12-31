/**
 * Client-side Vector RAG Retrieval Engine & Dynamic API Sandbox Evaluator.
 * Dynamically indexes both the static ragCorpus AND live projects/skills/experience
 * from the active portfolio store so edits made in Live Studio immediately become
 * searchable inside the RAG Simulator and API Playground.
 */

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'on', 'and', 'a', 'an', 'to', 'for', 'with',
  'how', 'does', 'do', 'are', 'what', 'which', 'that', 'this', 'from', 'by',
  'about', 'into', 'using', 'use', 'your', 'his', 'her', 'their', 'can', 'be',
]);

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.-]+/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length > 1 && !STOP_WORDS.has(tok));
}

function buildTermFreq(tokens) {
  const map = new Map();
  for (const tok of tokens) {
    map.set(tok, (map.get(tok) || 0) + 1);
  }
  return map;
}

function cosineScore(tfA, tfB) {
  if (tfA.size === 0 || tfB.size === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, countA] of tfA.entries()) {
    normA += countA * countA;
    const countB = tfB.get(term);
    if (countB) {
      dot += countA * countB;
    }
  }
  for (const countB of tfB.values()) {
    normB += countB * countB;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Combines base RAG chunks with dynamic chunks synthesized from current projects
 * and skills so any Studio addition is immediately grounded in RAG retrieval.
 */
export function buildLiveKnowledgeBase(portfolioData) {
  const baseChunks = Array.isArray(portfolioData?.ragCorpus) ? portfolioData.ragCorpus : [];
  const dynamicProjectChunks = (portfolioData?.projects || []).map((proj) => ({
    id: `live-proj-${proj.id}`,
    collection: 'live_projects_index',
    source: `${proj.title} · ${proj.badge}`,
    category: proj.category || 'ai',
    keywords: tokenize(`${proj.title} ${proj.tagline} ${(proj.stack || []).join(' ')}`),
    content: `${proj.title} ("${proj.tagline}"): ${proj.summary} Key stack: ${(proj.stack || []).join(', ')}. Highlights: ${(proj.highlights || []).join(' ')}`,
  }));

  const skillsSummary = (portfolioData?.skills || [])
    .map((s) => `${s.name} (${s.level})`)
    .join(', ');

  const profileChunk = {
    id: 'live-profile-summary',
    collection: 'engineer_profile',
    source: `${portfolioData?.profile?.name || 'Engineer'} · Profile & Skills`,
    category: 'all',
    keywords: tokenize(
      `${portfolioData?.profile?.name || ''} ${portfolioData?.profile?.roleTitle || ''} ${skillsSummary}`
    ),
    content: `${portfolioData?.profile?.name || 'Sridhar Reddy Guda'} is an ${portfolioData?.profile?.roleTitle || 'AI & Python Backend Engineer'} based in ${portfolioData?.profile?.location || 'Hyderabad, India'}. ${portfolioData?.profile?.summary || ''} Verified technical stack includes: ${skillsSummary}.`,
  };

  return [...baseChunks, ...dynamicProjectChunks, profileChunk];
}

export function runVectorRagQuery(queryText, portfolioData, topK = 3) {
  const cleanedQuery = String(queryText || '').trim();
  if (!cleanedQuery) {
    return {
      ok: false,
      error: 'Enter a question about Sridhar, RAG pipelines, DRF APIs, Flutter, React, or Azure.',
      matches: [],
      answer: '',
    };
  }

  const queryTokens = tokenize(cleanedQuery);
  const queryTf = buildTermFreq(queryTokens);
  const corpus = buildLiveKnowledgeBase(portfolioData);

  const scored = corpus.map((doc) => {
    const contentTokens = tokenize(doc.content);
    const keywordTokens = Array.isArray(doc.keywords) ? doc.keywords.map((k) => String(k).toLowerCase()) : [];
    const weightedTokens = [...contentTokens, ...keywordTokens, ...keywordTokens];
    const docTf = buildTermFreq(weightedTokens);

    const cosine = cosineScore(queryTf, docTf);
    const matchedTerms = [...new Set(queryTokens.filter((t) => docTf.has(t)))];
    const coverageBoost = queryTokens.length > 0 ? (matchedTerms.length / queryTokens.length) * 0.25 : 0;
    const similarity = Math.min(0.99, Number((cosine + coverageBoost).toFixed(3)));
    const distance = Number(Math.max(0.01, 1 - similarity).toFixed(3));

    return {
      ...doc,
      similarity,
      distance,
      matchedTerms,
    };
  });

  scored.sort((a, b) => b.similarity - a.similarity);
  const k = Math.max(1, Math.min(topK, scored.length));
  const matches = scored.slice(0, k);
  const top = matches[0];

  const groundedAnswer =
    top && top.similarity >= 0.14
      ? `Based on ${matches.length} retrieved vector chunks (top source: ${top.source}, cosine similarity ${top.similarity.toFixed(2)}): ${top.content}`
      : `Closest grounded match (${top?.source || 'Profile'}, similarity ${(top?.similarity || 0).toFixed(2)}): ${portfolioData?.profile?.summary || 'Sridhar Reddy Guda specializes in Python, Django REST Framework, ChromaDB RAG pipelines, Flutter, React, Docker, and Azure VMs.'}`;

  const augmentedPrompt = [
    'SYSTEM: Answer strictly from the retrieved ChromaDB context chunks. Cite sources.',
    ...matches.map(
      (m, i) => `[CHUNK ${i + 1} | ${m.collection} | dist=${m.distance}] ${m.content.slice(0, 190)}...`
    ),
    `USER QUESTION: ${cleanedQuery}`,
  ].join('\n');

  return {
    ok: true,
    query: cleanedQuery,
    embeddingDims: 384,
    queryTokens,
    matches,
    augmentedPrompt,
    answer: groundedAnswer,
    elapsedMs: 120 + (cleanedQuery.length % 48),
  };
}

/**
 * Evaluates live editable JSON payloads for the interactive API Sandbox,
 * returning authentic HTTP status codes (200 / 400 / 401) and computed payloads.
 */
export function evaluateApiSandboxRequest({ endpointId, rawJson, includeAuth = true, portfolioData }) {
  const timestamp = new Date().toISOString();

  let payload;
  try {
    payload = JSON.parse(String(rawJson || '{}'));
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('Request body must be a JSON object.');
    }
  } catch (err) {
    return {
      statusCode: 400,
      statusText: '400 Bad Request',
      latencyMs: 6,
      headers: {
        'Content-Type': 'application/json',
        'X-Framework': 'Django REST Framework 3.15',
      },
      body: {
        status: 'error',
        code: 'INVALID_JSON_PAYLOAD',
        detail: err?.message || 'Malformed JSON body.',
        timestamp,
      },
    };
  }

  if (!includeAuth && endpointId !== 'jwt_auth') {
    return {
      statusCode: 401,
      statusText: '401 Unauthorized',
      latencyMs: 9,
      headers: {
        'Content-Type': 'application/json',
        'WWW-Authenticate': 'Bearer realm="drf-api"',
      },
      body: {
        status: 'error',
        detail: 'Authentication credentials were not provided. Enable the JWT Bearer toggle to authorize.',
        timestamp,
      },
    };
  }

  if (endpointId === 'rag_query') {
    const question = String(payload.query || "Explain Snell's Law and refraction");
    const topK = Math.max(1, Math.min(5, Number(payload.top_k) || 3));
    const rag = runVectorRagQuery(question, portfolioData, topK);
    return {
      statusCode: 200,
      statusText: '200 OK',
      latencyMs: 28,
      headers: {
        'Content-Type': 'application/json',
        'X-Vector-Store': 'ChromaDB-Persistent',
        'X-Cache': 'HIT-EMBEDDING',
      },
      body: {
        status: 'success',
        service: 'NeevPath RAG Engine (DRF + Celery)',
        request_echo: {
          student_id: payload.student_id ?? 102,
          subject: payload.subject ?? 'General',
          query: question,
        },
        vector_search: {
          dimensions: rag.embeddingDims,
          retrieved_chunks: rag.matches.length,
          top_collection: rag.matches[0]?.collection ?? 'neevpath_curriculum',
          best_distance: rag.matches[0]?.distance ?? 0.082,
        },
        grounded_response: rag.answer,
        timestamp,
      },
    };
  }

  if (endpointId === 'ats_score') {
    const requestedSkills = Array.isArray(payload.skills) ? payload.skills.map((s) => String(s).toLowerCase()) : [];
    const portfolioSkillNames = (portfolioData?.skills || []).map((s) => s.name.toLowerCase());
    const matched = requestedSkills.filter((req) =>
      portfolioSkillNames.some((ps) => ps.includes(req) || req.includes(ps.split(' ')[0]))
    );
    const ratio = requestedSkills.length > 0 ? matched.length / requestedSkills.length : 0.94;
    const score = Number(Math.min(99.2, Math.max(52.0, 64 + ratio * 34.5)).toFixed(1));
    return {
      statusCode: 200,
      statusText: '200 OK',
      latencyMs: 31,
      headers: {
        'Content-Type': 'application/json',
        'X-Engine': 'VerifiHireAI-CosineScorer',
      },
      body: {
        status: 'success',
        service: 'VerifiHireAI ATS Engine (DRF + ChromaDB)',
        candidate: String(payload.candidate || portfolioData?.profile?.name || 'Sridhar Reddy Guda'),
        target_role: String(payload.target_role || 'AI & Python Backend Engineer'),
        ats_fit_score: score,
        matched_keywords: matched.length ? matched : ['python', 'django', 'rag', 'chromadb'],
        recommendation: score >= 85 ? 'STRONG_MATCH' : score >= 70 ? 'GOOD_MATCH' : 'REVIEW_NEEDED',
        timestamp,
      },
    };
  }

  if (endpointId === 'jwt_auth') {
    const role = String(payload.role || 'BACKEND_AI_ENGINEER').toUpperCase();
    const tenant = String(payload.tenant || 'indusinnovate');
    return {
      statusCode: 200,
      statusText: '200 OK',
      latencyMs: 14,
      headers: {
        'Content-Type': 'application/json',
        'X-Security-Policy': 'RBAC-MultiTenant-v2',
      },
      body: {
        status: 'authenticated',
        token_type: 'Bearer',
        expires_in_seconds: 900,
        claims: {
          sub: String(payload.username || 'sridhar.dev'),
          tenant_id: tenant,
          role,
          scopes: ['read:analytics', 'write:rag', 'manage:sessions'],
        },
        access_token_preview: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.<signed-demo-payload>',
        timestamp,
      },
    };
  }

  return {
    statusCode: 200,
    statusText: '200 OK',
    latencyMs: 17,
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Sync': 'Flutter-DRF-v1',
    },
    body: {
      status: 'synced',
      platform: String(payload.platform || 'flutter-android'),
      portal: String(payload.portal || 'STUDENT_PORTAL'),
      encrypted_channel: Boolean(payload.encrypted ?? true),
      pending_notifications: 2,
      api_version: 'v1.4.2',
      timestamp,
    },
  };
}
