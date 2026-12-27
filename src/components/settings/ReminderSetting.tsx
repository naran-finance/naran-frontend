import { useState, type FormEvent } from "react";
import { reminderApi, type Reminder } from "../../api/reminder";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { FREQUENCIES, hourLabel, scheduleLabel, type MailFrequency } from "../../lib/mailFrequency";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

const DEFAULT_HOUR = 20;
const HOURS = Array.from({ length: 18 }, (_, index) => index + 6);

/** 오늘의 학습을 아직 안 한 날에만 보내는 메일. 메일을 보낼 수 없는 서버에서는 항목을 숨긴다. */
export default function ReminderSetting() {
  const { user } = useAuth();
  const { data, reload } = useLoad("reminder", reminderApi.get);
  const [open, setOpen] = useState(false);
  const { busy, error, setError, run } = useAction();
  if (!data?.available) return null;

  const change = async (action: () => Promise<Reminder>) => {
    if (!(await run(action))) return;
    setOpen(false);
    reload();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void change(() => reminderApi.turnOn(Number(form.get("hour")), form.get("frequency") as MailFrequency));
  };

  const usable = data.emailVerified || data.hour !== null;
  const note = usable ? "오늘의 학습을 아직 안 한 날에만 메일을 한 통 보내요. 광고는 보내지 않고, 메일에서 바로 끌 수 있어요."
    : user?.email ? "이메일을 확인하면 켤 수 있어요."
    : "이 계정에는 이메일이 없어서 알림 메일을 받을 수 없어요.";

  return (
    <SettingRow
      title="학습 알림"
      value={data.hour === null ? "꺼짐" : scheduleLabel(data.frequency, data.hour)}
      note={note}
      action={!open && usable && (
        <button type="button" className="btn btn-secondary btn-small" onClick={() => { setError(null); setOpen(true); }}>
          {data.hour === null ? "켜기" : "바꾸기"}
        </button>
      )}
    >
      {open && (
        <form className="set-form" onSubmit={submit} aria-busy={busy}>
          <label>
            <span className="field-label">받을 시각</span>
            <select className="field-input" name="hour" defaultValue={data.hour ?? DEFAULT_HOUR}>
              {HOURS.map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
            </select>
          </label>
          <label>
            <span className="field-label">얼마나 자주</span>
            <select className="field-input" name="frequency" defaultValue={data.frequency ?? "DAILY"}>
              {FREQUENCIES.map(item => <option key={item.value} value={item.value}>{item.value === "DAILY" ? item.label : `${item.label}(${item.days})`}</option>)}
            </select>
          </label>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="set-actions">
            <button className="btn btn-primary btn-small" type="submit" disabled={busy}>{busy ? "저장하는 중…" : "저장"}</button>
            {data.hour !== null && <button className="btn btn-secondary btn-small" type="button" disabled={busy} onClick={() => void change(reminderApi.turnOff)}>끄기</button>}
            <button className="btn btn-secondary btn-small" type="button" disabled={busy} onClick={() => setOpen(false)}>취소</button>
          </div>
        </form>
      )}
    </SettingRow>
  );
}
