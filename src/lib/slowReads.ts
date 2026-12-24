/** 이만큼 답이 없으면 서버가 쉬다가 깨어나는 중이라고 본다. */
export const SLOW_AFTER_MS = 4_000;

interface Clock {
  start: (run: () => void, ms: number) => unknown;
  stop: (timer: unknown) => void;
}

const realClock: Clock = {
  start: (run, ms) => setTimeout(run, ms),
  stop: timer => clearTimeout(timer as ReturnType<typeof setTimeout>),
};

/** 답을 오래 기다리는 읽기 요청이 있는지 알려 준다. 시간은 요청마다 따로 재고, 늦은 요청이 모두 끝나면 꺼진다. */
export function createSlowReads(clock: Clock = realClock) {
  let late = 0;
  const listeners = new Set<() => void>();
  const change = (by: 1 | -1) => {
    const before = late > 0;
    late += by;
    if (before !== late > 0) listeners.forEach(listener => listener());
  };

  return {
    isSlow: () => late > 0,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    /** 요청이 성공하든 실패하든 끝날 때까지 지켜보고 결과는 그대로 돌려준다. */
    async watch<T>(answer: Promise<T>): Promise<T> {
      let isLate = false;
      const timer = clock.start(() => {
        isLate = true;
        change(1);
      }, SLOW_AFTER_MS);
      try {
        return await answer;
      } finally {
        clock.stop(timer);
        if (isLate) change(-1);
      }
    },
  };
}

export const slowReads = createSlowReads();
