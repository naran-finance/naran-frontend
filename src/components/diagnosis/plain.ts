/** 서버 설명에 섞인 가운뎃점을 화면의 다른 글처럼 쉼표로 바꾼다. */
export const plain = (text: string) => text.replace(/\s*\u00b7\s*/g, ", ");
