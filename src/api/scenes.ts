import type { ReplayOption } from "./types";
import { request } from "./client";

// 차트 복기의 실제 장면. backend com.finmate.replay.SceneDtos와 1:1로 맞춘 타입.
export type SceneKind = "BUY_FOREIGN" | "SELL_FOREIGN" | "FIX_LOAN";

export interface SceneInfo {
  id: string;
  title: string;
  summary: string;
  kind: SceneKind;
  seriesId: string;
  seriesName: string;
  unit: string;
  /** 함께 보는 금리. 환율 장면에는 없다. */
  secondId: string | null;
  secondName: string | null;
  firstDay: string;
  end: string;
  decisionCount: number;
  sources: { id: string; name: string; url: string }[];
}

/** 그 주의 마지막 값 */
export interface ScenePoint {
  date: string;
  value: number;
  second: number | null;
}

export interface SceneDecision {
  step: number;
  /** 판단한 날의 자리(points에서) */
  at: number;
  date: string;
  position: string;
  /** 그때까지 바꾸거나 고정한 몫. 0, 0.5, 1 */
  share: number;
  positionLabel: string;
  rationale: string;
  tags: ReplayOption[];
  confidence: number;
  decidedAt: string;
  reflection: string | null;
  reflectionNote: string | null;
}

export interface SceneView {
  id: string;
  scene: SceneInfo;
  status: "IN_PROGRESS" | "COMPLETED";
  practice: boolean;
  step: number;
  /** 판단하는 날까지의 값만 온다. 다 마치면 끝나는 날까지 온다. */
  points: ScenePoint[];
  firstAt: number;
  decisions: SceneDecision[];
  positions: ReplayOption[];
  tags: ReplayOption[];
  reflections: ReplayOption[];
  /** 끝난 뒤에만 온다. */
  lesson: string | null;
}

/** 실제 장면의 세션 번호는 이 글자로 시작한다. 주소는 예시 시나리오와 같이 쓴다. */
const SESSION_PREFIX = "scene-";
export const isSceneSession = (sessionId: string) => sessionId.startsWith(SESSION_PREFIX);

const session = (id: string) => `/replay/scenes/sessions/${encodeURIComponent(id)}`;

export const scenesApi = {
  list: () => request<{ scenes: SceneInfo[] }>("/replay/scenes"),
  start: (sceneId: string) => request<SceneView>(`/replay/scenes/${encodeURIComponent(sceneId)}/sessions`, { method: "POST" }),
  get: (id: string) => request<SceneView>(session(id)),
  decide: (id: string, payload: { step: number; position: string; rationale: string; tags: string[]; confidence: number }) =>
    request<SceneView>(`${session(id)}/decisions`, { method: "POST", body: JSON.stringify(payload) }),
  reflect: (id: string, step: number, reflection: string, note: string) =>
    request<SceneView>(`${session(id)}/decisions/${step}/reflection`, { method: "PUT", body: JSON.stringify({ reflection, note }) }),
};
