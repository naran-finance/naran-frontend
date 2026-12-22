import { useSearchParams } from "react-router-dom";
import Segmented from "../ui/Segmented";
import FuturesGame from "./FuturesGame";
import LeverageGame from "./LeverageGame";
import OptionGame from "./OptionGame";

type Game = "futures" | "options" | "leverage";
const GAMES: { value: Game; label: string }[] = [
  { value: "futures", label: "선물 손익" },
  { value: "options", label: "옵션 손익" },
  { value: "leverage", label: "레버리지 10일" },
];

/** 숫자를 직접 움직여 파생상품의 손익을 확인하는 계산 셋. 고른 것은 주소(?game=)에 있다. */
export default function MiniGames() {
  const [params, setParams] = useSearchParams();
  const game = GAMES.find(item => item.value === params.get("game"))?.value ?? "futures";
  return (
    <div className="ac-games">
      <Segmented
        label="미니게임 고르기"
        options={GAMES}
        value={game}
        onChange={value => setParams(before => {
          const next = new URLSearchParams(before);
          next.set("game", value);
          return next;
        }, { replace: true })}
      />
      {game === "futures" ? <FuturesGame /> : game === "options" ? <OptionGame /> : <LeverageGame />}
    </div>
  );
}
