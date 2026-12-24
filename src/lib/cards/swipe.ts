/**
 * 카드를 미는 손의 움직임을 다루는 셈. 화면과 떨어뜨려 두어 그대로 테스트한다.
 * 거리는 px, 시각은 ms, 속도는 px/ms다. 오른쪽이 더하기 방향이다.
 */

export interface Sample { x: number; at: number }

/** 손을 떼기 직전 이만큼의 움직임만 기세로 본다. 멈췄다가 놓으면 기세가 없다. */
const WINDOW_MS = 90;
/** 놓은 뒤 이만큼 더 갔을 자리로 넘길지 정한다. */
const CARRY_MS = 170;
/** 이보다 느리게 놓은 것은 던진 것으로 보지 않는다. */
const FLICK = 0.35;

export function velocityOf(samples: Sample[], now: number): number {
  const recent = samples.filter(sample => now - sample.at <= WINDOW_MS);
  if (recent.length < 2) return 0;
  const first = recent[0];
  const last = recent[recent.length - 1];
  return last.at > first.at ? (last.x - first.x) / (last.at - first.at) : 0;
}

/** 이만큼 밀면 넘어간다. 넓은 화면에서도 팔을 크게 움직이지 않게 위를 막는다. */
export const reach = (width: number) => Math.min(130, width * 0.34);

/** 놓은 자리와 기세로 어느 쪽으로 넘길지 정한다. 0이면 제자리로 돌아온다. */
export function decide(x: number, velocity: number, width: number): -1 | 0 | 1 {
  // 오른쪽으로 밀었다가 왼쪽으로 채며 놓으면 마음을 바꾼 것이다. 반대쪽으로 넘기지도 않는다.
  if (Math.abs(velocity) > FLICK && x !== 0 && Math.sign(velocity) !== Math.sign(x)) return 0;
  const landing = x + velocity * CARRY_MS;
  if (Math.abs(landing) < reach(width)) return 0;
  return landing > 0 ? 1 : -1;
}

/** 제자리로 돌아오는 용수철을 dt만큼 움직인다. 놓을 때의 기세를 이어받고, 한 번 살짝 지나쳤다가 멈춘다. */
export function spring(x: number, velocity: number, dt: number): { x: number; velocity: number; done: boolean } {
  const STIFF = 0.00042;
  const DAMP = 0.028;
  // 화면이 잠깐 멈췄다가 이어져도 튀지 않게 잘게 나눠 셈한다.
  let left = Math.min(dt, 64);
  while (left > 0) {
    const step = Math.min(left, 4);
    velocity += (-STIFF * x - DAMP * velocity) * step;
    x += velocity * step;
    left -= step;
  }
  const done = Math.abs(x) < 0.4 && Math.abs(velocity) < 0.01;
  return done ? { x: 0, velocity: 0, done } : { x, velocity, done };
}

/** 넘어가는 카드가 화면 밖까지 가는 시간. 세게 던질수록 빨리 사라진다. */
export function flightMs(distance: number, velocity: number): number {
  const speed = Math.max(Math.abs(velocity), 1.5);
  return Math.round(Math.min(420, Math.max(200, distance / speed)));
}
