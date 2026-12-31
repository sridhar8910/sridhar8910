import { clamp, deepClone } from './utils.js';

export const THEME_PRESETS = [
  { id: 'swiss-paper', label: 'Swiss Paper (Light)', swatches: ['#f4f2ec', '#111111', '#e13c19'] },
  { id: 'noir-ink', label: 'Noir Ink (Dark)', swatches: ['#0d0d0d', '#f1eee8', '#ff4d29'] },
  { id: 'slate-blueprint', label: 'Cobalt Monograph', swatches: ['#0b101b', '#f8fafc', '#2563eb'] },
  { id: 'forest-arch', label: 'Botanical Arch', swatches: ['#eef2ec', '#142219', '#1e6b45'] },
];

export const VALID_THEME_IDS = new Set(THEME_PRESETS.map((t) => t.id));
export const MAX_COLLECTION_ITEMS = 60;

/**
 * Embedded fallback snapshot so the portfolio renders identically even if opened
 * directly from disk (`file://`) where fetch('./data/portfolio.json') is blocked.
 */
export const DEFAULT_PORTFOLIO_DATA = {
  schemaVersion: 2,
  meta: {
    siteTitle: 'Sridhar Reddy Guda — AI Systems & Python Backend Engineer',
    brandName: 'Sridhar.dev',
    brandTag: 'AI & Backend',
    canonicalUrl: 'https://sridhar8910.github.io/sridhar8910/',
    githubUsername: 'sridhar8910',
    defaultTheme: 'swiss-paper',
  },
  profile: {
    name: 'Sridhar Reddy Guda',
    firstName: 'Sridhar',
    roleTitle: 'AI Systems & Python Backend Engineer',
    headlineLead: 'AI Systems &',
    headlineItalic: 'Python Backend',
    headlineTrail: 'Engineering.',
    availability: 'Available · Hyderabad & Remote',
    location: 'Hyderabad, India · Remote & Relocation Ready',
    timezone: 'Asia/Kolkata',
    avatar: './avatar.jpg',
    currentCompany: 'IndusInnovate Technologies',
    summary:
      'Software Engineer with 2+ years of production experience building Retrieval-Augmented Generation (RAG) engines with ChromaDB, 50+ high-throughput REST APIs with Python, Django & DRF, cross-platform Flutter apps, React dashboards, and Dockerized Azure deployments.',
    roles: [
      {
        id: 'all',
        label: 'Full Profile',
        eyebrow: 'End-to-End Engineering · AI + Backend + Cloud',
        pitch:
          'Software Engineer with 2+ years of production experience building RAG pipelines with ChromaDB, 50+ REST APIs using Python/Django/DRF, Flutter & React interfaces, and Dockerized Azure infrastructure.',
      },
      {
        id: 'ai',
        label: 'AI & RAG Engineer',
        eyebrow: 'Production GenAI · ChromaDB Vector Search · LLM Agents',
        pitch:
          'Engineered grounded RAG pipelines with ChromaDB, vector ATS resume scoring, structured prompt systems, and autonomous LLM interview workflows across enterprise EdTech and HRTech platforms.',
      },
      {
        id: 'backend',
        label: 'Python / Django Backend',
        eyebrow: '50+ Production APIs · Django REST · FastAPI · PostgreSQL',
        pitch:
          'Architected multi-tenant Python & Django REST Framework microservices, Celery + Redis async job pipelines, JWT/RBAC security layers, and tuned PostgreSQL schemas achieving <45ms latency.',
      },
      {
        id: 'fullstack',
        label: 'Mobile & Web Frontend',
        eyebrow: 'Flutter & Dart Mobile · React.js & TailwindCSS Dashboards',
        pitch:
          'Built cross-platform Flutter & Dart mobile apps for NeevPath and SoulSupport alongside responsive React.js & TailwindCSS recruiter dashboards for VerifiHireAI.',
      },
      {
        id: 'devops',
        label: 'Cloud & DevOps',
        eyebrow: 'Docker Compose · Azure VMs · GitHub Actions · pytest',
        pitch:
          'Containerized Django, Celery, Redis, and PostgreSQL stacks with Docker on Azure Virtual Machines, backed by automated pytest regression suites and zero-downtime CI/CD pipelines.',
      },
    ],
    stats: [
      { value: 50, suffix: '+', label: 'Production REST APIs' },
      { value: 2, suffix: '+', label: 'Years Commercial Exp.' },
      { value: 3, suffix: '', label: 'Enterprise SaaS Platforms' },
      { value: 98, suffix: '%', label: 'RAG Grounding Accuracy' },
    ],
    ticker: [
      'Python 3.x',
      'Django & DRF',
      'FastAPI',
      'RAG Pipelines',
      'ChromaDB Vector DB',
      'LLM Orchestration',
      'Flutter & Dart',
      'React & TailwindCSS',
      'Celery & Redis',
      'PostgreSQL',
      'Docker & Azure VM',
      'JWT & RBAC',
      'WebSockets',
      'pytest',
    ],
  },
  pillars: [
    {
      id: 'pillar-ai',
      category: 'ai',
      metric: '98% Grounded',
      icon: 'fa-solid fa-wand-magic-sparkles',
      title: 'RAG & LLM Engineering',
      description:
        'Production Retrieval-Augmented Generation with ChromaDB vector similarity search, domain grounding, automated ATS resume scoring, and multi-turn AI interview agents.',
      highlights: ['ChromaDB Vector Store', 'Semantic Chunking', 'Structured Prompting'],
    },
    {
      id: 'pillar-backend',
      category: 'backend',
      metric: '50+ REST APIs',
      icon: 'fa-solid fa-server',
      title: 'High-Throughput Python Backends',
      description:
        'Scalable Django, DRF, and FastAPI microservices engineered with Pydantic schemas, Celery + Redis async queues, and indexed PostgreSQL queries under 45ms.',
      highlights: ['Django & DRF', 'Celery + Redis', 'PostgreSQL Tuning'],
    },
    {
      id: 'pillar-fullstack',
      category: 'fullstack',
      metric: 'Web & Mobile',
      icon: 'fa-solid fa-layer-group',
      title: 'Flutter, Dart & React Interfaces',
      description:
        'End-to-end delivery across Flutter & Dart cross-platform mobile clients for NeevPath and SoulSupport, plus React & TailwindCSS recruiter suites for VerifiHireAI.',
      highlights: ['Flutter & Dart', 'React.js', 'Real-Time WebSockets'],
    },
    {
      id: 'pillar-devops',
      category: 'devops',
      metric: 'Zero-Downtime',
      icon: 'fa-solid fa-shield-halved',
      title: 'Security, Docker & Azure Cloud',
      description:
        'Strict JWT/OAuth2 authentication, multi-tenant RBAC isolation, containerized Docker Compose stacks on Azure Virtual Machines, and automated pytest verification.',
      highlights: ['Docker on Azure VM', 'Multi-Tenant RBAC', 'pytest CI/CD'],
    },
  ],
  architectures: [
    {
      id: 'neevpath',
      name: 'NeevPath',
      subtitle: 'EdTech ERP + ChromaDB RAG',
      icon: 'fa-solid fa-graduation-cap',
      category: 'ai',
      summary:
        'Multi-portal school ERP connecting Flutter & Dart mobile clients to Django REST APIs, Celery async queues, and a ChromaDB-grounded AI doubt clarification engine.',
      nodes: [
        {
          id: 'np_client',
          badge: 'Mobile Client',
          icon: 'fa-solid fa-mobile-screen',
          title: 'Flutter & Dart',
          sub: '5-Portal Mobile ERP',
          latencyMs: 14,
          detailTitle: 'Cross-Platform Flutter & Dart ERP Client',
          description:
            'Unified Flutter application serving students, parents, teachers, principals, and admins with offline-resilient state sync and JWT session management.',
          filename: 'lib/services/doubt_api.dart',
          code: "final response = await http.post(\n  Uri.parse('$baseUrl/v1/ai/clarify-doubt/'),\n  headers: {\n    'Authorization': 'Bearer $accessToken',\n    'Content-Type': 'application/json',\n  },\n  body: jsonEncode({\n    'student_id': studentId,\n    'subject': 'Physics',\n    'query': \"Explain Snell's Law with real examples\",\n  }),\n);",
          metrics: [
            { label: 'Client Stack', value: 'Flutter & Dart' },
            { label: 'Active Portals', value: '5 Role Portals' },
            { label: 'Avg RTT', value: '< 45ms' },
          ],
        },
        {
          id: 'np_gateway',
          badge: 'API Layer',
          icon: 'fa-solid fa-network-wired',
          title: 'Django REST (DRF)',
          sub: '30+ Secured Endpoints',
          latencyMs: 18,
          detailTitle: 'Django & DRF Multi-Tenant API Gateway',
          description:
            'Enforces JWT authentication, granular role-based permissions, Pydantic/DRF serializer validation, and dispatches heavy AI workloads to async workers.',
          filename: 'apps/ai/views.py',
          code: "class AIDoubtClarificationView(APIView):\n    permission_classes = [IsAuthenticated, IsStudentOrTeacher]\n\n    def post(self, request):\n        serializer = DoubtQuerySerializer(data=request.data)\n        serializer.is_valid(raise_exception=True)\n        task = run_rag_pipeline.delay(\n            tenant_id=request.user.school_id,\n            query=serializer.validated_data['query'],\n        )\n        return Response({'task_id': task.id, 'status': 'queued'}, status=202)",
          metrics: [
            { label: 'Framework', value: 'Django + DRF' },
            { label: 'Auth Guard', value: 'JWT + RBAC' },
            { label: 'Throughput', value: '30+ REST APIs' },
          ],
        },
        {
          id: 'np_async',
          badge: 'Async Queue',
          icon: 'fa-solid fa-bolt',
          title: 'Celery & Redis',
          sub: 'Non-Blocking Workers',
          latencyMs: 12,
          detailTitle: 'Celery Worker Pool & Redis Broker',
          description:
            'Decouples embedding generation, attendance digests, fee reminders, and RAG inference from HTTP workers with exponential retry policies.',
          filename: 'apps/ai/tasks.py',
          code: "@shared_task(bind=True, max_retries=3, default_retry_delay=5)\ndef run_rag_pipeline(self, tenant_id: str, query: str) -> dict:\n    engine = CurriculumRAGEngine(collection=f'school_{tenant_id}')\n    return engine.answer_with_citations(query, top_k=3)",
          metrics: [
            { label: 'Task Queue', value: 'Celery 5' },
            { label: 'Broker/Cache', value: 'Redis 7' },
            { label: 'Retry Policy', value: '3x Backoff' },
          ],
        },
        {
          id: 'np_rag',
          badge: 'Vector AI',
          icon: 'fa-solid fa-brain',
          title: 'ChromaDB + LLM',
          sub: 'Curriculum Grounding',
          latencyMs: 110,
          detailTitle: 'ChromaDB Persistent Vector Store & LLM Grounding',
          description:
            'Retrieves top-k syllabus textbook chunks via cosine similarity before prompt augmentation, keeping explanations accurate and hallucination-free.',
          filename: 'services/rag_engine.py',
          code: "chroma = chromadb.PersistentClient(path='./vector_store')\ncollection = chroma.get_collection('neevpath_curriculum')\nhits = collection.query(\n    query_embeddings=[encoder.encode(query).tolist()],\n    n_results=3,\n    include=['documents', 'metadatas', 'distances'],\n)\nreturn llm_client.synthesize(query=query, chunks=hits['documents'][0])",
          metrics: [
            { label: 'Vector DB', value: 'ChromaDB' },
            { label: 'Dimensions', value: '384-d Dense' },
            { label: 'Grounding', value: '98% Faithful' },
          ],
        },
        {
          id: 'np_cloud',
          badge: 'Cloud Infra',
          icon: 'fa-solid fa-cloud',
          title: 'Docker + Azure VM',
          sub: 'PostgreSQL & CI/CD',
          latencyMs: 9,
          detailTitle: 'Containerized Azure VM Deployment',
          description:
            'Multi-container Docker Compose stack running Gunicorn, Celery, Redis, and PostgreSQL 15 with automated pytest checks on GitHub Actions.',
          filename: 'deploy/docker-compose.yml',
          code: "services:\n  api:\n    image: neevpath/backend:prod\n    env_file: .env.production\n    depends_on: [postgres, redis]\n  worker:\n    image: neevpath/backend:prod\n    command: celery -A core worker -l info",
          metrics: [
            { label: 'Cloud Host', value: 'Azure VM' },
            { label: 'Runtime', value: 'Docker Compose' },
            { label: 'Primary DB', value: 'PostgreSQL 15' },
          ],
        },
      ],
    },
    {
      id: 'verifihire',
      name: 'VerifiHireAI',
      subtitle: 'HRTech React + LLM ATS',
      icon: 'fa-solid fa-user-check',
      category: 'ai',
      summary:
        'Enterprise AI hiring suite pairing a React & TailwindCSS recruiter console with Django REST async resume parsing, vector ATS fit scoring, and LLM interview bots.',
      nodes: [
        {
          id: 'vh_ui',
          badge: 'Web Suite',
          icon: 'fa-brands fa-react',
          title: 'React & Tailwind',
          sub: 'Recruiter Console',
          latencyMs: 11,
          detailTitle: 'React.js & TailwindCSS Recruiter Workspace',
          description:
            'Interactive pipeline board for bulk resume ingestion, live ATS score breakdowns, candidate comparison, and interview summary review.',
          filename: 'src/features/pipeline/CandidateBoard.jsx',
          code: "const { data, isLoading } = useQuery({\n  queryKey: ['candidates', jobId, minScore],\n  queryFn: () => api.get(`/v1/recruitment/jobs/${jobId}/ranked/?min=${minScore}`),\n});",
          metrics: [
            { label: 'Frontend', value: 'React 18' },
            { label: 'Styling', value: 'TailwindCSS' },
            { label: 'API Layer', value: 'DRF REST' },
          ],
        },
        {
          id: 'vh_parser',
          badge: 'Ingestion',
          icon: 'fa-solid fa-file-lines',
          title: 'DRF NLP Parser',
          sub: 'Async PDF/DOCX',
          latencyMs: 22,
          detailTitle: 'Async Resume Extraction Microservice',
          description:
            'Validates uploaded resumes, strips PII where required, and extracts structured skill graphs, tenure, and project credentials via Celery.',
          filename: 'apps/recruitment/tasks.py',
          code: '@shared_task\ndef parse_candidate_resume(upload_id: int) -> dict:\n    raw_text = extract_document_text(upload_id)\n    profile = ResumeSchema.model_validate(llm_extract(raw_text))\n    return persist_parsed_profile(upload_id, profile)',
          metrics: [
            { label: 'Validation', value: 'Pydantic v2' },
            { label: 'Formats', value: 'PDF / DOCX' },
            { label: 'Execution', value: 'Celery Async' },
          ],
        },
        {
          id: 'vh_ats',
          badge: 'Scoring',
          icon: 'fa-solid fa-bullseye',
          title: 'Vector ATS Engine',
          sub: 'Cosine Match Ranker',
          latencyMs: 31,
          detailTitle: 'Semantic ATS Fit Scoring & Skill Gap Analysis',
          description:
            'Embeds candidate resumes and job requirements into ChromaDB to calculate weighted semantic fit scores and explainable skill match badges.',
          filename: 'services/ats_scorer.py',
          code: 'def compute_ats_score(candidate_vec, jd_vec, must_have_ratio: float) -> float:\n    semantic = cosine_similarity(candidate_vec, jd_vec)\n    weighted = (0.7 * semantic) + (0.3 * must_have_ratio)\n    return round(weighted * 100, 1)',
          metrics: [
            { label: 'Metric', value: 'Weighted Cosine' },
            { label: 'Explainability', value: 'Matched Skills' },
            { label: 'Latency', value: '31ms / CV' },
          ],
        },
        {
          id: 'vh_bot',
          badge: 'AI Agent',
          icon: 'fa-solid fa-robot',
          title: 'LLM Interviewer',
          sub: 'Adaptive Follow-Ups',
          latencyMs: 95,
          detailTitle: 'Conversational Technical Interview Agent',
          description:
            'Generates contextual follow-up probes based on candidate responses and compiles structured hiring rubrics automatically.',
          filename: 'services/interview_agent.py',
          code: "class TechnicalInterviewer:\n    def evaluate_turn(self, transcript: list[dict], rubric: dict) -> dict:\n        return self.llm.structured_completion(\n            schema=InterviewSummary,\n            messages=[{'role': 'system', 'content': build_rubric(rubric)}, *transcript],\n        )",
          metrics: [
            { label: 'Output', value: 'JSON Rubric' },
            { label: 'Probing', value: 'Context-Aware' },
            { label: 'Coverage', value: 'Auto Summary' },
          ],
        },
        {
          id: 'vh_cloud',
          badge: 'Deployment',
          icon: 'fa-brands fa-docker',
          title: 'Docker + Azure',
          sub: 'Isolated Containers',
          latencyMs: 10,
          detailTitle: 'Dockerized Recruitment Microservices',
          description:
            'Runs web, API, worker, and vector services cleanly containerized on Azure VMs with health checks and automated rollouts.',
          filename: 'Dockerfile',
          code: 'FROM python:3.12-slim AS runtime\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nCMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000"]',
          metrics: [
            { label: 'Packaging', value: 'Multi-Stage Docker' },
            { label: 'Host', value: 'Azure VM' },
            { label: 'CI/CD', value: 'GitHub Actions' },
          ],
        },
      ],
    },
    {
      id: 'soulsupport',
      name: 'SoulSupport',
      subtitle: 'Secure Mental Health SaaS',
      icon: 'fa-solid fa-heart-pulse',
      category: 'backend',
      summary:
        'Privacy-first emotional support platform built with Flutter & Dart mobile apps and a hardened Django REST backend enforcing encrypted sessions and strict multi-role RBAC.',
      nodes: [
        {
          id: 'ss_mobile',
          badge: 'Mobile App',
          icon: 'fa-solid fa-mobile-screen',
          title: 'Flutter & Dart',
          sub: 'Private Support UI',
          latencyMs: 13,
          detailTitle: 'Encrypted Cross-Platform Mobile Client',
          description:
            'Calm, accessible Flutter experience enabling seekers and certified listeners to hold confidential 1-on-1 conversations with instant notifications.',
          filename: 'lib/features/chat/session_repo.dart',
          code: "Future<Message> sendSupportMessage(String sessionId, String body) async {\n  final res = await apiClient.post(\n    '/v1/sessions/$sessionId/messages/',\n    data: {'body': body},\n  );\n  return Message.fromJson(res.data);\n}",
          metrics: [
            { label: 'Mobile', value: 'Flutter & Dart' },
            { label: 'Privacy', value: 'TLS + Scoped Auth' },
            { label: 'UX Focus', value: 'Low Friction' },
          ],
        },
        {
          id: 'ss_api',
          badge: 'Core API',
          icon: 'fa-solid fa-server',
          title: 'Django REST (DRF)',
          sub: 'Session & Mod APIs',
          latencyMs: 16,
          detailTitle: 'Hardened DRF Messaging & Moderation Gateway',
          description:
            'Handles conversation routing, push notifications, escalation triggers, and audit trails with strict object-level access controls.',
          filename: 'apps/sessions/views.py',
          code: "class SessionMessageViewSet(ModelViewSet):\n    permission_classes = [IsAuthenticated, IsSessionParticipant]\n\n    def get_queryset(self):\n        return Message.objects.select_related('sender').filter(\n            session_id=self.kwargs['session_pk'],\n            session__participants=self.request.user,\n        )",
          metrics: [
            { label: 'Backend', value: 'Django REST' },
            { label: 'Query Opt', value: 'Zero N+1' },
            { label: 'Isolation', value: 'Object-Level' },
          ],
        },
        {
          id: 'ss_rbac',
          badge: 'Security',
          icon: 'fa-solid fa-key',
          title: 'JWT & RBAC',
          sub: '3-Role Isolation',
          latencyMs: 7,
          detailTitle: 'Granular Role-Based Access & Token Rotation',
          description:
            'Separates seeker, verified support listener, and moderator permissions via short-lived JWT access tokens and refresh rotation.',
          filename: 'apps/accounts/permissions.py',
          code: 'class IsSessionParticipant(BasePermission):\n    def has_object_permission(self, request, view, obj):\n        return request.user.id in (obj.seeker_id, obj.listener_id)',
          metrics: [
            { label: 'Auth', value: 'JWT Rotation' },
            { label: 'Roles', value: 'Seeker/Staff/Admin' },
            { label: 'Audit', value: 'Full Trail' },
          ],
        },
        {
          id: 'ss_db',
          badge: 'Storage',
          icon: 'fa-solid fa-database',
          title: 'PostgreSQL 15',
          sub: 'Indexed History',
          latencyMs: 8,
          detailTitle: 'Tuned PostgreSQL Relational Schema',
          description:
            'Composite indexes on conversation threads and timestamps keep paginated history queries sub-10ms under high concurrency.',
          filename: 'apps/sessions/models.py',
          code: "class SupportSession(models.Model):\n    seeker = models.ForeignKey(User, on_delete=models.CASCADE, related_name='seeker_sessions')\n    listener = models.ForeignKey(User, on_delete=models.PROTECT, related_name='listener_sessions')\n    created_at = models.DateTimeField(auto_now_add=True)\n\n    class Meta:\n        indexes = [models.Index(fields=['seeker', '-created_at'])]",
          metrics: [
            { label: 'Engine', value: 'PostgreSQL 15' },
            { label: 'Indexing', value: 'Composite B-Tree' },
            { label: 'Read Time', value: '< 10ms' },
          ],
        },
      ],
    },
  ],
  apiSandbox: [
    {
      id: 'rag_query',
      method: 'POST',
      path: '/v1/ai/rag/clarify-doubt',
      label: 'ChromaDB RAG Doubt Resolver',
      service: 'NeevPath AI Service · DRF + ChromaDB',
      defaultPayload: {
        student_id: 102,
        subject: 'Physics',
        query: "Explain Snell's Law and refraction",
        top_k: 3,
      },
    },
    {
      id: 'ats_score',
      method: 'POST',
      path: '/v1/recruitment/ats-match',
      label: 'LLM Vector ATS Fit Scorer',
      service: 'VerifiHireAI Engine · DRF + ChromaDB',
      defaultPayload: {
        candidate: 'Sridhar Reddy Guda',
        target_role: 'AI & Python Backend Engineer',
        skills: ['Python', 'Django', 'DRF', 'RAG', 'ChromaDB', 'Docker', 'Azure'],
      },
    },
    {
      id: 'jwt_auth',
      method: 'POST',
      path: '/v1/auth/jwt-token',
      label: 'Multi-Tenant JWT & RBAC Guard',
      service: 'SoulSupport Security · DRF SimpleJWT',
      defaultPayload: {
        username: 'sridhar.dev',
        tenant: 'indusinnovate',
        role: 'BACKEND_AI_ENGINEER',
      },
    },
    {
      id: 'flutter_sync',
      method: 'POST',
      path: '/v1/mobile/flutter-sync',
      label: 'Flutter Cross-Platform Session Sync',
      service: 'NeevPath & SoulSupport · DRF Sync API',
      defaultPayload: {
        platform: 'flutter-android',
        portal: 'STUDENT_PORTAL',
        encrypted: true,
      },
    },
  ],
  ragCorpus: [
    {
      id: 'chunk-neevpath-rag',
      collection: 'neevpath_curriculum',
      source: 'NeevPath Architecture · rag_engine.py',
      category: 'ai',
      keywords: [
        'neevpath', 'chromadb', 'rag', 'student', 'doubt', 'school',
        'physics', 'snell', 'textbook', 'vector', 'embedding', 'clarification',
      ],
      content:
        'NeevPath embeds curriculum chapters into 384-dimensional vectors inside a persistent ChromaDB collection. When a student submits a question from the Flutter & Dart mobile app, Django REST Framework dispatches a Celery task that retrieves the top-3 cosine-similar textbook chunks and augments the LLM prompt for grounded, citation-backed explanations.',
    },
    {
      id: 'chunk-verifihire-ats',
      collection: 'hr_jd_embeddings',
      source: 'VerifiHireAI · ats_scorer.py',
      category: 'ai',
      keywords: [
        'verifihire', 'ats', 'resume', 'score', 'recruitment', 'hiring',
        'interview', 'llm', 'candidate', 'cosine', 'react', 'tailwind',
      ],
      content:
        'VerifiHireAI parses PDF and DOCX resumes asynchronously via Celery + Pydantic schemas, embeds candidate profiles and job descriptions into ChromaDB, and computes a weighted cosine similarity ATS fit score (70% semantic alignment + 30% mandatory skill coverage). An LLM interview agent then conducts adaptive follow-up questions and renders rubric summaries inside the React & TailwindCSS recruiter dashboard.',
    },
    {
      id: 'chunk-drf-backend',
      collection: 'backend_microservices',
      source: 'Core API Gateway · views.py',
      category: 'backend',
      keywords: [
        'python', 'django', 'drf', 'fastapi', 'api', 'rest', '50',
        'latency', 'postgresql', 'celery', 'redis', 'pydantic', 'backend',
      ],
      content:
        'Sridhar architected 50+ production REST APIs across 3 enterprise platforms using Python 3.x, Django, Django REST Framework (DRF), and FastAPI. Heavy processing runs through Celery workers backed by Redis, while composite PostgreSQL indexing and select_related/prefetch_related optimization eliminate N+1 queries to maintain sub-45ms average API response times.',
    },
    {
      id: 'chunk-soulsupport-rbac',
      collection: 'security_rbac',
      source: 'SoulSupport Security · permissions.py',
      category: 'backend',
      keywords: [
        'soulsupport', 'jwt', 'rbac', 'auth', 'security', 'oauth',
        'encrypted', 'privacy', 'websocket', 'channels', 'permission', 'roles',
      ],
      content:
        'SoulSupport enforces strict multi-role RBAC across seekers, verified support members, and moderators using short-lived JWT access tokens, refresh token rotation, and DRF object-level permissions. Real-time messaging and live updates use WebSockets (Django Channels + Redis channel layers) with sub-35ms delivery.',
    },
    {
      id: 'chunk-devops-azure',
      collection: 'cloud_infrastructure',
      source: 'Cloud & CI/CD · docker-compose.yml',
      category: 'devops',
      keywords: [
        'docker', 'azure', 'vm', 'devops', 'cloud', 'ci', 'cd',
        'github', 'actions', 'pytest', 'linux', 'kubernetes', 'deploy',
      ],
      content:
        'All three production platforms are containerized with multi-stage Docker images and orchestrated via Docker Compose on Azure Virtual Machines. GitHub Actions runs automated pytest suites covering business logic and API contracts before zero-downtime deployments.',
    },
    {
      id: 'chunk-mobile-frontend',
      collection: 'frontend_clients',
      source: 'Client Apps · Flutter & React',
      category: 'fullstack',
      keywords: [
        'flutter', 'dart', 'react', 'tailwind', 'mobile', 'frontend',
        'ui', 'dashboard', 'cross-platform',
      ],
      content:
        'Sridhar built cross-platform Flutter & Dart mobile clients for NeevPath (5 role portals) and SoulSupport (encrypted emotional support sessions), and contributed responsive React.js + TailwindCSS recruiter dashboards for VerifiHireAI.',
    },
  ],
  ragPresets: [
    'How does VerifiHireAI compute candidate ATS fit scores using LLMs?',
    'How is ChromaDB integrated into NeevPath for student doubt clarification?',
    'How are multi-role RBAC and WebSockets secured in SoulSupport?',
    'How does Sridhar deploy Python, Celery, and PostgreSQL with Docker on Azure?',
  ],
  skills: [
    { id: 'sk-rag', name: 'RAG Pipelines', group: 'ai-llm', role: 'ai', level: 'Production', proficiency: 95, icon: 'fa-solid fa-microchip' },
    { id: 'sk-chroma', name: 'ChromaDB Vector DB', group: 'ai-llm', role: 'ai', level: 'Production', proficiency: 94, icon: 'fa-solid fa-database' },
    { id: 'sk-llm', name: 'LLM Integration', group: 'ai-llm', role: 'ai', level: 'Production', proficiency: 93, icon: 'fa-solid fa-robot' },
    { id: 'sk-prompt', name: 'Prompt Engineering', group: 'ai-llm', role: 'ai', level: 'Advanced', proficiency: 92, icon: 'fa-solid fa-terminal' },
    { id: 'sk-ats', name: 'Resume Parsing & ATS', group: 'ai-llm', role: 'ai', level: 'Production', proficiency: 91, icon: 'fa-solid fa-file-contract' },
    { id: 'sk-interview', name: 'AI Interview Workflows', group: 'ai-llm', role: 'ai', level: 'Production', proficiency: 90, icon: 'fa-solid fa-comments' },
    { id: 'sk-python', name: 'Python 3.x', group: 'backend', role: 'backend', level: 'Expert', proficiency: 98, icon: 'fa-brands fa-python' },
    { id: 'sk-django', name: 'Django', group: 'backend', role: 'backend', level: 'Advanced', proficiency: 96, icon: 'fa-solid fa-cubes' },
    { id: 'sk-drf', name: 'Django REST (DRF)', group: 'backend', role: 'backend', level: 'Advanced', proficiency: 97, icon: 'fa-solid fa-gears' },
    { id: 'sk-fastapi', name: 'FastAPI & Flask', group: 'backend', role: 'backend', level: 'Advanced', proficiency: 90, icon: 'fa-solid fa-bolt' },
    { id: 'sk-pydantic', name: 'Pydantic Schemas', group: 'backend', role: 'backend', level: 'Advanced', proficiency: 91, icon: 'fa-solid fa-check-double' },
    { id: 'sk-jwt', name: 'JWT & RBAC Security', group: 'backend', role: 'backend', level: 'Advanced', proficiency: 93, icon: 'fa-solid fa-user-shield' },
    { id: 'sk-flutter', name: 'Flutter', group: 'frontend-realtime', role: 'fullstack', level: 'Production', proficiency: 88, icon: 'fa-solid fa-mobile-screen' },
    { id: 'sk-dart', name: 'Dart', group: 'frontend-realtime', role: 'fullstack', level: 'Production', proficiency: 87, icon: 'fa-solid fa-code' },
    { id: 'sk-react', name: 'React.js', group: 'frontend-realtime', role: 'fullstack', level: 'Advanced', proficiency: 86, icon: 'fa-brands fa-react' },
    { id: 'sk-tailwind', name: 'TailwindCSS', group: 'frontend-realtime', role: 'fullstack', level: 'Advanced', proficiency: 88, icon: 'fa-solid fa-wind' },
    { id: 'sk-ws', name: 'WebSockets (WSS)', group: 'frontend-realtime', role: 'fullstack', level: 'Production', proficiency: 89, icon: 'fa-solid fa-plug' },
    { id: 'sk-js', name: 'JavaScript (ES6+)', group: 'frontend-realtime', role: 'fullstack', level: 'Advanced', proficiency: 85, icon: 'fa-brands fa-js' },
    { id: 'sk-pg', name: 'PostgreSQL', group: 'databases', role: 'backend', level: 'Advanced', proficiency: 93, icon: 'fa-solid fa-database' },
    { id: 'sk-mysql', name: 'MySQL', group: 'databases', role: 'backend', level: 'Proficient', proficiency: 84, icon: 'fa-solid fa-table' },
    { id: 'sk-redis', name: 'Redis Cache', group: 'databases', role: 'backend', level: 'Advanced', proficiency: 90, icon: 'fa-solid fa-gauge-high' },
    { id: 'sk-celery', name: 'Celery Workers', group: 'databases', role: 'backend', level: 'Advanced', proficiency: 91, icon: 'fa-solid fa-clock' },
    { id: 'sk-query', name: 'Query Optimization', group: 'databases', role: 'backend', level: 'Advanced', proficiency: 92, icon: 'fa-solid fa-chart-line' },
    { id: 'sk-docker', name: 'Docker Containerization', group: 'devops-cloud', role: 'devops', level: 'Advanced', proficiency: 89, icon: 'fa-brands fa-docker' },
    { id: 'sk-azure', name: 'Azure Virtual Machines', group: 'devops-cloud', role: 'devops', level: 'Production', proficiency: 87, icon: 'fa-solid fa-cloud' },
    { id: 'sk-k8s', name: 'Kubernetes (K8s)', group: 'devops-cloud', role: 'devops', level: 'Exposure', proficiency: 72, icon: 'fa-solid fa-dharmachakra' },
    { id: 'sk-linux', name: 'Linux & Bash', group: 'devops-cloud', role: 'devops', level: 'Advanced', proficiency: 88, icon: 'fa-brands fa-linux' },
    { id: 'sk-git', name: 'Git & GitHub Actions', group: 'devops-cloud', role: 'devops', level: 'Advanced', proficiency: 90, icon: 'fa-brands fa-git-alt' },
    { id: 'sk-pytest', name: 'pytest & Unit Testing', group: 'devops-cloud', role: 'backend', level: 'Advanced', proficiency: 91, icon: 'fa-solid fa-vial' },
  ],
  skillGroups: [
    { id: 'all', label: 'All Tech', icon: 'fa-solid fa-border-all' },
    { id: 'ai-llm', label: 'AI & LLMs', icon: 'fa-solid fa-brain' },
    { id: 'backend', label: 'Backend & APIs', icon: 'fa-solid fa-server' },
    { id: 'frontend-realtime', label: 'Mobile & Web', icon: 'fa-solid fa-mobile-screen' },
    { id: 'databases', label: 'Data & Async', icon: 'fa-solid fa-database' },
    { id: 'devops-cloud', label: 'DevOps & Cloud', icon: 'fa-solid fa-cloud' },
  ],
  experience: [
    {
      id: 'exp-indusinnovate',
      role: 'Software Engineer — Python Backend & AI Integration',
      company: 'IndusInnovate Technologies Pvt. Ltd.',
      location: 'Hyderabad, India',
      period: 'April 2024 – June 2026',
      category: 'backend',
      tags: [
        'Python 3.x', 'Django', 'DRF', 'RAG & ChromaDB', 'Flutter & Dart',
        'React & Tailwind', 'PostgreSQL', 'Celery', 'Redis', 'Docker', 'Azure VM', 'pytest',
      ],
      bullets: [
        'Architected scalable backend services using Python, Django, and Django REST Framework (DRF) across 3 production enterprise SaaS platforms.',
        'Designed and maintained 50+ RESTful APIs covering authentication, multi-tenant admin workflows, analytics, real-time messaging, and AI orchestration.',
        'Integrated Large Language Models into production applications, including a Retrieval-Augmented Generation (RAG) pipeline with ChromaDB for curriculum-grounded doubt resolution.',
        'Engineered AI-driven hiring capabilities including automated resume parsing, vector ATS fit scoring, AI candidate interviews, and adaptive learning engines.',
        'Coordinated and built Flutter & Dart cross-platform mobile apps for NeevPath and SoulSupport platforms.',
        'Contributed React.js and TailwindCSS recruiter dashboards and applicant tracking interfaces for VerifiHireAI.',
        'Authored pytest suites validating API contracts and business logic for zero-downtime Docker deployments on Azure Virtual Machines.',
      ],
    },
  ],
  projects: [
    {
      id: 'neevpath',
      featured: true,
      badge: 'EdTech AI',
      category: 'ai',
      icon: 'fa-solid fa-graduation-cap',
      title: 'NeevPath — Smart School Management Platform',
      tagline: 'Where Education Evolves Digitally',
      summary:
        'Full-scale School ERP & GenAI learning assistant built with a Flutter & Dart cross-platform mobile frontend and a Python/Django REST Framework backend powered by ChromaDB RAG.',
      impact: '5 Role Portals · 98% Grounded RAG',
      highlights: [
        'Built cross-platform mobile apps for students, teachers, parents, & admins using Flutter & Dart.',
        'Engineered a ChromaDB RAG pipeline for AI doubt clarification with context-grounded textbook citations.',
        'Designed 30+ Django & DRF APIs with JWT-secured multi-role RBAC across 5 school portals.',
        'Deployed Celery, Redis, PostgreSQL, and Docker Compose containers on Azure Virtual Machines.',
      ],
      stack: ['Flutter & Dart', 'Python', 'Django REST', 'RAG', 'ChromaDB', 'Celery & Redis', 'PostgreSQL', 'Docker', 'Azure VM'],
      codeSnippet:
        'class NeevPathRAGEngine:\n    def query_doubt(self, student_prompt: str, school_id: str) -> dict:\n        vec = self.encoder.encode(student_prompt).tolist()\n        docs = self.chroma.query(query_embeddings=[vec], n_results=3)\n        return self.llm.generate_grounded_answer(context=docs, question=student_prompt)',
    },
    {
      id: 'verifihire',
      featured: false,
      badge: 'HRTech AI',
      category: 'ai',
      icon: 'fa-solid fa-user-check',
      title: 'VerifiHireAI — Enterprise AI Recruitment Suite',
      tagline: 'Trust in Every Hire',
      summary:
        'LLM-assisted talent evaluation suite combining a React.js & TailwindCSS recruiter workspace with Django REST async resume parsing, vector ATS scoring, and AI interview workflows.',
      impact: 'Automated Screening · Vector ATS',
      highlights: [
        'Built React.js & TailwindCSS dashboards for candidate pipelines, screening analytics, and review.',
        'Integrated LLMs for automated resume parsing, cosine ATS fit scoring, and structured interview summaries.',
        'Engineered Python, Django REST Framework, and Celery async task pipelines for bulk CV uploads.',
        'Containerized recruitment microservices with Docker and deployed on Azure Virtual Machines.',
      ],
      stack: ['React.js', 'TailwindCSS', 'Python', 'Django REST', 'LLMs', 'ChromaDB', 'Celery', 'Docker', 'Azure VM'],
      codeSnippet:
        "def evaluate_candidate(pdf_bytes: bytes, job_spec_vec: list[float]) -> dict:\n    profile = nlp_parser.extract_structured_profile(pdf_bytes)\n    score = ats_engine.cosine_fit(profile.embedding, job_spec_vec)\n    return {'candidate': profile.name, 'ats_score': round(score * 100, 1)}",
    },
    {
      id: 'soulsupport',
      featured: false,
      badge: 'Mental Health SaaS',
      category: 'backend',
      icon: 'fa-solid fa-heart-pulse',
      title: 'SoulSupport — Human Emotional Support Platform',
      tagline: "You're Not Alone",
      summary:
        'Privacy-focused emotional wellbeing portal pairing Flutter & Dart mobile clients with a hardened Django REST backend enforcing encrypted 1-on-1 sessions and strict multi-role RBAC.',
      impact: 'Strict RBAC · Sub-10ms DB Reads',
      highlights: [
        'Developed Flutter & Dart cross-platform mobile clients for confidential emotional support sessions.',
        'Engineered Django REST Framework APIs for private conversations, notifications, and moderation.',
        'Enforced strict JWT rotation and object-level RBAC boundaries across seeker, listener, and admin roles.',
        'Optimized PostgreSQL indexing and relational queries to eliminate N+1 bottlenecks under load.',
      ],
      stack: ['Flutter & Dart', 'Python', 'Django REST', 'PostgreSQL', 'JWT & RBAC', 'WebSockets', 'Docker'],
      codeSnippet:
        'class SecureConversationGuard(BasePermission):\n    def has_object_permission(self, request, view, obj):\n        return request.user.id in (obj.seeker_id, obj.support_member_id)',
    },
  ],
  education: [
    {
      id: 'edu-btech',
      badge: 'Bachelor of Technology',
      degree: 'B.Tech — Electrical & Electronics Engineering',
      institution: 'ACE Engineering College, Hyderabad',
      period: '2020 – 2024',
      summary:
        'Graduated with strong foundations in object-oriented software design, data structures, algorithms, systems engineering, and computational problem solving.',
    },
  ],
  certifications: [
    { id: 'cert-az900', title: 'AZ-900: Microsoft Azure Fundamentals', issuer: 'Microsoft · In Progress', icon: 'fa-brands fa-microsoft', accent: '#38bdf8' },
    { id: 'cert-docker', title: 'Docker Fundamentals', issuer: 'Docker & DevOps · In Progress', icon: 'fa-brands fa-docker', accent: '#60a5fa' },
    { id: 'cert-sql', title: 'SQL (Basic & Intermediate)', issuer: 'HackerRank Verified', icon: 'fa-solid fa-database', accent: '#34d399' },
    { id: 'cert-py', title: 'Python Basic Certification', issuer: 'HackerRank Verified', icon: 'fa-brands fa-python', accent: '#fbbf24' },
    { id: 'cert-udemy', title: 'Complete Python Bootcamp & Scientific Research', issuer: 'Udemy Advanced Credentials', icon: 'fa-solid fa-laptop-code', accent: '#f472b6' },
  ],
  contact: {
    headline: "Let's build something resilient.",
    subheadline:
      'Open to AI Engineer, GenAI/RAG Specialist, Python Backend, and Full-Stack Software Engineer opportunities.',
    email: 'gudasridharreddy2002@gmail.com',
    phone: '+91 8106707735',
    linkedin: 'https://linkedin.com/in/sridhar-reddy-guda-161a7b223',
    linkedinLabel: 'linkedin.com/in/sridhar-reddy-guda',
    github: 'https://github.com/sridhar8910',
    githubLabel: 'github.com/sridhar8910',
    location: 'Hyderabad, India (Open to Remote & Relocation)',
  },
};

/**
 * Validates and normalizes untrusted portfolio JSON (from fetch, localStorage, or user import)
 * against the canonical schema, merging safe defaults for missing optional fields.
 */
export function normalizePortfolioData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Portfolio payload must be a JSON object.');
  }

  const base = deepClone(DEFAULT_PORTFOLIO_DATA);
  const mergeObj = (fallback, incoming) =>
    incoming && typeof incoming === 'object' && !Array.isArray(incoming)
      ? { ...fallback, ...incoming }
      : fallback;

  const mergeArray = (fallback, incoming) =>
    Array.isArray(incoming) && incoming.length > 0
      ? incoming.slice(0, MAX_COLLECTION_ITEMS)
      : fallback;

  const profile = mergeObj(base.profile, raw.profile);
  profile.roles = mergeArray(base.profile.roles, raw.profile?.roles);
  profile.stats = mergeArray(base.profile.stats, raw.profile?.stats).map((s) => ({
    value: clamp(s?.value ?? 0, 0, 999999),
    suffix: String(s?.suffix ?? '').slice(0, 8),
    label: String(s?.label ?? 'Metric').slice(0, 60),
  }));
  profile.ticker = mergeArray(base.profile.ticker, raw.profile?.ticker).map((t) =>
    String(t ?? '').slice(0, 40)
  );

  const meta = mergeObj(base.meta, raw.meta);
  if (!VALID_THEME_IDS.has(meta.defaultTheme)) {
    meta.defaultTheme = 'swiss-paper';
  }

  return {
    schemaVersion: 2,
    meta,
    profile,
    pillars: mergeArray(base.pillars, raw.pillars),
    architectures: mergeArray(base.architectures, raw.architectures),
    apiSandbox: mergeArray(base.apiSandbox, raw.apiSandbox),
    ragCorpus: mergeArray(base.ragCorpus, raw.ragCorpus),
    ragPresets: mergeArray(base.ragPresets, raw.ragPresets),
    skills: mergeArray(base.skills, raw.skills).map((sk) => ({
      ...sk,
      proficiency: clamp(sk?.proficiency ?? 85, 10, 100),
    })),
    skillGroups: mergeArray(base.skillGroups, raw.skillGroups),
    experience: mergeArray(base.experience, raw.experience),
    projects: mergeArray(base.projects, raw.projects),
    education: mergeArray(base.education, raw.education),
    certifications: mergeArray(base.certifications, raw.certifications),
    contact: mergeObj(base.contact, raw.contact),
  };
}
