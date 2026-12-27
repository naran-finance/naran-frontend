import type { DraftPlace } from "./noteDraft.ts";

/** 서버가 받는 글자 수(StudyItem.NOTE_MAX) */
export const NOTE_MAX = 2000;
/** 멈추고 이만큼 지나면 저장한다. */
export const PAUSE_MS = 1000;

export interface Note { body: string; version: string; updatedAt: string }

/** 서버에 둔 메모. 다른 기기에서 고친 것과 부딪치면 save가 "conflict"를 준다. */
export interface NotePlace {
  load: () => Promise<Note | null>;
  save: (body: string, version: string | null, leaving: boolean) => Promise<Note | null | "conflict">;
}

export type NoteStatus = "loading" | "unread" | "idle" | "typing" | "saving" | "saved" | "failed" | "conflict";

export interface NoteView {
  status: NoteStatus;
  body: string;
  /** 부딪쳤을 때 다른 기기에서 고친 글. 지웠으면 빈 글이다. */
  other: string | null;
  /** 저장하지 못한 글을 이 기기에 남겼는지 */
  kept: boolean;
}

interface Clock {
  set: (run: () => void, ms: number) => unknown;
  clear: (id: unknown) => void;
}

const CLOCK: Clock = { set: (run, ms) => setTimeout(run, ms), clear: id => clearTimeout(id as number) };

/** 두 글을 다 남긴다. 다른 기기의 글이 먼저 온다. */
export const joinNotes = (other: string, mine: string) => [other.trimEnd(), mine.trimStart()].filter(Boolean).join("\n\n");

/**
 * 메모 하나를 쓰는 동안의 일. 멈추고 1초 뒤에 저장하고, 쓰는 글은 저장될 때까지 이 기기에도 남긴다.
 * 다른 기기에서 고친 것과 부딪치면 저장을 멈추고 두 글을 다 보여 준 뒤 사용자가 고른 대로 저장한다.
 */
export class NoteWriter {
  private readonly place: NotePlace;
  private readonly draft: DraftPlace;
  private readonly clock: Clock;
  private view: NoteView = { status: "loading", body: "", other: null, kept: false };
  /** 서버에 있다고 아는 메모 */
  private server: Note | null = null;
  private timer: unknown = null;
  private saving: Promise<void> | null = null;
  private listeners = new Set<() => void>();

  constructor(place: NotePlace, draft: DraftPlace, clock: Clock = CLOCK) {
    this.place = place;
    this.draft = draft;
    this.clock = clock;
  }

  readonly current = (): NoteView => this.view;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  /** 서버의 메모를 읽고, 지난번에 저장하지 못한 글이 남아 있으면 이어서 저장한다. */
  async open(): Promise<void> {
    this.show({ status: "loading" });
    try {
      this.server = await this.place.load();
    } catch {
      this.show({ status: "unread" });
      return;
    }
    const left = this.draft.read();
    const body = this.server?.body ?? "";
    if (left === null || left.body === body) {
      this.draft.write(null);
      this.show({ status: "idle", body, other: null, kept: false });
    } else if (left.base === (this.server?.version ?? null)) {
      this.show({ status: "typing", body: left.body, other: null, kept: true });
      await this.save();
    } else {
      this.show({ status: "conflict", body: left.body, other: body, kept: true });
    }
  }

  write(body: string): void {
    const { status } = this.view;
    if (status === "loading" || status === "unread") return;
    const kept = this.keep(body);
    // 부딪친 동안에는 고르기 전까지 저장하지 않는다. 쓰던 글만 이 기기에 남긴다.
    if (status === "conflict") return this.show({ body, kept });
    this.show({ status: status === "saving" ? "saving" : "typing", body, kept });
    this.wait();
  }

  /** 지금 저장한다. 화면을 떠날 때(leaving)는 창이 닫혀도 요청이 끝까지 가게 한다. */
  save(leaving = false): Promise<void> {
    this.stop();
    if (this.saving) return this.saving;
    if (!this.dirty() || !["typing", "failed"].includes(this.view.status)) return Promise.resolve();
    this.saving = this.send(leaving).finally(() => { this.saving = null; });
    return this.saving;
  }

  /** 부딪쳤을 때 고른 글로 저장한다. 다른 기기의 글을 고르면 이 기기에 남긴 글은 지운다. */
  async settle(body: string): Promise<void> {
    if (this.view.status !== "conflict") return;
    const same = body === (this.server?.body ?? "");
    if (same) this.draft.write(null);
    this.show({ status: same ? "saved" : "typing", body, other: null, kept: false });
    if (!same) this.show({ kept: this.keep(body) });
    if (!same) await this.save();
  }

  private dirty(): boolean {
    return this.view.body !== (this.server?.body ?? "");
  }

  private keep(body: string): boolean {
    // 부딪친 글은 어느 version과도 같지 않은 바탕으로 남긴다. 화면을 닫았다 열어도 다시 부딪친 것으로 보여 주려는 것이다.
    return this.draft.write({ body, base: this.view.status === "conflict" ? "" : this.server?.version ?? null });
  }

  private wait() {
    this.stop();
    this.timer = this.clock.set(() => void this.save(), PAUSE_MS);
  }

  private stop() {
    if (this.timer !== null) this.clock.clear(this.timer);
    this.timer = null;
  }

  private async send(leaving: boolean): Promise<void> {
    const sent = this.view.body;
    this.show({ status: "saving" });
    let result: Note | null | "conflict";
    try {
      result = await this.place.save(sent, this.server?.version ?? null, leaving);
      if (result === "conflict") {
        const latest = await this.place.load();
        this.server = latest;
        this.stop();
        if (latest?.body === this.view.body) result = latest;
        else {
          this.show({ status: "conflict", other: latest?.body ?? "" });
          this.show({ kept: this.keep(this.view.body) });
          return;
        }
      }
    } catch {
      this.show({ status: "failed" });
      return;
    }
    this.server = result;
    const blank = result === null && this.view.body.trim() === "";
    if (blank || this.view.body === sent) {
      this.draft.write(null);
      this.show({ status: "saved", kept: false });
    } else {
      // 저장하는 사이에 더 썼으면 새 version을 바탕으로 다시 기다린다.
      this.show({ status: "typing", kept: this.keep(this.view.body) });
      this.wait();
    }
  }

  private show(changes: Partial<NoteView>) {
    this.view = { ...this.view, ...changes };
    for (const listener of this.listeners) listener();
  }
}
