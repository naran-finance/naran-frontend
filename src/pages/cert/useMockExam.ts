import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../../api/client";
import { certExamApi, type MockExamBlueprint, type MockExamPaper, type MockExamResult } from "../../api/certExam";
import type { CertGradedItem } from "../../api/types";
import { notifyActivity } from "../../lib/activity";
import { clearSavedExam, readSavedExam, saveExam, watchSavedExam } from "./examStorage";

/** 자동 제출이 통신 오류로 실패했을 때 다시 시도하는 횟수와 간격. 서버 유예 시간(30초) 안에 끝나도록 잡았다. */
const AUTO_RETRY_LIMIT = 4;
const AUTO_RETRY_DELAY_MS = 5_000;
/**
 * 다시 보내도 결과가 달라지지 않는 오류. 저장한 응시를 지우고 처음 화면으로 돌아간다.
 * EXAM_NOT_YOURS는 이 브라우저에서 다른 회원이 받아 둔 시험지다. 지금 회원은 열거나 낼 수 없다.
 * 로그인이 풀려 못 낸 것(EXAM_LOGIN_REQUIRED)은 여기에 넣지 않는다. 답안을 둔 채 다시 로그인하면 낼 수 있다.
 */
const DEAD_EXAM_CODES = new Set(["EXAM_TOKEN_INVALID", "EXAM_TOKEN_EXPIRED", "EXAM_PAPER_CHANGED", "EXAM_ABANDONED", "EXAM_NOT_YOURS"]);

function messageOf(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback;
}

function isDeadExam(err: unknown) {
  return err instanceof ApiError && DEAD_EXAM_CODES.has(err.code);
}

interface Options {
  /** 채점 결과를 비회원 오답노트나 회원 개요에 반영할 때 부른다. */
  onSubmitted: (items: CertGradedItem[]) => void;
}

/** 시험지, 답안, 남은 시간, 제출을 관리한다. 남은 시간은 서버의 종료 시각과 서버 시각 차이로 계산한다. */
export function useMockExam({ onSubmitted }: Options) {
  const [blueprint, setBlueprint] = useState<MockExamBlueprint | null>(null);
  const [paper, setPaper] = useState<MockExamPaper | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [result, setResult] = useState<MockExamResult | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeFailed, setResumeFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [autoTries, setAutoTries] = useState(0);
  const [loadNonce, setLoadNonce] = useState(0);
  /** 이 기기의 시계로 나타낸 종료 시각(ms) */
  const [localEndsAt, setLocalEndsAt] = useState(0);
  const submittingRef = useRef(false);
  // 화면이 다시 그려져도 제출 함수와 자동 제출 대기 시간이 바뀌지 않게 최신 콜백만 따로 둔다.
  const report = useRef(onSubmitted);
  useEffect(() => { report.current = onSubmitted; });

  const openPaper = useCallback((next: MockExamPaper, savedAnswers: Record<string, string>, savedIdx: number) => {
    const onPaper = new Set(next.questions.map(q => q.id));
    const kept = Object.fromEntries(Object.entries(savedAnswers).filter(([id]) => onPaper.has(id)));
    const remaining = Math.max(0, Date.parse(next.endsAt) - Date.parse(next.serverNow));
    setPaper(next);
    setAnswers(kept);
    setCurrentIdx(Math.min(savedIdx, next.questions.length - 1));
    setLocalEndsAt(Date.now() + remaining);
    setRemainingMs(remaining);
    setResult(null);
    setAutoTries(0);
  }, []);

  useEffect(() => {
    let alive = true;
    const saved = readSavedExam();
    const load = async () => {
      try {
        const info = await certExamApi.blueprint();
        if (!alive) return;
        setBlueprint(info);
        setError(null);
      } catch (err) {
        if (alive) setError(messageOf(err, "모의고사 안내를 불러오지 못했어요."));
      }
      if (!saved) return;
      try {
        const next = await certExamApi.resume(saved.token);
        if (!alive) return;
        openPaper(next, saved.answers, saved.currentIdx);
        setResumeFailed(false);
      } catch (err) {
        if (!alive) return;
        if (isDeadExam(err)) clearSavedExam();
        else setResumeFailed(true);
        setError(messageOf(err, "진행 중이던 모의고사를 불러오지 못했어요. 답안은 이 브라우저에 남아 있어요."));
      }
    };
    void load().finally(() => {
      if (alive) setLoading(false);
    });
    return () => { alive = false; };
  }, [loadNonce, openPaper]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setLoadNonce(n => n + 1);
  }, []);

  /** 새 시험지를 받아 연다. onOpened는 시험지가 열리는 바로 그때 불러, 바깥 화면이 시험 화면과 같은 때에 바뀌게 한다. */
  const start = useCallback(async (onOpened?: () => void) => {
    setStarting(true);
    setError(null);
    try {
      const next = await certExamApi.start();
      setSaveFailed(!saveExam({ token: next.token, answers: {}, currentIdx: 0 }));
      setResumeFailed(false);
      openPaper(next, {}, 0);
      onOpened?.();
    } catch (err) {
      setError(messageOf(err, "모의고사를 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요."));
    } finally {
      setStarting(false);
    }
  }, [openPaper]);

  // 답안을 고르거나 문항을 옮길 때마다 저장해 새로고침해도 이어서 풀 수 있게 한다.
  const persist = useCallback((nextAnswers: Record<string, string>, nextIdx: number) => {
    if (!paper) return;
    setSaveFailed(!saveExam({ token: paper.token, answers: nextAnswers, currentIdx: nextIdx }));
  }, [paper]);

  const selectAnswer = useCallback((questionId: string, choiceId: string) => {
    if (submittingRef.current || remainingMs <= 0) return;
    const next = { ...answers };
    // 고른 보기를 다시 누르면 선택을 지운다.
    if (next[questionId] === choiceId) delete next[questionId];
    else next[questionId] = choiceId;
    setAnswers(next);
    persist(next, currentIdx);
  }, [answers, currentIdx, persist, remainingMs]);

  const goTo = useCallback((idx: number) => {
    if (!paper) return;
    const next = Math.min(paper.questions.length - 1, Math.max(0, idx));
    setCurrentIdx(next);
    persist(answers, next);
  }, [answers, paper, persist]);

  const submit = useCallback(async () => {
    if (!paper || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const graded = await certExamApi.submit(
        paper.token,
        paper.questions.map(q => ({ questionId: q.id, choiceId: answers[q.id] ?? null })),
      );
      clearSavedExam();
      setResult(graded);
      setPaper(null);
      report.current(graded.items);
      notifyActivity("exam");
    } catch (err) {
      if (isDeadExam(err)) {
        clearSavedExam();
        setPaper(null);
      }
      setError(messageOf(err, "답안을 제출하지 못했어요. 답안은 그대로 있으니 다시 제출해 주세요."));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [answers, paper]);

  /**
   * 풀던 시험을 버린다. 성적, 풀이 기록, 오답 어디에도 남지 않는다. 버렸으면 true.
   * 이 브라우저에서 먼저 지우므로 서버에 알리지 못해도 여기서는 이어 풀 수 없다.
   */
  const abandon = useCallback(() => {
    if (!paper || submittingRef.current) return false;
    clearSavedExam();
    setPaper(null);
    setError(null);
    // 같은 시험지를 다른 곳에서 내지 못하게 서버에도 알린다. 이미 끝난 일이라 실패해도 따로 알리지 않는다.
    void certExamApi.abandon(paper.token).catch(() => undefined);
    return true;
  }, [paper]);

  // 다른 창에서 이 시험을 내거나 그만두면 여기서 더 풀어도 낼 수 없다. 시험지를 닫고 까닭을 알린다.
  useEffect(() => {
    if (!paper) return;
    return watchSavedExam(saved => {
      if (saved?.token === paper.token || submittingRef.current) return;
      setPaper(null);
      setError("다른 창에서 이 모의고사를 내거나 그만뒀어요. 이 창에서는 이어 풀 수 없어요.");
    });
  }, [paper]);

  useEffect(() => {
    if (!paper) return;
    const tick = () => setRemainingMs(Math.max(0, localEndsAt - Date.now()));
    const timer = window.setInterval(tick, 500);
    // 탭이 뒤에 있으면 타이머가 늦게 돌 수 있어, 돌아온 순간 바로 다시 계산한다.
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [paper, localEndsAt]);

  const timeUp = paper !== null && remainingMs <= 0;
  useEffect(() => {
    if (!timeUp || submitting || autoTries >= AUTO_RETRY_LIMIT) return;
    const timer = window.setTimeout(() => {
      setAutoTries(n => n + 1);
      void submit();
    }, autoTries === 0 ? 0 : AUTO_RETRY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [timeUp, submitting, autoTries, submit]);

  const closeResult = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return {
    blueprint, paper, answers, currentIdx, result, remainingMs, timeUp,
    loading, starting, submitting, error, resumeFailed, saveFailed,
    reload, start, selectAnswer, goTo, submit, abandon, closeResult,
  };
}
