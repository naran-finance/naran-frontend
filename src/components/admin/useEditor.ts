import { useState } from "react";
import { useAction } from "../../hooks/useAction";

/**
 * 항목 하나를 고치는 동안의 상태. 서버가 돌려준 내용(item)과 적고 있는 내용(form)을 견줘 저장할 것이 있는지 안다.
 * @param given     처음 받은 항목. 다른 항목을 고칠 때는 key를 바꿔 새로 시작한다.
 * @param toForm    항목을 입력칸 모양으로 바꾸는 함수
 * @param onChanged 서버 내용이 바뀌면 서버가 돌려준 항목과 함께 알린다. 화면이 목록을 다시 읽는다.
 */
export function useEditor<Item, Form extends object>(given: Item, toForm: (item: Item) => Form, onChanged: (item: Item) => void) {
  const [item, setItem] = useState(given);
  const [form, setForm] = useState(() => toForm(given));
  const [done, setDone] = useState<string | null>(null);
  const { busy, error, setError, run } = useAction();
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(item));

  const change = (update: (before: Form) => Form) => {
    setForm(update);
    setDone(null);
    setError(null);
  };
  const set = <Name extends keyof Form>(name: Name, value: Form[Name]) => change(before => ({ ...before, [name]: value }));

  /** 저장, 게시처럼 바뀐 항목을 돌려받는 일. 끝나면 입력칸도 서버 내용으로 맞춘다. */
  const act = (job: () => Promise<Item>, message: string) => {
    setDone(null);
    void run(async () => {
      const next = await job();
      setItem(next);
      setForm(toForm(next));
      setDone(message);
      onChanged(next);
    });
  };

  return { item, form, dirty, busy, error, done, setError, set, change, act };
}
