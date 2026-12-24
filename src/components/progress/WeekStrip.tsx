import type { ProgressSummary } from "../../api/progress";
import { weekCells } from "../../lib/progress";
import Icon from "../Icon";
import "../../styles/progress.css";

/** 이번 주 월요일부터 일요일까지 일곱 칸. 도토리를 얻은 날은 채우고 오늘은 테두리로 알린다. */
export default function WeekStrip({ week, today }: { week: ProgressSummary["week"]; today: string }) {
  return (
    <ol className="week-strip" aria-label={`이번 주 학습한 날, 목표 ${week.goalDays}일 가운데 ${week.doneDays}일`}>
      {weekCells(week.days, today).map(cell => (
        <li key={cell.date} className={`${cell.done ? "is-done" : ""}${cell.today ? " is-today" : ""}${cell.future ? " is-future" : ""}`.trim() || undefined}>
          <span aria-hidden="true">{cell.label}</span>
          <i aria-hidden="true">{cell.done && <Icon name="check" size={16} />}</i>
          <span className="sr-only">
            {cell.label}요일{cell.today ? ", 오늘" : ""}, {cell.done ? "학습함" : cell.future ? "아직 오지 않음" : cell.today ? "아직 안 함" : "쉼"}
          </span>
        </li>
      ))}
    </ol>
  );
}
