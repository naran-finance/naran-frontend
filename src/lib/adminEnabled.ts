/**
 * A안: 공개 운영 빌드에서는 VITE_ADMIN_ENABLED가 설정되지 않으므로 /admin 라우트 자체를 노출하지 않는다(404).
 * 로컬 실행 스크립트(start-local.ps1)에서만 VITE_ADMIN_ENABLED=true로 연다.
 */
export const ADMIN_ENABLED = import.meta.env.VITE_ADMIN_ENABLED === "true";
