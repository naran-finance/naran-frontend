import { Link } from "react-router-dom";
import type { StyleCheckResponse } from "../../api/types";
import { conceptPath } from "../../lib/learnLinks";
import { gapMessage } from "../diagnosis/gap";
import { plain } from "../diagnosis/plain";
import { PROFILES } from "../diagnosis/profiles";
import ShareBars from "./ShareBars";
import "../../styles/models.css";

/** 글에서 읽은 성향과 관심사. 모델 실험실과 진단 결과 화면이 함께 쓴다. */
export default function StyleResult({ result }: { result: StyleCheckResponse }) {
  const { probabilities, tags, learningLinks } = result;
  const judged = result.status === "ESTIMATED";
  return (
    <div className="ml-result">
      <p className="ml-verdict">{judged ? `이 글은 ${result.estimatedProfileLabel}에 가까워요` : "이 글만으로는 판단하지 않았어요"}</p>
      <p>
        {judged
          ? gapMessage({ mismatch: result.mismatch, read: result.estimatedGrade ?? result.questionnaireGrade, asked: result.questionnaireGrade })
          : "손실을 얼마나 견딜 수 있는지, 돈이 언제 필요한지를 조금 더 적어 주세요."}
      </p>

      {Object.keys(probabilities).length > 0 && (
        <>
          <h3>성향마다 가까운 정도</h3>
          <ShareBars
            label="성향마다 가까운 정도"
            items={PROFILES.filter(profile => profile.type in probabilities).map(profile => ({
              name: profile.label,
              value: probabilities[profile.type],
              main: judged && profile.type === result.estimatedProfileType,
            }))}
          />
        </>
      )}

      {tags.length > 0 && (
        <>
          <h3>글에서 읽은 관심사</h3>
          <p>{tags.map(tag => `${plain(tag.label)} ${Math.round(tag.score * 100)}%`).join(", ")}</p>
        </>
      )}

      {learningLinks.length > 0 && (
        <>
          <h3>이어서 읽을 것</h3>
          <ul className="ml-next">
            {learningLinks.map(link => (
              <li key={link.code}>
                {plain(link.message)}
                <span>
                  {link.concepts.slice(0, 2).map(item => <Link key={item.slug} to={conceptPath(item.slug)}>{item.title}</Link>)}
                  {link.terms.slice(0, 2).map(item => <Link key={item.slug} to={`/glossary/${encodeURIComponent(item.slug)}`}>{item.title}(용어)</Link>)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
