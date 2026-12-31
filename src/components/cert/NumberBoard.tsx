export type CellState = "open" | "answered" | "correct" | "wrong";

const SPOKEN: Record<CellState, string> = { open: "안 풂", answered: "답함", correct: "맞음", wrong: "틀림" };

/** 문제 번호를 눌러 옮겨 가는 표. first는 첫 칸의 자리로, 모의고사처럼 과목마다 나눠 그릴 때 쓴다. */
export default function NumberBoard({ label, cells, current, first = 0, onPick }: {
  label: string;
  cells: CellState[];
  current: number;
  first?: number;
  onPick: (index: number) => void;
}) {
  return (
    <ul className="ct-board" aria-label={label}>
      {cells.map((state, position) => {
        const index = first + position;
        return (
          <li key={index}>
            <button
              type="button"
              className={`ct-cell is-${state}`}
              aria-label={`문제 ${index + 1}, ${SPOKEN[state]}`}
              aria-current={index === current ? "step" : undefined}
              onClick={() => onPick(index)}
            >
              {index + 1}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
