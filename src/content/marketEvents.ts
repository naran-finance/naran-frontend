/**
 * 긴 차트에 표시하는 날. 공공 기관이 적어 둔 사실만 옮기고, 그 일 때문에 값이 움직였다고 말하지 않는다.
 * 출처는 2026-12-25에 한 번씩 열어 보았다.
 */
export interface MarketEvent {
  date: string;
  /** 차트 아래 목록에 적는 한 줄 */
  text: string;
  source: string;
  url: string;
}

const FED_HISTORY = "미국 연준 역사 자료(Federal Reserve History)";
const FED = "미국 연방준비제도 이사회 발표문";

export const MARKET_EVENTS: MarketEvent[] = [
  { date: "1971-08-15", text: "미국이 달러를 금으로 바꿔 주던 일을 멈췄어요.", source: FED_HISTORY, url: "https://www.federalreservehistory.org/essays/gold-convertibility-ends" },
  { date: "1979-10-06", text: "미국 연준이 물가를 잡기 위한 새 조치를 발표했어요.", source: FED_HISTORY, url: "https://www.federalreservehistory.org/essays/anti-inflation-measures" },
  { date: "1997-07-02", text: "태국이 밧화 가치를 낮췄어요. 아시아 외환위기가 시작된 날로 꼽혀요.", source: FED_HISTORY, url: "https://www.federalreservehistory.org/essays/asian-financial-crisis" },
  { date: "1997-12-03", text: "한국이 국제통화기금(IMF)의 구제금융을 승인받았어요.", source: "국가기록원", url: "https://theme.archives.go.kr/next/koreaOfRecord/imf.do" },
  { date: "1999-01-01", text: "유로가 생겼어요. 지폐와 동전은 2002년부터 썼어요.", source: "유럽중앙은행", url: "https://www.ecb.europa.eu/euro/intro/html/index.en.html" },
  { date: "2008-09-15", text: "미국 투자은행 리먼 브라더스가 파산을 신청했어요.", source: FED_HISTORY, url: "https://www.federalreservehistory.org/essays/great-recession-and-its-aftermath" },
  { date: "2008-12-16", text: "미국 연준이 금리 목표를 0~0.25%로 정했어요.", source: FED, url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20081216b.htm" },
  { date: "2012-07-26", text: "유럽중앙은행 총재가 유로를 지키는 데 필요한 일은 무엇이든 하겠다고 말했어요.", source: "유럽중앙은행", url: "https://www.ecb.europa.eu/press/key/date/2012/html/sp120726.en.html" },
  { date: "2020-03-15", text: "미국 연준이 금리 목표를 0~0.25%로 낮췄어요. 발표문은 코로나19가 경제에 주는 영향을 들었어요.", source: FED, url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20200315a.htm" },
  { date: "2022-03-16", text: "미국 연준이 금리 목표를 0.25~0.5%로 올렸어요.", source: FED, url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20220316a.htm" },
  { date: "2023-07-26", text: "미국 연준이 금리 목표를 5.25~5.5%로 올렸어요.", source: FED, url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20230726a.htm" },
  { date: "2024-09-18", text: "미국 연준이 금리 목표를 4.75~5%로 낮췄어요.", source: FED, url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20240918a.htm" },
];
