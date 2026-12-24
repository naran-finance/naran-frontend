import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";
import { loadPosts, type PostFilter } from "./community";

export type Posts = ReturnType<typeof usePosts>;

/** 조건에 맞는 글 목록. 더 보기를 누르면 보던 글을 둔 채 한 쪽씩 늘린다. */
export function usePosts(filter: PostFilter, enabled: boolean) {
  const { user } = useAuth();
  // 로그인하거나 나가면 내 글 표시와 볼 수 있는 글이 달라져 처음부터 다시 읽는다.
  const key = `${user?.id ?? ""}/${filter.mine}/${filter.category}/${filter.sort}/${filter.topic?.type ?? ""}/${filter.topic?.key ?? ""}/${filter.q}`;
  const [asked, setAsked] = useState({ key, pages: 1 });
  const [gone, setGone] = useState<string[]>([]);
  const pages = asked.key === key ? asked.pages : 1;
  const { data, failed, reload } = useLoad(enabled ? key : null, () => loadPosts(filter, pages));
  const items = data?.items.filter(post => !gone.includes(post.id)) ?? [];

  return {
    data: data && { ...data, items, total: data.total - (data.items.length - items.length) },
    failed,
    reload,
    /** 지웠거나 신고, 차단한 글은 목록을 다시 읽기 전에 바로 걷어 낸다. */
    forget: (id: string) => { setGone(ids => [...ids, id]); reload(); },
    more: () => { setAsked({ key, pages: pages + 1 }); reload(); },
    loadingMore: data !== null && data.pages < pages && !failed,
  };
}
