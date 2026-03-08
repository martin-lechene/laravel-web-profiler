import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { getCategoryColor } from "./timeline/theme";
import { sectionPath, periodPath } from "./timeline/svg-paths";
import { TimelineLegend } from "./timeline/TimelineLegend";

interface TimelineEvent {
  name: string;
  category: string;
  duration_ms: number;
  memory: number;
  start_time: number;
  end_time: number;
  periods?: { start: number; end: number; memory: number }[];
}

interface TimelineProps {
  events: TimelineEvent[];
  totalDuration: number;
}

const EVENT_HEIGHT = 36;
const HORIZONTAL_MARGIN = 10;
const LABEL_Y = Math.round(EVENT_HEIGHT * 0.48); // 17
const PERIOD_Y = Math.round(EVENT_HEIGHT * 0.66); // 24

function shortName(name: string): string {
  const match = name.match(/\\([^\\]+)$/);
  return match ? match[1] : name;
}

function formatMemory(bytes: number): string {
  if (bytes <= 0) return "";
  const mib = bytes / 1024 / 1024;
  return `${mib.toFixed(1)} MiB`;
}

function getEventLimits(
  event: TimelineEvent,
  origin: number,
): [number, number] {
  const periods = event.periods ?? [
    { start: event.start_time, end: event.end_time, memory: event.memory },
  ];
  let min = Infinity;
  let max = -Infinity;
  for (const p of periods) {
    const s = p.start - origin;
    const e = p.end - origin;
    if (s < min) min = s;
    if (e > max) max = e;
  }
  return [min, max];
}

/** Generate nice scale tick values. */
function getScaleTicks(maxMs: number, count = 6): number[] {
  if (maxMs <= 0) return [0];
  const step = maxMs / (count - 1);
  const ticks: number[] = [];
  for (let i = 0; i < count; i++) {
    ticks.push(Math.round(step * i * 10) / 10);
  }
  return ticks;
}

export function Timeline({ events, totalDuration }: TimelineProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgWidth, setSvgWidth] = useState(0);
  const [threshold, setThreshold] = useState(1);

  const allCategories = useMemo(
    () => [...new Set(events.map((e) => e.category ?? "default"))],
    [events],
  );

  const [activeCategories, setActiveCategories] = useState<Set<string>>(
    () => new Set(allCategories),
  );

  useEffect(() => {
    setActiveCategories(new Set(allCategories));
  }, [allCategories]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSvgWidth(entry.contentRect.width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const filteredEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          e.duration_ms >= threshold &&
          activeCategories.has(e.category ?? "default"),
      ),
    [events, threshold, activeCategories],
  );

  if (events.length === 0) {
    return (
      <p className="text-[12px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)] py-4">
        {t("timeline.no_events")}
      </p>
    );
  }

  const origin = Math.min(...events.map((e) => e.start_time ?? 0));
  const requestEnd =
    totalDuration > 0
      ? totalDuration
      : Math.max(...events.map((e) => (e.end_time ?? 0) - origin));

  const scale = svgWidth > 0 ? svgWidth / requestEnd : 1;
  const viewBoxWidth = svgWidth + HORIZONTAL_MARGIN * 2;
  const SCALE_HEIGHT = 24;
  const viewBoxHeight = filteredEvents.length * EVENT_HEIGHT + SCALE_HEIGHT;

  const sectionEvents = filteredEvents.filter((e) => e.category === "section");
  const scaleTicks = getScaleTicks(requestEnd);

  return (
    <div className="space-y-4">
      {/* ── Controls bar ── */}
      <div className="flex flex-wrap items-start gap-6">
        {/* Legend */}
        <div className="flex-1 min-w-0">
          <TimelineLegend
            categories={allCategories}
            activeCategories={activeCategories}
            onChange={setActiveCategories}
          />
        </div>

        {/* Threshold */}
        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="timeline-threshold"
            className="text-[12px] font-medium text-[var(--sf-dark-text)] light:text-[var(--sf-gray-700)]"
          >
            {t("timeline.threshold")}
          </label>
          <input
            id="timeline-threshold"
            type="number"
            min={0}
            step={1}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value) || 0)}
            className="w-[60px] h-[26px] px-1.5 text-[12px] font-mono text-center rounded-sm border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-300)] bg-[var(--sf-dark-panel)] light:bg-white text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] focus:outline-none focus:ring-1 focus:ring-[var(--sf-green)]"
          />
          <span className="text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-400)]">
            ms
          </span>
        </div>
      </div>

      {/* ── SVG Timeline ── */}
      <div
        ref={containerRef}
        className="w-full rounded border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] bg-[var(--sf-dark-surface)] light:bg-white overflow-hidden"
      >
        {svgWidth > 0 && filteredEvents.length > 0 && (
          <svg
            width="100%"
            height={viewBoxHeight}
            viewBox={`${-HORIZONTAL_MARGIN} 0 ${viewBoxWidth} ${viewBoxHeight}`}
            className="block"
          >
            <defs>
              <pattern
                id="subrequest"
                patternUnits="userSpaceOnUse"
                width={20}
                height={20}
                viewBox="0 0 40 40"
              >
                <path
                  d="M0 40L40 0H20L0 20M40 40V20L20 40"
                  fill="var(--sf-dark-border)"
                  opacity={0.4}
                />
              </pattern>
            </defs>

            {/* ── Scale ruler at top ── */}
            <g className="timeline-scale">
              {/* Scale background */}
              <rect
                x={-HORIZONTAL_MARGIN}
                y={0}
                width={viewBoxWidth}
                height={SCALE_HEIGHT}
                fill="var(--sf-dark-panel)"
                className="light:fill-[var(--sf-gray-50)]"
              />
              {/* Scale bottom border */}
              <line
                x1={-HORIZONTAL_MARGIN}
                y1={SCALE_HEIGHT}
                x2={svgWidth + HORIZONTAL_MARGIN}
                y2={SCALE_HEIGHT}
                stroke="var(--sf-dark-border)"
                className="light:stroke-[var(--sf-gray-200)]"
                strokeWidth={1}
              />
              {/* Tick marks + labels */}
              {scaleTicks.map((ms, i) => {
                const x = (ms / requestEnd) * svgWidth;
                return (
                  <g key={i}>
                    <line
                      x1={x}
                      y1={SCALE_HEIGHT - 6}
                      x2={x}
                      y2={SCALE_HEIGHT}
                      stroke="var(--sf-dark-muted)"
                      strokeWidth={1}
                      opacity={0.5}
                    />
                    <text
                      x={x}
                      y={SCALE_HEIGHT - 9}
                      textAnchor="middle"
                      fontSize={10}
                      fontFamily="ui-monospace, monospace"
                      fill="var(--sf-dark-muted)"
                      className="light:fill-[var(--sf-gray-400)]"
                    >
                      {ms.toFixed(0)} ms
                    </text>
                  </g>
                );
              })}
            </g>

            {/* ── Origin line (t=0ms, full height) ── */}
            <path
              d={`M0,${SCALE_HEIGHT} v${viewBoxHeight - SCALE_HEIGHT}`}
              fill="none"
              stroke="var(--sf-dark-muted)"
              strokeWidth={1}
              opacity={0.2}
              strokeDasharray="4 2"
            />

            {/* ── Section backgrounds ── */}
            {sectionEvents.map((event, si) => {
              const [min, max] = getEventLimits(event, origin);
              const isSubrequest = event.name === "__section__.child";
              return (
                <rect
                  key={`bg-${si}`}
                  x={min * scale}
                  y={SCALE_HEIGHT}
                  width={Math.max((max - min) * scale, 1)}
                  height={viewBoxHeight - SCALE_HEIGHT}
                  fill={isSubrequest ? "url(#subrequest)" : "none"}
                  fillOpacity={isSubrequest ? 0.5 : 1}
                  stroke="var(--sf-dark-border)"
                  strokeWidth={isSubrequest ? 0 : 1}
                  opacity={0.4}
                />
              );
            })}

            {/* ── Event rows ── */}
            {filteredEvents.map((event, i) => {
              const color = getCategoryColor(event.category ?? "default");
              const [min, max] = getEventLimits(event, origin);
              const sName = shortName(event.name);
              const memStr = formatMemory(event.memory);
              const durationStr = `${event.duration_ms.toFixed(1)} ms`;
              const sublabel = memStr
                ? `  ${durationStr} / ${memStr}`
                : `  ${durationStr}`;

              const estimatedLabelWidth =
                (sName.length + sublabel.length) * 6.5;
              const alignLeft = min * scale + estimatedLabelWidth <= svgWidth;

              const periods = event.periods ?? [
                {
                  start: event.start_time,
                  end: event.end_time,
                  memory: event.memory,
                },
              ];

              const rowY = SCALE_HEIGHT + i * EVENT_HEIGHT;

              return (
                <g key={i} transform={`translate(0, ${rowY})`}>
                  <title>
                    {event.name}
                    {"\n"}
                    {durationStr}
                    {memStr ? `\n${memStr}` : ""}
                  </title>

                  {/* Alternating row background for readability */}
                  {i % 2 === 1 && (
                    <rect
                      x={-HORIZONTAL_MARGIN}
                      y={0}
                      width={viewBoxWidth}
                      height={EVENT_HEIGHT}
                      fill="var(--sf-dark-panel)"
                      className="light:fill-[var(--sf-gray-50)]"
                      opacity={0.3}
                    />
                  )}

                  {/* Bottom border of each row */}
                  <line
                    x1={-HORIZONTAL_MARGIN}
                    y1={EVENT_HEIGHT}
                    x2={svgWidth + HORIZONTAL_MARGIN}
                    y2={EVENT_HEIGHT}
                    stroke="var(--sf-dark-border)"
                    className="light:stroke-[var(--sf-gray-200)]"
                    strokeWidth={0.5}
                    opacity={0.5}
                  />

                  {/* Category color indicator (left edge) */}
                  <rect
                    x={-HORIZONTAL_MARGIN}
                    y={0}
                    width={3}
                    height={EVENT_HEIGHT}
                    fill={color}
                    opacity={0.6}
                  />

                  {/* Label */}
                  <text
                    x={alignLeft ? min * scale + 4 : max * scale - 4}
                    y={LABEL_Y}
                    textAnchor={alignLeft ? "start" : "end"}
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontSize={12}
                    fontWeight={event.category === "section" ? 600 : 400}
                    fill="var(--sf-dark-text)"
                    className="light:fill-[var(--sf-gray-700)]"
                  >
                    {sName}
                    <tspan
                      fill="var(--sf-dark-muted)"
                      className="light:fill-[var(--sf-gray-400)]"
                      fontSize={10}
                    >
                      {sublabel}
                    </tspan>
                  </text>

                  {/* Period bars */}
                  {periods.map((period, pi) => {
                    const pStart = (period.start - origin) * scale;
                    const pDuration = (period.end - period.start) * scale;
                    const pWidth = Math.max(pDuration, 2);
                    const isSection = event.category === "section";
                    const pathD = isSection
                      ? sectionPath(pStart, PERIOD_Y, pWidth)
                      : periodPath(pStart, PERIOD_Y, pWidth);

                    return (
                      <path
                        key={pi}
                        d={pathD}
                        fill={color}
                        strokeWidth={0}
                        opacity={0.9}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>
        )}

        {svgWidth > 0 && filteredEvents.length === 0 && (
          <p className="text-[12px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)] py-6 text-center">
            {t("timeline.no_events")}
          </p>
        )}
      </div>
    </div>
  );
}
