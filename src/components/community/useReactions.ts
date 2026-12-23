import { useState } from "react";
import { api, type CommunityReactionItem } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";

export type ReactionState = ReturnType<typeof useReactions>;

/** 글, 댓글, 대화 하나에 달린 반응. 누르면 서버가 돌려준 수를 바로 보여 주고, 새 자료가 오면 그것을 따른다. */
export function useReactions(targetType: "POST" | "COMMENT" | "CHAT", targetId: string, reactions: CommunityReactionItem[], onChanged?: () => void) {
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [picking, setPicking] = useState(false);
  const [mine, setMine] = useState<{ from: CommunityReactionItem[]; now: CommunityReactionItem[] } | null>(null);

  const toggle = (emoticonCode: string) => void run(async () => {
    const result = await api.toggleCommunityReaction({ targetType, targetId, emoticonCode });
    setMine({ from: reactions, now: result.reactions });
    setPicking(false);
    onChanged?.();
  });

  return { shown: mine?.from === reactions ? mine.now : reactions, canReact: user !== null, picking, setPicking, toggle, busy, error };
}
