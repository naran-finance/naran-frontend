import { api } from "../api/client";
import { coursesApi, type CourseCard } from "../api/courses";
import { fundsApi } from "../api/funds";
import type { LearningTreeNode } from "../api/types";
import { ACCOUNT, SECTIONS, SERVICE, shownPages, type NavData } from "../content/nav";
import { certNotesApi } from "../api/certNotes";
import { NOTES_PATH, searchHits } from "./certNotes";
import { conceptPath, coursePath } from "./learnLinks";
import { TOOLS_PATH, findTools, toolPath } from "./tools/list";

export interface SearchHit { to: string; title: string; note: string; /** 이름과 설명에 없지만 찾을 때 치는 말 */ words?: string[] }
export interface SearchGroup { label: string; hits: SearchHit[]; more?: { to: string; label: string } }

const LIMIT = 5;
let concepts: Promise<LearningTreeNode[]> | null = null;
let courses: Promise<CourseCard[]> | null = null;

function loadConcepts(): Promise<LearningTreeNode[]> {
  concepts ??= api.getLearningTree()
    .then(tree => {
      const flat: LearningTreeNode[] = [];
      const walk = (node: LearningTreeNode) => { flat.push(node); node.children.forEach(walk); };
      tree.roots.forEach(walk);
      return flat;
    })
    .catch(error => { concepts = null; throw error; });
  return concepts;
}

/** 과정 목록에 보이는 주제별 과정과 입문 경로. 성향별 교과서는 내게 맞춘 순서 화면에서만 본다. */
function loadCourses(): Promise<CourseCard[]> {
  courses ??= coursesApi.list()
    .then(list => list.courses.filter(course => course.kind !== "ROADMAP"))
    .catch(error => { courses = null; throw error; });
  return courses;
}

/** 제목이 딱 맞는 것, 제목 앞이 맞는 것, 제목에 든 것, 설명에 든 것 순서. 띄어쓰기는 무시한다. */
const plain = (text: string) => text.toLowerCase().replace(/\s+/g, "");
function score(hit: SearchHit, needle: string): number {
  const title = plain(hit.title);
  if (title === needle) return 0;
  if (title.startsWith(needle)) return 1;
  if (title.includes(needle)) return 2;
  return [hit.note, ...(hit.words ?? [])].some(text => plain(text).includes(needle)) ? 3 : 4;
}
const best = (hits: SearchHit[], needle: string, keepAll = false) => hits
  .map(hit => ({ hit, rank: score(hit, needle) }))
  .filter(item => keepAll || item.rank < 4)
  .sort((a, b) => a.rank - b.rank)
  .slice(0, LIMIT)
  .map(item => item.hit);

/**
 * 화면, 용어, 계산기, 과정, 개념, 투운사 정리와 공식, 상품, 글을 한 번에 찾는다. 하나가 실패해도 나머지는 보여 준다.
 * 실제 상품 자료가 없으면(data.funds가 거짓) 상품은 찾지 않고, 메뉴에서 뺀 화면도 결과에 넣지 않는다.
 */
export async function searchSite(query: string, data: NavData = { funds: false }): Promise<{ groups: SearchGroup[]; partial: boolean }> {
  const q = query.trim();
  const needle = plain(q);
  const [terms, tree, paths, funds, guides, notes] = await Promise.allSettled([
    api.getGlossaryTerms({ q }),
    loadConcepts(),
    loadCourses(),
    data.funds ? fundsApi.list({ q, size: LIMIT }) : null,
    import("../content/guides"),
    certNotesApi.search(q),
  ]);
  const pages = [...SECTIONS, ACCOUNT, SERVICE].flatMap(section => shownPages(section, data));
  const groups: SearchGroup[] = [
    { label: "화면", hits: best(pages.map(page => ({ to: page.to, title: page.label, note: page.desc, words: page.words })), needle) },
    {
      label: "용어",
      hits: terms.status === "fulfilled"
        ? best(terms.value.terms.map(term => ({ to: `/glossary/${term.slug}`, title: term.term, note: term.definition })), needle, true) : [],
      more: { to: `/glossary?q=${encodeURIComponent(q)}`, label: "용어 사전에서 더 보기" },
    },
    {
      // 계산기는 이름 말고도 "세후 이자", "원리금균등" 같은 다른 말로 찾는다. 목록이 앱 안에 있어 서버 없이도 나온다.
      label: "계산기",
      hits: findTools(q).slice(0, LIMIT).map(tool => ({ to: toolPath(tool.id), title: tool.name, note: tool.short })),
      more: { to: `${TOOLS_PATH}?q=${encodeURIComponent(q)}`, label: "계산기 모음에서 더 보기" },
    },
    {
      label: "과정",
      hits: paths.status === "fulfilled"
        ? best(paths.value.map(course => ({ to: coursePath(course.id), title: course.title, note: course.summary })), needle) : [],
    },
    {
      label: "개념",
      hits: tree.status === "fulfilled"
        ? best(tree.value.map(node => ({ to: conceptPath(node.slug), title: node.title, note: node.summary })), needle) : [],
    },
    {
      label: "투운사 정리와 공식",
      hits: notes.status === "fulfilled" ? searchHits(notes.value.hits, LIMIT) : [],
      more: { to: `${NOTES_PATH}?q=${encodeURIComponent(q)}`, label: "핵심 정리에서 더 보기" },
    },
    {
      label: "ETF와 펀드",
      hits: funds.status === "fulfilled" && funds.value
        ? funds.value.items.map(fund => ({
          to: `/funds/${fund.code}`, title: fund.name,
          note: [fund.sample ? "예시 상품" : null, fund.manager, fund.category.label].filter(Boolean).join(", "),
        })) : [],
      more: { to: `/funds?q=${encodeURIComponent(q)}`, label: "상품 찾기에서 더 보기" },
    },
    {
      label: "읽을거리",
      hits: guides.status === "fulfilled"
        ? best(guides.value.GUIDES.map(guide => ({ to: `/guide/${guide.slug}`, title: guide.title, note: guide.lead })), needle) : [],
    },
  ];
  return {
    groups: groups.filter(group => group.hits.length > 0),
    partial: [terms, tree, paths, funds, guides, notes].some(result => result.status === "rejected"),
  };
}
