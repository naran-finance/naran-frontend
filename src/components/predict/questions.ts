export interface DerivativeQuestion {
  id: string;
  /** 결과 목록에 쓰는 짧은 이름. 정답을 짐작하게 하는 말은 넣지 않는다. */
  title: string;
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
  /** 답을 고른 뒤 숫자를 바꿔 보는 실험 */
  experiment: "swing" | "index" | "expiry";
  /** 출렁임 실험에서 처음 놓을 하루 등락(%). 문제에 나온 수와 맞춘다. */
  swing?: number;
  concept: { slug: string; title: string };
}

export const QUESTIONS: DerivativeQuestion[] = [
  {
    id: "lev-drag",
    title: "2배 ETF와 제자리로 온 지수",
    prompt: "지수가 첫날 10% 오르고 다음 날 9.09% 내려 처음 자리로 돌아왔어요. 하루 등락의 2배를 따라가는 ETF는 어떻게 됐을까요?",
    options: ["약 10% 손실", "약 1.82% 손실", "처음 그대로", "약 1.82% 이익"],
    answer: 1,
    explain: "1배는 1.10 × 0.9091로 처음 그대로예요. 2배는 첫날 1.20이 된 뒤 다음 날 18.18%를 잃어 1.20 × 0.8182, 약 0.9818이 돼요. 오르내림이 클수록 더 많이 깎여요.",
    experiment: "swing",
    concept: { slug: "leveraged-etf", title: "레버리지 ETF와 변동성 손실" },
  },
  {
    id: "futures-mult",
    title: "선물 1포인트의 값",
    prompt: "코스피200 선물 1계약을 샀는데 지수가 15포인트 내렸어요. 1포인트는 25만 원이고, 맡긴 돈은 기본예탁금 1,000만 원이에요. 얼마를 잃었을까요?",
    options: ["75만 원, 맡긴 돈의 7.5%", "150만 원, 맡긴 돈의 15%", "375만 원, 맡긴 돈의 37.5%", "750만 원, 맡긴 돈의 75%"],
    answer: 2,
    explain: "15포인트 × 25만 원으로 375만 원이에요. 미니 선물은 1포인트가 5만 원이라 같은 움직임에 75만 원을 잃어요.",
    experiment: "index",
    concept: { slug: "margin", title: "증거금과 일일정산" },
  },
  {
    id: "opt-breakeven",
    title: "콜옵션의 손익",
    prompt: "행사가 400인 콜옵션을 10포인트를 내고 샀어요. 만기에 지수가 406이 됐다면 손익은 얼마일까요?",
    options: ["10포인트 손실", "4포인트 손실", "6포인트 이익", "10포인트 이익"],
    answer: 1,
    explain: "지수는 올랐지만 받는 값이 406에서 400을 뺀 6포인트뿐이라, 낸 값 10포인트보다 4포인트 적어요. 지수가 410을 넘어야 이익이에요.",
    experiment: "expiry",
    concept: { slug: "option-payoff", title: "옵션 손익구조" },
  },
  {
    id: "inv-sideways",
    title: "인버스 ETF와 출렁이는 시장",
    prompt: "시장이 12% 오르고 10.71% 내리기를 세 번 되풀이해 처음 자리로 왔어요. 하루 등락의 반대로 움직이는 인버스 ETF는 어떻게 됐을까요?",
    options: ["처음보다 줄었어요", "처음 그대로예요", "처음보다 늘었어요", "처음의 2배가 됐어요"],
    answer: 0,
    explain: "한 번 오르내릴 때마다 0.88 × 1.1071, 약 0.974가 돼요. 세 번이면 약 7.5%가 사라져요. 방향을 틀려서가 아니라 출렁임 때문에 생기는 손실이에요.",
    experiment: "swing",
    swing: 12,
    concept: { slug: "leveraged-etf", title: "레버리지 ETF와 변동성 손실" },
  },
];
