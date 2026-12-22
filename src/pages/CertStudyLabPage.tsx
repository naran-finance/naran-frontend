import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import { PageSkeleton } from "../components/Skeleton";
import { api, ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type {
  CertGradeResponse,
  CertGradedItem,
  CertOverviewResponse,
  CertQuestionItem,
  CertSubjectCode,
  CertWrongNoteItem,
} from "../api/types";
import MockExamPanel from "./cert/MockExamPanel";
import { readSavedExam } from "./cert/examStorage";
import "../styles/cert-lab.css";
import "../styles/cert-mock-exam.css";

type LabMode = "OX" | "MOCK" | "EXAM" | "WRONG";
type SubjectFilter = "ALL" | CertSubjectCode;
type LimitOption = 10 | 20 | "ALL";
type GradeStyle = "IMMEDIATE" | "BATCH";
type MockMix = "CHOICE" | "ALL";

const GUEST_WRONG_NOTES_KEY = "naran.cert.am.wrongNotes.v1";
const GUEST_WRONG_NOTES_MAX = 60;
/** 문항 조회 API가 한 번에 주는 최대 문항 수 */
const MAX_SET_SIZE = 100;

const DIFFICULTY_LABEL: Record<CertQuestionItem["difficulty"], string> = {
  BASIC: "기초",
  INTERMEDIATE: "핵심",
  ADVANCED: "심화",
};

const SUBJECT_SHORT: Record<SubjectFilter, string> = {
  ALL: "전체 3과목",
  S1: "1과목 금융상품과 세제",
  S2: "2과목 대안, 해외투자와 분석",
  S3: "3과목 법규와 투자운용",
};

function readGuestWrongNotes(): CertGradedItem[] {
  try {
    const raw = localStorage.getItem(GUEST_WRONG_NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CertGradedItem[]) : [];
  } catch {
    return [];
  }
}

function writeGuestWrongNotes(items: CertGradedItem[]) {
  try {
    localStorage.setItem(GUEST_WRONG_NOTES_KEY, JSON.stringify(items));
  } catch {
    /* 저장소를 사용할 수 없는 환경에서는 무시한다. */
  }
}

function formatDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

export default function CertStudyLabPage() {
  const { isAuthenticated } = useAuth();

  const [overview, setOverview] = useState<CertOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [mode, setMode] = useState<LabMode>(() => (readSavedExam() ? "EXAM" : "OX"));
  const [examOpened, setExamOpened] = useState(mode === "EXAM");
  const [examRunning, setExamRunning] = useState(false);
  const practicing = mode === "OX" || mode === "MOCK";
  const [searchParams] = useSearchParams();
  const [subject, setSubject] = useState<SubjectFilter>(() => {
    const wanted = searchParams.get("subject")?.toUpperCase();
    return wanted && wanted in SUBJECT_SHORT ? (wanted as SubjectFilter) : "ALL";
  });
  const [limit, setLimit] = useState<LimitOption>(10);
  const [mockMix, setMockMix] = useState<MockMix>("CHOICE");
  const [gradeStyle, setGradeStyle] = useState<GradeStyle>("IMMEDIATE");
  const [seed, setSeed] = useState<number>(() => Math.floor(Math.random() * 1_000_000) + 1);
  const effectiveLimit = limit === "ALL" ? MAX_SET_SIZE : limit;

  const [questions, setQuestions] = useState<CertQuestionItem[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [immediateFeedback, setImmediateFeedback] = useState<Record<string, CertGradedItem>>({});
  const [batchResult, setBatchResult] = useState<CertGradeResponse | null>(null);
  const [gradingBusy, setGradingBusy] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);

  const [wrongNotes, setWrongNotes] = useState<CertWrongNoteItem[]>([]);
  const [wrongLoading, setWrongLoading] = useState(false);
  const [wrongError, setWrongError] = useState<string | null>(null);
  const [guestWrongNotes, setGuestWrongNotes] = useState<CertGradedItem[]>(readGuestWrongNotes);
  const [wrongRetryAnswers, setWrongRetryAnswers] = useState<Record<string, string>>({});
  const [wrongRetryFeedback, setWrongRetryFeedback] = useState<Record<string, CertGradedItem>>({});

  const [overviewNonce, setOverviewNonce] = useState(0);
  const [questionsNonce, setQuestionsNonce] = useState(0);
  const [wrongNonce, setWrongNonce] = useState(0);

  const loadOverview = useCallback(() => {
    setOverviewLoading(true);
    setOverviewError(null);
    setOverviewNonce(n => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    api.getCertOverview()
      .then(data => {
        if (!alive) return;
        setOverview(data);
        setOverviewError(null);
      })
      .catch(err => {
        if (!alive) return;
        setOverviewError(err instanceof ApiError ? err.message : "스터디 랩 개요를 불러오지 못했습니다.");
      })
      .finally(() => {
        if (alive) setOverviewLoading(false);
      });
    return () => { alive = false; };
  }, [overviewNonce, isAuthenticated]);

  const loadQuestions = useCallback(() => {
    setQuestionsLoading(true);
    setQuestionsError(null);
    setQuestionsNonce(n => n + 1);
  }, []);

  useEffect(() => {
    if (!practicing) return;
    let alive = true;
    const format = mode === "OX" ? "OX" : mockMix;
    api.getCertQuestions({ subject, format, limit: effectiveLimit, seed })
      .then(res => {
        if (!alive) return;
        setQuestions(res.questions);
        setQuestionsError(null);
        setGradeError(null);
        setBatchResult(null);
        setSelectedAnswers({});
        setImmediateFeedback({});
        setCurrentIdx(0);
      })
      .catch(err => {
        if (!alive) return;
        setQuestionsError(err instanceof ApiError ? err.message : "문항을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (alive) setQuestionsLoading(false);
      });
    return () => { alive = false; };
  }, [mode, practicing, subject, effectiveLimit, mockMix, seed, questionsNonce]);

  const loadWrongNotes = useCallback(() => {
    setWrongLoading(true);
    setWrongError(null);
    setWrongNonce(n => n + 1);
  }, []);

  useEffect(() => {
    if (mode !== "WRONG" || !isAuthenticated) return;
    let alive = true;
    api.getCertWrongNotes()
      .then(res => {
        if (!alive) return;
        setWrongNotes(res.items);
        setWrongError(null);
      })
      .catch(err => {
        if (!alive) return;
        setWrongError(err instanceof ApiError ? err.message : "오답 노트를 불러오지 못했습니다.");
      })
      .finally(() => {
        if (alive) setWrongLoading(false);
      });
    return () => { alive = false; };
  }, [mode, isAuthenticated, wrongNonce]);

  const syncGuestWrongNotes = useCallback((items: CertGradedItem[]) => {
    setGuestWrongNotes(prev => {
      const nextMap = new Map<string, CertGradedItem>();
      prev.forEach(item => nextMap.set(item.questionId, item));
      items.forEach(item => {
        // 다시 틀린 문항은 맨 뒤로 옮겨, 보관 한도를 넘을 때 오래된 오답부터 지운다.
        nextMap.delete(item.questionId);
        if (!item.correct) nextMap.set(item.questionId, item);
      });
      const merged = Array.from(nextMap.values()).slice(-GUEST_WRONG_NOTES_MAX);
      writeGuestWrongNotes(merged);
      return merged;
    });
  }, []);

  const currentQuestion = questions[currentIdx] ?? null;
  const immediateCurrent = currentQuestion ? immediateFeedback[currentQuestion.id] : undefined;

  const submitSingleImmediate = useCallback(async (question: CertQuestionItem, choiceId: string) => {
    setSelectedAnswers(prev => ({ ...prev, [question.id]: choiceId }));
    setGradeError(null);
    setGradingBusy(true);
    try {
      const res = await api.gradeCertQuestions({
        subject,
        answers: [{ questionId: question.id, choiceId }],
      });
      const graded = res.items[0];
      if (graded) {
        setImmediateFeedback(prev => ({ ...prev, [question.id]: graded }));
        if (!isAuthenticated) {
          syncGuestWrongNotes([graded]);
        } else {
          loadOverview();
        }
      }
    } catch (err) {
      setGradeError(err instanceof ApiError ? err.message : "채점 요청에 실패했습니다.");
    } finally {
      setGradingBusy(false);
    }
  }, [subject, isAuthenticated, syncGuestWrongNotes, loadOverview]);

  const handleSelectChoice = useCallback((question: CertQuestionItem, choiceId: string) => {
    if (batchResult) return;
    if (gradeStyle === "IMMEDIATE") {
      if (immediateFeedback[question.id] || gradingBusy) return;
      void submitSingleImmediate(question, choiceId);
    } else {
      setSelectedAnswers(prev => ({ ...prev, [question.id]: choiceId }));
    }
  }, [batchResult, gradeStyle, immediateFeedback, gradingBusy, submitSingleImmediate]);

  const handleSubmitBatch = async () => {
    if (questions.length === 0 || gradingBusy) return;
    setGradeError(null);
    setGradingBusy(true);
    try {
      const answers = questions.map(q => ({
        questionId: q.id,
        choiceId: selectedAnswers[q.id] ?? null,
      }));
      const res = await api.gradeCertQuestions({ subject, answers });
      setBatchResult(res);
      if (!isAuthenticated) {
        syncGuestWrongNotes(res.items);
      } else {
        loadOverview();
      }
    } catch (err) {
      setGradeError(err instanceof ApiError ? err.message : "일괄 채점에 실패했습니다.");
    } finally {
      setGradingBusy(false);
    }
  };

  const handleRetryWrongNote = async (item: CertWrongNoteItem, choiceId: string) => {
    setWrongRetryAnswers(prev => ({ ...prev, [item.questionId]: choiceId }));
    setWrongError(null);
    try {
      const res = await api.gradeCertQuestions({
        subject: item.subject,
        answers: [{ questionId: item.questionId, choiceId }],
      });
      const graded = res.items[0];
      if (graded) {
        setWrongRetryFeedback(prev => ({ ...prev, [item.questionId]: graded }));
        loadOverview();
        if (graded.correct) {
          loadWrongNotes();
        }
      }
    } catch (err) {
      setWrongError(err instanceof ApiError ? err.message : "재풀이 채점에 실패했습니다.");
    }
  };

  const handleExamSubmitted = useCallback((items: CertGradedItem[]) => {
    if (isAuthenticated) loadOverview();
    else syncGuestWrongNotes(items);
  }, [isAuthenticated, loadOverview, syncGuestWrongNotes]);

  const handleNewSet = () => {
    setSeed(Math.floor(Math.random() * 1_000_000) + 1);
  };

  useEffect(() => {
    if (!practicing || !currentQuestion || batchResult) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }

      const key = e.key.toLowerCase();
      if (currentQuestion.format === "OX") {
        if (key === "o" || key === "1") {
          e.preventDefault();
          handleSelectChoice(currentQuestion, "O");
          return;
        }
        if (key === "x" || key === "2") {
          e.preventDefault();
          handleSelectChoice(currentQuestion, "X");
          return;
        }
      } else {
        const idxMap: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3 };
        if (key in idxMap) {
          const choice = currentQuestion.choices[idxMap[key]];
          if (choice) {
            e.preventDefault();
            handleSelectChoice(currentQuestion, choice.id);
          }
          return;
        }
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIdx(prev => Math.max(0, prev - 1));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [practicing, currentQuestion, batchResult, questions.length, handleSelectChoice]);

  const answeredCount = useMemo(
    () => questions.filter(q => Boolean(selectedAnswers[q.id])).length,
    [questions, selectedAnswers],
  );

  const immediateSummary = useMemo(() => {
    const entries = questions.map(q => immediateFeedback[q.id]).filter(Boolean);
    const correctCount = entries.filter(item => item.correct).length;
    return {
      gradedCount: entries.length,
      correctCount,
      scorePercent: entries.length > 0 ? Math.round((correctCount / entries.length) * 100) : 0,
    };
  }, [questions, immediateFeedback]);

  const progressPct = overview && overview.totalQuestions > 0
    ? Math.round((overview.solvedQuestionCount / overview.totalQuestions) * 100)
    : 0;

  return (
    <div className="app-page">
      <Header />
      <main className="cert-wrap">
        <nav className="cert-breadcrumb" aria-label="현재 위치">
          <Link to="/academy">증권 아카데미</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">투자자산운용사 스터디 랩</span>
        </nav>

        <section className="cert-hero" aria-labelledby="cert-hero-title">
          <div className="cert-hero-copy">
            <span className="cert-kicker">자격 스터디 랩</span>
            <h1 id="cert-hero-title">투자자산운용사 스터디 랩</h1>
            <p>
              금융상품과 세제, 대안투자와 투자분석, 직무윤리와 법규, 투자운용의 핵심 원리를 OX 퀴즈와 4지선다로 훈련하고 실전 모의고사로 점검합니다. 해설을 읽은 뒤 나란 시뮬레이터로 이어서 확인할 수 있습니다.
            </p>
            <div className="cert-copyright-pill">
              <strong>저작권 안내</strong>
              <span>
                {overview?.copyrightNotice ?? "공식 출제 범위와 원리 기반으로 자체 제작한 창작 변형 문항입니다."}
              </span>
            </div>
            <div className="cert-law-pill">
              <strong>법령 기준 ({overview?.referenceYear ?? "2026년 12월 기준"})</strong>
              <span>
                {overview?.lawStandardNotice ?? "2026년 현행 법령 기준 (예금자보호법 1억 원 상향 2025.9 시행, 금투세 폐지 및 현행 소득세법, 2026 증권거래세 0.20%, 자본시장법 2024.8 유사투자자문업 개정, 금융소비자보호법 6대 판매원칙 반영)"}
              </span>
            </div>
          </div>

          <aside className="cert-hero-stats" aria-label="학습 진척 현황">
            {overviewLoading ? (
              <PageSkeleton rows={3} />
            ) : (
              <>
                <div className="cert-hero-stat-row">
                  <span>전체 문제은행 진척</span>
                  <strong>
                    {overview ? `${overview.solvedQuestionCount} / ${overview.totalQuestions}문항` : "불러오는 중"}
                  </strong>
                </div>
                <div className="cert-bar-track" role="progressbar" aria-label="전체 학습 진척률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPct}>
                  <i style={{ width: `${progressPct}%` }} />
                </div>
                <div className="cert-hero-stat-row">
                  <span>누적 정답률</span>
                  <strong>
                    {overview?.overallAccuracyPercent !== null && overview?.overallAccuracyPercent !== undefined
                      ? `${overview.overallAccuracyPercent}%`
                      : "풀이 전"}
                  </strong>
                </div>
                <div className="cert-hero-stat-row">
                  <span>오답 복습 대기</span>
                  <strong>
                    {isAuthenticated
                      ? `${overview?.totalWrongPendingCount ?? 0}문항`
                      : `${guestWrongNotes.length}문항 (브라우저)`}
                  </strong>
                </div>
              </>
            )}
          </aside>
        </section>

        {overviewError && (
          <div className="cert-notice-banner" role="alert">
            <span>{overviewError}</span>
            <button type="button" className="btn btn-secondary btn-small" onClick={loadOverview}>다시 시도</button>
          </div>
        )}

        {overview && (
          <section className="cert-subject-grid" aria-label="과목별 진척 요약">
            {overview.subjects.map(sub => {
              const selected = subject === sub.code;
              const subPct = sub.totalCount > 0 ? Math.round((sub.solvedCount / sub.totalCount) * 100) : 0;
              return (
                <button
                  key={sub.code}
                  type="button"
                  className={`cert-subject-card${selected ? " is-selected" : ""}`}
                  onClick={() => {
                    setSubject(prev => (prev === sub.code ? "ALL" : sub.code));
                    if (!practicing) setMode("OX");
                  }}
                >
                  <div className="cert-subject-head">
                    <span className="cert-subject-code">{sub.code}</span>
                    {sub.wrongPendingCount > 0 ? (
                      <span className="cert-pill is-warn">오답 {sub.wrongPendingCount}건</span>
                    ) : sub.latestScorePercent !== null ? (
                      <span className="cert-pill is-good">최근 {sub.latestScorePercent}점</span>
                    ) : (
                      <span className="cert-pill">OX {sub.oxCount} / 4지선다 {sub.choiceCount}</span>
                    )}
                  </div>
                  <h2>{sub.name}</h2>
                  <p>{sub.description}</p>
                  <div className="cert-bar-track">
                    <i style={{ width: `${subPct}%` }} />
                  </div>
                  <div className="cert-subject-meta">
                    <span>진척 {sub.solvedCount} / {sub.totalCount}문항</span>
                    <span>{selected ? "선택됨 (클릭 시 전체)" : "눌러서 집중 풀기"}</span>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        <section className="cert-toolbar" aria-label="학습 모드 및 필터 설정">
          <div className="cert-mode-row">
            <div className="cert-seg-group" role="tablist" aria-label="스터디 랩 모드">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "OX"}
                className={`cert-tab-btn${mode === "OX" ? " is-active" : ""}`}
                onClick={() => setMode("OX")}
              >
                OX 집중 퀴즈
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "MOCK"}
                className={`cert-tab-btn${mode === "MOCK" ? " is-active" : ""}`}
                onClick={() => setMode("MOCK")}
              >
                응용 모의고사
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "EXAM"}
                className={`cert-tab-btn${mode === "EXAM" ? " is-active" : ""}`}
                onClick={() => {
                  setExamOpened(true);
                  setMode("EXAM");
                }}
              >
                실전 모의고사{examRunning ? " (진행 중)" : ""}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "WRONG"}
                className={`cert-tab-btn${mode === "WRONG" ? " is-active" : ""}`}
                onClick={() => setMode("WRONG")}
              >
                오답 복습 노트 ({isAuthenticated ? (overview?.totalWrongPendingCount ?? wrongNotes.length) : guestWrongNotes.length})
              </button>
            </div>

            {practicing && (
              <div className="cert-seg-group">
                <button
                  type="button"
                  className={`cert-chip-btn${gradeStyle === "IMMEDIATE" ? " is-active" : ""}`}
                  onClick={() => {
                    setGradeStyle("IMMEDIATE");
                    setBatchResult(null);
                  }}
                >
                  즉시 채점
                </button>
                <button
                  type="button"
                  className={`cert-chip-btn${gradeStyle === "BATCH" ? " is-active" : ""}`}
                  onClick={() => {
                    setGradeStyle("BATCH");
                    setImmediateFeedback({});
                  }}
                >
                  일괄 채점
                </button>
                <button type="button" className="btn btn-secondary btn-small" onClick={handleNewSet}>
                  새 문제 섞기
                </button>
              </div>
            )}
          </div>

          {practicing && (
            <div className="cert-filter-row">
              <div className="cert-filter-group">
                <span className="cert-filter-label">과목</span>
                {(["ALL", "S1", "S2", "S3"] as SubjectFilter[]).map(code => (
                  <button
                    key={code}
                    type="button"
                    className={`cert-chip-btn${subject === code ? " is-active" : ""}`}
                    onClick={() => setSubject(code)}
                  >
                    {SUBJECT_SHORT[code]}
                  </button>
                ))}
              </div>

              {mode === "MOCK" && (
                <div className="cert-filter-group">
                  <span className="cert-filter-label">유형</span>
                  <button
                    type="button"
                    className={`cert-chip-btn${mockMix === "CHOICE" ? " is-active" : ""}`}
                    onClick={() => setMockMix("CHOICE")}
                  >
                    4지선다 응용
                  </button>
                  <button
                    type="button"
                    className={`cert-chip-btn${mockMix === "ALL" ? " is-active" : ""}`}
                    onClick={() => setMockMix("ALL")}
                  >
                    OX + 4지선다 종합
                  </button>
                </div>
              )}

              <div className="cert-filter-group">
                <span className="cert-filter-label">문항 수</span>
                {([10, 20, "ALL"] as LimitOption[]).map(cnt => (
                  <button
                    key={cnt}
                    type="button"
                    className={`cert-chip-btn${limit === cnt ? " is-active" : ""}`}
                    onClick={() => setLimit(cnt)}
                  >
                    {cnt === "ALL" ? `최대 ${MAX_SET_SIZE}문항` : `${cnt}문항`}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {practicing && (
          <>
            {questionsError && (
              <div className="cert-notice-banner" role="alert">
                <span>{questionsError}</span>
                <button type="button" className="btn btn-secondary btn-small" onClick={loadQuestions}>다시 불러오기</button>
              </div>
            )}

            {questionsLoading ? (
              <div className="cert-stage-card">
                <PageSkeleton rows={4} />
              </div>
            ) : batchResult ? (
              <section className="cert-summary-panel" aria-label="일괄 채점 결과">
                <div className="cert-summary-head">
                  <div>
                    <span className="cert-pill is-accent">
                      {batchResult.persisted ? "회원 계정에 기록 저장 완료" : "비회원 체험 모드 (브라우저 임시 오답 저장)"}
                    </span>
                    <h2 style={{ margin: "10px 0 4px", fontSize: "22px" }}>모의고사 일괄 채점 결과</h2>
                    <p style={{ margin: 0, fontSize: "14px", color: "var(--text-muted)" }}>
                      전체 {batchResult.total}문항 중 {batchResult.answered}문항 응답, {batchResult.correctCount}문항 정답
                    </p>
                  </div>
                  <div className="cert-score-big">{batchResult.scorePercent}점</div>
                </div>

                {!isAuthenticated && (
                  <div className="cert-notice-banner">
                    <span>비로그인 상태에서는 틀린 문제가 현재 브라우저에만 임시 저장됩니다. 로그인하면 DB 오답 노트로 영구 동기화됩니다.</span>
                    <Link to="/login" className="btn btn-primary btn-small">로그인하고 기록 동기화</Link>
                  </div>
                )}

                <div className="cert-review-list">
                  {batchResult.items.map((item, idx) => (
                    <article key={item.questionId} className="cert-review-item">
                      <div className="cert-stage-badges">
                        <span className="cert-pill">Q{idx + 1}</span>
                        <span className="cert-pill">{item.subjectName}</span>
                        <span className="cert-pill">{item.topic}</span>
                        <span className={`cert-pill ${item.correct ? "is-good" : "is-warn"}`}>
                          {item.correct ? "정답" : "오답"}
                        </span>
                      </div>
                      <h3>{item.prompt}</h3>
                      <div className="cert-review-answers">
                        <span>내 선택: <strong>{item.selectedChoiceText ?? "미응답"}</strong></span>
                        <span>정답: <strong>{item.correctChoiceText}</strong></span>
                      </div>
                      <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.65, color: "var(--text-muted)" }}>
                        {item.explanation}
                      </p>
                      <div className="cert-takeaway">
                        <strong>핵심 정리:</strong> {item.keyTakeaway}
                      </div>
                      {item.lawBasis && (
                        <div className="cert-law-basis">
                          <strong>적용 기준 ({batchResult.referenceYear}):</strong> {item.lawBasis}
                        </div>
                      )}
                      {item.simulatorLink && (
                        <Link to={item.simulatorLink} className="cert-sim-link">
                          이 원리를 나란 시뮬레이터에서 직접 확인하기 ({item.simulatorLabel ?? "바로가기"}) →
                        </Link>
                      )}
                    </article>
                  ))}
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-primary" onClick={handleNewSet}>새 세트로 다시 풀기</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setMode("WRONG")}>
                    오답 복습 노트 보기
                  </button>
                </div>
              </section>
            ) : currentQuestion ? (
              <section className="cert-stage-card" aria-label="문제 풀이 영역">
                <div className="cert-stage-top">
                  <div className="cert-stage-badges">
                    <span className="cert-pill is-accent">{currentQuestion.subject}</span>
                    <span className="cert-pill">{currentQuestion.format === "OX" ? "OX 문항" : "4지선다 응용"}</span>
                    <span className="cert-pill">{DIFFICULTY_LABEL[currentQuestion.difficulty]}</span>
                    <span className="cert-pill">{currentQuestion.topic}</span>
                    <span className="cert-pill">{overview?.referenceYear ?? "2026년 12월 기준"}</span>
                  </div>
                  <div className="cert-progress-meta">
                    <span>
                      문항 <strong>{currentIdx + 1} / {questions.length}</strong>
                    </span>
                    {gradeStyle === "IMMEDIATE" ? (
                      <span>
                        채점 <strong>{immediateSummary.gradedCount}</strong>문항 (정답 <strong>{immediateSummary.correctCount}</strong>)
                      </span>
                    ) : (
                      <span>
                        응답 <strong>{answeredCount} / {questions.length}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="cert-bar-track" aria-label="현재 세트 진행률">
                  <i style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }} />
                </div>

                <div className="cert-question-dots" aria-label="문항 번호 이동">
                  {questions.map((q, idx) => {
                    const fb = immediateFeedback[q.id];
                    const selected = selectedAnswers[q.id];
                    let cls = "cert-q-dot";
                    if (idx === currentIdx) cls += " is-current";
                    else if (fb) cls += fb.correct ? " is-correct" : " is-wrong";
                    else if (selected) cls += " is-answered";
                    return (
                      <button
                        key={q.id}
                        type="button"
                        className={cls}
                        onClick={() => setCurrentIdx(idx)}
                        aria-label={`${idx + 1}번 문항`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <p className="cert-question-prompt">
                  Q{currentIdx + 1}. {currentQuestion.prompt}
                </p>

                <div className={`cert-choice-grid${currentQuestion.format === "OX" ? " is-ox" : ""}`}>
                  {currentQuestion.choices.map((choice, idx) => {
                    const chosenId = selectedAnswers[currentQuestion.id];
                    const isSelected = chosenId === choice.id;
                    let cls = "cert-choice-btn";
                    if (immediateCurrent) {
                      if (choice.id === immediateCurrent.correctChoiceId) cls += " is-correct";
                      else if (isSelected && !immediateCurrent.correct) cls += " is-wrong";
                    } else if (isSelected) {
                      cls += " is-selected";
                    }
                    const keyHint = currentQuestion.format === "OX" ? choice.id : String(idx + 1);
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        className={cls}
                        disabled={gradingBusy || Boolean(immediateCurrent)}
                        onClick={() => handleSelectChoice(currentQuestion, choice.id)}
                      >
                        <span className="cert-choice-key">{keyHint}</span>
                        <span>{choice.text}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="cert-shortcut-hint">
                  단축키 안내: {currentQuestion.format === "OX" ? "O 또는 X 키로 답 선택" : "숫자 1~4 키로 보기 선택"}, 좌우 화살표 키로 문항 이동
                </div>

                {gradeError && (
                  <div className="cert-notice-banner" role="alert">
                    <span>{gradeError}</span>
                  </div>
                )}

                {immediateCurrent && (
                  <div className={`cert-feedback-box ${immediateCurrent.correct ? "is-correct" : "is-wrong"}`}>
                    <div className="cert-feedback-head">
                      <strong>
                        {immediateCurrent.correct ? "정답입니다!" : `오답입니다. 정답은 ${immediateCurrent.correctChoiceText} 입니다.`}
                      </strong>
                      <span className="cert-pill">
                        {isAuthenticated ? "DB 복습 기록 반영됨" : "브라우저 임시 기록"}
                      </span>
                    </div>
                    <p>{immediateCurrent.explanation}</p>
                    <div className="cert-takeaway">
                      <strong>핵심 원리:</strong> {immediateCurrent.keyTakeaway}
                    </div>
                    {immediateCurrent.lawBasis && (
                      <div className="cert-law-basis">
                        <strong>적용 기준 ({overview?.referenceYear ?? "2026년 12월 기준"}):</strong> {immediateCurrent.lawBasis}
                      </div>
                    )}
                    {immediateCurrent.simulatorLink && (
                      <Link to={immediateCurrent.simulatorLink} className="cert-sim-link">
                        이 원리를 나란 시뮬레이터에서 직접 확인하기 ({immediateCurrent.simulatorLabel ?? "열기"}) →
                      </Link>
                    )}
                  </div>
                )}

                <div className="cert-stage-actions">
                  <div className="cert-nav-buttons">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                    >
                      ← 이전 문항
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={currentIdx >= questions.length - 1}
                      onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}
                    >
                      다음 문항 →
                    </button>
                  </div>

                  {gradeStyle === "BATCH" && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={gradingBusy || answeredCount === 0}
                      onClick={handleSubmitBatch}
                    >
                      {gradingBusy ? "채점 중..." : `일괄 채점하기 (${answeredCount}/${questions.length})`}
                    </button>
                  )}
                </div>
              </section>
            ) : (
              <div className="cert-empty-box">
                <h3>조건에 맞는 문항이 없습니다</h3>
                <p>과목이나 문항 유형 필터를 변경해 보세요.</p>
              </div>
            )}
          </>
        )}

        {examOpened && (
          <MockExamPanel
            active={mode === "EXAM"}
            isAuthenticated={isAuthenticated}
            onSubmitted={handleExamSubmitted}
            onRunningChange={setExamRunning}
            onOpenWrongNotes={() => setMode("WRONG")}
          />
        )}

        {mode === "WRONG" && (
          <section className="cert-summary-panel" aria-label="오답 복습 노트">
            <div className="cert-summary-head">
              <div>
                <span className="cert-pill is-accent">
                  {isAuthenticated ? "회원 DB 동기화 활성" : "비로그인 브라우저 임시 보관"}
                </span>
                <h2 style={{ margin: "10px 0 4px", fontSize: "22px" }}>오답 복습 노트</h2>
                <p style={{ margin: 0, fontSize: "14px", color: "var(--text-muted)" }}>
                  틀린 문항을 바로 다시 풀어 맞히면 오답 복습 목록에서 자동으로 해소됩니다.
                </p>
              </div>
              {isAuthenticated && (
                <button type="button" className="btn btn-secondary btn-small" onClick={loadWrongNotes}>
                  목록 새로고침
                </button>
              )}
            </div>

            {!isAuthenticated ? (
              <>
                <div className="cert-notice-banner">
                  <span>
                    로그인하지 않은 상태에서는 오답 기록이 DB에 저장되지 않고 현재 브라우저에만 유지됩니다. 로그인하면 모든 기기에서 오답 노트를 이어서 복습할 수 있습니다.
                  </span>
                  <Link to="/login" className="btn btn-primary btn-small">로그인하고 DB 동기화하기</Link>
                </div>

                {guestWrongNotes.length === 0 ? (
                  <div className="cert-empty-box">
                    <h3>브라우저에 기록된 오답이 없습니다</h3>
                    <p>OX 집중 퀴즈나 응용 모의고사를 풀다 틀린 문항이 생기면 이곳에 자동으로 모입니다.</p>
                    <button type="button" className="btn btn-primary" onClick={() => setMode("OX")}>
                      OX 집중 퀴즈 풀러 가기
                    </button>
                  </div>
                ) : (
                  <div className="cert-review-list">
                    {guestWrongNotes.map(item => (
                      <article key={item.questionId} className="cert-review-item">
                        <div className="cert-stage-badges">
                          <span className="cert-pill is-accent">{item.subjectName}</span>
                          <span className="cert-pill">{item.topic}</span>
                          <span className="cert-pill is-warn">오답 기록</span>
                        </div>
                        <h3>{item.prompt}</h3>
                        <div className="cert-review-answers">
                          <span>내 선택: <strong>{item.selectedChoiceText ?? "미응답"}</strong></span>
                          <span>정답: <strong>{item.correctChoiceText}</strong></span>
                        </div>
                        <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.65, color: "var(--text-muted)" }}>
                          {item.explanation}
                        </p>
                        <div className="cert-takeaway">
                          <strong>핵심 정리:</strong> {item.keyTakeaway}
                        </div>
                        {item.lawBasis && (
                          <div className="cert-law-basis">
                            <strong>적용 기준 ({overview?.referenceYear ?? "2026년 12월 기준"}):</strong> {item.lawBasis}
                          </div>
                        )}
                        {item.simulatorLink && (
                          <Link to={item.simulatorLink} className="cert-sim-link">
                            이 원리를 나란 시뮬레이터에서 직접 확인하기 ({item.simulatorLabel ?? "열기"}) →
                          </Link>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </>
            ) : wrongLoading ? (
              <PageSkeleton rows={4} />
            ) : wrongError ? (
              <div className="cert-notice-banner" role="alert">
                <span>{wrongError}</span>
                <button type="button" className="btn btn-secondary btn-small" onClick={loadWrongNotes}>다시 시도</button>
              </div>
            ) : wrongNotes.length === 0 ? (
              <div className="cert-empty-box">
                <h3>복습 대기 중인 오답이 없습니다</h3>
                <p>지금까지 푼 투자자산운용사 문항의 오답을 모두 해결했거나 아직 오답이 없습니다.</p>
                <button type="button" className="btn btn-primary" onClick={() => setMode("MOCK")}>
                  응용 모의고사 도전하기
                </button>
              </div>
            ) : (
              <div className="cert-review-list">
                {wrongNotes.map(item => {
                  const retryFb = wrongRetryFeedback[item.questionId];
                  const retryChosen = wrongRetryAnswers[item.questionId];
                  return (
                    <article key={item.questionId} className="cert-review-item">
                      <div className="cert-stage-badges">
                        <span className="cert-pill is-accent">{item.subjectName}</span>
                        <span className="cert-pill">{item.format === "OX" ? "OX" : "4지선다"}</span>
                        <span className="cert-pill">{item.topic}</span>
                        <span className="cert-pill is-warn">
                          마지막 풀이 {formatDate(item.lastAttemptedAt)}
                        </span>
                      </div>
                      <h3>{item.prompt}</h3>

                      <div className={`cert-choice-grid${item.format === "OX" ? " is-ox" : ""}`}>
                        {item.choices.map((c, idx) => {
                          const isChosen = retryChosen === c.id;
                          let cls = "cert-choice-btn";
                          if (retryFb) {
                            if (c.id === retryFb.correctChoiceId) cls += " is-correct";
                            else if (isChosen && !retryFb.correct) cls += " is-wrong";
                          }
                          return (
                            <button
                              key={c.id}
                              type="button"
                              className={cls}
                              onClick={() => void handleRetryWrongNote(item, c.id)}
                            >
                              <span className="cert-choice-key">{item.format === "OX" ? c.id : idx + 1}</span>
                              <span>{c.text}</span>
                            </button>
                          );
                        })}
                      </div>

                      {retryFb ? (
                        <div className={`cert-feedback-box ${retryFb.correct ? "is-correct" : "is-wrong"}`}>
                          <strong>{retryFb.correct ? "복습 완료! 오답 목록에서 해소되었습니다." : "아직 오답입니다. 해설을 다시 확인해 보세요."}</strong>
                          <p>{retryFb.explanation}</p>
                          {item.lawBasis && (
                            <div className="cert-law-basis">
                              <strong>적용 기준 ({overview?.referenceYear ?? "2026년 12월 기준"}):</strong> {item.lawBasis}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.65, color: "var(--text-muted)" }}>
                            {item.explanation}
                          </p>
                          <div className="cert-takeaway">
                            <strong>핵심 정리:</strong> {item.keyTakeaway}
                          </div>
                          {item.lawBasis && (
                            <div className="cert-law-basis">
                              <strong>적용 기준 ({overview?.referenceYear ?? "2026년 12월 기준"}):</strong> {item.lawBasis}
                            </div>
                          )}
                        </>
                      )}

                      {item.simulatorLink && (
                        <Link to={item.simulatorLink} className="cert-sim-link">
                          이 원리를 나란 시뮬레이터에서 직접 확인하기 ({item.simulatorLabel ?? "열기"}) →
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
