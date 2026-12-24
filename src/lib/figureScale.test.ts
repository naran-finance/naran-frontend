import { test } from "node:test";
import assert from "node:assert/strict";
import { axis, barLayout, chartSummary, decimalsOf, endLabels, formatNumber, labelStep, shortAmount, textWidth, withUnit } from "./figureScale.ts";

test("소수 자릿수는 계산 찌꺼기를 세지 않는다", () => {
  assert.equal(decimalsOf(3), 0);
  assert.equal(decimalsOf(2.5), 1);
  assert.equal(decimalsOf(3243.4), 1);
  assert.equal(decimalsOf(0.1 + 0.2), 1);
  assert.equal(decimalsOf(-0.25), 2);
});

test("숫자는 천 단위 쉼표와 빼기 기호로 적는다", () => {
  assert.equal(formatNumber(10300), "10,300");
  assert.equal(formatNumber(1000000.5), "1,000,000.5");
  assert.equal(formatNumber(82), "82");
  assert.equal(formatNumber(3, 1), "3.0");
  assert.equal(formatNumber(-0.5), "−0.5");
  assert.equal(formatNumber(-1200), "−1,200");
  assert.equal(formatNumber(-0.04, 1), "0.0");
  assert.equal(formatNumber(Number.NaN), "");
});

test("큰 돈은 억과 만으로 줄여 적는다", () => {
  assert.equal(shortAmount(32_500_000), "3,250만");
  assert.equal(shortAmount(125_000_000), "1.25억");
  assert.equal(shortAmount(100_000_000), "1억");
  assert.equal(shortAmount(1_250_000_000), "12.5억");
  assert.equal(shortAmount(30_000), "3만");
  assert.equal(shortAmount(12_345_678), "1,235만");
  // 100만보다 작으면 만 아래 한 자리까지 적는다.
  assert.equal(shortAmount(129_057), "12.9만");
  assert.equal(shortAmount(96_480), "9.6만");
  assert.equal(shortAmount(300_000), "30만");
  assert.equal(shortAmount(999_960), "100만");
  assert.equal(shortAmount(3_884_655), "388만");
  assert.equal(shortAmount(-25_000), "−2.5만");
  // 만으로 적으면 10,000만이 되는 값은 억으로 올려 적는다.
  assert.equal(shortAmount(99_996_000), "1억");
  assert.equal(shortAmount(9_999), "9,999");
  assert.equal(shortAmount(2_500), "2,500");
  assert.equal(shortAmount(102.345), "102");
  assert.equal(shortAmount(1.256), "1.26");
  assert.equal(shortAmount(0), "0");
  assert.equal(shortAmount(-32_500_000), "−3,250만");
  assert.equal(shortAmount(-250_000_000), "−2.5억");
  assert.equal(shortAmount(Number.NaN), "");
});

test("단위는 숫자에 붙여 쓴다", () => {
  assert.equal(withUnit(5.5, "%"), "5.5%");
  assert.equal(withUnit(1000, "억 원"), "1,000억 원");
  assert.equal(withUnit(120, null), "120");
});

test("막대의 축은 0에서 시작하고 위 끝이 눈금에 닿는다", () => {
  assert.deepEqual(axis([5.5, 4.4, 3.3, 16.5], true), { min: 0, max: 20, ticks: [0, 5, 10, 15, 20], decimals: 0 });
  assert.deepEqual(axis([1000, 300, 100, 60], true).ticks, [0, 250, 500, 750, 1000]);
  assert.deepEqual(axis([80, 200, 300, 80], true).ticks, [0, 100, 200, 300]);
  assert.deepEqual(axis([90.5, 82, 74.4, 67.6], true).ticks, [0, 25, 50, 75, 100]);
  assert.deepEqual(axis([120, 95, 310, 140, 105], true).ticks, [0, 100, 200, 300, 400]);
  assert.deepEqual(axis([2.5, 3.1, 2.8, 2.8], true).ticks, [0, 1, 2, 3, 4]);
});

test("음수가 섞인 막대는 0을 사이에 두고 양쪽 눈금까지 덮는다", () => {
  const scale = axis([-3, 8, 12], true);
  assert.deepEqual(scale.ticks, [-5, 0, 5, 10, 15]);
  assert.equal(scale.min, -5);
  assert.equal(scale.max, 15);
});

test("선의 축은 값 범위에 맞추고 0에서 시작하지 않는다", () => {
  const curve = axis([2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.5, 3.6, 3.5, 3.5, 3.4, 3.3, 3.2, 3.2], false);
  assert.deepEqual(curve.ticks, [2.5, 3, 3.5]);
  assert.equal(curve.decimals, 1);
  assert.ok(curve.min > 2.2 && curve.min < 2.4);
  assert.ok(curve.max > 3.6 && curve.max < 3.8);

  const prices = axis([10300, 10800, 11000, 11200, 10900, 10500, 10200, 10000, 10560, 10880], false);
  assert.deepEqual(prices.ticks, [10000, 10500, 11000]);
  assert.ok(prices.min > 9800 && prices.max < 11400);

  assert.deepEqual(axis([6, 7, 8, 9, 10, 14, 13, 12, 11, 10], false).ticks, [6, 8, 10, 12, 14]);
});

test("모두 양수인 선의 축은 0 아래로 내려가지 않는다", () => {
  const scale = axis([0.1, 5, 9], false);
  assert.equal(scale.min, 0);
  assert.deepEqual(scale.ticks, [0, 2, 4, 6, 8]);
});

test("값이 모두 같아도 눈금 셋 이상을 만든다", () => {
  const flat = axis([8, 8, 8], false);
  assert.ok(flat.ticks.length >= 3 && flat.ticks.length <= 5);
  assert.ok(flat.min < 8 && flat.max > 8);
  // 소수 자리가 적은 간격을 먼저 고른다(0.25가 아니라 0.5).
  assert.deepEqual(axis([0, 0], true).ticks, [0, 0.5, 1]);
  assert.deepEqual(axis([], true).ticks, [0, 0.5, 1]);
});

test("어떤 범위에서도 눈금은 3~5개이고 값이 축 안에 든다", () => {
  const spans = [0.003, 0.07, 0.4, 1, 1.2, 3, 7.5, 12, 48, 99, 250, 1234, 98765, 4.2e6];
  const bases = [0, 0.5, 3, 17, 240, 10000, -40, -3.3];
  for (const fromZero of [true, false]) {
    for (const span of spans) {
      for (const base of bases) {
        const values = [base, base + span * 0.37, base + span];
        const scale = axis(values, fromZero);
        const where = `${fromZero ? "막대" : "선"} ${base}~${base + span}`;
        assert.ok(scale.ticks.length >= 3 && scale.ticks.length <= 5, `${where}: 눈금 ${scale.ticks.length}개`);
        assert.ok(scale.ticks.every((tick, index) => index === 0 || tick > scale.ticks[index - 1]), `${where}: 눈금 순서`);
        assert.ok(scale.min <= Math.min(...values) && scale.max >= Math.max(...values), `${where}: 값이 축 밖`);
        assert.ok(scale.min <= scale.ticks[0] && scale.max >= scale.ticks[scale.ticks.length - 1], `${where}: 눈금이 축 밖`);
        if (fromZero) assert.ok(scale.ticks.includes(0), `${where}: 0 눈금 없음`);
      }
    }
  }
});

test("글자 폭은 한글을 넓게, 숫자를 좁게 어림한다", () => {
  assert.ok(textWidth("가나다", 13) > textWidth("123", 13));
  assert.ok(Math.abs(textWidth("16.5", 13) - 28) < 4);
  assert.equal(textWidth("", 13), 0);
});

test("막대는 24px을 넘지 않고 값이 겹치면 틈을 벌린다", () => {
  assert.deepEqual(barLayout(160, 1, 30), { thickness: 24, gap: 2, labeled: true });
  // 두 계열: 값 폭 28px이 막대 24px보다 넓어 틈이 벌어진다.
  assert.deepEqual(barLayout(120, 2, 28), { thickness: 24, gap: 10, labeled: true });
  // 값이 좁으면 틈은 2px 그대로다.
  assert.deepEqual(barLayout(120, 2, 16), { thickness: 24, gap: 2, labeled: true });
});

test("칸이 좁으면 막대를 줄이고 값은 적지 않는다", () => {
  const tight = barLayout(40, 2, 28);
  assert.equal(tight.labeled, false);
  assert.equal(tight.gap, 2);
  assert.ok(tight.thickness <= 14 && tight.thickness >= 2);
  const tiny = barLayout(16, 3, 20);
  assert.ok(tiny.thickness * 3 + tiny.gap * 2 <= 16);
  assert.equal(barLayout(30, 1, 40).labeled, false);
});

test("선 끝의 값은 떨어져 있으면 제 자리에 적는다", () => {
  assert.deepEqual(endLabels([{ y: 40, value: 3.5 }, { y: 86, value: 3.2 }]), [40, 86]);
  assert.deepEqual(endLabels([{ y: 20, value: 1 }]), [20]);
  assert.deepEqual(endLabels([]), []);
});

test("선 끝이 가까우면 값을 위아래로 벌려 적는다", () => {
  // 둘의 가운데를 지키며 16px만큼 벌린다.
  assert.deepEqual(endLabels([{ y: 40, value: 3.5 }, { y: 50, value: 3.4 }]), [37, 53]);
  // 뒤 계열이 위에 있으면 위쪽 자리를 받는다.
  assert.deepEqual(endLabels([{ y: 50, value: 3.4 }, { y: 40, value: 3.5 }]), [53, 37]);
  // 떨어져 있는 계열은 움직이지 않는다.
  assert.deepEqual(endLabels([{ y: 40, value: 3.5 }, { y: 50, value: 3.4 }, { y: 120, value: 1 }]), [37, 53, 120]);
});

test("값이 같아 한 점에서 만나면 앞 계열에만 적는다", () => {
  assert.deepEqual(endLabels([{ y: 60, value: 10 }, { y: 60, value: 10 }]), [60, null]);
  assert.deepEqual(endLabels([{ y: 60, value: 10 }, { y: 60, value: 10 }, { y: 66, value: 9.8 }]), [55, null, 71]);
});

test("벌리면 제 선에서 너무 멀어지는 값은 뒤 계열부터 적지 않는다", () => {
  // 셋이 한데 몰리면 양 끝이 15px씩 밀리므로 셋째를 빼고 둘만 벌린다.
  assert.deepEqual(endLabels([{ y: 60, value: 10 }, { y: 61, value: 9.9 }, { y: 62, value: 9.8 }]), [52.5, 68.5, null]);
  // 넷이 몰려도 앞의 둘은 남는다.
  assert.deepEqual(endLabels([{ y: 60, value: 4 }, { y: 60, value: 3 }, { y: 60, value: 2 }, { y: 60, value: 1 }]), [52, 68, null, null]);
});

test("선 끝의 값은 그림 밖으로 나가지 않는다", () => {
  // 아래 끝에 붙은 값은 위로만 벌린다.
  assert.deepEqual(endLabels([{ y: 96, value: 1 }, { y: 100, value: 0 }], { top: 10, bottom: 104 }), [88, 104]);
  // 위로 다 밀어야 해서 너무 멀어지면 뒤 계열을 뺀다.
  assert.deepEqual(endLabels([{ y: 100, value: 0 }, { y: 98, value: 1 }], { top: 10, bottom: 100 }), [100, null]);
  // 값이 없는 계열에는 적지 않는다.
  assert.deepEqual(endLabels([{ y: Number.NaN, value: Number.NaN }, { y: 30, value: 2 }]), [null, 30]);
});

test("가로축 이름표는 칸보다 넓으면 건너뛰며 적는다", () => {
  assert.equal(labelStep(40, 96), 1);
  assert.equal(labelStep(40, 34), 2);
  assert.equal(labelStep(40, 12), 4);
  assert.equal(labelStep(40, 0), 1);
});

test("그림을 글로 읽어 준다", () => {
  const bars = { type: "BARS" as const, title: "닷새의 거래량", unit: "만 주", labels: ["첫째 날", "둘째 날"], series: [{ name: "거래량", values: [120, 95] }] };
  assert.equal(chartSummary(bars), "닷새의 거래량. 막대 그림. 거래량: 첫째 날 120만 주, 둘째 날 95만 주.");
  const lines = {
    type: "LINE" as const,
    title: "수익률 곡선의 두 모양",
    unit: "%",
    labels: ["3개월", "1년", "30년"],
    series: [{ name: "보통 때", values: [2.4, 2.6, 3.5] }, { name: "역전된 때", values: [3.6, 3.5, 3.2] }],
  };
  assert.equal(chartSummary(lines, value => formatNumber(value, 1)), "수익률 곡선의 두 모양. 선 그림. 3개월부터 30년까지. 보통 때: 2.4%에서 3.5%, 역전된 때: 3.6%에서 3.2%.");
  const many = { type: "BARS" as const, title: "많은 값", unit: null, labels: Array.from({ length: 13 }, (_, index) => `${index}`), series: [{ name: "값", values: Array(13).fill(1) }] };
  assert.equal(chartSummary(many), "많은 값. 막대 그림. 값은 표로 볼 수 있어요.");
  // 큰 돈은 적는 방법을 따로 준다.
  const money = { type: "LINE" as const, title: "평가금액", unit: "원", labels: ["0개월", "36개월"], series: [{ name: "평가금액", values: [3_000_000, 3_412_345] }] };
  assert.equal(chartSummary(money, value => formatNumber(value, 0)), "평가금액. 선 그림. 0개월부터 36개월까지. 평가금액: 3,000,000원에서 3,412,345원.");
});
