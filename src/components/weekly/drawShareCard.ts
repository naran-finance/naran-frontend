import type { ShareCard } from "../../lib/weekly";

export const SHARE_SIZE = 1080;
const PAD = 88;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** 정사각 그림 한 장. 색은 지금 화면의 색 변수에서 읽는다. 서버로 보내지 않고 브라우저에서만 그린다. */
export async function drawShareCard(canvas: HTMLCanvasElement, card: ShareCard, alive: () => boolean): Promise<void> {
  const [mascot] = await Promise.all([loadImage("/brand/mascot-hello.png"), document.fonts?.ready]);
  const context = canvas.getContext("2d");
  if (!context || !alive()) return;
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(name).trim();
  const text = (value: string, x: number, y: number, size: number, weight: number, fill: string, max?: number) => {
    context.font = `${weight} ${size}px ${FONT}`;
    context.fillStyle = color(fill);
    context.fillText(value, x, y, max);
  };

  canvas.width = SHARE_SIZE;
  canvas.height = SHARE_SIZE;
  context.fillStyle = color("--surface");
  context.fillRect(0, 0, SHARE_SIZE, SHARE_SIZE);
  context.textBaseline = "alphabetic";
  context.textAlign = "left";

  if (mascot) {
    const width = 210;
    const height = width * mascot.height / mascot.width;
    context.drawImage(mascot, SHARE_SIZE - PAD - width, PAD - 20, width, height);
  }
  text(card.week, PAD, PAD + 36, 34, 600, "--text-muted", 600);
  text(card.title, PAD, PAD + 112, 60, 800, "--text", 600);

  let y = 440;
  const column = (SHARE_SIZE - PAD * 2) / Math.max(card.figures.length, 1);
  card.figures.forEach((figure, index) => {
    text(figure.value, PAD + column * index, y, 116, 800, "--text", column - 24);
    text(figure.label, PAD + column * index, y + 58, 34, 600, "--text-muted", column - 24);
  });
  if (card.figures.length > 0) y += 170;

  if (card.days) {
    const gap = 18;
    const cell = (SHARE_SIZE - PAD * 2 - gap * 6) / 7;
    card.days.forEach((done, index) => {
      const x = PAD + (cell + gap) * index;
      context.fillStyle = color(done ? "--primary" : "--surface-soft");
      context.fillRect(x, y, cell, cell);
      context.textAlign = "center";
      text(WEEKDAYS[index], x + cell / 2, y + cell / 2 + 14, 40, 700, done ? "--on-primary" : "--text-muted");
      context.textAlign = "left";
    });
    y += cell + 76;
  }
  if (card.concepts.length > 0) text(card.concepts.join(", "), PAD, y, 34, 600, "--text", SHARE_SIZE - PAD * 2);

  text("나란", PAD, SHARE_SIZE - PAD, 40, 800, "--text");
  context.textAlign = "right";
  text("금융을 차근차근 배우는 곳", SHARE_SIZE - PAD, SHARE_SIZE - PAD, 30, 600, "--text-muted");
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
}
