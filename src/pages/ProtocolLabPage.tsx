import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";
import { protocolApi, type OrderSide, type ProtocolRun, type ProtocolSetup, type ScenarioId } from "../api/protocol";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Decoder from "../components/protocol/Decoder";
import RunView from "../components/protocol/RunView";
import { orderProblem, priceChoices, startPrice } from "../components/protocol/model";
import PageHead from "../components/ui/PageHead";
import SectionHead from "../components/ui/SectionHead";
import Segmented from "../components/ui/Segmented";
import { ENGINEERING_ID } from "../content/about";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import { scrollBehavior } from "../lib/motion";
import "../styles/protocol.css";

/** 가상 주문을 FIX 전문으로 주고받고, 회선에 문제가 생겼을 때 장부가 어떻게 다시 맞는지 보는 화면. */
export default function ProtocolLabPage() {
  const setup = useLoad("protocol-setup", protocolApi.setup);
  return (
    <main className="page">
      <PageHead title={pageLabel("/protocol")} lead="증권사와 거래소가 주문을 주고받는 메시지(전문)를 직접 봐요. 상황을 하나 고르고 가상 주문을 보내면 오간 전문이 차례로 보이고, 중간에 사라지거나 깨진 것을 어떻게 되찾는지 알 수 있어요. 실제 거래소에는 닿지 않아요." />
      {setup.data ? <Lab setup={setup.data} />
        : setup.failed ? <LoadError message="실험을 불러오지 못했어요." onRetry={setup.reload} />
        : <PageSkeleton rows={5} label="실험을 준비하는 중이에요" />}
    </main>
  );
}

function Lab({ setup: { scenarios, market } }: { setup: ProtocolSetup }) {
  const [scenario, setScenario] = useState<ScenarioId>("LOST");
  const [side, setSide] = useState<OrderSide>("BUY");
  const [quantity, setQuantity] = useState("80");
  const [price, setPrice] = useState(() => startPrice("BUY", market));
  const [run, setRun] = useState<{ no: number; data: ProtocolRun } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const result = useRef<HTMLElement>(null);
  const decoder = useRef<HTMLElement>(null);

  useEffect(() => {
    if (run) result.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }, [run]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = orderProblem(quantity, market);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      const data = await protocolApi.run({ scenario, side, quantity: Number(quantity), price });
      setRun(before => ({ no: (before?.no ?? 0) + 1, data }));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "보내지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const pickSide = (next: OrderSide) => {
    setSide(next);
    setPrice(startPrice(next, market));
  };
  const decode = (raw: string) => {
    setText(raw);
    decoder.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  };
  const order = run?.data.steps.find(step => step.type === "D")?.raw ?? null;

  return (
    <>
      <form className="pt-setup" onSubmit={submit} aria-busy={busy}>
        <section aria-labelledby="pt-scenario-title">
          <SectionHead id="pt-scenario-title" title="1. 어떤 일이 생길지 고르기" />
          <fieldset className="pt-scenarios">
            <legend className="sr-only">상황</legend>
            {scenarios.map(item => (
              <label key={item.id}>
                <input type="radio" name="pt-scenario" checked={scenario === item.id} onChange={() => setScenario(item.id)} />
                <span>{item.name}<small>{item.question}</small></span>
              </label>
            ))}
          </fieldset>
        </section>

        <section aria-labelledby="pt-order-title">
          <SectionHead id="pt-order-title" title="2. 가상 주문 내기" />
          <div className="panel pt-order">
            <Quotes market={market} />
            <div className="pt-inputs">
              <Segmented label="사고팔기" options={[{ value: "BUY", label: "매수" }, { value: "SELL", label: "매도" }]} value={side} onChange={pickSide} />
              <label>
                <span className="field-label">수량(주)</span>
                <input className="field-input" inputMode="numeric" value={quantity} onChange={event => setQuantity(event.target.value.trim())} />
              </label>
              <label>
                <span className="field-label">가격</span>
                <select className="field-input" value={price} onChange={event => setPrice(Number(event.target.value))}>
                  {priceChoices(market).map(value => <option key={value} value={value}>{value.toLocaleString("ko-KR")}원</option>)}
                </select>
              </label>
              <button className="btn btn-primary" type="submit" disabled={busy}>주문 보내기</button>
            </div>
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
        </section>
      </form>

      {run && (
        <section className="section pt-result" ref={result} aria-labelledby="pt-result-title">
          <SectionHead id="pt-result-title" title="3. 오간 전문 보기" lead="줄을 누르면 그때 오간 전문과 두 장부를 볼 수 있어요." />
          <RunView key={run.no} run={run.data} onDecode={decode} />
        </section>
      )}

      <section className="section pt-result" ref={decoder} aria-labelledby="pt-decode-title">
        <SectionHead id="pt-decode-title" title="전문 풀어 보기" lead="전문을 붙여 넣으면 필드마다 뜻을 알려 줘요. 숫자를 하나 고쳐서 체크섬이 어떻게 되는지도 보세요." />
        <Decoder text={text} onText={setText} example={order} />
      </section>

      <section className="section pt-basis" aria-labelledby="pt-basis-title">
        <SectionHead id="pt-basis-title" title="무엇이 진짜이고 무엇이 가짜인가요" />
        <ul>
          <li>전문과 순번, 체크섬, 재전송은 진짜 규칙이에요. 여러 나라의 증권사와 거래소가 쓰는 공개 규약 FIX 4.4를 따라 만든 프로그램 둘이 실제로 바이트를 주고받은 결과예요.</li>
          <li>종목과 호가, 회선의 고장은 만든 것이에요. 시간도 가짜라 몇십 초 걸릴 일을 바로 보여 줘요.</li>
          <li>FIX의 모든 기능을 담지는 않았어요. 암호화, 반복 그룹, 정정 주문은 없어요. 한국거래소는 회원사에게 따로 정한 전문을 써서 이 화면과 모양이 달라요.</li>
        </ul>
        <p>이 프로그램을 어떻게 만들고 무엇으로 확인했는지는 <Link to={`/about#${ENGINEERING_ID}`}>{pageLabel("/about")}</Link>에 적어 두었어요.</p>
      </section>
    </>
  );
}

function Quotes({ market }: { market: ProtocolSetup["market"] }) {
  return (
    <table className="pt-quotes">
      <caption>{market.name} <small>만든 종목</small></caption>
      <thead><tr><th scope="col">구분</th><th scope="col">가격</th><th scope="col">수량</th></tr></thead>
      <tbody>
        {[...market.asks].reverse().map(level => <tr key={level.price} className="is-ask"><th scope="row">팔 사람</th><td>{level.price.toLocaleString("ko-KR")}</td><td>{level.quantity}</td></tr>)}
        {market.bids.map(level => <tr key={level.price} className="is-bid"><th scope="row">살 사람</th><td>{level.price.toLocaleString("ko-KR")}</td><td>{level.quantity}</td></tr>)}
      </tbody>
    </table>
  );
}
