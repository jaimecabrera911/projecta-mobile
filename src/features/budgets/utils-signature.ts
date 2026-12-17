// src/features/budgets/utils-signature.ts
// Serialización de la firma manuscrita (trazos -> SVG) y utilidades de data URI.
export interface SignaturePoint {
  x: number;
  y: number;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function strokesToSvg(strokes: SignaturePoint[][], width: number, height: number): string {
  const paths = strokes
    .filter((s) => s.length > 0)
    .map((s) => {
      if (s.length === 1) {
        // Un toque sin arrastre: punto visible.
        return `<path d="M${r1(s[0].x)} ${r1(s[0].y)}h0.1" />`;
      }
      return `<path d="M${r1(s[0].x)} ${r1(s[0].y)}${s
        .slice(1)
        .map((p) => `L${r1(p.x)} ${r1(p.y)}`)
        .join('')}" />`;
    })
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}" ` +
    `fill="none" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
  );
}

export function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function isSvgDataUri(uri: string): boolean {
  return uri.startsWith('data:image/svg+xml');
}

export function dataUriToSvg(uri: string): string {
  return atob(uri.slice(uri.indexOf(',') + 1));
}
