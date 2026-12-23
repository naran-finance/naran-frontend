import { safetyApi, type ContentType } from "../../api/communitySafety";
import AskTwice from "./AskTwice";

/** 이 글을 쓴 사람을 차단한다. 회원 번호를 모르므로 글을 가리켜 요청한다. */
export default function BlockButton({ type, id, onBlocked }: { type: ContentType; id: string; onBlocked: () => void }) {
  return (
    <AskTwice
      label="차단"
      question="이 사람이 쓴 글, 댓글, 대화가 모두 보이지 않게 돼요. 설정에서 풀 수 있어요."
      onConfirm={async () => {
        await safetyApi.block(type, id);
        onBlocked();
      }}
    />
  );
}
