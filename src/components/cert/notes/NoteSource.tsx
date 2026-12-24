import { Link, useLocation } from "react-router-dom";
import { dayOf } from "../certText";

/** 누가 정리했고 검수를 받았는지, 어느 때 법령을 따르는지. 문제 화면의 안내(SourceNote)와 같은 자리, 같은 모양이다. */
export default function NoteSource({ reviewed, lawStandardNotice, checkedOn }: { reviewed: boolean; lawStandardNotice: string; checkedOn: string }) {
  const { pathname } = useLocation();
  return (
    <details className="fold ct-source">
      <summary>직접 정리한 내용이에요. {reviewed ? "전문가 검수를 마쳤어요." : "전문가 검수는 아직 받지 않았어요."}</summary>
      <p>{lawStandardNotice}</p>
      <p>항목마다 근거로 삼은 조문과 자료를 붙였어요. 근거는 {dayOf(checkedOn)}에 원문과 마지막으로 대조했어요. 어떤 자료를 썼는지는 <Link to="/academy/cert-lab?tab=sources">근거 자료</Link>에서 볼 수 있어요.</p>
      <p>틀린 곳이 보이면 <Link to="/feedback" state={{ from: pathname }}>의견 보내기</Link>로 알려 주세요.</p>
    </details>
  );
}
