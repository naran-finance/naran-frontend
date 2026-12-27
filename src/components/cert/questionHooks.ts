import { useEffect, useRef, useState, type RefObject } from "react";
import { api, ApiError } from "../../api/client";
import type { CertGradeAnswer, CertGradedItem, CertGradeResponse, CertQuestionItem } from "../../api/types";
import { notifyActivity } from "../../lib/activity";
import { scrollBehavior } from "../../lib/motion";

/** 답안을 보내 채점한다. 실패하면 보여 줄 문장이 error에 남는다. */
export function useGrading(onGraded: (items: CertGradedItem[]) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const grade = async (subject: string, answers: CertGradeAnswer[]): Promise<CertGradeResponse | null> => {
    setBusy(true);
    setError("");
    try {
      const response = await api.gradeCertQuestions({ subject, answers });
      onGraded(response.items);
      notifyActivity("cert");
      return response;
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, grade };
}

const OX_KEYS: Record<string, string> = { KeyO: "O", KeyX: "X" };

/** 숫자 키(OX 문제는 O, X도)로 답을 고르고 좌우 화살표로 문제를 옮긴다. 입력칸, 탭, 열린 창을 쓰는 동안에는 끼어들지 않는다. */
export function useAnswerKeys({ enabled, question, onChoose, onMove }: {
  enabled: boolean;
  question: Pick<CertQuestionItem, "format" | "choices">;
  onChoose: (choiceId: string) => void;
  onMove: (step: 1 | -1) => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], dialog, [role=dialog]")) return;
      // 한글 입력 상태에서도 O, X 자리가 통하도록 글자가 아니라 키 위치를 본다.
      const choiceId = (question.format === "OX" && OX_KEYS[event.code]) || question.choices[Number(event.key) - 1]?.id;
      if (choiceId) onChoose(choiceId);
      else if (event.key === "ArrowRight") onMove(1);
      else if (event.key === "ArrowLeft") onMove(-1);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}

/**
 * 다른 문제로 옮기면 문제 글부터 읽을 수 있게 초점과 화면을 그 자리로 옮긴다.
 * 처음 열릴 때는 가만히 두고, 단추를 눌러 새 묶음을 열었을 때(jumpRef)만 옮긴다.
 */
export function useQuestionFocus<T extends HTMLElement>(index: number, jumpRef: RefObject<boolean>) {
  const head = useRef<T>(null);
  const shown = useRef(index);
  useEffect(() => {
    if (shown.current === index && !jumpRef.current) return;
    shown.current = index;
    jumpRef.current = false;
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [index, jumpRef]);
  return head;
}
