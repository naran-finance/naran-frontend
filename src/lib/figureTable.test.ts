import assert from "node:assert/strict";
import { test } from "node:test";
import { isNumericColumn, lineCount, planTable } from "./figureTable.ts";

/** 휴대폰(390폭)에서 표가 쓸 수 있는 폭과 넓은 화면의 본문 폭 */
const PHONE = 356;
const WIDE = 720;

const epsPer = {
  columns: ["항목", "가 회사", "나 회사"],
  rows: [
    ["당기순이익", "60억 원", "60억 원"],
    ["주식 수", "1,000만 주", "3,000만 주"],
    ["주당순이익", "600원", "200원"],
    ["주가", "7,200원", "3,600원"],
    ["PER", "12배", "18배"],
  ],
};

const orderBook = {
  columns: ["매도 잔량", "값", "매수 잔량"],
  rows: [
    ["500", "10,130원", "-"],
    ["300", "10,120원", "-"],
    ["200", "10,110원", "-"],
    ["-", "10,100원", "400"],
    ["-", "10,090원", "600"],
    ["-", "10,080원", "250"],
  ],
};

const capitalChanges = {
  columns: ["구분", "회사에 드나드는 돈", "주식 수", "회사의 재산"],
  rows: [
    ["유상증자", "들어온다", "늘어난다", "늘어난다"],
    ["무상증자", "없다", "늘어난다", "그대로"],
    ["주식분할", "없다", "늘어난다", "그대로"],
    ["주식병합", "없다", "줄어든다", "그대로"],
    ["무상감자", "없다", "줄어든다", "그대로"],
  ],
};

const accountTypes = {
  columns: ["구분", "위탁계좌", "CMA", "ISA", "연금계좌"],
  rows: [
    ["쓰임", "주식과 ETF 매매", "남는 돈을 단기로 굴림", "여러 상품을 한데 담음", "노후 자금 마련"],
    ["세금", "상품마다 그대로", "상품마다 그대로", "손익을 합쳐 계산", "받을 때로 미룸"],
    ["넣는 한도", "없음", "없음", "있음", "있음"],
    ["꺼내는 조건", "자유", "자유", "의무 기간 3년", "55세 이후 연금으로"],
  ],
};

const auditOpinion = {
  columns: ["감사의견", "뜻", "유가증권시장", "코스닥시장"],
  rows: [
    ["적정", "회계기준에 맞게 작성됨", "해당 없음", "해당 없음"],
    ["한정(감사범위 제한)", "감사하지 못한 중요한 부분이 있음", "관리종목, 2년 연속이면 상장폐지 기준", "상장폐지 사유"],
    ["부적정", "기준 위반이 특히 중요함", "상장폐지 기준", "상장폐지 사유"],
    ["의견거절", "감사인이 의견을 내지 못함", "상장폐지 기준", "상장폐지 사유"],
  ],
};

const tradingTaxes = {
  columns: ["시장", "증권거래세", "농어촌특별세", "합계"],
  rows: [
    ["유가증권시장(코스피)", "0.05%", "0.15%", "0.20%"],
    ["코스닥시장", "0.20%", "없음", "0.20%"],
    ["코넥스시장", "0.10%", "없음", "0.10%"],
  ],
};

const chartReading = {
  columns: ["날", "시가", "종가", "봉의 색", "전날 종가와 견주면"],
  rows: [
    ["첫째 날", "10,000원", "10,300원", "양봉", "견줄 전날 없음"],
    ["둘째 날", "10,400원", "10,100원", "음봉", "200원 내림"],
    ["셋째 날", "9,700원", "9,900원", "양봉", "200원 내림"],
    ["넷째 날", "10,300원", "10,100원", "음봉", "200원 오름"],
  ],
};

test("숫자와 단위만 든 열을 숫자 열로 본다", () => {
  assert.equal(isNumericColumn(["60억 원", "1,000만 주", "600원", "7,200원", "12배"]), true);
  assert.equal(isNumericColumn(["0.05%", "0.20%", "0.10%"]), true);
  assert.equal(isNumericColumn(["−1.5%p", "+0.3%p"]), true);
  assert.equal(isNumericColumn(["500", "300", "-", "-"]), true);
  assert.equal(isNumericColumn(["0.15%", "없음", "없음"]), true);
});

test("글이 섞였거나 숫자가 하나도 없으면 숫자 열이 아니다", () => {
  assert.equal(isNumericColumn(["견줄 전날 없음", "200원 내림"]), false);
  assert.equal(isNumericColumn(["08:30~08:40", "09:00~15:20"]), false);
  assert.equal(isNumericColumn(["1980년 1월 4일 = 100"]), false);
  assert.equal(isNumericColumn(["-", "없음", ""]), false);
  assert.equal(isNumericColumn([]), false);
});

test("줄 수는 낱말 사이에서만 꺾인다고 보고 센다", () => {
  assert.equal(lineCount("그대로", 60), 1);
  assert.equal(lineCount("회사에 드나드는 돈", 400), 1);
  assert.equal(lineCount("회사에 드나드는 돈", 100), 2);
  // 낱말 하나가 폭보다 길어도 그 낱말에서 줄을 더 나누지는 않는다.
  assert.equal(lineCount("유가증권시장(코스피)", 40), 1);
  assert.equal(lineCount("", 40), 1);
});

test("짧은 숫자 표는 휴대폰에서도 그대로 표로 둔다", () => {
  assert.deepEqual(planTable(epsPer.columns, epsPer.rows, PHONE), { stacked: false, numeric: [false, true, true], tight: false, firmHead: false });
  assert.deepEqual(planTable(orderBook.columns, orderBook.rows, PHONE), { stacked: false, numeric: [true, true, true], tight: false, firmHead: false });
});

test("머리칸만 꺾으면 들어가는 표는 표로 둔다", () => {
  assert.equal(planTable(capitalChanges.columns, capitalChanges.rows, PHONE).stacked, false);
  assert.equal(planTable(chartReading.columns, chartReading.rows, PHONE).stacked, false);
  assert.deepEqual(planTable(chartReading.columns, chartReading.rows, PHONE).numeric, [false, true, true, false, false]);
});

test("그대로 들어가지 않는 표는 휴대폰에서 칸의 여백을 줄이고 짧은 줄 이름은 꺾지 않는다", () => {
  const phone = planTable(chartReading.columns, chartReading.rows, PHONE);
  assert.equal(phone.tight, true);
  assert.equal(phone.firmHead, true);
  // 넓은 자리에서는 여백을 그대로 둔다.
  const tablet = planTable(accountTypes.columns, accountTypes.rows, 560);
  assert.equal(tablet.tight, false);
  assert.equal(tablet.firmHead, true);
});

test("줄 이름이 길거나 첫 칸이 숫자면 첫 칸을 붙들어 두지 않는다", () => {
  const taxes = {
    columns: ["받는 돈", "세금", "내는 방법"],
    rows: [
      ["예금 이자, 채권 이자", "이자소득세", "받을 때 원천징수"],
      ["국내 주식을 판 금액", "증권거래세", "팔 때 판 대금에서 떼임"],
      ["연금계좌에서 받는 연금", "연금소득세", "받을 때 원천징수"],
    ],
  };
  assert.equal(planTable(taxes.columns, taxes.rows, PHONE).firmHead, false);
  const wideBook = { columns: ["매도 잔량(주)", "값", "매수 잔량(주)", "덧붙임"], rows: [["500", "10,130원", "-", "가장 낮은 매도 호가보다 두 칸 위"]] };
  assert.equal(planTable(wideBook.columns, wideBook.rows, PHONE).firmHead, false);
});

test("칸이 잘게 꺾이거나 긴 낱말이 들어가지 않는 표는 휴대폰에서 쌓는다", () => {
  assert.equal(planTable(accountTypes.columns, accountTypes.rows, PHONE).stacked, true);
  assert.equal(planTable(auditOpinion.columns, auditOpinion.rows, PHONE).stacked, true);
  assert.equal(planTable(tradingTaxes.columns, tradingTaxes.rows, PHONE).stacked, true);
});

test("넓은 화면에서는 모두 표로 둔다", () => {
  for (const table of [epsPer, orderBook, capitalChanges, accountTypes, auditOpinion, tradingTaxes, chartReading]) {
    assert.equal(planTable(table.columns, table.rows, WIDE).stacked, false, table.columns.join(", "));
  }
});

test("줄마다 칸 수가 달라도, 열이 없어도 계산한다", () => {
  assert.deepEqual(planTable(["가", "나"], [["1원"], ["2원", "셋"]], PHONE), { stacked: false, numeric: [true, false], tight: false, firmHead: false });
  assert.deepEqual(planTable([], [], PHONE), { stacked: false, numeric: [], tight: false, firmHead: false });
});
