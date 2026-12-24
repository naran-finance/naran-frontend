import { useId } from "react";
import { Link } from "react-router-dom";
import { topicsApi, type TopicSummary } from "../../api/communityTopics";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";
import { topicAskHref, topicHeading, topicListHref, topicPostHref, type TopicType } from "../../lib/communityTopic";
import { whenLabel } from "../../lib/day";
import Icon from "../Icon";
import "../../styles/community-topic.css";

interface Props {
  type: TopicType;
  /** 개념 slug, 용어 slug, 투운사 문항 ID, 과정 id */
  topicKey: string;
  /** 화면에 보이는 주제 이름. 링크를 소리로 읽을 때 무엇의 질문인지 알린다. */
  label: string;
  /** 끼워 넣는 화면의 제목 단계에 맞춘다. 크기는 같다. */
  heading?: "h2" | "h3" | "h4";
}

/**
 * 배우는 화면에 끼워 넣는 "이 주제의 질문" 칸. 그 주제에 묶인 최근 글 세 줄과 질문하기 단추를 보여 준다.
 * 종류, 키, 이름만 주면 혼자 읽고 그린다. 서버에 없는 주제면 아무것도 그리지 않는다.
 */
export default function TopicThread(props: Props) {
  const { user, checkingSession } = useAuth();
  const { type, topicKey } = props;
  // 차단하거나 신고한 글은 세지 않으므로 누가 보는지 정해진 뒤에 읽고, 로그인하거나 나가면 다시 읽는다.
  const { data, failed } = useLoad(checkingSession ? null : `${type}/${topicKey}/${user?.id ?? ""}`, () => topicsApi.summary({ type, key: topicKey }));
  if (data === "missing") return null;
  return <TopicThreadView {...props} summary={data} failed={failed} />;
}

/** 읽어 온 것을 그리기만 한다. summary가 null이면 아직 읽는 중이다. */
export function TopicThreadView({ type, topicKey, label, heading: Heading = "h2", summary, failed = false }: Props & {
  summary: Pick<TopicSummary, "total" | "recent"> | null;
  failed?: boolean;
}) {
  const { user, checkingSession } = useAuth();
  const id = useId();
  const topic = { type, key: topicKey };
  const askHref = topicAskHref(topic);
  // 로그인하지 않았으면 로그인하고 나서 이 주제가 묶인 글쓰기로 돌아온다.
  const ask = user || checkingSession
    ? <Link className="btn btn-secondary btn-small" to={askHref}>이 내용 질문하기</Link>
    : <Link className="btn btn-secondary btn-small" to="/login" state={{ from: askHref }}>이 내용 질문하기</Link>;
  const total = summary?.total ?? 0;

  return (
    <section className="cm-thread" aria-labelledby={id}>
      <div className="section-head">
        <Heading id={id}>{topicHeading(type, total)}</Heading>
        {total > 0 && (
          <Link className="section-more" to={topicListHref(topic)} aria-label={`${label} 질문 모두 보기`}>모두 보기<Icon name="next" size={16} /></Link>
        )}
      </div>
      {summary && summary.recent.length > 0 && (
        <ul className="rows">
          {summary.recent.map(line => (
            <li key={line.id}>
              <Link to={topicPostHref(topic, line.id)}>
                <strong>{line.title}</strong>
                <span>
                  {line.commentCount > 0 && `댓글 ${line.commentCount.toLocaleString("ko-KR")}`}
                  <time dateTime={line.createdAt}>{whenLabel(line.createdAt)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="cm-thread-foot">
        {summary && total === 0 && <p>아직 질문이 없어요. 첫 질문을 남겨 보세요.</p>}
        {!summary && failed && <p>질문을 불러오지 못했어요.</p>}
        {ask}
      </div>
    </section>
  );
}
