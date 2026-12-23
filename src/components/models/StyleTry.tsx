import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { pageLabel } from "../../content/nav";
import { scrollBehavior } from "../../lib/motion";
import { PROFILES } from "../diagnosis/profiles";
import Examples, { type Example } from "./Examples";
import StyleResult from "./StyleResult";
import { useAsk } from "./useAsk";

const MIN_LENGTH = 8;
const EXAMPLES: Example[] = [
  { text: "예전에 주식으로 크게 잃어서 겁이 나요. 그래도 10년 이상 노후 자금으로 묻어 둘 생각이에요." },
  { text: "내년 봄에 쓸 전세금이라 원금이 조금이라도 줄어들면 안 돼요." },
  { text: "손실이 크게 나도 괜찮으니 레버리지로 큰 수익을 노리고 싶어요." },
  { text: "직장이 안정적이라 손실이 나도 생활에는 지장이 없어요.", hint: "모델이 틀리기 쉬운 글이에요. ‘안정’이라는 글자에 끌려가요." },
  { text: "오늘 점심은 비빔밥을 먹을지 국수를 먹을지 고민이에요.", hint: "투자와 관계없는 글이에요. 판단을 미루는지 보세요." },
];

/** 투자에 대한 생각을 적으면 어느 성향에 가까운지 읽고, 고른 설문 결과와 비교한다. */
export default function StyleTry() {
  const [text, setText] = useState("");
  const [grade, setGrade] = useState(3);
  const { busy, result, error, send } = useAsk(value => api.checkStyle(value, grade));
  const output = useRef<HTMLDivElement>(null);
  useEffect(() => { if (result) output.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() }); }, [result]);

  return (
    <div className="ml-try">
      <div>
        <form onSubmit={event => { event.preventDefault(); void send(text); }}>
          <label className="field-label" htmlFor="ml-thoughts">투자에 대한 생각</label>
          <textarea
            id="ml-thoughts"
            className="field-input"
            value={text}
            onChange={event => setText(event.target.value)}
            maxLength={1000}
            placeholder="손실이 나면 어떨지, 돈을 언제 쓸지 적어 보세요."
            aria-describedby="ml-thoughts-help"
            required
          />
          <small id="ml-thoughts-help">적은 글과 결과는 저장하지 않아요. 진단에서 받은 등급도 바뀌지 않아요.</small>
          <label className="field-label" htmlFor="ml-grade">비교할 설문 결과</label>
          <select id="ml-grade" className="field-input" value={grade} onChange={event => setGrade(Number(event.target.value))} aria-describedby="ml-grade-help">
            {PROFILES.map(profile => <option key={profile.grade} value={profile.grade}>{profile.label}</option>)}
          </select>
          <small id="ml-grade-help"><Link to="/start">{pageLabel("/start")}</Link>에서 받은 결과를 골라 주세요. 없으면 그대로 두어도 돼요.</small>
          <button type="submit" className="btn btn-primary" disabled={busy || text.trim().length < MIN_LENGTH}>{busy ? "읽는 중" : "비교하기"}</button>
        </form>
        <Examples items={EXAMPLES} disabled={busy} onPick={value => { setText(value); void send(value); }} />
      </div>
      <div ref={output} role="status">
        {error ? <p className="error-text">{error}</p>
          : result ? <StyleResult result={result} />
          : <div className="empty"><p>{busy ? "글을 읽고 있어요." : "글을 적거나 예시를 누르면 결과가 여기에 나와요."}</p></div>}
      </div>
    </div>
  );
}
