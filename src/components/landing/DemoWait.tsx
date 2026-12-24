import { Skeleton } from "../Skeleton";

/** 체험 카드가 열리기 전의 자리. 높이는 카드가 미리 잡고 있다. */
export default function DemoWait() {
  return (
    <div aria-hidden="true">
      <Skeleton width={140} height={18} />
      <Skeleton width="72%" height={26} style={{ marginTop: 22 }} />
      {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={50} style={{ marginTop: 10 }} />)}
    </div>
  );
}
