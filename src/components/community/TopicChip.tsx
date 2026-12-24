import { Link } from "react-router-dom";
import { topicHref, topicKind, type TopicType } from "../../lib/communityTopic";
import Tag from "../ui/Tag";
import "../../styles/community-topic.css";

/**
 * 글이 묶인 주제. "용어 ETF"처럼 어디서 배운 내용인지와 이름을 함께 보여 준다.
 * 누르면 그 내용을 배우는 화면으로 간다. 쓰는 중인 글처럼 자리를 뜨면 안 되는 곳에서는 plain으로 링크 없이 쓴다.
 */
export default function TopicChip({ topic, plain = false }: {
  topic: { type: TopicType; key: string; label: string };
  plain?: boolean;
}) {
  const chip = (
    <Tag>
      <span className="cm-topic-kind">{topicKind(topic.type)}</span>
      <span className="cm-topic-name">{topic.label}</span>
    </Tag>
  );
  return plain ? <span className="cm-topic">{chip}</span> : <Link className="cm-topic" to={topicHref(topic)}>{chip}</Link>;
}
