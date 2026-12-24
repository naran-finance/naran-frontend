import { num } from "./format.ts";
import type { Actor, FlowScene, Model, Token } from "./types.ts";

interface Story {
  cols: number;
  rows: number;
  actors: Actor[];
  names: FlowScene["names"];
  /** 토큰마다 단계별 주인 */
  tokens: { id: string; type: Token["type"]; at: string[] }[];
  steps: { text: string; stamp?: string }[];
}

/** 단계를 넘길 때마다 토큰의 주인이 바뀌고, 방금 옮겨진 토큰에는 표시가 붙는다. */
const tell = (story: Story): Model => vals => {
  const step = Math.min(story.steps.length - 1, Math.max(0, num(vals, "step", 0)));
  return {
    scene: {
      kind: "flow",
      cols: story.cols,
      rows: story.rows,
      actors: story.actors,
      names: story.names,
      stamp: story.steps[step].stamp,
      tokens: story.tokens.map(token => ({ id: token.id, type: token.type, at: token.at[step], moved: step > 0 && token.at[step] !== token.at[step - 1] })),
    },
    sentence: story.steps[step].text,
    table: {
      head: ["차례", "무슨 일이 일어나요"],
      rows: story.steps.map((item, index) => [String(index + 1), item.stamp ? `${item.stamp}: ${item.text}` : item.text]),
    },
  };
};

/** 주문에서 결제까지: 체결된 날에는 아무것도 움직이지 않고, 이틀 뒤에 돈과 주식이 맞바뀐다. */
export const settle = tell({
  cols: 2,
  rows: 1,
  actors: [{ id: "me", name: "산 사람(나)", col: 0, row: 0 }, { id: "you", name: "판 사람", col: 1, row: 0 }],
  names: { money: "돈", paper: "주식" },
  tokens: [
    { id: "m1", type: "money", at: ["me", "me", "me", "you"] },
    { id: "m2", type: "money", at: ["me", "me", "me", "you"] },
    { id: "m3", type: "money", at: ["me", "me", "me", "you"] },
    { id: "p1", type: "paper", at: ["you", "you", "you", "me"] },
    { id: "p2", type: "paper", at: ["you", "you", "you", "me"] },
  ],
  steps: [
    { stamp: "월요일 아침", text: "나는 돈을, 상대는 주식을 갖고 있어요." },
    { stamp: "월요일, 체결된 날", text: "체결됐어요. 값과 수량은 정해졌지만 돈과 주식은 아직 그대로예요." },
    { stamp: "화요일, 하루 뒤", text: "아직도 그대로예요. 계좌에 보이는 주식은 받기로 된 주식이에요." },
    { stamp: "수요일, 이틀 뒤", text: "돈과 주식이 실제로 맞바뀌어요. 이것이 결제예요." },
  ],
});

/** ETF 설정과 환매: 큰 기관이 주식 꾸러미와 ETF를 맞바꾸고, 우리는 거래소에서 서로 사고판다. */
export const etf = tell({
  cols: 2,
  rows: 2,
  actors: [
    { id: "ap", name: "지정참가회사(큰 증권사)", col: 0, row: 0 },
    { id: "fund", name: "ETF 운용사", col: 1, row: 0 },
    { id: "me", name: "나", col: 0, row: 1 },
    { id: "other", name: "다른 투자자", col: 1, row: 1 },
  ],
  names: { money: "돈", paper: "ETF", thing: "주식 꾸러미" },
  tokens: [
    { id: "t1", type: "thing", at: ["ap", "fund", "fund", "fund", "fund"] },
    { id: "t2", type: "thing", at: ["ap", "fund", "fund", "fund", "fund"] },
    { id: "t3", type: "thing", at: ["ap", "fund", "fund", "fund", "ap"] },
    { id: "p1", type: "paper", at: ["fund", "ap", "me", "me", "me"] },
    { id: "p2", type: "paper", at: ["fund", "ap", "me", "other", "other"] },
    { id: "p3", type: "paper", at: ["fund", "ap", "ap", "ap", "fund"] },
    { id: "m1", type: "money", at: ["me", "me", "ap", "ap", "ap"] },
    { id: "m2", type: "money", at: ["me", "me", "ap", "ap", "ap"] },
    { id: "m3", type: "money", at: ["other", "other", "other", "me", "me"] },
  ],
  steps: [
    { stamp: "처음", text: "지정참가회사가 주식 꾸러미를 갖고 있어요. ETF는 아직 시장에 없어요." },
    { stamp: "설정", text: "지정참가회사가 주식 꾸러미를 운용사에 넘기고 새 ETF를 받아요. 이것이 설정이에요." },
    { stamp: "거래소에서 사기", text: "나는 거래소에서 돈을 내고 ETF를 사요. 운용사와 직접 거래하지 않아요." },
    { stamp: "투자자끼리", text: "그 뒤로는 투자자끼리 사고팔아요. 주인만 바뀌고 ETF의 수는 그대로예요." },
    { stamp: "환매", text: "ETF가 실제 가치보다 싸지면 지정참가회사가 ETF를 운용사에 돌려주고 주식 꾸러미를 받아요. 이 맞바꿈 덕분에 ETF 값이 실제 가치 근처에 머물러요." },
  ],
});
