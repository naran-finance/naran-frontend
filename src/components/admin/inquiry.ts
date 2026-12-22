import type { AdminAnalytics, AdminInquiry } from "../../api/types";
import { pageLabel } from "../../content/nav";

/** 의견 보내기 화면에서 고르는 이름과 같게 둔다. */
export const KINDS: { value: AdminInquiry["kind"]; label: string }[] = [
  { value: "BUG", label: "오류나 불편" },
  { value: "SUGGESTION", label: "바라는 기능" },
  { value: "INQUIRY", label: "궁금한 점" },
  { value: "AD", label: "제휴" },
];

export const kindName = (item: AdminInquiry) => KINDS.find(kind => kind.value === item.kind)?.label ?? "";

/** 이름을 적지 않은 비회원은 서버가 "비회원"이라고 적어 둔다. */
export const senderOf = (item: AdminInquiry) => (item.senderName === "비회원" ? "비회원" : `${item.senderName} 님`);

/** 어느 화면에 대한 의견인지. 메뉴에서 없어진 주소는 적힌 그대로 보여 준다. */
export const pageOf = (item: AdminInquiry) => (item.pagePath ? pageLabel(item.pagePath) || item.pagePath : null);

/** 메일을 보낼 수 있는지. 아직 확인하지 못했으면 null */
export type MailState = AdminAnalytics["mailProvider"] | null;

/**
 * 답하기 전에 알 수 있는 전달 방법. 서버(InquiryService.deliver)와 같은 순서로 판단한다.
 * reaches는 보낸 사람이 답을 볼 수 있는지, mail은 메일이 나갈 수 있는지다.
 */
export function routeOf(item: AdminInquiry, state: MailState): { reaches: boolean; mail: boolean; text: string } {
  const { member, senderEmail: email } = item;
  if (!email) {
    return member
      ? { reaches: true, mail: false, text: "이 회원은 이메일이 없어서, 답은 의견 보내기 화면에서만 볼 수 있어요." }
      : { reaches: false, mail: false, text: "이메일을 남기지 않은 비회원이라 답을 전할 방법이 없어요. 적은 답은 기록으로만 남아요." };
  }
  if (state === "NOT_CONFIGURED") {
    return member
      ? { reaches: true, mail: false, text: "메일 서버가 없어서 메일은 보내지 않아요. 답은 의견 보내기 화면에서 볼 수 있어요." }
      : { reaches: false, mail: false, text: "메일 서버가 없어서 비회원에게 답을 전할 방법이 없어요. 적은 답은 기록으로만 남아요." };
  }
  if (state === null) {
    return { reaches: true, mail: true, text: `메일을 보낼 수 있는지 아직 확인하지 못했어요.${member ? " 답은 의견 보내기 화면에서 볼 수 있어요." : " 새로고침한 뒤에 답해 주세요."}` };
  }
  if (state === "LOG_ONLY") {
    return member
      ? { reaches: true, mail: true, text: "로컬 서버라서 메일은 나가지 않고 서버 로그에만 적어요. 답은 의견 보내기 화면에서 볼 수 있어요." }
      : { reaches: false, mail: true, text: "로컬 서버라서 메일은 나가지 않고 서버 로그에만 적어요. 비회원에게는 답이 전해지지 않아요." };
  }
  return { reaches: true, mail: true, text: member ? `메일(${email})로 보내고, 의견 보내기 화면에서도 볼 수 있어요.` : `메일(${email})로 보내요.` };
}

/** 답이 보낸 사람에게 닿았는지. 회원은 메일이 안 가도 의견 보내기 화면에서 볼 수 있다. */
export const reached = (item: AdminInquiry) => item.member || item.deliveryStatus === "MAILED";

/** 답한 뒤 실제로 어떻게 전해졌는지 */
export function deliveryOf(item: AdminInquiry): { tone: "info" | "good" | "warn" | "danger"; text: string } {
  const onSite = "회원은 의견 보내기 화면에서 볼 수 있어요.";
  switch (item.deliveryStatus) {
    case "MAILED":
      return { tone: "good", text: item.member ? "메일로 보냈어요. 의견 보내기 화면에서도 볼 수 있어요." : "메일로 보냈어요." };
    case "ON_SITE":
      return { tone: "good", text: `메일은 보내지 않았어요. ${onSite}` };
    case "MAIL_FAILED":
      return item.member
        ? { tone: "warn", text: `메일을 보내지 못했어요. ${onSite}` }
        : { tone: "danger", text: "메일을 보내지 못해서 답이 전해지지 않았어요. 잠시 뒤 다시 답해 주세요." };
    case "NO_CHANNEL":
      return { tone: "warn", text: "전할 방법이 없어서 기록만 남겼어요." };
    case "QUEUED_LOCAL":
      return { tone: "warn", text: item.member ? `메일은 보내지 않았어요. ${onSite}` : "메일을 보내지 않아서 답이 전해지지 않았어요." };
    default:
      return { tone: "info", text: "어떻게 전했는지 남은 기록이 없어요." };
  }
}
