/**
 * API 요청이 오가는 형편을 한곳에 모은다. 요청을 보내는 곳(api/client)이 적고, 화면의 여러 곳이 읽는다:
 * 응답이 늦을 때의 안내, 빌드할 때 넣은 정적 본문을 앱 화면으로 바꿀 때.
 */

/**
 * 요청 하나가 끝난 모습.
 * answered: 서버가 답했다(오류 응답도 답이다). unreachable: 서버에 닿지 못했다(연결 실패, 시간 초과, 502~504).
 * dropped: 부른 쪽이 그만뒀다.
 */
export type Outcome = "answered" | "unreachable" | "dropped";

export interface ActivityState {
  /** 아직 답을 기다리는 요청 가운데 가장 먼저 떠난 것의 시각(ms). 기다리는 요청이 없으면 null */
  waitingSince: number | null;
  /** 서버가 마지막으로 답한 시각(ms). 아직 한 번도 답을 받지 못했으면 null */
  answeredAt: number | null;
  /** 가장 최근에 끝난 요청들이 서버에 닿지 못했는가. 그 뒤에 답을 하나라도 받으면 false로 돌아온다. */
  unreachable: boolean;
}

/** 서버 앞의 관문이 "뒤의 서버가 답하지 않는다"고 알리는 상태 코드. 서버가 깨어나는 동안에도 온다. */
export const GATEWAY_DOWN: ReadonlySet<number> = new Set([502, 503, 504]);

export function createActivity(now: () => number = Date.now) {
  const started = new Map<number, number>();
  const listeners = new Set<() => void>();
  let lastId = 0;
  let turn = 0;
  let answeredAt: number | null = null;
  let answeredTurn = 0;
  let failedTurn = 0;

  const emit = () => {
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        /* 듣는 쪽의 일이다. */
      }
    }
  };

  return {
    /** 요청을 보낼 때 부른다. 돌려받은 함수를 요청이 끝날 때 부른다(여러 번 불러도 처음 것만 센다). */
    begin(): (outcome: Outcome) => void {
      const id = ++lastId;
      started.set(id, now());
      emit();
      return outcome => {
        if (!started.delete(id)) return;
        turn += 1;
        if (outcome === "answered") {
          answeredAt = now();
          answeredTurn = turn;
        } else if (outcome === "unreachable") {
          failedTurn = turn;
        }
        emit();
      };
    },
    state(): ActivityState {
      let waitingSince: number | null = null;
      for (const at of started.values()) {
        if (waitingSince === null || at < waitingSince) waitingSince = at;
      }
      return { waitingSince, answeredAt, unreachable: failedTurn > answeredTurn };
    },
    /** 요청이 떠나거나 끝날 때마다 불린다. 돌려받은 함수로 그만 듣는다. */
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

export type Activity = ReturnType<typeof createActivity>;

/** 앱이 함께 쓰는 하나 */
export const apiActivity = createActivity();
