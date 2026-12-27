import { useState } from "react";
import type { SceneInfo } from "../api/scenes";
import { readTerms, startTerms, termFields, termProblem, type Terms } from "../lib/scene";

const keyOf = (scene: SceneInfo) => `naran.scene.${scene.id}`;

/** 금액과 비용. 이 브라우저에만 남기고, 저장소를 쓸 수 없어도 계산은 된다. */
export function useSceneTerms(scene: SceneInfo) {
  const [terms, setTerms] = useState<Terms>(() => {
    try {
      return readTerms(localStorage.getItem(keyOf(scene)), scene.kind);
    } catch {
      return startTerms(scene.kind);
    }
  });
  function change(next: Terms) {
    setTerms(next);
    try {
      localStorage.setItem(keyOf(scene), JSON.stringify(next));
    } catch {
      /* 남기지 못하면 다음에 처음 값으로 열릴 뿐이다. */
    }
  }
  const valid = termFields(scene.kind).every(field => termProblem(field, terms[field.id]) === null);
  return { terms, change, valid };
}
