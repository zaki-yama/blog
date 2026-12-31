import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { loadDefaultJapaneseParser } from 'budoux';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SatoriNode = any;

const FONT_URL =
  'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-jp@5/files/noto-sans-jp-japanese-700-normal.woff';
const FALLBACK_FONT_URL =
  'https://cdn.jsdelivr.net/npm/@fontsource/inter@5/files/inter-latin-700-normal.woff';

async function fetchFont(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch font: ${res.status}`);
  }
  return res.arrayBuffer();
}

async function loadFont(): Promise<ArrayBuffer> {
  try {
    return await fetchFont(FONT_URL);
  } catch {
    return await fetchFont(FALLBACK_FONT_URL);
  }
}

function getLogoDataUrl(): string {
  const logoBuffer = readFileSync(resolve(process.cwd(), 'public/512x512.png'));
  return `data:image/png;base64,${logoBuffer.toString('base64')}`;
}

function trafficLightDot(color: string): SatoriNode {
  return {
    type: 'div',
    props: {
      style: {
        width: '12px',
        height: '12px',
        borderRadius: '50%',
        backgroundColor: color,
      },
    },
  };
}

function terminalHeader(): SatoriNode {
  return {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 24px',
        backgroundColor: '#16181d',
        borderBottom: '1px solid #2d3139',
      },
      children: {
        type: 'div',
        props: {
          style: { display: 'flex', gap: '8px' },
          children: [
            trafficLightDot('#ff5f56'),
            trafficLightDot('#ffbd2e'),
            trafficLightDot('#27c93f'),
          ],
        },
      },
    },
  };
}

function footer(text: string, logoDataUrl: string): SatoriNode {
  return {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        marginTop: '16px',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              height: '1px',
              backgroundColor: '#2d3139',
              marginBottom: '8px',
            },
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '24px',
            },
            children: [
              {
                type: 'img',
                props: {
                  src: logoDataUrl,
                  style: {
                    width: '96px',
                    height: '96px',
                    borderRadius: '50%',
                  },
                },
              },
              {
                type: 'div',
                props: {
                  style: { display: 'flex', alignItems: 'center', gap: '12px' },
                  children: [
                    {
                      type: 'span',
                      props: {
                        style: { fontSize: '28px', color: '#6ee7b7' },
                        children: '$',
                      },
                    },
                    {
                      type: 'span',
                      props: {
                        style: {
                          fontSize: '32px',
                          fontWeight: '600',
                          color: '#93c5fd',
                        },
                        children: text,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  };
}

function tagsBadge(tags: string[]): SatoriNode {
  return {
    type: 'div',
    props: {
      style: { display: 'flex', justifyContent: 'center', marginBottom: '32px' },
      children: {
        type: 'div',
        props: {
          style: {
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'rgba(147, 197, 253, 0.15)',
            padding: '8px 16px',
            borderRadius: '16px',
            border: '1px solid rgba(147, 197, 253, 0.3)',
          },
          children: {
            type: 'span',
            props: {
              style: {
                fontSize: '28px',
                color: '#93c5fd',
                fontWeight: '500',
              },
              children: tags.join(' / '),
            },
          },
        },
      },
    },
  };
}

const TITLE_SIZES = [76, 64, 56, 44, 36];
const TITLE_WITH_SUBTITLE_SIZE = 72;
const TITLE_LINE_HEIGHT = 1.3;
// Space left for the title between the tags and the footer.
const TITLE_MAX_WIDTH = 1088;
// X crops the image to its central square (630px) in some views.
const TITLE_CROP_SAFE_WIDTH = 610;
const TITLE_MAX_HEIGHT = 240;

const phraseParser = loadDefaultJapaneseParser();

// Approximate width in em, slightly overestimated for ASCII glyphs.
function charWidth(char: string): number {
  if (char > '~') {
    return 1;
  }
  return /[A-Z]/.test(char) ? 0.7 : 0.6;
}

function textWidth(text: string): number {
  return [...text].reduce((width, char) => width + charWidth(char), 0);
}

// Split into chunks that stay on one line: Japanese phrases, words when a
// phrase is too long for a line, and characters when even a word is too long.
function titleChunks(title: string, maxWidth: number): string[] {
  const fits = (text: string) => textWidth(text.trimEnd()) <= maxWidth;
  return phraseParser
    .parse(title)
    .flatMap((phrase) => (fits(phrase) ? [phrase] : phrase.split(/(?<= )/)))
    .flatMap((word) => (fits(word) ? [word] : [...word]));
}

function wrapChunks(chunks: string[], maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const chunk of chunks) {
    if (line && textWidth((line + chunk).trimEnd()) > maxWidth) {
      lines.push(line.trimEnd());
      line = '';
    }
    line += chunk;
  }
  return [...lines, line.trimEnd()];
}

// Narrow the lines as far as possible without adding one, to even them out.
function balanceLines(chunks: string[], maxWidth: number): string[] {
  let lines = wrapChunks(chunks, maxWidth);
  const lineCount = lines.length;
  const minWidth = Math.max(...chunks.map((chunk) => textWidth(chunk.trimEnd())));
  for (let width = maxWidth - 0.5; width >= minWidth; width -= 0.5) {
    const narrower = wrapChunks(chunks, width);
    if (narrower.length > lineCount) {
      break;
    }
    lines = narrower;
  }
  return lines;
}

interface TitleLayout {
  lines: string[];
  fontSize: number;
}

function layoutLines(title: string, fontSize: number, widthPx: number): string[] {
  const maxWidth = widthPx / fontSize;
  return balanceLines(titleChunks(title, maxWidth), maxWidth);
}

function fitsHeight(lines: string[], fontSize: number): boolean {
  return lines.length * fontSize * TITLE_LINE_HEIGHT <= TITLE_MAX_HEIGHT;
}

// Use the largest size at which the title fits above the footer, then wrap it
// within the crop-safe width if that needs no smaller size and splits no phrase.
function layoutTitle(title: string, sizes: number[]): TitleLayout {
  const fontSize =
    sizes.find((size) => fitsHeight(layoutLines(title, size, TITLE_MAX_WIDTH), size)) ??
    sizes[sizes.length - 1];

  const phrases = phraseParser.parse(title);
  const phrasesFit = phrases.every(
    (phrase) => textWidth(phrase.trimEnd()) * fontSize <= TITLE_CROP_SAFE_WIDTH,
  );
  const safeLines = layoutLines(title, fontSize, TITLE_CROP_SAFE_WIDTH);
  if (phrasesFit && fitsHeight(safeLines, fontSize)) {
    return { lines: safeLines, fontSize };
  }
  return { lines: layoutLines(title, fontSize, TITLE_MAX_WIDTH), fontSize };
}

function titleLineHeight(hasSubtitle: boolean): string {
  if (hasSubtitle) {
    return '1.2';
  }
  return String(TITLE_LINE_HEIGHT);
}

function titleBlock(title: string, subtitle: string | undefined): SatoriNode {
  const hasSubtitle = Boolean(subtitle);
  const { lines, fontSize } = layoutTitle(
    title,
    hasSubtitle ? [TITLE_WITH_SUBTITLE_SIZE] : TITLE_SIZES,
  );
  const titleNode: SatoriNode = {
    type: 'div',
    props: {
      style: {
        fontSize: `${fontSize}px`,
        fontWeight: '700',
        color: '#e5e7eb',
        lineHeight: titleLineHeight(hasSubtitle),
        letterSpacing: '-0.02em',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        whiteSpace: 'nowrap',
      },
      children: lines.map((line) => ({ type: 'div', props: { children: line } })),
    },
  };

  if (!subtitle) {
    return titleNode;
  }

  return {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' },
      children: [
        titleNode,
        {
          type: 'div',
          props: {
            style: {
              fontSize: '28px',
              color: '#9ca3af',
              lineHeight: '1.4',
            },
            children: subtitle,
          },
        },
      ],
    },
  };
}

interface RenderOgImageOptions {
  title: string;
  subtitle?: string;
  tags?: string[];
  footerText: string;
}

export async function renderOgImage({
  title,
  subtitle,
  tags,
  footerText,
}: RenderOgImageOptions): Promise<Response> {
  const logoDataUrl = getLogoDataUrl();
  const fontData = await loadFont();

  const bodyChildren: SatoriNode[] = [];
  if (tags && tags.length > 0) {
    bodyChildren.push(tagsBadge(tags));
  }
  bodyChildren.push({
    type: 'div',
    props: {
      style: { display: 'flex', flex: '1', alignItems: 'center', justifyContent: 'center' },
      children: titleBlock(title, subtitle),
    },
  });

  const body: SatoriNode = {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', flex: '1' },
      children: bodyChildren,
    },
  };

  const tree: SatoriNode = {
    type: 'div',
    props: {
      style: {
        height: '100%',
        width: '100%',
        display: 'flex',
      },
      children: {
        type: 'div',
        props: {
          style: {
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            backgroundColor: '#1a1d23',
            overflow: 'hidden',
          },
          children: [
            terminalHeader(),
            {
              type: 'div',
              props: {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  flex: '1',
                  padding: '40px 56px',
                },
                children: [body, footer(footerText, logoDataUrl)],
              },
            },
          ],
        },
      },
    },
  };

  const svg = await satori(tree, {
    width: 1200,
    height: 630,
    fonts: [
      {
        name: 'NotoSansJP',
        data: fontData,
        weight: 700,
        style: 'normal',
      },
    ],
  });

  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } });
  const png = resvg.render().asPng();

  return new Response(png as unknown as BodyInit, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
