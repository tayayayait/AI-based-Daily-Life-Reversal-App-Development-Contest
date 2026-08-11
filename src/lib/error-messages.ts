/**
 * 상세서 §12 기준 에러 코드별 표준 사용자 메시지 사전
 * 문제 + 현재 영향 + 다음 행동 템플릿 준수
 */

export interface ErrorDetail {
  code: string;
  message: string;
  action: string;
}

export const ERROR_MESSAGES: Record<string, ErrorDetail> = {
  UPLOAD_UNSUPPORTED_TYPE: {
    code: "UPLOAD_UNSUPPORTED_TYPE",
    message: "이 파일 형식은 분석할 수 없어요.",
    action: "JPG, PNG, WebP, HEIC 사진을 선택해 주세요.",
  },
  UPLOAD_TOO_LARGE: {
    code: "UPLOAD_TOO_LARGE",
    message: "사진이 15MB보다 커요.",
    action: "더 작은 크기의 사진을 선택해 주세요.",
  },
  IMAGE_TOO_SMALL: {
    code: "IMAGE_TOO_SMALL",
    message: "사진 해상도가 너무 낮아 식재료를 구분하기 어려워요.",
    action: "선명한 사진으로 다시 찍어 주세요.",
  },
  CAMERA_PERMISSION_DENIED: {
    code: "CAMERA_PERMISSION_DENIED",
    message: "카메라 권한이 꺼져 있어요.",
    action: "브라우저 설정에서 카메라 권한을 켜거나 앨범에서 사진을 선택해 주세요.",
  },
  CAMERA_NOT_FOUND: {
    code: "CAMERA_NOT_FOUND",
    message: "사용 가능한 카메라를 찾지 못했어요.",
    action: "앨범에서 사진을 선택해 주세요.",
  },
  RECOGNITION_FAILED: {
    code: "RECOGNITION_FAILED",
    message: "사진에서 식재료를 찾지 못했어요.",
    action: "다른 사진으로 다시 시도하거나 직접 추가해 주세요.",
  },
  MEAL_PLAN_FAILED: {
    code: "MEAL_PLAN_FAILED",
    message: "식단을 만들지 못했어요. 입력한 조건은 보관해 두었어요.",
    action: "같은 조건으로 다시 시도해 주세요.",
  },
  NETWORK_DISCONNECTED: {
    code: "NETWORK_DISCONNECTED",
    message: "오프라인 상태예요. 작성한 내용은 이 기기에 저장돼요.",
    action: "인터넷 연결 확인 후 다시 시도해 주세요.",
  },
  TRANSFER_FAILED: {
    code: "TRANSFER_FAILED",
    message: "장바구니에 전달하지 못했어요. 결제나 주문은 진행되지 않았습니다.",
    action: "목록을 클립보드에 복사해 외부 서비스에서 사용해 보세요.",
  },
};

export function getErrorMessage(code: string): ErrorDetail {
  return (
    ERROR_MESSAGES[code] ?? {
      code: "UNKNOWN_ERROR",
      message: "작업을 완료하지 못했어요.",
      action: "잠시 후 다시 시도해 주세요.",
    }
  );
}
