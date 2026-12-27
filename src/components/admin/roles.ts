import type { Permission } from "../../api/types";

/** 권한마다 할 수 있는 일. 역할을 바꾸기 전에 무엇을 맡기는지 보여 준다. */
export const PERMISSION_LABELS: Record<Permission, string> = {
  OVERVIEW_READ: "운영 현황 보기",
  MEMBER_READ: "회원 목록 보기",
  MEMBER_MANAGE: "회원 관리",
  INQUIRY_HANDLE: "의견 읽고 답하기",
  COMMUNITY_MODERATE: "신고 처리와 글쓰기 제한",
  CONTENT_EDIT: "용어와 학습 개념 고치기",
  CERT_REVIEW: "투운사 문항 검수",
  DATA_INGEST: "시장 자료 올리기",
  AUDIT_READ: "접속 기록 보기",
  ANNOUNCEMENT_MANAGE: "공지 올리고 내리기",
  CLIENT_ERROR_HANDLE: "화면 오류 보고 지우기",
};
