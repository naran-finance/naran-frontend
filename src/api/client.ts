import type {
  AnswerItem,
  LearningTreeResponse,
  LearningConceptDetail,
  LearningAiExplainResponse,
  QuizResponse,
  QuizGradeResponse,
  SimulationScenario,
  SimulationRunResponse,
  HistoryResponse,
  AvailabilityResponse,
  ApiErrorBody,
  AssessmentResultResponse,
  CategoryRecommendationResponse,
  CategoryResponse,
  LoginResponse,
  SessionResponse,
  ProductResponse,
  QuestionResponse,
  UserResponse,
  StyleCheckResponse,
  TermSearchResponse,
  GlossaryCategory,
  GlossaryTermSummary,
  GlossaryTerm,
  GlossaryQuiz,
  GlossaryQuizResult,
  QuizAttemptPage,
  WrongAnswerSummary,
  ReviewScheduleSummary,
  AdminGlossaryTerm,
  AdminGlossaryDraft,
  AdminOverview,
  AdminAnalytics,
  AdminInquiry,
  AdminQuantIngest,
  AdminRevision,
  AdminConcept,
  AdminConceptContent,
  AdminConceptSummary,
  LearningPathResponse,
  ModelsResponse,
  ReplayScenarioList,
  ReplaySessionSummary,
  ReplaySessionView,
  ReplayDecisionRequest,
  ReplayReview,
  CourseSummary,
  CourseView,
  RoadmapResponse,
  MarketRange,
  MarketSeriesHistory,
  MarketSeriesList,
  KoreanStockCatalog,
  KoreanStockHistory,
  LabExperimentType,
  LabInsightPattern,
  LabInsightTypeSummary,
  LabInsightSummaryResponse,
  CertOverviewResponse,
  CertSourcesResponse,
  CertQuestionsResponse,
  CertGradeRequest,
  CertGradeResponse,
  CertWrongNotesResponse,
} from "./types";
import { apiActivity } from "../lib/apiActivity";
import { createDelivery } from "../lib/delivery";
import { isRead } from "../lib/readRetry";
import { slowReads } from "../lib/slowReads";

export type {
  LabExperimentType,
  LabInsightPattern,
  LabInsightTypeSummary,
  LabInsightSummaryResponse,
};

export const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api";
export const DEFAULT_TIMEOUT_MS = 15_000;
const READINESS_TIMEOUT_MS = 5_000;
/** 답장은 메일 서버가 받아 줄 때까지 기다린 뒤 응답이 온다. */
const MAIL_TIMEOUT_MS = 45_000;

export interface RequestOptions extends RequestInit {
  /** 요청 제한 시간(ms). 0 이하이면 타임아웃을 적용하지 않는다. */
  timeoutMs?: number;
  /** true이면 로그인이 끝났다는 응답과 본인 확인 요구를 화면 전체에서 처리하지 않고 그대로 돌려준다. */
  skipAuthHandler?: boolean;
  /**
   * 본인 확인 창에서 비밀번호만 받는다. 인증 앱의 코드가 실린 요청에 쓴다. 코드는 한 번만 통하므로 창에서 써 버리면
   * 하던 요청을 다시 보낼 때 틀린 코드가 된다.
   */
  confirmByPassword?: boolean;
  /** JSON이 아니라 파일을 받는 요청. Blob을 돌려준다. */
  file?: boolean;
}

/**
 * 화면이 알고 있는 로그인 상태. 세션 값은 HttpOnly 쿠키에 있어 스크립트가 읽을 수 없다(omf-docs/contracts/authentication.md).
 * 로그인하거나 로그아웃할 때마다 turn이 하나씩 올라, 늦게 도착한 앞 사람의 응답을 가려낸다.
 */
const session = { signedIn: false, turn: 0 };

export function setSignedIn(signedIn: boolean) {
  session.signedIn = signedIn;
  session.turn += 1;
}

export const sessionTurn = () => session.turn;

interface AuthHandlers {
  /** 쓰던 로그인이 끝났을 때 */
  onSessionEnded: () => void;
  /** 되돌리기 어려운 일을 하기 전 본인 확인. 마치면 true */
  confirmIdentity: (passwordOnly?: boolean) => Promise<boolean>;
}

let handlers: AuthHandlers | null = null;

export function setAuthHandlers(next: AuthHandlers | null) {
  handlers = next;
}

type ResponseListener = (method: string, path: string, body: unknown) => void;
const listeners = new Set<ResponseListener>();

/**
 * 성공한 응답을 듣는다(사용 통계, 화면 제목). 경로는 물음표 앞까지만 주고 요청 본문은 주지 않는다.
 * 듣는 쪽에서 난 오류는 요청에 영향을 주지 않는다.
 */
export function onResponse(listener: ResponseListener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function tell(method: string | undefined, path: string, body: unknown) {
  for (const listener of listeners) {
    try {
      listener((method ?? "GET").toUpperCase(), path.split("?", 1)[0], body);
    } catch {
      /* 듣는 쪽의 일이다. */
    }
  }
}

function timeoutError(): ApiError {
  return new ApiError(0, {
    code: "TIMEOUT",
    message: "응답이 늦어지고 있어요. 잠시 뒤 다시 시도해 주세요.",
  });
}

/** 연결이 끊기면 브라우저가 영어 문장이 든 TypeError를 던진다. */
function networkError(): ApiError {
  return new ApiError(0, { code: "NETWORK", message: "연결하지 못했어요. 인터넷 상태를 확인하고 다시 시도해 주세요." });
}

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = "ApiError";
    this.code = body.code;
    this.status = status;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { signedIn, turn } = session;
  // 쉬던 서버가 깨어나는 동안 조회가 실패하면 한 번 더 보내고, 오래 걸리면 화면에 알린다. 성공한 응답은 한 번만 들려준다.
  const reading = isRead(options.method);
  const deliver = createDelivery<T>(options, timeoutMs => send<T>(path, { ...options, timeoutMs }), {
    activity: apiActivity, slow: slowReads, heard: data => tell(options.method, path, data),
  });
  try {
    return await deliver();
  } catch (error) {
    if (options.skipAuthHandler || !handlers || !(error instanceof ApiError)) throw error;
    if (error.status === 401) {
      if (signedIn && session.turn === turn) handlers.onSessionEnded();
      // 끝난 쿠키는 서버가 이 응답으로 지웠다. 조회는 비회원으로 한 번 다시 부른다. 저장하는 요청은 비회원 화면에서
      // 보낸 것만 다시 부른다. 로그인한 줄 알고 저장한 사람에게는 저장되지 않았다고 알려야 한다.
      if (error.code === "SESSION_ENDED" && (reading || !signedIn)) return await deliver();
    }
    if (error.code === "REAUTH_REQUIRED") {
      if (await handlers.confirmIdentity(options.confirmByPassword)) return await deliver();
      throw new ApiError(error.status, { code: error.code, message: "본인 확인을 마치지 않아 아무것도 바꾸지 않았어요." });
    }
    throw error;
  }
}

async function send<T>(path: string, options: RequestOptions): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, skipAuthHandler: _, confirmByPassword: __, file = false, signal: externalSignal, headers: rawHeaders, ...fetchOptions } = options;
  const headers = new Headers(rawHeaders);
  if (!headers.has("Content-Type") && !(fetchOptions.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const controller = new AbortController();
  let timedOut = false;
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  if (timeoutMs > 0 && !controller.signal.aborted) {
    timerId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  }

  try {
    const res = await fetch(`${BASE_URL}${path}`, { ...fetchOptions, headers, credentials: "include", signal: controller.signal });
    if (!res.ok) {
      let body: ApiErrorBody;
      try {
        body = await res.json();
      } catch {
        if (timedOut) throw timeoutError();
        body = { code: "UNKNOWN", message: "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
      }
      throw new ApiError(res.status, body);
    }
    if (res.status === 204) return undefined as T;
    return (await (file ? res.blob() : res.json())) as T;
  } catch (err) {
    if (timedOut) throw timeoutError();
    if (err instanceof TypeError) throw networkError();
    throw err;
  } finally {
    if (timerId !== undefined) clearTimeout(timerId);
    if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);
  }
}

/** 가입 필수 동의. 화면이 보여 준 약관, 처리방침 버전을 함께 보내고 서버가 확인해 기록한다. */
export interface SignupAgreements {
  terms: boolean;
  privacy: boolean;
  overseasTransfer: boolean;
  ageOver14: boolean;
  termsVersion?: string;
  privacyVersion?: string;
}

export const api = {
  signup: (email: string, password: string, name: string, agreements: SignupAgreements) =>
    request<UserResponse>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, name, agreements }),
      skipAuthHandler: true,
    }),

  login: (email: string, password: string) =>
    request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      skipAuthHandler: true,
    }),

  /** 로그인의 두 번째 단계. code는 인증 앱의 여섯 자리 또는 복구 코드다. */
  completeMfa: (ticket: string, code: string) =>
    request<LoginResponse>("/auth/login/mfa", { method: "POST", body: JSON.stringify({ ticket, code }), skipAuthHandler: true }),

  /** 화면이 뜰 때 한 번 묻는다. 로그인하지 않았어도 오류가 아니다. */
  getSession: (options?: RequestOptions) => request<SessionResponse>("/auth/session", { ...options, skipAuthHandler: true }),
  logout: () => request<void>("/auth/logout", { method: "POST", skipAuthHandler: true }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<void>("/auth/password", { method: "PUT", body: JSON.stringify({ currentPassword, newPassword }) }),
  // 본문(비밀번호)이 있어 DELETE 대신 POST를 쓴다.
  withdraw: (password: string) => request<void>("/auth/withdraw", { method: "POST", body: JSON.stringify({ password }) }),

  getQuestions: () => request<QuestionResponse[]>("/questions"),

  // 학습 트리는 한 번 받아 두고 클라이언트에서 펼치고 접는다.
  getLearningTree: () => request<LearningTreeResponse>("/learning/tree"),

  getLearningConcept: (slug: string) => request<LearningConceptDetail>(`/learning/concepts/${slug}`),

  askLearningConcept: (slug: string, question: string) =>
    request<LearningAiExplainResponse>(`/learning/concepts/${slug}/explain`, {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  getQuiz: (slug: string) => request<QuizResponse>(`/learning/concepts/${slug}/quiz`),

  // 정답은 서버에만 있으므로 채점은 반드시 이 호출을 거친다.
  gradeQuiz: (slug: string, answers: { questionId: string; selectedIndex: number }[]) =>
    request<QuizGradeResponse>(`/learning/concepts/${slug}/quiz/grade`, {
      method: "POST",
      body: JSON.stringify({ answers }),
    }),

  getConceptSimulations: (slug: string) => request<SimulationScenario[]>(`/learning/concepts/${slug}/simulations`),

  getSimulations: () => request<{ scenarios: SimulationScenario[]; notice: string }>("/learning/simulations"),

  runSimulation: (scenarioId: string, inputs: Record<string, string>, seed?: number) =>
    request<SimulationRunResponse>(`/learning/simulations/${scenarioId}/run`, {
      method: "POST",
      body: JSON.stringify({ inputs, seed: seed ?? null }),
    }),

  // narrative는 선택 입력이다. 서버는 모델 추정 결과만 저장하고 원문은 버린다.
  // 글을 함께 보내면 모델이 읽느라 오래 걸린다. 늦는다고 끊으면 서버에는 저장되고 화면만 실패한다.
  submitAssessment: (answers: AnswerItem[], narrative?: string) =>
    request<AssessmentResultResponse>("/assessments", {
      method: "POST",
      timeoutMs: 45_000,
      body: JSON.stringify({ answers, narrative: narrative?.trim() ? narrative.trim() : null }),
    }),

  getHistory: (page = 0) => request<HistoryResponse>(`/assessments?page=${page}`),
  getAvailability: () => request<AvailabilityResponse>("/assessments/availability"),

  getAssessment: (assessmentId: string) =>
    request<AssessmentResultResponse>(`/assessments/${assessmentId}`),

  getRecommendations: (assessmentId: string) =>
    request<CategoryRecommendationResponse[]>(`/assessments/${assessmentId}/recommendations`),

  getCategories: () => request<CategoryResponse[]>("/product-categories"),

  getProducts: (categoryId?: string) =>
    request<ProductResponse[]>(categoryId ? `/products?categoryId=${categoryId}` : "/products"),

  getProduct: (productId: string) => request<ProductResponse>(`/products/${productId}`),

  getPracticeProducts: () => request<import("./types").PracticeProduct[]>("/practice/products"),
  getPracticeScenarios: () => request<import("./types").PracticeScenario[]>("/practice/scenarios"),
  getPracticeMethodology: () => request<unknown>("/practice/methodology"),
  analyzePractice: (payload: unknown) => request<import("./types").PracticeAnalysis>("/practice/analyze", { method: "POST", body: JSON.stringify(payload) }),
  comparePractice: (payload: unknown) => request<import("./types").PracticeComparison>("/practice/compare", { method: "POST", body: JSON.stringify(payload) }),

  checkStyle: (text: string, questionnaireGrade: number) =>
    request<StyleCheckResponse>("/ml/style-check", {
      method: "POST",
      body: JSON.stringify({ text, questionnaireGrade }),
    }),

  searchTermsByQuestion: (question: string, limit = 8) =>
    request<TermSearchResponse>("/ml/term-search", {
      method: "POST",
      body: JSON.stringify({ question, limit }),
    }),

  getGlossaryCategories: () =>
    request<{ contentVersion: string; categories: GlossaryCategory[] }>("/glossary/categories"),
  getGlossaryTerms: (filters: { q?: string; category?: string; level?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.category) params.set("category", filters.category);
    if (filters.level) params.set("level", filters.level);
    const query = params.toString();
    return request<{ contentVersion: string; total: number; terms: GlossaryTermSummary[] }>(`/glossary/terms${query ? `?${query}` : ""}`);
  },
  getGlossaryTerm: (slug: string) => request<GlossaryTerm>(`/glossary/terms/${encodeURIComponent(slug)}`),
  // seed가 같으면 같은 문제가 나온다. "새 문제"마다 seed를 바꿔 다른 용어를 뽑는다.
  getGlossaryQuiz: (category?: string, count = 5, seed = Math.floor(Math.random() * 2_147_483_647)) => {
    const params = new URLSearchParams({ count: String(count), seed: String(seed) });
    if (category) params.set("category", category);
    return request<GlossaryQuiz>(`/glossary/quiz?${params}`);
  },
  // 고른 용어의 문제만 받는다. 어떤 용어를 골랐는지가 주소에 남지 않게 본문으로 보낸다.
  getGlossaryQuizForTerms: (slugs: string[]) =>
    request<GlossaryQuiz>("/glossary/quiz/terms", { method: "POST", body: JSON.stringify({ slugs }) }),
  gradeGlossaryQuiz: (quiz: GlossaryQuiz, answers: { questionId: string; choiceId: string }[]) =>
    request<GlossaryQuizResult>("/glossary/quiz/grade", {
      method: "POST",
      body: JSON.stringify({ contentVersion: quiz.contentVersion, answers }),
    }),
  /** 단어 카드에서 헷갈린다고 고른 용어를 복습 일정에 넣는다. leaving이면 화면을 떠나는 중이라 끝까지 보내 달라고 한다. */
  addUnsureTerms: (slugs: string[], leaving = false) =>
    request<void>("/glossary/review", { method: "POST", body: JSON.stringify({ slugs }), keepalive: leaving }),
  /** after: 마지막으로 본 기록의 ID. 주면 그보다 앞선 기록을 받는다 */
  getQuizAttempts: (after?: string) => request<QuizAttemptPage>(`/me/quiz-attempts${after ? `?after=${encodeURIComponent(after)}` : ""}`),
  /** unavailable: 문항이 내려가거나 없어져 목록에 싣지 못한 오답의 수 */
  getWrongAnswers: () => request<{ items: WrongAnswerSummary[]; unavailable?: number }>("/me/wrong-answers"),
  getReviewSchedule: () => request<{ items: ReviewScheduleSummary[] }>("/me/review-schedule"),
  getAdminGlossaryTerms: () => request<{ items: AdminGlossaryTerm[] }>("/admin/glossary/terms"),
  getAdminGlossaryTerm: (slug: string) => request<AdminGlossaryTerm>(`/admin/glossary/terms/${encodeURIComponent(slug)}`),
  saveAdminGlossaryTerm: (slug: string, draft: AdminGlossaryDraft) =>
    request<AdminGlossaryTerm>(`/admin/glossary/terms/${encodeURIComponent(slug)}`, {
      method: "PUT",
      body: JSON.stringify(draft),
    }),
  publishAdminGlossaryTerm: (slug: string) =>
    request<AdminGlossaryTerm>(`/admin/glossary/terms/${encodeURIComponent(slug)}/publish`, { method: "POST" }),
  unpublishAdminGlossaryTerm: (slug: string) =>
    request<AdminGlossaryTerm>(`/admin/glossary/terms/${encodeURIComponent(slug)}/unpublish`, { method: "POST" }),
  discardAdminGlossaryDraft: (slug: string) =>
    request<void>(`/admin/glossary/terms/${encodeURIComponent(slug)}/draft`, { method: "DELETE" }),
  createAdminGlossaryTerm: (slug: string, content: AdminGlossaryDraft) =>
    request<AdminGlossaryTerm>("/admin/glossary/terms", {
      method: "POST",
      body: JSON.stringify({ slug, content }),
    }),
  getAdminGlossaryRevisions: (slug: string) =>
    request<{ slug: string; items: AdminRevision[] }>(`/admin/glossary/terms/${encodeURIComponent(slug)}/revisions`),
  getAdminOverview: () => request<AdminOverview>("/admin/overview"),
  getAdminAnalytics: (days: number) => request<AdminAnalytics>(`/admin/analytics?days=${days}`),
  getAdminInquiries: () => request<{ items: AdminInquiry[] }>("/admin/inquiries"),
  replyAdminInquiry: (id: string, subject: string, body: string) =>
    request<AdminInquiry>(`/admin/inquiries/${encodeURIComponent(id)}/reply`, {
      method: "POST",
      body: JSON.stringify({ subject, body }),
      timeoutMs: MAIL_TIMEOUT_MS,
    }),
  archiveAdminInquiry: (id: string) =>
    request<AdminInquiry>(`/admin/inquiries/${encodeURIComponent(id)}/archive`, { method: "POST" }),
  reopenAdminInquiry: (id: string) =>
    request<AdminInquiry>(`/admin/inquiries/${encodeURIComponent(id)}/reopen`, { method: "POST" }),
  deleteAdminInquiry: (id: string) =>
    request<void>(`/admin/inquiries/${encodeURIComponent(id)}`, { method: "DELETE" }),
  ingestAdminQuant: () => request<AdminQuantIngest>("/admin/quant/ingest", { method: "POST" }),
  checkReadiness: async (): Promise<{ ok: boolean; status: string; latencyMs: number; checkedAt: string }> => {
    const start = performance.now();
    const checkedAt = new Date().toISOString();
    const controller = new AbortController();
    let timedOut = false;
    const timerId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, READINESS_TIMEOUT_MS);
    try {
      const res = await fetch(`${BASE_URL}/actuator/health/readiness`, {
        cache: "no-store",
        signal: controller.signal,
      });
      const latencyMs = Math.round(performance.now() - start);
      const body = (await res.json().catch(() => null)) as { status?: string } | null;
      return {
        ok: res.ok && body?.status === "UP",
        status: body?.status ?? (res.ok ? "UP" : `HTTP ${res.status}`),
        latencyMs,
        checkedAt,
      };
    } catch {
      return {
        ok: false,
        status: timedOut ? "TIMEOUT" : "UNREACHABLE",
        latencyMs: Math.round(performance.now() - start),
        checkedAt,
      };
    } finally {
      clearTimeout(timerId);
    }
  },
  getAdminConcepts: () =>
    request<{ learningContentVersion: string; items: AdminConceptSummary[] }>("/admin/learning/concepts"),
  getAdminConcept: (slug: string) => request<AdminConcept>(`/admin/learning/concepts/${encodeURIComponent(slug)}`),
  saveAdminConcept: (slug: string, content: AdminConceptContent) =>
    request<AdminConcept>(`/admin/learning/concepts/${encodeURIComponent(slug)}`, {
      method: "PUT",
      body: JSON.stringify(content),
    }),
  publishAdminConcept: (slug: string) =>
    request<AdminConcept>(`/admin/learning/concepts/${encodeURIComponent(slug)}/publish`, { method: "POST" }),
  unpublishAdminConcept: (slug: string) =>
    request<AdminConcept>(`/admin/learning/concepts/${encodeURIComponent(slug)}/unpublish`, { method: "POST" }),
  discardAdminConceptDraft: (slug: string) =>
    request<void>(`/admin/learning/concepts/${encodeURIComponent(slug)}/draft`, { method: "DELETE" }),
  getAdminConceptRevisions: (slug: string) =>
    request<{ slug: string; items: AdminRevision[] }>(`/admin/learning/concepts/${encodeURIComponent(slug)}/revisions`),

  getModels: () => request<ModelsResponse>("/ml/models"),
  getLearningPath: () => request<LearningPathResponse>("/me/learning-path"),

  // 학습 과정. 구조는 누구나, 진척은 로그인한 본인 것만.
  getCourses: () => request<{ version: string; passScorePercent: number; courses: CourseSummary[] }>("/learning/courses"),
  getCourse: (courseId: string) => request<CourseView>(`/learning/courses/${encodeURIComponent(courseId)}`),
  getCourseProgress: (courseId: string) => request<CourseView>(`/me/courses/${encodeURIComponent(courseId)}`),
  getRoadmap: () => request<RoadmapResponse>("/learning/roadmap"),
  getMyRoadmap: () => request<RoadmapResponse>("/me/roadmap"),
  getMarketSeries: () => request<MarketSeriesList>("/market/series"),
  getMarketSeriesHistory: (id: string, range: MarketRange) => request<MarketSeriesHistory>(`/market/series/${encodeURIComponent(id)}?range=${range}`),
  getKoreanStocks: () => request<KoreanStockCatalog>("/market/stocks"),
  getKoreanStockHistory: (symbol: string) => request<KoreanStockHistory>(`/market/stocks/${encodeURIComponent(symbol)}/history`),

  // 차트 복기. 세션 응답에는 공개된 구간만 있다. 다음 구간은 판단을 보낸 응답으로만 받는다.
  getReplayScenarios: () => request<ReplayScenarioList>("/replay/scenarios"),
  getReplaySessions: () => request<ReplaySessionSummary[]>("/replay/sessions"),
  startReplay: (scenarioId: string) =>
    request<ReplaySessionView>("/replay/sessions", { method: "POST", body: JSON.stringify({ scenarioId }) }),
  getReplaySession: (sessionId: string) =>
    request<ReplaySessionView>(`/replay/sessions/${encodeURIComponent(sessionId)}`),
  decideReplay: (sessionId: string, payload: ReplayDecisionRequest) =>
    request<ReplaySessionView>(`/replay/sessions/${encodeURIComponent(sessionId)}/decisions`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getReplayReview: (sessionId: string) =>
    request<ReplayReview>(`/replay/sessions/${encodeURIComponent(sessionId)}/review`),
  reflectReplay: (sessionId: string, step: number, reflection: string, note: string) =>
    request<ReplayReview>(`/replay/sessions/${encodeURIComponent(sessionId)}/decisions/${step}/reflection`, {
      method: "PUT",
      body: JSON.stringify({ reflection, note }),
    }),
  getQuantOverview: () => request<QuantOverviewResponse>("/quant/overview"),
  getWealthEntitlement: () => request<WealthEntitlementResponse>("/wealth/entitlement"),
  getWealthHoldings: () => request<{ items: WealthHoldingDto[] }>("/wealth/holdings"),
  saveWealthHoldings: (items: WealthHoldingInput[]) =>
    request<{ items: WealthHoldingDto[] }>("/wealth/holdings", {
      method: "PUT",
      body: JSON.stringify({ items }),
    }),
  diagnoseWealthPortfolio: () =>
    request<WealthDiagnosisResponse>("/wealth/portfolio/diagnose", { method: "POST" }),

  // 커뮤니티 글, 댓글, 대화, 반응. 목록 읽기는 components/community, 신고와 차단은 api/communitySafety에 있다.
  /** 주제(topicType, topicKey)는 쓸 때만 묶는다. 주제 이름은 서버가 채운다. */
  createCommunityPost: (payload: CommunityPostInput & { strategyRunId?: string | null; topicType?: CommunityTopic["type"] | null; topicKey?: string | null }) =>
    request<CommunityPostDetail>("/community/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  /** 붙인 전략은 바꿀 수 없다. */
  editCommunityPost: (id: string, payload: CommunityPostInput) =>
    request<CommunityPostDetail>(`/community/posts/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteCommunityPost: (id: string) =>
    request<void>(`/community/posts/${encodeURIComponent(id)}`, { method: "DELETE" }),
  createCommunityComment: (postId: string, payload: { body: string; stickerCode?: string | null }) =>
    request<CommunityCommentDto>(`/community/posts/${encodeURIComponent(postId)}/comments`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  editCommunityComment: (commentId: string, payload: { body: string; stickerCode?: string | null }) =>
    request<CommunityCommentDto>(`/community/comments/${encodeURIComponent(commentId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteCommunityComment: (commentId: string) =>
    request<void>(`/community/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" }),
  postCommunityChat: (payload: { channel: ChatChannel; body: string; stickerCode?: string | null }) =>
    request<CommunityChatDto>("/community/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteCommunityChat: (id: string) =>
    request<void>(`/community/chat/${encodeURIComponent(id)}`, { method: "DELETE" }),
  toggleCommunityReaction: (payload: {
    targetType: "POST" | "COMMENT" | "CHAT";
    targetId: string;
    emoticonCode: string;
  }) =>
    request<{ targetType: string; targetId: string; emoticonCode: string; added: boolean; reactions: CommunityReactionItem[] }>(
      "/community/reactions/toggle",
      { method: "POST", body: JSON.stringify(payload) },
    ),

  // 전략 백테스트
  getStudioSymbols: () => request<{ items: StudioSymbolDto[] }>("/studio/symbols"),
  simulateStrategy: (payload: StudioSimulateRequest) =>
    request<StudioSimulationResult>("/studio/simulate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getStudioRuns: () => request<{ items: StudioSavedRunDto[] }>("/studio/runs"),
  saveStudioRun: (name: string, simulation: StudioSimulateRequest) =>
    request<StudioSavedRunDto>("/studio/runs", {
      method: "POST",
      body: JSON.stringify({ name, simulation }),
    }),
  deleteStudioRun: (id: string) =>
    request<void>(`/studio/runs/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getStudioRunPublic: (id: string) =>
    request<StudioSavedRunDto>(`/studio/runs/${encodeURIComponent(id)}/public`),

  // 커스텀 차트 작도 전략 검증기 (회원 전용, 무료 3회 / Pro 무제한)
  getChartLabSymbols: () =>
    request<{ items: { code: string; name: string; dataSource: string }[] }>("/chart-lab/symbols"),
  getChartLabBars: (symbol: string, timeframe: ChartTimeframe) =>
    request<ChartLabBarsResponse>(
      `/chart-lab/bars?symbol=${encodeURIComponent(symbol)}&timeframe=${encodeURIComponent(timeframe)}`,
    ),
  analyzeChartDrawings: (payload: {
    symbol: string;
    timeframe: ChartTimeframe;
    drawings: ChartDrawingItem[];
    feeBps: number;
    horizonBars: number;
  }) =>
    request<{ quota: ChartLabQuotaDto; analysis: ChartLabAnalysisResult }>("/chart-lab/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getChartLabSaved: () => request<{ items: ChartLabSavedDto[] }>("/chart-lab/saved"),
  saveChartLabDrawing: (payload: {
    name: string;
    symbol: string;
    timeframe: ChartTimeframe;
    drawings: ChartDrawingItem[];
    feeBps: number;
    horizonBars: number;
  }) =>
    request<ChartLabSavedDto>("/chart-lab/saved", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteChartLabSaved: (id: string) =>
    request<void>(`/chart-lab/saved/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // 투자 실험실의 익명 집계. 기록은 서버가 채점하면서 남긴다.
  getInsightSummary: () =>
    request<LabInsightSummaryResponse>("/insights/experiments/summary", {
      timeoutMs: 8_000,
      skipAuthHandler: true,
    }),

  // 투자자산운용사 스터디 랩 (wp46)
  getCertOverview: () => request<CertOverviewResponse>("/cert/asset-manager/overview"),
  getCertSources: () => request<CertSourcesResponse>("/cert/asset-manager/sources"),
  // 고른 문항만 받는다. 많으면 주소가 길어져 본문으로 보낸다(omf-docs/contracts/notebook.md).
  getPickedCertQuestions: (picked: { questionIds: string[]; limit: number; page: number; seed: number }) =>
    request<CertQuestionsResponse>("/cert/asset-manager/questions/picked", { method: "POST", body: JSON.stringify(picked) }),
  getCertQuestions: (params: { subject?: string; format?: string; unit?: string; chapter?: string; difficulty?: string; limit?: number; page?: number; seed?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.subject) query.set("subject", params.subject);
    if (params.format) query.set("format", params.format);
    if (params.unit) query.set("unit", params.unit);
    if (params.chapter && params.chapter !== "ALL") query.set("chapter", params.chapter);
    if (params.difficulty) query.set("difficulty", params.difficulty);
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.page !== undefined) query.set("page", String(params.page));
    if (params.seed !== undefined) query.set("seed", String(params.seed));
    const qs = query.toString();
    return request<CertQuestionsResponse>(`/cert/asset-manager/questions${qs ? `?${qs}` : ""}`);
  },
  gradeCertQuestions: (payload: CertGradeRequest) =>
    request<CertGradeResponse>("/cert/asset-manager/grade", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getCertWrongNotes: () => request<CertWrongNotesResponse>("/cert/asset-manager/wrong-notes"),
};

export interface QuantFactorDto {
  tradeDate: string;
  ticker: string;
  dataSource: string;
  logRet20d: number | null;
  yzVol20d: number | null;
  amihudIlliq20d: number | null;
  frgnNetMcap20d: number | null;
  instNetMcap20d: number | null;
  epTtmRank: number | null;
  bpRatioRank: number | null;
  gpAtRank: number | null;
  accrualsRank: number | null;
  newsCntZ1d: number | null;
  polarityEma3d: number | null;
  dartDilutive30d: number;
  dartBuyback30d: number;
}

export interface QuantRegimeDto {
  tradeDate: string;
  dataSource: string;
  detectorEngine: string;
  regimeLevel: string;
  anomalyScore: number;
  marketVolPct: number | null;
  creditSpreadZ: number | null;
  kospiBreadth: number | null;
  reasonSummary: string;
}

export interface QuantDriftDto {
  runId: string;
  featureName: string;
  dataSource: string;
  refStartDate: string;
  refEndDate: string;
  curStartDate: string;
  curEndDate: string;
  psi: number;
  ksStat: number;
  ksPvalue: number;
  status: string;
}

export interface QuantOverviewResponse {
  hasData: boolean;
  dataSource: string;
  latestTradeDate: string | null;
  detectorEngine: string;
  notice: string;
  latestRegime: QuantRegimeDto | null;
  regimeHistory: QuantRegimeDto[];
  driftReports: QuantDriftDto[];
  factorScores: QuantFactorDto[];
}

export type AssetClass = "KR_EQUITY" | "US_EQUITY" | "BOND" | "CASH" | "GOLD" | "ALTERNATIVE";

export interface WealthEntitlementResponse {
  planTier: "FREE" | "PRO_QA_SANDBOX";
  isPro: boolean;
  maxHoldings: number;
  raMode: string;
  regulatoryNotice: string;
  assetLinkProviders: { code: string; label: string; status: string; description: string }[];
}

export interface WealthHoldingInput {
  ticker: string;
  assetName: string;
  assetClass: AssetClass;
  amountKrw: number;
  annualFeePct: number;
  linkSource: "MANUAL" | "CSV";
}

export interface WealthHoldingDto extends WealthHoldingInput {
  id: string;
  assetClassLabel: string;
  updatedAt: string;
}

export interface WealthAllocationRow {
  assetClass: AssetClass;
  label: string;
  currentAmountKrw: number;
  currentWeightPct: number;
  targetWeightPct: number | null;
  deltaKrw: number | null;
}

export interface WealthDiagnosisResponse {
  planTier: "FREE" | "PRO_QA_SANDBOX";
  isPro: boolean;
  totalAmountKrw: number;
  holdingCount: number;
  hhiConcentration: number;
  hhiLabel: string;
  weightedAnnualFeePct: number;
  estimatedAnnualFeeKrw: number;
  currentRegimeLevel: string;
  regimeSource: string;
  regulatoryNotice: string;
  currentBreakdown: WealthAllocationRow[];
  raModels: {
    code: string;
    name: string;
    summary: string;
    estimatedVolPct: number;
    proLocked: boolean;
    allocations: WealthAllocationRow[];
  }[];
}

export type PostCategory = "FREE" | "MARKET" | "QUANT" | "STUDY" | "QUESTION";
export type ChatChannel = "LOUNGE" | "MARKET" | "QUANT";

export interface CommunityReactionItem {
  code: string;
  count: number;
  mine: boolean;
}

export interface AttachedStrategySummary {
  id: string;
  name: string;
  symbol: string;
  symbolName: string;
  dataSource: string;
  strategyLabel: string;
  forecastLabel: string;
  metricsJson: string;
}

export interface CommunityPostInput {
  category: PostCategory;
  title: string;
  body: string;
  stickerCode?: string | null;
}

/** 글을 묶은 배우는 내용. key는 개념 slug, 용어 slug, 투운사 문항 ID, 과정 id이고 label은 글을 쓸 때의 주제 이름이다. */
export interface CommunityTopic {
  type: "CONCEPT" | "TERM" | "CERT_QUESTION" | "COURSE";
  key: string;
  label: string;
}

/** 글의 목록과 상세에 함께 오는 것 */
interface CommunityPostMarks {
  /** 묶은 주제. 없으면 null */
  topic: CommunityTopic | null;
  /** 운영팀이 쓴 글 */
  isOfficial: boolean;
  /** 목록 맨 위에 고정한 글 */
  pinned: boolean;
}

/** 글, 댓글, 대화가 함께 갖는 것. 쓴 사람의 회원 번호는 서버가 보내지 않는다. */
interface CommunityContent {
  id: string;
  authorName: string;
  isMine: boolean;
  stickerCode: string | null;
  reactions: CommunityReactionItem[];
  createdAt: string;
  /** 신고나 운영 원칙 때문에 가려진 것. 쓴 사람에게만 true로 온다. */
  hidden: boolean;
}

export interface CommunityPostSummary extends CommunityContent, CommunityPostMarks {
  category: PostCategory;
  title: string;
  excerpt: string;
  isDemo: boolean;
  strategyRunId: string | null;
  commentCount: number;
  totalReactions: number;
  editedAt: string | null;
}

export interface CommunityCommentDto extends CommunityContent {
  postId: string;
  body: string;
  editedAt: string | null;
}

export interface CommunityPostDetail extends CommunityContent, CommunityPostMarks {
  category: PostCategory;
  title: string;
  body: string;
  isDemo: boolean;
  attachedStrategy: AttachedStrategySummary | null;
  comments: CommunityCommentDto[];
  totalComments: number;
  editedAt: string | null;
}

export interface CommunityChatDto extends CommunityContent {
  channel: ChatChannel;
  isDemo: boolean;
  body: string;
}

export type StrategyType = "MA_CROSS" | "RSI_MEAN_REV" | "VOL_BREAKOUT" | "DUAL_MOMENTUM";
export type ForecastModel = "NAIVE_DRIFT" | "RIDGE_AR" | "EXPONENTIAL_SMOOTH" | "ENSEMBLE_EQUAL";

export interface StudioSymbolDto {
  code: string;
  name: string;
  category: string;
  dataSource: string;
  barCount: number;
}

export interface StudioSimulateRequest {
  symbol: string;
  strategyType: StrategyType;
  forecastModel: ForecastModel;
  fastWindow: number;
  slowWindow: number;
  rsiPeriod: number;
  rsiOversold: number;
  rsiOverbought: number;
  breakoutK: number;
  momentumLookback: number;
  stopLossPct: number;
  takeProfitPct: number;
  feeBps: number;
  positionPct: number;
  trainRatioPct: number;
  horizonDays: number;
}

export interface StudioEquityPoint {
  date: string;
  strategyEquity: number;
  benchmarkEquity: number;
  close: number;
  fastMa: number | null;
  slowMa: number | null;
  inOos: boolean;
}

export interface StudioTradeMarker {
  date: string;
  side: "BUY" | "SELL";
  price: number;
  reason: string;
  returnPct: number | null;
}

export interface StudioForecastPoint {
  step: number;
  approxDate: string;
  median: number;
  low68: number;
  high68: number;
  low95: number;
  high95: number;
}

export interface StudioSimulationResult {
  symbol: string;
  symbolName: string;
  dataSource: string;
  totalBars: number;
  splitIndex: number;
  splitDate: string;
  config: StudioSimulateRequest;
  metrics: {
    totalReturnPct: number;
    benchmarkReturnPct: number;
    excessReturnPct: number;
    cagrPct: number;
    mddPct: number;
    sharpe: number;
    winRatePct: number;
    tradeCount: number;
    inSampleReturnPct: number;
    oosReturnPct: number;
    overfitWarning: boolean;
    overfitReason: string;
  };
  forecastMetrics: {
    model: string;
    modelLabel: string;
    horizonDays: number;
    oosRmsePct: number;
    oosMaePct: number;
    hitRatePct: number;
    alwaysUpBaselinePct: number;
    residualSigmaPct: number;
    honestyNote: string;
  };
  series: StudioEquityPoint[];
  trades: StudioTradeMarker[];
  forecast: StudioForecastPoint[];
  ridgeWeights: number[];
  disclaimer: string;
}

export interface StudioSavedRunDto {
  id: string;
  name: string;
  symbol: string;
  symbolName: string;
  dataSource: string;
  strategyType: StrategyType;
  strategyLabel: string;
  forecastModel: ForecastModel;
  forecastLabel: string;
  configJson: string;
  metricsJson: string;
  createdAt: string;
}

export type ChartTimeframe = "1D" | "1H" | "15M" | "5M";
export type ChartDrawingType = "TRENDLINE" | "HORIZONTAL" | "FIBONACCI" | "ENTRY_LONG" | "TAKE_PROFIT" | "STOP_LOSS";

export interface ChartLabQuotaDto {
  planTier: "FREE" | "PRO_QA_SANDBOX";
  isPro: boolean;
  freeLimit: number;
  usedCount: number;
  remainingCount: number | null;
  canAnalyze: boolean;
}

export interface ChartOhlcBar {
  index: number;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface ChartDrawingItem {
  id: string;
  type: ChartDrawingType;
  index1?: number | null;
  price1?: number | null;
  index2?: number | null;
  price2?: number | null;
  label?: string | null;
}

export interface ChartLabBarsResponse {
  symbol: string;
  symbolName: string;
  timeframe: ChartTimeframe;
  timeframeLabel: string;
  barSource: string;
  notice: string;
  bars: ChartOhlcBar[];
  autoLines: ChartDrawingItem[];
}

export interface ChartLabAnalysisResult {
  symbol: string;
  symbolName: string;
  timeframe: string;
  barSource: string;
  barCount: number;
  currentPrice: number;
  gapReports: {
    drawingId: string;
    type: string;
    label: string;
    expectedPriceNow: number;
    currentPrice: number;
    gapAmount: number;
    gapPct: number;
    state: string;
    touchOrCrossCount: number;
    avgFwd5ReturnPct: number | null;
  }[];
  backtest: {
    ruleBasis: string;
    tradeCount: number;
    winRatePct: number;
    totalReturnPct: number;
    avgReturnPct: number;
    mddPct: number;
    riskRewardRatio: number | null;
    honestyNote: string;
  };
  similarMatches: {
    startLabel: string;
    endLabel: string;
    similarityPct: number;
    fwd5Pct: number;
    fwd10Pct: number;
    fwd20Pct: number;
  }[];
  forecast: {
    step: number;
    label: string;
    userLinePrice: number | null;
    statMedian: number;
    low68: number;
    high68: number;
    low95: number;
    high95: number;
    similarAvgPrice: number | null;
  }[];
  scenarioSummary: string;
  disclaimer: string;
}

export interface ChartLabSavedDto {
  id: string;
  name: string;
  symbol: string;
  symbolName: string;
  timeframe: ChartTimeframe;
  dataSource: string;
  drawingsJson: string;
  summaryJson: string;
  createdAt: string;
}
