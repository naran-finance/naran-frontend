import { request } from "./client";

// 주문 통신 실험. backend com.finmate.protocol.ProtocolDtos와 1:1로 맞춘 타입.
export type ScenarioId = "NORMAL" | "SPLIT" | "LOST" | "CORRUPT" | "CUT" | "FORGOT";
export type OrderSide = "BUY" | "SELL";
export type Party = "BROKER" | "VENUE";
export type Fate = "ARRIVED" | "LOST" | "BROKEN" | "SKIPPED" | "EVENT";

export interface QuoteLevel { price: number; quantity: number }

export interface ProtocolSetup {
  scenarios: { id: ScenarioId; name: string; question: string }[];
  market: {
    symbol: string;
    name: string;
    asks: QuoteLevel[];
    bids: QuoteLevel[];
    minPrice: number;
    maxPrice: number;
    tick: number;
    maxQuantity: number;
  };
}

export interface FixField {
  tag: number;
  name: string | null;
  meaning: string | null;
  value: string;
  valueMeaning: string | null;
}

/** 한쪽이 아는 것 */
export interface PartyBook { filled: number; averagePrice: string; nextIncoming: number }

export interface ProtocolStep {
  no: number;
  atMillis: number;
  /** 보낸 쪽. 메시지가 아니면 그 일을 겪은 쪽이고, 둘 다면 null */
  from: Party | null;
  fate: Fate;
  type: string | null;
  title: string;
  summary: string;
  seq: number | null;
  resent: boolean;
  raw: string | null;
  fields: FixField[];
  notes: string[];
  broker: PartyBook;
  venue: PartyBook;
}

export interface ProtocolRun {
  scenario: ScenarioId;
  steps: ProtocolStep[];
  result: { messages: number; lost: number; broken: number; resent: number; matched: boolean; lesson: string };
}

export interface ProtocolRunRequest { scenario: ScenarioId; side: OrderSide; quantity: number; price: number }

export interface DecodedMessage {
  title: string | null;
  summary: string | null;
  fields: FixField[];
  checks: { name: string; declared: string; actual: string; ok: boolean }[];
  problems: string[];
}

export const protocolApi = {
  setup: () => request<ProtocolSetup>("/protocol/fix/setup"),
  run: (body: ProtocolRunRequest) => request<ProtocolRun>("/protocol/fix/run", { method: "POST", body: JSON.stringify(body) }),
  decode: (text: string) => request<DecodedMessage>("/protocol/fix/decode", { method: "POST", body: JSON.stringify({ text }) }),
};
