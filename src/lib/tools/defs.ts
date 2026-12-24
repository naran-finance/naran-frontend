import { averageTool } from "./average.ts";
import { bondTool } from "./bond.ts";
import { compoundTool } from "./compound.ts";
import { depositTool } from "./deposit.ts";
import { dividendTool } from "./dividend.ts";
import { exchangeTool } from "./exchange.ts";
import { initialValues, problems, settled } from "./fields.ts";
import { goalTool } from "./goal.ts";
import { loanTool } from "./loan.ts";
import { lossTool } from "./loss.ts";
import { realTool } from "./real.ts";
import { refinanceTool } from "./refinance.ts";
import { savingsTool } from "./savings.ts";
import type { Outcome, ToolDef, Values } from "./types.ts";

/** 계산기 정의 전부. 차례는 목록(list.ts)과 같다. 계산 코드가 함께 들어 있어, 계산기 화면과 정적 HTML을 만드는 빌드만 불러온다. */
export const TOOLS: ToolDef[] = [
  depositTool, savingsTool, goalTool, loanTool, refinanceTool, compoundTool,
  lossTool, averageTool, dividendTool, bondTool, exchangeTool, realTool,
];

export const findTool = (id: string | undefined): ToolDef | null => TOOLS.find(tool => tool.id === id) ?? null;

/** 값이 모두 맞으면 결과를, 하나라도 잘못됐으면 null을 준다. */
export function compute(tool: ToolDef, values: Values): Outcome | null {
  if (Object.keys(problems(tool.fields, values)).length > 0) return null;
  return tool.run(settled(tool.fields, values));
}

/** 처음 값으로 계산한 결과. 정적 HTML과 화면의 첫 모습에 쓴다. */
export function exampleOf(tool: ToolDef): Outcome {
  return tool.run(initialValues(tool.fields));
}
