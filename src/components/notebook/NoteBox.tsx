import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { notebookApi } from "../../api/notebook";
import { useAuth } from "../../context/AuthContext";
import { draftPlace } from "../../lib/noteDraft";
import { NOTE_MAX, NoteWriter, joinNotes, type Note, type NoteView } from "../../lib/noteWriter";
import { studyId, type StudyRef } from "../../lib/studyItem";
import LoadError from "../LoadError";
import { Skeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import "../../styles/notebook.css";

interface Props {
  type: StudyRef["type"];
  itemKey: string;
  /** 끼워 넣는 화면의 제목 단계에 맞춘다. 크기는 같다. */
  heading?: "h2" | "h3";
  /** 제목 오른쪽에 놓을 것(책갈피 단추) */
  children?: ReactNode;
}

/** 배우는 화면에 끼워 넣는 메모. 쓰면 저절로 저장되고 나만 본다. 비회원에게는 로그인하는 길만 보여 준다. */
export default function NoteBox({ type, itemKey, heading: Heading = "h2", children }: Props) {
  const { user, checkingSession } = useAuth();
  const { pathname, search } = useLocation();
  const id = useId();
  return (
    <section className="nb-note" aria-labelledby={id}>
      <div className="section-head">
        <Heading id={id}>내 메모</Heading>
        {children}
      </div>
      {user ? <NoteEditor key={`${user.id}/${type}/${itemKey}`} owner={user.id} type={type} itemKey={itemKey} labelledBy={id} />
        : !checkingSession && (
          <p className="nb-guest">가입하면 여기에 메모를 남길 수 있어요. 메모는 나만 봐요. <Link to="/login" state={{ from: pathname + search }}>로그인하고 메모 쓰기</Link></p>
        )}
    </section>
  );
}

/** 쓰는 칸과 저장 상태. 내 노트에서도 이 칸으로 고친다. */
export function NoteEditor({ owner, type, itemKey, labelledBy, onSaved }: {
  owner: string;
  type: StudyRef["type"];
  itemKey: string;
  labelledBy: string;
  /** 저장할 때마다 부른다. 지웠으면 null이다. 화면을 떠난 뒤에도 불릴 수 있고, 처음 받은 함수만 쓴다. */
  onSaved?: (note: Note | null) => void;
}) {
  const [writer] = useState(() => {
    const ref = { type, key: itemKey };
    return new NoteWriter({
      load: () => notebookApi.note(ref),
      save: async (body, version, leaving) => {
        const result = await notebookApi.saveNote(ref, body, version, leaving);
        if (result !== "conflict") onSaved?.(result);
        return result;
      },
    }, draftPlace(() => localStorage, `${owner}/${studyId(ref)}`));
  });
  const view = useSyncExternalStore(writer.subscribe, writer.current);

  useEffect(() => {
    void writer.open();
    const leave = () => { if (document.visibilityState === "hidden") void writer.save(true); };
    const retry = () => void writer.save();
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("online", retry);
    return () => {
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("online", retry);
      void writer.save(true);
    };
  }, [writer]);

  if (view.status === "loading") return <Skeleton height={96} radius={8} />;
  if (view.status === "unread") return <LoadError message="메모를 불러오지 못했어요." onRetry={() => void writer.open()} />;
  if (view.status === "conflict") return <Conflict view={view} onPick={body => void writer.settle(body)} />;
  return (
    <>
      <textarea
        className="field-input"
        aria-labelledby={labelledBy}
        value={view.body}
        maxLength={NOTE_MAX}
        rows={3}
        placeholder="기억하고 싶은 것을 내 말로 적어 보세요."
        onChange={event => writer.write(event.target.value)}
      />
      <div className="nb-foot">
        <span>나만 볼 수 있어요.</span>
        <State view={view} onRetry={() => void writer.save()} />
        {view.body.length > 0 && <span className="nb-count">{view.body.length.toLocaleString("ko-KR")} / {NOTE_MAX.toLocaleString("ko-KR")}자</span>}
      </div>
    </>
  );
}

function State({ view, onRetry }: { view: NoteView; onRetry: () => void }) {
  if (view.status === "failed") {
    return (
      <span className="nb-failed" role="alert">
        저장하지 못했어요. {view.kept ? "쓴 글은 이 기기에 남겨 두었어요." : "이 화면을 닫으면 쓴 글이 사라져요."}{" "}
        <button type="button" onClick={onRetry}>다시 저장</button>
      </span>
    );
  }
  return <span role="status">{view.status === "saving" ? "저장하는 중" : view.status === "saved" ? "저장했어요" : ""}</span>;
}

/** 다른 기기에서 고친 것과 부딪쳤을 때. 고르기 전에는 어느 쪽도 덮어쓰지 않는다. */
function Conflict({ view, onPick }: { view: NoteView; onPick: (body: string) => void }) {
  const other = view.other ?? "";
  const both = joinNotes(other, view.body);
  return (
    <div className="nb-conflict">
      <Notice tone="warn">다른 기기에서 이 메모를 고쳤어요. 어느 글로 남길지 골라 주세요. 고를 때까지 두 글 모두 그대로 있어요.</Notice>
      <div>
        <section>
          <h4>이 기기에서 쓴 글</h4>
          <p>{view.body.trim() ? view.body : "글을 모두 지웠어요."}</p>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => onPick(view.body)}>이 기기 글로 남기기</button>
        </section>
        <section>
          <h4>다른 기기에서 고친 글</h4>
          <p>{other.trim() ? other : "메모를 지웠어요."}</p>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => onPick(other)}>다른 기기 글로 남기기</button>
        </section>
      </div>
      {view.body.trim() !== "" && other.trim() !== "" && (both.length <= NOTE_MAX
        ? <button type="button" className="btn btn-primary btn-small" onClick={() => onPick(both)}>두 글을 이어서 남기기</button>
        : <p className="nb-guest">두 글을 이으면 {NOTE_MAX.toLocaleString("ko-KR")}자를 넘어서 하나만 고를 수 있어요.</p>)}
    </div>
  );
}
