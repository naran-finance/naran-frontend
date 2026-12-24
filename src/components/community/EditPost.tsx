import { useState } from "react";
import { Link } from "react-router-dom";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import LeaveGuard from "../ui/LeaveGuard";
import PageHead from "../ui/PageHead";
import PostForm from "./PostForm";
import { draftOf, loadPost, type Draft } from "./community";

/** 올린 글 고치기. 지금 내용을 불러와 글쓰기와 같은 칸에 채운다. */
export default function EditPost({ id, postUrl, onSave }: { id: string; postUrl: string; onSave: (values: Draft) => Promise<void> }) {
  const { data, failed, reload } = useLoad(id, () => loadPost(id, 1));
  const [changed, setChanged] = useState<Draft | null>(null);
  const back = { to: postUrl, label: "글로 돌아가기" };

  if (data && data !== "missing" && data.post.isMine && !data.post.hidden) {
    return (
      <>
        <LeaveGuard when={changed !== null} />
        <PostForm editing draft={changed ?? draftOf(data.post)} topic={data.post.topic} onDraft={setChanged} back={back} onSave={onSave} />
      </>
    );
  }
  return (
    <>
      <PageHead title="글 고치기" back={back} />
      {data ? (
        <div className="empty">
          <p>고칠 수 없는 글이에요. 내가 쓴 글만 고칠 수 있고, 가려진 글은 고칠 수 없어요.</p>
          <Link className="btn btn-primary" to={postUrl}>글로 돌아가기</Link>
        </div>
      ) : failed ? <LoadError message="글을 불러오지 못했어요." onRetry={reload} /> : <PageSkeleton variant="article" label="글을 불러오는 중입니다" />}
    </>
  );
}
