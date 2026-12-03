"use client";

import { forwardRef } from "react";
import type { GraphicSpec, MarketingPlatform } from "@/lib/marketing/types";

/**
 * Brand-locked graphic renderer.
 *
 * The marketing brief says the brand rules must hold "without failure". Rather
 * than trust a generative image to stay on-brand, we render the graphic here
 * from a small spec using the real brand palette and type rules. The crew only
 * chooses a template and fills the text slots — the palette, layout, type and
 * spacing are fixed in code, so every graphic is on-brand by construction.
 */

// Wired brand tokens (navy from the logo ring, mint from the C letter, deep
// green for emphasis). Kept as literals so the raster export is self-contained.
const NAVY = "#203060";
const NAVY_DEEP = "#172442";
const MINT = "#88D0B8";
const GREEN = "#156B4E";
const CLOUD = "#F4F7FB";

// Per-platform canvas. 1:1 for feed graphics; 9:16 for the vertical formats.
const DIMENSIONS: Record<MarketingPlatform, { w: number; h: number }> = {
  Blog: { w: 1200, h: 630 },
  LinkedIn: { w: 1080, h: 1080 },
  Facebook: { w: 1080, h: 1080 },
  Instagram: { w: 1080, h: 1080 },
  TikTok: { w: 1080, h: 1920 },
};

const FONT =
  "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";

function accentColor(spec: GraphicSpec): string {
  return spec.accent === "green" ? GREEN : MINT;
}

/** Wrap text to a width in characters (SVG has no auto-wrap). */
function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = (text || "").trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = next;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (words.join(" ").length > lines.join(" ").length && lines.length) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/[,.;:]?$/, "…");
  }
  return lines;
}

export interface BrandGraphicProps {
  spec: GraphicSpec;
  platform: MarketingPlatform;
  className?: string;
}

/**
 * Renders the graphic as a responsive inline SVG. The forwarded ref points at
 * the <svg> element so a caller can serialise it for PNG/SVG download.
 */
export const BrandGraphic = forwardRef<SVGSVGElement, BrandGraphicProps>(
  function BrandGraphic({ spec, platform, className }, ref) {
    const { w, h } = DIMENSIONS[platform] ?? DIMENSIONS.Instagram;
    const accent = accentColor(spec);
    const pad = Math.round(w * 0.085);
    const cx = w / 2;

    const title = spec.title || "Colossal Hub";
    const subtitle = spec.subtitle || "";
    const template = spec.template || "tip";

    const eyebrow: Record<string, string> = {
      quote: "IN A WORD",
      stat: "BY THE NUMBERS",
      tip: "QUICK TIP",
      announcement: "WHAT'S NEW",
    };

    return (
      <svg
        ref={ref}
        viewBox={`0 0 ${w} ${h}`}
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={{ width: "100%", height: "auto", display: "block", maxWidth: "100%" }}
        role="img"
        aria-label={`${platform} brand graphic: ${title}`}
      >
        <defs>
          <linearGradient id={`bg-${platform}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={NAVY} />
            <stop offset="1" stopColor={NAVY_DEEP} />
          </linearGradient>
        </defs>

        {/* ground */}
        <rect x="0" y="0" width={w} height={h} fill={`url(#bg-${platform})`} />
        {/* a single calm accent rule, never a rainbow */}
        <rect x={pad} y={pad} width={Math.round(w * 0.12)} height={8} rx={4} fill={accent} />

        {/* eyebrow */}
        <text
          x={pad}
          y={pad + 60}
          fill={accent}
          fontFamily={FONT}
          fontSize={Math.round(w * 0.026)}
          fontWeight={700}
          letterSpacing={Math.round(w * 0.004)}
        >
          {eyebrow[template] || "COLOSSAL HUB"}
        </text>

        {template === "stat" && spec.stat ? (
          <StatBody w={w} h={h} pad={pad} spec={spec} accent={accent} />
        ) : template === "quote" ? (
          <QuoteBody w={w} h={h} pad={pad} title={title} subtitle={subtitle} accent={accent} />
        ) : (
          <TipBody w={w} h={h} pad={pad} title={title} subtitle={subtitle} />
        )}

        {/* wordmark footer */}
        <circle cx={pad + 14} cy={h - pad - 8} r={14} fill="none" stroke={MINT} strokeWidth={5} />
        <text
          x={pad + 40}
          y={h - pad}
          fill={CLOUD}
          fontFamily={FONT}
          fontSize={Math.round(w * 0.03)}
          fontWeight={700}
        >
          Colossal Hub
        </text>
      </svg>
    );

    function StatBody(props: {
      w: number;
      h: number;
      pad: number;
      spec: GraphicSpec;
      accent: string;
    }) {
      const { w, h, pad, spec, accent } = props;
      const titleLines = wrap(spec.title || "", 22, 3);
      const startY = h * 0.42;
      return (
        <>
          <text
            x={pad}
            y={h * 0.46}
            fill={accent}
            fontFamily={FONT}
            fontSize={Math.round(w * 0.2)}
            fontWeight={800}
          >
            {spec.stat}
          </text>
          <text
            x={pad}
            y={h * 0.46 + Math.round(w * 0.075)}
            fill={CLOUD}
            fontFamily={FONT}
            fontSize={Math.round(w * 0.04)}
            fontWeight={600}
          >
            {spec.stat_label || ""}
          </text>
          {titleLines.map((ln, i) => (
            <text
              key={i}
              x={pad}
              y={startY + Math.round(w * 0.16) + i * Math.round(w * 0.06)}
              fill={CLOUD}
              fontFamily={FONT}
              fontSize={Math.round(w * 0.05)}
              fontWeight={600}
            >
              {ln}
            </text>
          ))}
        </>
      );
    }

    function QuoteBody(props: {
      w: number;
      h: number;
      pad: number;
      title: string;
      subtitle: string;
      accent: string;
    }) {
      const { w, h, pad, title, subtitle, accent } = props;
      const lines = wrap(title, 24, 5);
      const size = Math.round(w * 0.072);
      const startY = h * 0.33;
      return (
        <>
          <text
            x={pad}
            y={startY - size * 0.6}
            fill={accent}
            fontFamily={FONT}
            fontSize={Math.round(w * 0.18)}
            fontWeight={800}
          >
            “
          </text>
          {lines.map((ln, i) => (
            <text
              key={i}
              x={pad}
              y={startY + i * size * 1.18}
              fill={CLOUD}
              fontFamily={FONT}
              fontSize={size}
              fontWeight={700}
            >
              {ln}
            </text>
          ))}
          {subtitle ? (
            <text
              x={pad}
              y={startY + lines.length * size * 1.18 + size * 0.7}
              fill={MINT}
              fontFamily={FONT}
              fontSize={Math.round(w * 0.032)}
              fontWeight={600}
            >
              {subtitle}
            </text>
          ) : null}
        </>
      );
    }

    function TipBody(props: {
      w: number;
      h: number;
      pad: number;
      title: string;
      subtitle: string;
    }) {
      const { w, h, pad, title, subtitle } = props;
      const lines = wrap(title, 20, 4);
      const size = Math.round(w * 0.078);
      const startY = h * 0.34;
      const subLines = wrap(subtitle, 36, 3);
      return (
        <>
          {lines.map((ln, i) => (
            <text
              key={i}
              x={pad}
              y={startY + i * size * 1.14}
              fill={CLOUD}
              fontFamily={FONT}
              fontSize={size}
              fontWeight={800}
            >
              {ln}
            </text>
          ))}
          {subLines.map((ln, i) => (
            <text
              key={`s-${i}`}
              x={pad}
              y={startY + lines.length * size * 1.14 + size * 0.5 + i * Math.round(w * 0.042)}
              fill={CLOUD}
              opacity={0.82}
              fontFamily={FONT}
              fontSize={Math.round(w * 0.032)}
              fontWeight={500}
            >
              {ln}
            </text>
          ))}
        </>
      );
    }
  },
);

// ---------------------------------------------------------------------------
// client-side export (real app, not an artifact — downloads work here)
// ---------------------------------------------------------------------------

function serialise(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return new XMLSerializer().serializeToString(clone);
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadSvg(svg: SVGSVGElement, filename: string) {
  const blob = new Blob([serialise(svg)], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename.endsWith(".svg") ? filename : `${filename}.svg`);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function downloadPng(svg: SVGSVGElement, filename: string): Promise<void> {
  const vb = svg.viewBox.baseVal;
  const w = vb && vb.width ? vb.width : 1080;
  const h = vb && vb.height ? vb.height : 1080;
  const svgString = serialise(svg);
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not render the graphic."));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not create the image."));
          return;
        }
        const url = URL.createObjectURL(blob);
        triggerDownload(url, filename.endsWith(".png") ? filename : `${filename}.png`);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        resolve();
      }, "image/png");
    };
    img.onerror = () => reject(new Error("Could not load the graphic for export."));
    img.src = svgUrl;
  });
}
