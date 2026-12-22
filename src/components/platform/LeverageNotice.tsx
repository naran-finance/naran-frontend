import { Link } from "react-router-dom";
import Notice from "../ui/Notice";

/** 지수가 5% 오르고 5% 내리기를 열흘 동안 되풀이했을 때 배수 상품이 떨어지는 폭(%) */
const swingLoss = (leverage: number) => ((1 - (1 - (0.05 * leverage) ** 2) ** 5) * 100).toFixed(1);

/** 레버리지, 인버스 상품의 주의 설명. 이름 바로 아래에 둔다. */
export default function LeverageNotice({ leverage, inferred }: { leverage: number; inferred: boolean }) {
  const times = Math.abs(leverage);
  const inverse = leverage < 0;
  const move = inverse
    ? `하루 움직인 방향과 반대로${times === 1 ? "" : ` ${times}배만큼`}`
    : `하루 움직인 폭의 ${times}배만큼`;
  return (
    <Notice tone="warn">
      <p><strong>기초지수가 {move} 움직이도록 만든 상품이에요.</strong>{inferred && " 배수는 상품 이름을 보고 추정했어요."}</p>
      <p>
        매일 새로 맞추기 때문에 여러 날 갖고 있으면 지수가 움직인 폭{inverse ? "을 뒤집은 값과" : `의 ${times}배와`} 달라져요.
        지수가 열흘 동안 5% 오르고 5% 내리기를 되풀이해 {swingLoss(1)}% 떨어지면, 이런 상품은 {inverse ? "오르지 않고 " : ""}약 {swingLoss(leverage)}% 떨어져요.{" "}
        <Link to="/guide/leverage-daily-reset">왜 그런지 읽기</Link>
      </p>
      {times >= 2 && <p>거래하려면 금융투자교육원의 사전교육을 듣고 증권사가 정한 기본예탁금을 채워야 해요. 자세한 조건은 거래하는 증권사에서 확인하세요.</p>}
    </Notice>
  );
}
