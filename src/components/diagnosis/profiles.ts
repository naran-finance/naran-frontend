/** 위험을 덜 받아들이는 쪽부터. 등급은 서버 기준이라 숫자가 작을수록 위험을 더 받아들인다. */
export const PROFILES = [
  { type: "STABLE", grade: 5, label: "안정형", meaning: "예금만큼만 벌어도 괜찮으니 원금을 잃지 않는 것을 가장 중요하게 봐요." },
  { type: "CONSERVATIVE", grade: 4, label: "안정추구형", meaning: "손실은 되도록 피하면서 예금보다 조금 더 벌기를 바라요." },
  { type: "NEUTRAL", grade: 3, label: "위험중립형", meaning: "예금보다 더 벌 수 있다면 어느 정도의 손실은 받아들여요." },
  { type: "ACTIVE", grade: 2, label: "적극투자형", meaning: "원금을 지키는 것보다 높은 수익을 더 중요하게 보고, 그만큼의 손실도 받아들여요." },
  { type: "AGGRESSIVE", grade: 1, label: "공격투자형", meaning: "아주 높은 수익을 바라고, 그러다 생길 큰 손실도 받아들여요." },
];

export const profileOf = (type: string) => PROFILES.find(profile => profile.type === type);
