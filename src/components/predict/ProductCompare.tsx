import Change from "../replay/Change";
import { PREMIUM_PCT, productReturn, type Product } from "./round";

const PRODUCTS: { key: Product; name: string; how: string }[] = [
  { key: "SPOT_1X", name: "1배 ETF", how: "하루 등락을 그대로 따라가요." },
  { key: "LEV_2X", name: "2배 ETF", how: "하루 등락의 2배를 따라가요. 오르내림이 되풀이되면 2배보다 나빠져요." },
  { key: "INV_1X", name: "인버스 ETF", how: "하루 등락의 반대로 움직여요. 출렁이면 제자리여도 줄어요." },
  { key: "CALL_OPT", name: "콜옵션 매수", how: `${PREMIUM_PCT}%보다 더 올라야 이익이에요. 못 오르면 낸 값을 모두 잃어요.` },
  { key: "PUT_OPT", name: "풋옵션 매수", how: `${PREMIUM_PCT}%보다 더 내려야 이익이에요. 못 내리면 낸 값을 모두 잃어요.` },
];

/** 같은 움직임이 상품 구조에 따라 어떻게 달라지는지. 방향을 맞혀도 손해일 수 있다는 것을 보여 준다. */
export default function ProductCompare({ closes, days }: { closes: number[]; days: number }) {
  return (
    <section className="section" aria-labelledby="pr-products-title">
      <div className="section-head">
        <h2 id="pr-products-title">이 {days}거래일을 상품별로 보면</h2>
        <p>보수와 거래 비용은 빼지 않은 값이에요. 옵션은 지금 가격에 사고팔 권리를 {PREMIUM_PCT}% 내고 샀다고 봤어요.</p>
      </div>
      <ul className="rows pr-products">
        {PRODUCTS.map(product => (
          <li key={product.key}>
            <div>
              <h3>{product.name}</h3>
              <p>{product.how}</p>
            </div>
            <strong><Change value={productReturn(closes, product.key)} /></strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
