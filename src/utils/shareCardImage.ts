import { ThemeMode } from '../types/reading';
import { ReflectionCard } from '../types/reflection';

export function formatReflectionShareText(card: ReflectionCard): string {
  const scholar = card.scholarName ? ` — ${card.scholarName}` : '';
  return [
    card.verseText,
    `${card.surahName} · ${card.ayahLabel}`,
    '',
    `الفكرة الأساسية${scholar}:`,
    card.coreIdea,
    '',
    'التبسيط:',
    card.simplification,
    '',
    'الخطوة العملية:',
    card.practicalStep,
    '',
    '— خواطر إيمانية',
  ].join('\n');
}

interface CanvasPalette {
  bgStart: string;
  bgEnd: string;
  cardBg: string;
  border: string;
  gold: string;
  heading: string;
  body: string;
  muted: string;
  boxBg: string;
  boxBorder: string;
  stepBg: string;
  stepBorder: string;
}

const CANVAS_PALETTES: Record<ThemeMode, CanvasPalette> = {
  warm: {
    bgStart: '#F5EFE3',
    bgEnd: '#EBE1CE',
    cardBg: '#FCF9F2',
    border: '#D5C29B',
    gold: '#9A7020',
    heading: '#231C15',
    body: '#31271C',
    muted: '#6E5F4E',
    boxBg: '#F5EFE3',
    boxBorder: '#E5D8BF',
    stepBg: '#EFE4CC',
    stepBorder: '#D4BE92',
  },
  sepia: {
    bgStart: '#F4E6C9',
    bgEnd: '#E7D1A4',
    cardBg: '#FBF0D9',
    border: '#C8AA72',
    gold: '#805510',
    heading: '#2B1D0E',
    body: '#302213',
    muted: '#664D31',
    boxBg: '#F4E4C3',
    boxBorder: '#DBC192',
    stepBg: '#E6CFA0',
    stepBorder: '#BE9E63',
  },
  dark: {
    bgStart: '#081224',
    bgEnd: '#10213E',
    cardBg: '#0E1C36',
    border: '#9C7B32',
    gold: '#F0CF70',
    heading: '#F5DE98',
    body: '#EED282',
    muted: '#C8A656',
    boxBg: '#142646',
    boxBorder: '#2C4775',
    stepBg: '#182E52',
    stepBorder: '#A68232',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function renderReflectionCardImage(
  card: ReflectionCard,
  themeMode: ThemeMode
): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {}
  }

  const palette = CANVAS_PALETTES[themeMode];
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر إنشاء الصورة في هذا المتصفح.');
  }

  // Ensure RTL shaping for Arabic strings
  if ('direction' in ctx) {
    (ctx as CanvasRenderingContext2D & { direction: string }).direction = 'rtl';
  }

  // Outer gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, palette.bgStart);
  bg.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative outer frame
  const pad = 54;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.border;
  ctx.stroke();
  ctx.restore();

  // Inner hairline border
  ctx.save();
  drawRoundedRect(ctx, cardX + 20, cardY + 20, cardW - 40, cardH - 40, 28);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = `${palette.gold}44`;
  ctx.stroke();
  ctx.restore();

  // Corner star marks
  const drawDiamond = (cx: number, cy: number, size: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = `${palette.gold}66`;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  };
  drawDiamond(cardX + 48, cardY + 48, 10);
  drawDiamond(cardX + cardW - 48, cardY + 48, 10);
  drawDiamond(cardX + 48, cardY + cardH - 48, 10);
  drawDiamond(cardX + cardW - 48, cardY + cardH - 48, 10);

  const innerPad = 68;
  const contentW = cardW - innerPad * 2;
  const centerX = width / 2;
  const rightX = cardX + cardW - innerPad;

  // Header brand + topic
  let y = cardY + 86;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.gold;
  ctx.font = '700 28px Cairo, sans-serif';
  ctx.fillText('خواطر إيمانية', centerX, y);

  y += 42;
  ctx.fillStyle = palette.muted;
  ctx.font = '600 22px Cairo, sans-serif';
  ctx.fillText(card.topic, centerX, y);

  // Thin ornamental divider
  y += 32;
  ctx.strokeStyle = `${palette.gold}55`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 180, y);
  ctx.lineTo(centerX - 24, y);
  ctx.moveTo(centerX + 24, y);
  ctx.lineTo(centerX + 180, y);
  ctx.stroke();
  drawDiamond(centerX, y, 8);

  // 1. Quranic Verse (adapt font size slightly for long verses)
  const verseLength = card.verseText.length;
  const verseFontSize = verseLength > 105 ? 40 : verseLength > 65 ? 46 : 54;
  const verseLineHeight = Math.round(verseFontSize * 1.65);

  ctx.fillStyle = palette.heading;
  ctx.font = `700 ${verseFontSize}px Amiri, "Traditional Arabic", serif`;
  const verseLines = wrapTextLines(ctx, card.verseText, contentW - 20);

  y += 58;
  for (const line of verseLines) {
    ctx.fillText(line, centerX, y);
    y += verseLineHeight;
  }

  // Surah & Ayah reference
  ctx.fillStyle = palette.gold;
  ctx.font = '700 24px Cairo, sans-serif';
  ctx.fillText(`${card.surahName} · ${card.ayahLabel}`, centerX, y + 6);
  y += 54;

  // Compute wrapped text for the remaining 3 boxes so layout fits comfortably
  const boxPadX = 34;
  const boxTextW = contentW - boxPadX * 2;
  const coreFont = '500 25px Cairo, sans-serif';
  const simpFont = '600 25px Cairo, sans-serif';
  const stepFont = '600 24px Cairo, sans-serif';

  ctx.font = coreFont;
  const coreLines = wrapTextLines(ctx, card.coreIdea, boxTextW);
  const coreLineH = 42;
  const coreBoxH = 66 + coreLines.length * coreLineH + 22;

  ctx.font = simpFont;
  const simpLines = wrapTextLines(ctx, card.simplification, boxTextW);
  const simpLineH = 40;
  const simpBoxH = 56 + simpLines.length * simpLineH + 10;

  ctx.font = stepFont;
  const stepLines = wrapTextLines(ctx, card.practicalStep, boxTextW);
  const stepLineH = 38;
  const stepBoxH = 62 + stepLines.length * stepLineH + 20;

  const remainingHeight = cardY + cardH - 92 - y;
  const neededHeight = coreBoxH + 26 + simpBoxH + 26 + stepBoxH;
  const scaleGap = neededHeight > remainingHeight ? 0.85 : 1;

  // 2. Core Idea Box
  drawRoundedRect(ctx, cardX + innerPad, y, contentW, coreBoxH, 24);
  ctx.fillStyle = palette.boxBg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.boxBorder;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.gold;
  ctx.font = '700 22px Cairo, sans-serif';
  const coreLabel = card.scholarName
    ? `الفكرة الأساسية · ${card.scholarName}`
    : 'الفكرة الأساسية';
  ctx.fillText(coreLabel, rightX - boxPadX, y + 36);

  ctx.fillStyle = palette.body;
  ctx.font = coreFont;
  let lineY = y + 78;
  for (const line of coreLines) {
    ctx.fillText(line, rightX - boxPadX, lineY);
    lineY += coreLineH * scaleGap;
  }
  y += coreBoxH + 22;

  // 3. Simplification Section
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.muted;
  ctx.font = '700 22px Cairo, sans-serif';
  ctx.fillText('التبسيط', rightX - 10, y + 24);

  ctx.fillStyle = palette.body;
  ctx.font = simpFont;
  lineY = y + 66;
  for (const line of simpLines) {
    ctx.fillText(line, rightX - 10, lineY);
    lineY += simpLineH * scaleGap;
  }
  y = Math.min(lineY + 18, cardY + cardH - 92 - stepBoxH);

  // 4. Practical Step Box
  drawRoundedRect(ctx, cardX + innerPad, y, contentW, stepBoxH, 24);
  ctx.fillStyle = palette.stepBg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.stepBorder;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.gold;
  ctx.font = '700 22px Cairo, sans-serif';
  ctx.fillText('الخطوة العملية', rightX - boxPadX, y + 34);

  ctx.fillStyle = palette.heading;
  ctx.font = stepFont;
  lineY = y + 74;
  for (const line of stepLines) {
    ctx.fillText(line, rightX - boxPadX, lineY);
    lineY += stepLineH * scaleGap;
  }

  // Footer caption
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.muted;
  ctx.font = '500 20px Cairo, sans-serif';
  ctx.fillText(`تلاوة ${card.reciterName} · تطبيق خواطر إيمانية`, centerX, cardY + cardH - 48);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('تعذر تصدير الصورة.'));
        }
      },
      'image/png',
      0.95
    );
  });
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted iframe contexts
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
