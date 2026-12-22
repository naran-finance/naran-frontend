import { useState } from "react";
import { Link } from "react-router-dom";
import type { LearningTreeNode } from "../api/types";
import Icon from "./Icon";

const matches = (node: LearningTreeNode, word: string): boolean =>
  node.title.toLowerCase().includes(word) || node.summary.toLowerCase().includes(word) || node.children.some(child => matches(child, word));

const holds = (node: LearningTreeNode, slug: string): boolean =>
  node.slug === slug || node.children.some(child => holds(child, slug));

/** 개념 목록. 읽는 개념이 든 가지는 저절로 펼치고, 찾는 말이 있으면 맞는 가지만 펼쳐 보여 준다. */
export default function ConceptTree({ roots, selected }: { roots: LearningTreeNode[]; selected: string }) {
  const [query, setQuery] = useState("");
  const word = query.trim().toLowerCase();
  const shown = word ? roots.filter(root => matches(root, word)) : roots;
  return (
    <>
      <input
        className="field-input"
        type="search"
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="개념 찾기"
        aria-label="개념 찾기"
      />
      <nav aria-label="개념 목록">
        {shown.length === 0 && <p className="tree-none">‘{query.trim()}’에 맞는 개념이 없어요.</p>}
        <ul className="tree">
          {shown.map(root => <Branch key={root.slug} node={root} selected={selected} word={word} />)}
        </ul>
      </nav>
    </>
  );
}

function Branch({ node, selected, word }: { node: LearningTreeNode; selected: string; word: string }) {
  // 사용자가 직접 접거나 편 것만 기억하고, 그 전에는 읽는 개념이 있는 가지를 편다.
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = word !== "" || (choice ?? (node.level === 1 || holds(node, selected)));
  const children = word ? node.children.filter(child => matches(child, word)) : node.children;
  const here = node.slug === selected;
  return (
    <li>
      <div className={`tree-row${here ? " is-here" : ""}`}>
        <Link to={`/learn?concept=${encodeURIComponent(node.slug)}`} aria-current={here ? "page" : undefined}>{node.title}</Link>
        {children.length > 0 && (
          <button type="button" aria-expanded={open} aria-label={`${node.title}에 딸린 개념 ${open ? "접기" : "펼치기"}`} onClick={() => setChoice(!open)}>
            <Icon name="down" size={18} />
          </button>
        )}
      </div>
      {open && children.length > 0 && (
        <ul>{children.map(child => <Branch key={child.slug} node={child} selected={selected} word={word} />)}</ul>
      )}
    </li>
  );
}
