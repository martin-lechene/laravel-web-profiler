/**
 * Section path — rectangle with triangular notches at the bottom.
 * Reproduces SvgRenderer.setSectionLine exactly.
 *
 *   ┌──────────────────────┐
 *   │                      │
 *   │                      │
 *   └──▽──────────────▽──┘
 *
 * height = body height (4), markerSize = triangle notch depth (6)
 * totalHeight = height + markerSize = 10
 */
export function sectionPath(
  x: number,
  y: number,
  width: number,
  height = 4,
  markerSize = 6,
): string {
  const totalHeight = height + markerSize;
  const maxMarkerWidth = Math.min(markerSize, width / 2);
  const widthWithoutMarker = Math.max(0, width - maxMarkerWidth * 2);

  return [
    `M${x},${y + totalHeight}`,
    `v${-totalHeight}`,
    `h${width}`,
    `v${totalHeight}`,
    `l${-maxMarkerWidth},${-markerSize}`,
    `h${-widthWithoutMarker}`,
    `Z`,
  ].join(" ");
}

/**
 * Period path — L-shaped bar with a taller start marker.
 * Reproduces SvgRenderer.setPeriodLine exactly.
 *
 *   ┃───────────────┐
 *   ┃               │
 *   └───────────────┘
 *
 * height = body height (4), markerHeight = extra height for start marker (4)
 * totalHeight = height + markerHeight = 8
 */
export function periodPath(
  x: number,
  y: number,
  width: number,
  height = 4,
  markerWidth = 2,
  markerHeight = 4,
): string {
  const totalHeight = height + markerHeight;
  const maxMarkerWidth = Math.min(markerWidth, width);

  return [
    `M${x + maxMarkerWidth},${y + totalHeight}`,
    `h${-maxMarkerWidth}`,
    `v${-totalHeight}`,
    `h${width}`,
    `v${height}`,
    `h${maxMarkerWidth - width}`,
    `Z`,
  ].join(" ");
}
