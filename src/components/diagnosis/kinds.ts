interface Kind {
  /** 언제 손해가 나는지. 상품 종류마다 다르다. */
  loss: string;
  concepts: { slug: string; title: string }[];
}

/** 상품 종류마다 손해가 나는 때와 먼저 배울 개념. 서버에 새 종류가 생기면 여기 없는 만큼만 빼고 보여 준다. */
export const KINDS: Partial<Record<string, Kind>> = {
  CAT1: {
    loss: "레버리지 상품은 하루 오르내림을 몇 배로 키워서, 지수가 제자리로 돌아와도 손실이 남을 수 있어요. 조건에 따라 수익을 주는 증권은 기초자산이 정해 둔 선 아래로 떨어지면 원금을 크게 잃을 수 있어요.",
    concepts: [{ slug: "leveraged-etf", title: "레버리지 ETF와 변동성 손실" }, { slug: "structured-products", title: "ELS와 구조화상품" }],
  },
  CAT2: {
    loss: "담고 있는 주식의 값이 내리면 그만큼 손해가 나요. 해외 주식을 담은 상품은 원화가 강해져 환율이 내려도 손해가 날 수 있어요.",
    concepts: [{ slug: "stocks", title: "주식" }, { slug: "etf", title: "ETF" }],
  },
  CAT3: {
    loss: "주가가 내리거나, 금리가 올라 채권값이 떨어지면 손해가 나요. 주식과 채권이 함께 떨어지는 때도 있어요. 해외 자산을 담은 상품은 환율이 내려도 손해가 날 수 있어요.",
    concepts: [{ slug: "funds", title: "펀드" }, { slug: "asset-allocation", title: "자산배분" }],
  },
  CAT4: {
    loss: "금리가 오르면 이미 담고 있는 채권의 값이 떨어져 손해가 나요. 만기가 긴 채권이 많을수록 더 크게 움직여요. 발행한 곳이 돈을 갚지 못할 때도 손해가 나고, 해외 채권을 담은 상품은 환율이 내려도 손해가 날 수 있어요.",
    concepts: [{ slug: "bond-price-yield", title: "채권 가격과 금리" }, { slug: "duration", title: "듀레이션" }],
  },
  CAT5: {
    loss: "만기 전에 팔면 그때의 금리에 따라 산 값보다 적게 받을 수 있어요. 발행한 곳이 돈을 갚지 못하면 원금도 잃을 수 있어요.",
    concepts: [{ slug: "bonds", title: "채권" }, { slug: "credit-risk", title: "신용위험과 신용등급" }],
  },
  CAT6: {
    loss: "예금과 적금은 정해진 한도까지 예금자보호를 받지만, MMF는 펀드라서 보호받지 못하고 원금이 줄 수도 있어요. 물가가 이자보다 더 오르면 같은 돈으로 살 수 있는 것이 줄어요.",
    concepts: [{ slug: "deposit-protection", title: "예금자보호" }, { slug: "mmf", title: "MMF와 단기자금" }],
  },
};

/** 한 종류에 구조가 다른 상품이 섞여 있으면, 그 예시 상품에만 맞는 설명을 따로 둔다. */
const PRODUCTS: Partial<Record<string, Kind>> = {
  P101: {
    loss: "지수가 내리면 그 몇 배만큼 손해가 나요. 하루하루의 오르내림을 키우는 방식이라, 지수가 제자리로 돌아와도 손실이 남을 수 있어요.",
    concepts: [{ slug: "leveraged-etf", title: "레버리지 ETF와 변동성 손실" }, { slug: "etf", title: "ETF" }],
  },
  P102: {
    loss: "기초자산이 정해 둔 선 아래로 떨어지면 원금을 크게 잃을 수 있어요. 예금이 아니라서, 발행한 증권회사가 돈을 갚지 못할 때도 보호받지 못해요.",
    concepts: [{ slug: "structured-products", title: "ELS와 구조화상품" }, { slug: "credit-risk", title: "신용위험과 신용등급" }],
  },
  P601: {
    loss: "원금과 이자는 정해진 한도까지 예금자보호를 받아요. 다만 만기 전에 해지하면 약속한 이자보다 적게 받고, 물가가 이자보다 더 오르면 같은 돈으로 살 수 있는 것이 줄어요.",
    concepts: [{ slug: "deposit-protection", title: "예금자보호" }, { slug: "cash", title: "예금과 현금성 자산" }],
  },
  P602: {
    loss: "예금과 비슷하게 쓰지만 펀드라서 예금자보호를 받지 못해요. 담고 있는 채권이나 어음에 문제가 생기면 원금이 줄 수도 있어요.",
    concepts: [{ slug: "mmf", title: "MMF와 단기자금" }, { slug: "deposit-protection", title: "예금자보호" }],
  },
};

export const notesOf = (product: { id: string; categoryId: string }) => PRODUCTS[product.id] ?? KINDS[product.categoryId];
