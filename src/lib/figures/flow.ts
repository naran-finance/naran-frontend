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

/** 펀드: 여러 사람의 돈을 모아 자산을 사고, 환매하면 그때 값만큼 돌려준다. */
export const fund = tell({
  cols: 3,
  rows: 1,
  actors: [{ id: "me", name: "투자자들", col: 0, row: 0 }, { id: "fund", name: "펀드", col: 1, row: 0 }, { id: "market", name: "시장", col: 2, row: 0 }],
  names: { money: "돈", paper: "펀드의 몫(좌수)", thing: "주식과 채권" },
  tokens: [
    { id: "m1", type: "money", at: ["me", "fund", "market", "market"] },
    { id: "m2", type: "money", at: ["me", "fund", "market", "market"] },
    { id: "m3", type: "money", at: ["me", "fund", "market", "me"] },
    { id: "p1", type: "paper", at: ["fund", "me", "me", "me"] },
    { id: "p2", type: "paper", at: ["fund", "me", "me", "me"] },
    { id: "p3", type: "paper", at: ["fund", "me", "me", "fund"] },
    { id: "t1", type: "thing", at: ["market", "market", "fund", "fund"] },
    { id: "t2", type: "thing", at: ["market", "market", "fund", "fund"] },
    { id: "t3", type: "thing", at: ["market", "market", "fund", "market"] },
  ],
  steps: [
    { stamp: "처음", text: "투자자들은 돈을, 시장은 주식과 채권을 갖고 있어요." },
    { stamp: "가입", text: "투자자들이 펀드에 돈을 넣고, 넣은 만큼 펀드의 몫을 받아요." },
    { stamp: "운용", text: "펀드는 모인 돈으로 주식과 채권을 사요. 이제 펀드의 값은 담긴 자산의 값에 따라 움직여요." },
    { stamp: "환매", text: "한 사람이 환매하면 펀드가 자산을 팔아 돈을 돌려줘요. 넣은 돈이 아니라 그때의 값만큼 받아요." },
  ],
});

/** 리츠: 투자자의 돈으로 건물을 사고, 임대료에서 비용을 뺀 돈을 배당으로 나눠 준다. */
export const reit = tell({
  cols: 2,
  rows: 2,
  actors: [
    { id: "me", name: "투자자", col: 0, row: 0 },
    { id: "reit", name: "리츠", col: 1, row: 0 },
    { id: "tenant", name: "건물을 빌려 쓰는 곳", col: 0, row: 1 },
    { id: "seller", name: "건물을 판 곳", col: 1, row: 1 },
  ],
  names: { money: "돈", paper: "리츠 주식", thing: "건물" },
  tokens: [
    { id: "m1", type: "money", at: ["me", "reit", "seller", "seller", "seller"] },
    { id: "m2", type: "money", at: ["me", "reit", "seller", "seller", "seller"] },
    { id: "p1", type: "paper", at: ["reit", "me", "me", "me", "me"] },
    { id: "p2", type: "paper", at: ["reit", "me", "me", "me", "me"] },
    { id: "b1", type: "thing", at: ["seller", "seller", "reit", "reit", "reit"] },
    { id: "r1", type: "money", at: ["tenant", "tenant", "tenant", "reit", "me"] },
    { id: "r2", type: "money", at: ["tenant", "tenant", "tenant", "reit", "me"] },
    { id: "r3", type: "money", at: ["tenant", "tenant", "tenant", "reit", "reit"] },
  ],
  steps: [
    { stamp: "처음", text: "투자자는 돈을, 리츠는 팔 주식을 갖고 있어요." },
    { stamp: "주식을 사요", text: "투자자가 리츠 주식을 사면 리츠에 돈이 모여요." },
    { stamp: "건물을 사요", text: "리츠가 모은 돈으로 건물을 사요. 실제로는 대출도 함께 써요." },
    { stamp: "임대료", text: "건물을 빌려 쓰는 곳이 리츠에 임대료를 내요." },
    { stamp: "배당", text: "리츠는 이자와 관리비를 빼고 남은 임대료의 대부분을 투자자에게 배당해요. 건물이 비면 배당도 줄어요." },
  ],
});

/** 증권 시장의 구조: 증권회사가 주문을 전하고, 거래소가 맞추고, 예탁결제원의 장부에서 주식이 옮겨진다. */
export const market = tell({
  cols: 2,
  rows: 2,
  actors: [
    { id: "me", name: "나", col: 0, row: 0 },
    { id: "you", name: "판 사람", col: 1, row: 0 },
    { id: "mine", name: "예탁결제원의 내 몫", col: 0, row: 1 },
    { id: "yours", name: "예탁결제원의 판 사람 몫", col: 1, row: 1 },
  ],
  names: { money: "돈", paper: "주식" },
  tokens: [
    { id: "m1", type: "money", at: ["me", "me", "you"] },
    { id: "m2", type: "money", at: ["me", "me", "you"] },
    { id: "p1", type: "paper", at: ["yours", "yours", "mine"] },
    { id: "p2", type: "paper", at: ["yours", "yours", "mine"] },
  ],
  steps: [
    { stamp: "주문", text: "나는 증권회사 앱으로 주문을 내고, 증권회사는 이 주문을 거래소에 전해요." },
    { stamp: "체결", text: "거래소가 사려는 주문과 팔려는 주문을 값과 시간 차례로 맞춰요. 아직 돈과 주식은 그대로예요." },
    { stamp: "결제", text: "이틀 뒤 돈은 판 사람에게 가고, 예탁결제원에 맡겨진 주식은 장부에서 내 몫으로 옮겨져요. 종이 증서가 오가지는 않아요." },
  ],
});

/** 발행시장과 유통시장: 새 주식을 살 때는 돈이 회사로 가고, 그 뒤에 사고팔 때는 투자자끼리 오간다. */
export const issue = tell({
  cols: 3,
  rows: 1,
  actors: [{ id: "firm", name: "회사", col: 0, row: 0 }, { id: "me", name: "나", col: 1, row: 0 }, { id: "other", name: "다른 투자자", col: 2, row: 0 }],
  names: { money: "돈", paper: "주식" },
  tokens: [
    { id: "m1", type: "money", at: ["me", "firm", "firm"] },
    { id: "m2", type: "money", at: ["me", "firm", "firm"] },
    { id: "p1", type: "paper", at: ["firm", "me", "me"] },
    { id: "p2", type: "paper", at: ["firm", "me", "other"] },
    { id: "m3", type: "money", at: ["other", "other", "me"] },
    { id: "m4", type: "money", at: ["other", "other", "other"] },
  ],
  steps: [
    { stamp: "처음", text: "회사는 새로 낼 주식을, 투자자들은 돈을 갖고 있어요." },
    { stamp: "발행시장", text: "회사가 새 주식을 팔면 내 돈이 회사로 가요. 회사는 이 돈으로 사업을 해요." },
    { stamp: "유통시장", text: "그 뒤에 내가 주식을 팔면 돈은 산 사람에게서 나에게 와요. 주가가 올라도 회사 통장의 돈은 그대로예요." },
  ],
});
