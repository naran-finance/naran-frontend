// 백엔드 DTO(com.finmate.*.Dtos)와 1:1로 맞춘 타입.
// 필드 이름을 바꿀 때는 반드시 backend의 해당 record도 함께 확인할 것.

export type UserRole = "USER" | "REVIEWER" | "EDITOR" | "MODERATOR" | "ADMIN";

/** 운영 화면에서 할 수 있는 일. 화면을 가리는 데만 쓰고 실제 확인은 서버가 한다. */
export type Permission =
  | "OVERVIEW_READ" | "MEMBER_READ" | "MEMBER_MANAGE" | "INQUIRY_HANDLE" | "COMMUNITY_MODERATE"
  | "CONTENT_EDIT" | "CERT_REVIEW" | "DATA_INGEST" | "AUDIT_READ" | "ANNOUNCEMENT_MANAGE" | "CLIENT_ERROR_HANDLE";

export interface UserResponse {
  id: string;
  /** 이메일을 받지 않은 간편 로그인 계정은 null이다. */
  email: string | null;
  name: string;
  role: UserRole;
  /** 메일의 링크로 확인한 이메일인지 */
  emailVerified: boolean;
  /** 회원은 빈 목록이다. */
  permissions: Permission[];
}

/** 비밀번호나 간편 로그인은 통과했고 인증 앱의 코드를 기다리는 상태 */
export interface MfaTicket {
  ticket: string;
  expiresAt: string;
}

/** 세션 값은 HttpOnly 쿠키로 온다. MFA_REQUIRED면 아직 로그인한 것이 아니다. */
export type LoginResponse =
  | { status: "LOGGED_IN"; expiresAt: string; user: UserResponse }
  | { status: "MFA_REQUIRED"; mfa: MfaTicket };

export interface SessionResponse {
  authenticated: boolean;
  expiresAt?: string;
  user?: UserResponse;
}

export interface ChoiceResponse {
  id: string;
  label: string;
  orderNo: number;
}

export interface QuestionResponse {
  id: string;
  content: string;
  orderNo: number;
  choices: ChoiceResponse[];
}

export interface AnswerItem {
  questionId: string;
  choiceId: string;
}

export type ReasoningSource = "LLM" | "TEMPLATE";

export interface ProfileResponse {
  profileType: string;
  profileLabel: string;
  profileGrade: number;
  totalScore: number;
  reasoning: string;
  reasoningSource: ReasoningSource;
}

export type AssessmentStatus = "PROCESSING" | "COMPLETED" | "FAILED";

export interface AssessmentResultResponse {
  id: string;
  status: AssessmentStatus;
  profile: ProfileResponse | null;
  createdAt: string;
  completedAt: string | null;
  evidence: {
    ruleVersion: string;
    questionnaireVersion: string;
    answers: { questionId: string; question: string; answer: string }[];
    reviewFlags: { code: string; message: string }[];
    narrative: NarrativeSignal | null;
  } | null;
}

/** 진단 제출 시 함께 쓴 자유 서술의 모델 추정. 원문은 서버에 저장되지 않는다. */
export interface NarrativeSignal {
  status: "ESTIMATED" | "INSUFFICIENT";
  profileType: string | null;
  profileLabel: string | null;
  grade: number | null;
  confidence: number;
  mismatch: boolean;
  tags: { code: string; label: string; score: number }[];
  modelVersion: string;
}

export interface CategoryRecommendationResponse {
  categoryId: string;
  categoryName: string;
  riskGrade: number;
  riskGradeLabel: string;
  rank: number;
  reason: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  riskGrade: number;
  riskGradeLabel: string;
  description: string;
}

export interface ProductResponse {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  riskGrade: number;
  riskGradeLabel: string;
  expectedPeriod: string;
  description: string;
  disclaimer: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
}

export interface HistoryResponse {
  items: AssessmentResultResponse[];
  page: number;
  hasNext: boolean;
}
export interface AvailabilityResponse {
  canSubmit: boolean;
  policyVersion: string;
  nextAvailableAt: string | null;
  currentAssessmentId: string | null;
  currentStatus: AssessmentStatus | null;
}

// ---------------------------------------------------------------- 학습 도메인
// backend com.finmate.learning.LearningDtos / SimulationDtos와 1:1로 맞춘 타입.

/** 좌측 개념 트리의 한 노드. children을 그대로 품는다. */
export interface LearningTreeNode {
  slug: string;
  title: string;
  summary: string;
  level: number;
  hasSimulation: boolean;
  quizCount: number;
  descendantCount: number;
  children: LearningTreeNode[];
}

export interface LearningTreeResponse {
  contentVersion: string;
  conceptCount: number;
  roots: LearningTreeNode[];
  notice: string;
}

export interface LearningCrumb {
  slug: string;
  title: string;
  level: number;
}

export interface LearningConceptDetail {
  slug: string;
  title: string;
  summary: string;
  oneLiner: string;
  level: number;
  explanation: string[];
  keyPoints: string[];
  checklist: string[];
  misconception: string | null;
  diagramKey: string;
  sourceName: string;
  sourceUrl: string;
  simulationId: string | null;
  quizCount: number;
  /** 질문에 답할 AI가 서버에 켜져 있는지 */
  aiAvailable: boolean;
  breadcrumb: LearningCrumb[];
  children: LearningTreeNode[];
  relatedSlugs: string[];
  contentVersion: string;
  notice: string;
}

export interface LearningAiExplainResponse {
  slug: string;
  title: string;
  answer: string;
  source: "CLAUDE" | "TEMPLATE";
  sourceName: string;
  sourceUrl: string;
  contentVersion: string;
  notice: string;
}

/** 정답이 제거된 확인 문제. 채점은 서버에서만 한다. */
export interface QuizQuestion {
  id: string;
  prompt: string;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  options: string[];
}

export interface QuizResponse {
  slug: string;
  title: string;
  contentVersion: string;
  questions: QuizQuestion[];
  notice: string;
}

export interface QuizOptionFeedback {
  index: number;
  label: string;
  correct: boolean;
  rationale: string;
}

export interface QuizGradedItem {
  questionId: string;
  prompt: string;
  selectedIndex: number;
  correctIndex: number;
  correct: boolean;
  options: QuizOptionFeedback[];
  takeaway: string;
}

export interface QuizGradeResponse {
  slug: string;
  total: number;
  correctCount: number;
  scorePercent: number;
  contentVersion: string;
  items: QuizGradedItem[];
  summary: string;
}

export type SimulationFieldType = "NUMBER" | "CHOICE";

export interface SimulationChoice {
  value: string;
  label: string;
}

export interface SimulationInputField {
  key: string;
  label: string;
  type: SimulationFieldType;
  unit: string | null;
  min: number | null;
  max: number | null;
  step: number | null;
  defaultValue: string;
  choices: SimulationChoice[];
  help: string;
}

export interface SimulationScenario {
  id: string;
  title: string;
  question: string;
  summary: string;
  mechanism: string;
  conceptSlugs: string[];
  inputs: SimulationInputField[];
  randomised: boolean;
  notice: string;
}

export type SimulationTone = "GOOD" | "BAD" | "NEUTRAL";

export interface SimulationMetric {
  label: string;
  value: string;
  rawValue: number;
  unit: string | null;
  tone: SimulationTone;
  note: string;
}

export interface SimulationPoint {
  label: string;
  value: number;
}

export interface SimulationSeries {
  name: string;
  kind: "line" | "bar" | "waterfall";
  unit: string;
  points: SimulationPoint[];
}

export interface SimulationTable {
  title: string;
  columns: string[];
  rows: { label: string; cells: string[] }[];
  note: string;
}

export interface SimulationRunResponse {
  scenarioId: string;
  title: string;
  headline: string;
  metrics: SimulationMetric[];
  series: SimulationSeries[];
  tables: SimulationTable[];
  lessons: string[];
  assumptions: string[];
  echo: Record<string, string>;
  seed: number;
  notice: string;
}

export interface PracticeProduct {
  id: string; name: string; assetClass: string; mechanism: string; driver: string;
  duration: number; annualFeePercent: number; leverage: number; foreignCurrency: boolean;
  conceptSlug: string; explanation: string;
}
export interface PracticeScenario {
  id: string; name: string; description: string;
  shocks: { equityPercent: number; ratePoints: number; creditSpreadPoints: number; goldPercent: number; realEstatePercent: number; fxPercent: number; days: number };
}
export interface PracticeEffect { label: string; amount: number; formula: string; meaning: string; }
export interface PracticePosition { rowId: string; productId: string; label: string; assetClass: string; conceptSlug: string; invested: number; weightPercent: number; economicExposure: number; endingValue: number; profitLoss: number; returnPercent: number; effects: PracticeEffect[]; observations: string[]; }
export interface PracticeAnalysis { modelVersion: string; budget: number; unallocatedCash: number; endingValue: number; profitLoss: number; returnPercent: number; linearExposureRatio: number; optionPremium: number; allocation: { assetClass: string; amount: number; weightPercent: number }[]; positions: PracticePosition[]; lessons: string[]; limitations: string[]; }
export interface PracticeComparison { before: PracticeAnalysis; after: PracticeAnalysis; profitLossDifference: number; interpretation: string; }

export interface LearningLink {
  code: string;
  label: string;
  message: string;
  concepts: { slug: string; title: string }[];
  terms: { slug: string; title: string }[];
}

export interface StyleCheckResponse {
  status: "ESTIMATED" | "INSUFFICIENT";
  estimatedProfileType: string | null;
  estimatedProfileLabel: string | null;
  estimatedGrade: number | null;
  confidence: number | null;
  questionnaireGrade: number;
  mismatch: boolean;
  probabilities: Record<string, number>;
  tags: { code: string; label: string; score: number }[];
  learningLinks: LearningLink[];
  modelVersion: string;
  notice: string;
}

export interface TermHit {
  slug: string;
  term: string;
  categoryId: string;
  definition: string;
  score: number;
  nameMatched: boolean;
}

export interface TermSearchResponse {
  results: TermHit[];
  modelVersion: string;
  indexedTerms: number;
}

export interface ModelCard {
  id: string;
  name: string;
  version: string;
  task: string;
  algorithm: string;
  trainingData: string;
  evaluationData: string;
  metrics: Record<string, number>;
  baselines: Record<string, number>;
  intendedUse: string;
  notIntendedUse: string;
  limitations: string[];
}

export interface ModelsResponse {
  card: { generatedBy: string; models: ModelCard[] };
  runtime: Record<string, string | number | null>;
}

export interface LearningPathStep {
  kind: "REVIEW" | "CONCEPT" | "TERM";
  target: "CONCEPT" | "TERM" | "CERT";
  slug: string;
  title: string;
  reasonCode: string;
  reason: string;
}

export interface LearningPathResponse {
  basis: {
    assessmentId: string;
    profileType: string | null;
    profileLabel: string | null;
    assessedAt: string | null;
    reviewFlags: string[];
    narrativeTags: { code: string; label: string }[];
    narrativeMismatch: boolean;
  } | null;
  reviews: LearningPathStep[];
  concepts: LearningPathStep[];
  terms: LearningPathStep[];
  rulesVersion: string;
  generatedAt: string;
  notice: string;
}

export interface AdminOverview {
  users: number;
  admins: number;
  completedAssessments: number;
  answeredQuestions: number;
  publishedTerms: number;
  hiddenTerms: number;
  pendingDrafts: number;
  publishedConcepts: number;
  hiddenConcepts: number;
  pendingConceptDrafts: number;
  glossaryContentVersion: string;
  learningContentVersion: string;
  styleModelVersion: string;
  termModelVersion: string;
  generatedAt: string;
}

export interface AdminRevision {
  id: string;
  action: "CREATED" | "PUBLISHED" | "UNPUBLISHED";
  contentVersion: string;
  editorEmail: string;
  createdAt: string;
}

/** 답이 어떻게 전해졌는지. QUEUED_LOCAL은 메일 기능이 생기기 전의 기록으로, 보내지 않았다는 뜻이다. */
export type AdminInquiryDelivery = "NONE" | "MAILED" | "ON_SITE" | "MAIL_FAILED" | "NO_CHANNEL" | "QUEUED_LOCAL";

export interface AdminInquiry {
  id: string;
  kind: "BUG" | "SUGGESTION" | "INQUIRY" | "AD";
  /** 회원이 보냈는지. 회원이면 senderEmail은 계정의 이메일이다. */
  member: boolean;
  /** 어느 화면에 대한 의견인지. 고르지 않았으면 null */
  pagePath: string | null;
  senderName: string;
  senderEmail: string | null;
  subject: string;
  message: string;
  status: "PENDING" | "REPLIED" | "ARCHIVED";
  replySubject: string | null;
  replyBody: string | null;
  repliedBy: string | null;
  repliedAt: string | null;
  deliveryStatus: AdminInquiryDelivery;
  createdAt: string;
}

/** 한국 시간 하루의 개수. answeredQuestions는 회원이 답하고 채점받은 문제 수다. */
export interface AdminDailyPoint {
  date: string;
  signups: number;
  assessments: number;
  answeredQuestions: number;
  inquiries: number;
}

export interface AdminAnalytics {
  days: number;
  /** 오래된 날부터 오늘까지 빠진 날 없이 온다. */
  series: AdminDailyPoint[];
  /** LOG_ONLY는 메일 서버 없이 켠 로컬. 보내는 대신 서버 로그에 적는다. */
  mailProvider: "READY" | "LOG_ONLY" | "NOT_CONFIGURED";
}

export interface AdminMember {
  id: string;
  email: string | null;
  name: string;
  role: UserRole;
  planTier: "FREE" | "PRO_QA_SANDBOX";
  emailVerified: boolean;
  mfaEnabled: boolean;
  createdAt: string;
  assessmentCount: number;
  answeredQuestions: number;
}

export interface AdminQuantIngest {
  dataSource: string;
  factorRows: number;
  regimeRows: number;
  driftRows: number;
}

export interface GlossaryCategory {
  id: string;
  order: number;
  name: string;
  description: string;
  termCount: number;
}

export interface GlossaryTermSummary {
  slug: string;
  term: string;
  english: string | null;
  categoryId: string;
  level: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  definition: string;
  /** 풀어 쓴 이름과 다른 이름. 용어 목록(GET /glossary/terms)에 실려 오고, 기사 읽기가 글에서 용어를 찾는 데 쓴다. */
  fullName?: string | null;
  aliases?: string[];
}

export interface GlossaryTerm extends GlossaryTermSummary {
  fullName: string | null;
  aliases: string[];
  explanation: string;
  formula: string | null;
  example: string | null;
  caution: string | null;
  related: string[];
  conceptSlug: string | null;
  sourceName: string;
  sourceUrl: string;
  contentVersion: string;
  notice: string;
}

export interface GlossaryQuizQuestion {
  id: string;
  prompt: string;
  choices: { id: string; text: string }[];
}

export interface GlossaryQuiz {
  contentVersion: string;
  questions: GlossaryQuizQuestion[];
  notice: string;
}

export interface GlossaryQuizResult {
  total: number;
  answered: number;
  correctCount: number;
  scorePercent: number;
  items: { questionId: string; termSlug: string; selectedChoiceId: string; correctChoiceId: string; correct: boolean; explanation: string }[];
  contentVersion: string;
  notice: string;
}

export interface QuizAttemptSummary {
  id: string;
  slug: string;
  /** 개념 제목. 이전 백엔드는 보내지 않으므로 없으면 slug를 쓴다. */
  title?: string;
  attemptedAt: string;
  contentVersion: string;
  total: number;
  answered: number;
  correctCount: number;
  scorePercent: number;
}

/** 채점 기록 한 쪽. 이전 백엔드는 total, hasNext, nextCursor를 보내지 않는다. */
export interface QuizAttemptPage {
  items: QuizAttemptSummary[];
  /** 회원의 채점 기록 전체 수 */
  total?: number;
  hasNext?: boolean;
  /** 다음 쪽을 부를 때 after에 넣는 값. 더 없으면 null */
  nextCursor?: string | null;
}

export interface WrongAnswerSummary {
  slug: string;
  target: "CONCEPT" | "TERM" | "CERT";
  title: string;
  questionId: string;
  prompt: string;
  selectedChoiceId: string;
  correctChoiceId: string;
  selectedRationale: string;
  correctRationale: string;
  takeaway: string;
  lastAttemptedAt: string;
  dueAt: string;
  streak: number;
  /** 푼 뒤에 문항이 바뀌었으면 CHANGED. 글은 언제나 지금 것이다. 이전 백엔드는 보내지 않는다. */
  contentState?: "CURRENT" | "CHANGED";
}

export interface ReviewScheduleSummary {
  slug: string;
  target: "CONCEPT" | "TERM" | "CERT";
  title: string;
  dueAt: string;
  dueNow: boolean;
  questionCount: number;
  incorrectCount: number;
}

export interface AdminGlossaryTerm {
  slug: string;
  categoryId: string;
  term: string;
  fullName: string | null;
  english: string | null;
  aliases: string[];
  level: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  definition: string;
  explanation: string;
  formula: string | null;
  example: string | null;
  caution: string | null;
  related: string[];
  conceptSlug: string | null;
  sourceName: string;
  sourceUrl: string;
  status: string;
  contentVersion: string;
  updatedAt: string;
  hasDraft: boolean;
}

export type AdminGlossaryDraft = Pick<AdminGlossaryTerm, "categoryId" | "term" | "fullName" | "english" | "aliases" | "level" | "definition" | "explanation" | "formula" | "example" | "caution" | "related" | "conceptSlug" | "sourceName" | "sourceUrl">;

export interface AdminQuizOption {
  label: string;
  correct: boolean;
  rationale: string;
}

export interface AdminQuizItem {
  id: string;
  prompt: string;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  options: AdminQuizOption[];
  takeaway: string;
}

/** PUT /admin/learning/concepts/{slug} 본문. 개념 본문과 확인 문제 전체가 한 개정 단위다. */
export interface AdminConceptContent {
  parent: string | null;
  level: number;
  order: number;
  title: string;
  summary: string;
  oneLiner: string;
  explanation: string[];
  keyPoints: string[];
  checklist: string[];
  misconception: string;
  /** 구조 그림이 없는 개념은 null */
  diagramKey: string | null;
  sourceName: string;
  sourceUrl: string;
  simulationId: string | null;
  quiz: AdminQuizItem[];
}

export interface AdminConcept {
  slug: string;
  content: AdminConceptContent;
  status: "PUBLISHED" | "DRAFT";
  contentVersion: string;
  updatedAt: string;
  hasDraft: boolean;
}

export interface AdminConceptSummary {
  slug: string;
  parent: string | null;
  level: number;
  title: string;
  quizCount: number;
  status: "PUBLISHED" | "DRAFT";
  contentVersion: string;
  updatedAt: string;
  hasDraft: boolean;
}

// backend com.finmate.replay.ReplayDtos와 1:1로 맞춘 타입. 거래일(day)은 1부터 센다.
export interface ReplayOption {
  value: string;
  label: string;
}

export interface ReplayCostModel {
  version: string;
  commissionPct: number;
  slippagePct: number;
  sellTaxPct: number;
  initialCapital: number;
  note: string;
}

export interface ReplayScenario {
  id: string;
  title: string;
  summary: string;
  instrument: string;
  totalDays: number;
  decisionCount: number;
  dataVersion: string;
  dataKind: "SYNTHETIC";
  dataNotice: string;
}

export interface ReplayScenarioList {
  scenarios: ReplayScenario[];
  costModel: ReplayCostModel;
  notice: string;
}

export interface ReplayBar {
  day: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ma20: number | null;
}

export interface ReplayEvent {
  id: string;
  title: string;
  detail: string;
  occurredDay: number;
  publishedDay: number;
}

export interface ReplayDecisionResult {
  step: number;
  decisionDay: number;
  revealedUntilDay: number;
  position: string;
  positionLabel: string;
  rationale: string;
  tags: ReplayOption[];
  confidence: number;
  decidedAt: string;
  cost: number;
  portfolioReturnPct: number;
  stockReturnPct: number;
  favorable: boolean;
}

export interface ReplayPortfolio {
  value: number;
  stockWeightPct: number;
  totalReturnPct: number;
  totalCost: number;
  buyAndHoldReturnPct: number;
}

export interface ReplaySessionView {
  id: string;
  scenario: ReplayScenario;
  status: "IN_PROGRESS" | "COMPLETED";
  practice: boolean;
  step: number;
  totalSteps: number;
  visibleUntilDay: number;
  bars: ReplayBar[];
  events: ReplayEvent[];
  decisions: ReplayDecisionResult[];
  portfolio: ReplayPortfolio;
  costModel: ReplayCostModel;
  positions: ReplayOption[];
  tags: ReplayOption[];
  notice: string;
}

export interface ReplaySessionSummary {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  /** 만들어 낸 시세의 시나리오인지, 실제로 있었던 장면인지 */
  dataKind: "SYNTHETIC" | "REAL";
  status: "IN_PROGRESS" | "COMPLETED";
  practice: boolean;
  step: number;
  totalSteps: number;
  createdAt: string;
  completedAt: string | null;
}

export interface ReplayDecisionRequest {
  step: number;
  position: string;
  rationale: string;
  tags: string[];
  confidence: number;
}

export interface ReplayReviewDecision {
  decision: ReplayDecisionResult;
  reflection: string | null;
  reflectionLabel: string | null;
  reflectionNote: string | null;
  quadrant: "ALIGNED" | "UNLUCKY" | "LUCKY" | "REVISIT" | "PENDING";
  quadrantLabel: string;
  concepts: { slug: string; title: string }[];
}

export interface ReplayReview {
  sessionId: string;
  scenario: ReplayScenario;
  practice: boolean;
  lesson: string;
  decisions: ReplayReviewDecision[];
  portfolio: ReplayPortfolio;
  cashReturnPct: number;
  reflections: ReplayOption[];
  reproduction: {
    dataVersion: string;
    generatorVersion: string;
    seed: number;
    costModelVersion: string;
    decisionDays: number[];
  };
  notice: string;
}

// backend com.finmate.learning.CourseDtos와 맞춘 타입. 비로그인 응답은 status, progress가 null이다.
export type CourseStatus = "NOT_STARTED" | "IN_PROGRESS" | "PASSED";

export interface CourseSummary {
  id: string;
  title: string;
  summary: string;
  stageCount: number;
  conceptCount: number;
}

export interface CourseConceptStep {
  slug: string;
  title: string;
  summary: string;
  level: number;
  quizCount: number;
  status: CourseStatus | null;
  bestScore: number | null;
  attempts: number;
  lastAttemptAt: string | null;
}

export interface CourseStage {
  id: string;
  title: string;
  goal: string;
  concepts: CourseConceptStep[];
  passed: number;
  completed: boolean;
}

export interface CourseProgress {
  passed: number;
  total: number;
  percent: number;
  next: { slug: string; title: string; stageTitle: string } | null;
  revisit: { slug: string; title: string; reason: string }[];
}

export interface CourseView {
  id: string;
  title: string;
  summary: string;
  version: string;
  passScorePercent: number;
  stages: CourseStage[];
  progress: CourseProgress | null;
  notice: string;
}

/** 공통 기초와 성향별 집중 학습을 한 교과서 목차로 묶은 응답. */
export interface RoadmapResponse {
  rulesVersion: string;
  basis: {
    assessmentId: string;
    profileType: string;
    profileLabel: string;
    assessedAt: string;
  } | null;
  reason: string;
  course: CourseView;
  notice: string;
}

export interface MarketIndicator {
  id: string;
  name: string;
  unit: string;
  description: string;
  sourceName: string;
  sourceUrl: string;
  status: "AVAILABLE" | "STALE" | "UNAVAILABLE";
  asOf: string | null;
  fetchedAt: string | null;
  value: number | null;
  previousValue: number | null;
  change: number | null;
  points: { date: string; value: number }[];
  message: string;
}

/** 관측 하나 */
export interface MarketObs {
  date: string;
  value: number;
}

export type MarketSeriesKind = "FX" | "RATE" | "SPREAD" | "INFLATION";
export type MarketSourceId = "FRB_H10" | "FRB_H15" | "ECB_FX" | "BLS_CPI";

/** 쌓아 둔 시장 시리즈 하나의 요약(GET /market/series) */
export interface MarketSeries {
  id: string;
  name: string;
  unit: string;
  kind: MarketSeriesKind;
  frequency: "DAILY" | "MONTHLY";
  /** 다른 값으로 계산한 시리즈 */
  computed: boolean;
  sourceId: MarketSourceId;
  sourceName: string;
  sourceUrl: string;
  status: "AVAILABLE" | "STALE" | "UNAVAILABLE";
  asOf: string | null;
  fetchedAt: string | null;
  value: number | null;
  previous: MarketObs | null;
  monthAgo: MarketObs | null;
  yearAgo: MarketObs | null;
  /** 관측이 평소보다 늦을 때만 오늘까지의 날 수 */
  quietDays: number | null;
  firstDate: string | null;
  yearLow: MarketObs | null;
  yearHigh: MarketObs | null;
  trend: MarketObs[];
}

export interface MarketSourceState {
  id: MarketSourceId;
  name: string;
  url: string;
  state: "OK" | "FAILED" | "WAITING";
  succeededAt: string | null;
  failedAt: string | null;
}

export interface MarketSeriesList {
  series: MarketSeries[];
  /** 쌓지 않고 그때그때 받는 지표(한국은행 기준금리) */
  extras: MarketIndicator[];
  sources: MarketSourceState[];
  notice: string;
}

export type MarketRange = "1y" | "5y" | "20y" | "max";

/** 한 시리즈의 긴 기록(GET /market/series/{id}) */
export interface MarketSeriesHistory {
  series: MarketSeries;
  range: MarketRange;
  from: string | null;
  to: string | null;
  observed: number;
  points: MarketObs[];
  high: MarketObs | null;
  low: MarketObs | null;
  table: { period: string; last: MarketObs; high: number; low: number }[];
  tableUnit: "MONTH" | "YEAR";
  /** 이 날짜부터는 날마다의 값, 그 앞은 주의 마지막 값. 줄이지 않는 시리즈는 null */
  dailyFrom: string | null;
  notice: string;
}

export interface KoreanStock {
  symbol: string;
  name: string;
  market: string;
}

export interface KoreanStockCatalog {
  stocks: KoreanStock[];
  notice: string;
}

export interface KoreanStockBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface KoreanStockHistory {
  stock: KoreanStock;
  currency: "KRW";
  sourceName: string;
  sourceUrl: string;
  status: "AVAILABLE" | "STALE" | "UNAVAILABLE";
  asOf: string | null;
  fetchedAt: string | null;
  bars: KoreanStockBar[];
  message: string;
  notice: string;
}

// ---------------------------------------------------------------- 실험실 익명 인사이트 (wp39)
// backend com.finmate.lab.LabInsightDtos와 1:1로 맞춘 타입.

export type LabExperimentType =
  | "PREDICT_CHALLENGE"
  | "CHART_LAB"
  | "STRATEGY_STUDIO"
  | "WEALTH_CALC";

export interface LabInsightPattern {
  key: string;
  count: number;
  successRatePct: number | null;
}

export interface LabInsightTypeSummary {
  experimentType: LabExperimentType | string;
  label: string;
  totalCount: number;
  successRatePct: number | null;
  warningRatePct: number | null;
  topPatterns: LabInsightPattern[];
}

export interface LabInsightSummaryResponse {
  totalExperiments: number;
  minSampleThreshold: number;
  sampleSufficient: boolean;
  notice: string;
  byType: LabInsightTypeSummary[];
}

// ---------------------------------------------------------------- 투자자산운용사 스터디 랩 (wp46)
// backend com.finmate.cert.AssetManagerStudyDtos와 1:1로 맞춘 타입.

export type CertSubjectCode = "S1" | "S2" | "S3";
export type CertQuestionFormat = "OX" | "CHOICE";

export interface CertChoiceItem {
  id: string;
  text: string;
}

export interface CertQuestionItem {
  id: string;
  subject: CertSubjectCode;
  subjectName: string;
  format: CertQuestionFormat;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  topic: string;
  tags: string[];
  prompt: string;
  choices: CertChoiceItem[];
  simulatorLink: string | null;
  simulatorLabel: string | null;
  unit: string;
  unitName: string;
  /** 전문가가 지금 내용을 확인했는지. 문제나 해설을 고치면 다시 false가 된다. */
  reviewed: boolean;
}

export interface CertQuestionsResponse {
  contentVersion: string;
  subject: string;
  format: string;
  limit: number;
  totalMatched: number;
  seed: number;
  referenceYear: string;
  lawStandardNotice: string;
  copyrightNotice: string;
  notice: string;
  questions: CertQuestionItem[];
  unit: string;
  difficulty: string;
  /** 0부터 센다. 같은 seed와 조건으로 다음 쪽을 부르면 순서가 이어진다. */
  page: number;
  totalPages: number;
  hasNext: boolean;
}

export interface CertUnitSummary {
  code: string;
  subject: CertSubjectCode;
  name: string;
  /** 실제 시험에서 이 단원이 차지하는 문항 수 */
  examCount: number;
  totalCount: number;
  oxCount: number;
  choiceCount: number;
}

export interface CertSubjectSummary {
  code: CertSubjectCode;
  name: string;
  shortName: string;
  description: string;
  examWeightInfo: string;
  totalCount: number;
  oxCount: number;
  choiceCount: number;
  solvedCount: number;
  wrongPendingCount: number;
  latestScorePercent: number | null;
  bestScorePercent: number | null;
  lastAttemptedAt: string | null;
}

export interface CertOverviewResponse {
  version: string;
  title: string;
  referenceYear: string;
  lawStandardNotice: string;
  copyrightNotice: string;
  notice: string;
  totalQuestions: number;
  /** 전체 문제 가운데 전문가 검수를 마친 문제 수 */
  reviewedQuestionCount: number;
  totalOxCount: number;
  totalChoiceCount: number;
  authenticated: boolean;
  solvedQuestionCount: number;
  totalAttemptCount: number;
  totalWrongPendingCount: number;
  overallAccuracyPercent: number | null;
  subjects: CertSubjectSummary[];
  units: CertUnitSummary[];
}

/** 문항의 정답을 뒷받침하는 조문이나 자료. 채점한 뒤에만 온다. */
/** 문제를 만들 때 쓴 자료 하나 */
export interface CertSourceItem {
  title: string;
  fullTitle: string;
  publisher: string;
  edition: string;
  effective: string;
  url: string;
  /** 이 자료를 근거로 든 문제 수 */
  questions: number;
}

/** GET /cert/asset-manager/sources */
export interface CertSourcesResponse {
  checkedOn: string;
  questions: number;
  groups: { kind: CertReference["kind"]; name: string; items: CertSourceItem[] }[];
}

export interface CertReference {
  kind: "LAW" | "RULE" | "SRO" | "OFFICIAL" | "STANDARD" | "TEXTBOOK" | "PAPER";
  /** 짧은 이름. 정식 이름은 fullTitle */
  title: string;
  fullTitle: string;
  publisher: string;
  /** 어느 판인지. 예: "법률 제21065호" */
  edition: string;
  /** 시행일이나 발행일 */
  effective: string;
  /** 조, 항, 호나 쪽과 절 */
  locator: string;
  /** 법령과 고시의 조문. 그 밖의 자료면 null */
  quote: string | null;
  note: string | null;
  url: string;
  /** 원문과 마지막으로 대조한 날 */
  checkedOn: string;
}

export interface CertGradeAnswer {
  questionId: string;
  choiceId: string | null;
}

export interface CertGradeRequest {
  subject?: string;
  answers: CertGradeAnswer[];
}

/** 채점한 문제 하나의 결과. 답을 고르지 않았으면 UNANSWERED다. */
export type CertOutcome = "CORRECT" | "WRONG" | "UNANSWERED";

export interface CertGradedItem {
  questionId: string;
  subject: CertSubjectCode;
  subjectName: string;
  format: CertQuestionFormat;
  topic: string;
  lawBasis: string;
  references: CertReference[];
  prompt: string;
  selectedChoiceId: string | null;
  selectedChoiceText: string | null;
  correctChoiceId: string;
  correctChoiceText: string;
  /** 점수에 쓰는 값. 답하지 않은 문제도 false다. */
  correct: boolean;
  /** 틀린 문제와 답하지 않은 문제를 가른다. 오답 복습에는 WRONG만 들어간다. */
  outcome: CertOutcome;
  explanation: string;
  keyTakeaway: string;
  simulatorLink: string | null;
  simulatorLabel: string | null;
  reviewed: boolean;
}

export interface CertGradeResponse {
  slug: string;
  contentVersion: string;
  total: number;
  answered: number;
  correctCount: number;
  scorePercent: number;
  persisted: boolean;
  referenceYear: string;
  lawStandardNotice: string;
  copyrightNotice: string;
  notice: string;
  items: CertGradedItem[];
}

export interface CertWrongNoteItem {
  questionId: string;
  reviewKey: string;
  subject: CertSubjectCode;
  subjectName: string;
  format: CertQuestionFormat;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  topic: string;
  lawBasis: string;
  references: CertReference[];
  prompt: string;
  choices: CertChoiceItem[];
  selectedChoiceId: string | null;
  correctChoiceId: string;
  explanation: string;
  keyTakeaway: string;
  simulatorLink: string | null;
  simulatorLabel: string | null;
  lastAttemptedAt: string;
  dueAt: string;
  streak: number;
  reviewed: boolean;
}

export interface CertWrongNotesResponse {
  contentVersion: string;
  total: number;
  referenceYear: string;
  lawStandardNotice: string;
  notice: string;
  items: CertWrongNoteItem[];
}
