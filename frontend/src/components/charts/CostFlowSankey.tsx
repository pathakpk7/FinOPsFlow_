import { useEffect, useMemo, useRef, useState } from 'react';
import type { CostFlowLink, CostFlowNode } from '../../types/finops';
import { formatCurrency, formatInteger } from '../../utils/formatters';
import { CHART_COLORS } from './ChartConfig';

interface CostFlowSankeyProps {
  nodes: CostFlowNode[];
  links: CostFlowLink[];
  columns: string[];
  currency: string | null;
  height?: number;
}

interface PositionedNode extends CostFlowNode {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

interface PositionedLink extends CostFlowLink {
  path: string;
  strokeWidth: number;
  sourceNode: PositionedNode;
  targetNode: PositionedNode;
  color: string;
}

interface HoverState {
  type: 'node' | 'link';
  id: string;
  clientX: number;
  clientY: number;
}

const LAYER_COLORS: Record<CostFlowNode['layer'], string[]> = {
  provider: [CHART_COLORS.sky, CHART_COLORS.amber],
  account: ['#38bdf8', '#0ea5e9', '#6366f1', '#818cf8', '#14b8a6', '#f59e0b', '#64748b'],
  category: ['#6366f1', '#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#14b8a6', '#f43f5e', '#64748b'],
  service: ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#14b8a6', '#a855f7', '#06b6d4', '#64748b'],
  resource: ['#14b8a6', '#10b981', '#38bdf8', '#6366f1', '#f59e0b', '#8b5cf8', '#06b6d4', '#64748b'],
};

function getNodeColor(node: CostFlowNode, indexInColumn: number): string {
  if (node.label.startsWith('Other ')) return CHART_COLORS.slate;
  if (node.layer === 'provider') {
    const lower = node.label.toLowerCase();
    if (lower.includes('aws')) return CHART_COLORS.amber;
    if (lower.includes('azure')) return CHART_COLORS.sky;
  }
  const palette = LAYER_COLORS[node.layer] ?? LAYER_COLORS.category;
  return palette[indexInColumn % palette.length];
}

function truncateLabel(label: string, maxChars: number): string {
  if (label.length <= maxChars) return label;
  return `${label.slice(0, Math.max(4, maxChars - 1))}…`;
}

export function CostFlowSankey({
  nodes,
  links,
  columns,
  currency,
  height = 460,
}: CostFlowSankeyProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(960);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(680, Math.floor(el.getBoundingClientRect().width));
      setWidth(next);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    const numCols = Math.max(columns.length, 2);
    const padLeft = 18;
    const padRight = 18;
    const padTop = 36;
    const padBottom = 18;
    const nodeWidth = 16;
    const nodeGap = 10;

    const innerWidth = Math.max(320, width - padLeft - padRight - nodeWidth);
    const innerHeight = Math.max(220, height - padTop - padBottom);
    const colStep = numCols > 1 ? innerWidth / (numCols - 1) : 0;

    const byCol: CostFlowNode[][] = Array.from({ length: numCols }, () => []);
    for (const node of nodes) {
      if (node.column >= 0 && node.column < numCols) {
        byCol[node.column].push(node);
      }
    }

    const posMap = new Map<string, PositionedNode>();
    const positionedNodes: PositionedNode[] = [];

    for (let c = 0; c < numCols; c += 1) {
      const colNodes = byCol[c].sort((a, b) => {
        const aOther = a.label.startsWith('Other ') ? 1 : 0;
        const bOther = b.label.startsWith('Other ') ? 1 : 0;
        if (aOther !== bOther) return aOther - bOther;
        return b.value - a.value;
      });

      const totalVal = colNodes.reduce((sum, n) => sum + Math.max(0, n.value), 0) || 1;
      const totalGap = nodeGap * Math.max(0, colNodes.length - 1);
      const usableH = Math.max(80, innerHeight - totalGap);

      // Compute raw heights with a small 6px visual floor so tiny nodes remain hoverable
      const rawHeights = colNodes.map((n) => Math.max(6, (Math.max(0, n.value) / totalVal) * usableH));
      const rawSum = rawHeights.reduce((s, h) => s + h, 0) || 1;
      const scale = rawSum > usableH ? usableH / rawSum : 1;

      let cursorY = padTop;
      const x = padLeft + c * colStep;

      colNodes.forEach((n, idx) => {
        const h = Math.max(4, rawHeights[idx] * scale);
        const positioned: PositionedNode = {
          ...n,
          x,
          y: cursorY,
          w: nodeWidth,
          h,
          color: getNodeColor(n, idx),
        };
        posMap.set(n.id, positioned);
        positionedNodes.push(positioned);
        cursorY += h + nodeGap;
      });
    }

    // Track outbound and inbound vertical offsets per node so ribbons stack cleanly
    const sourceOffsets = new Map<string, number>();
    const targetOffsets = new Map<string, number>();

    const sortedLinks = [...links].sort((a, b) => {
      const sA = posMap.get(a.source);
      const sB = posMap.get(b.source);
      if (!sA || !sB) return 0;
      if (sA.column !== sB.column) return sA.column - sB.column;
      if (sA.y !== sB.y) return sA.y - sB.y;
      const tA = posMap.get(a.target);
      const tB = posMap.get(b.target);
      return (tA?.y ?? 0) - (tB?.y ?? 0);
    });

    const positionedLinks: PositionedLink[] = [];
    for (const link of sortedLinks) {
      const sNode = posMap.get(link.source);
      const tNode = posMap.get(link.target);
      if (!sNode || !tNode || link.value <= 0) continue;

      const sRatio = sNode.value > 0 ? link.value / sNode.value : 0;
      const tRatio = tNode.value > 0 ? link.value / tNode.value : 0;
      const sThickness = Math.max(1.2, Math.min(sNode.h, sRatio * sNode.h));
      const tThickness = Math.max(1.2, Math.min(tNode.h, tRatio * tNode.h));
      const strokeWidth = Math.max(1.2, (sThickness + tThickness) / 2);

      const sOff = sourceOffsets.get(sNode.id) ?? 0;
      const tOff = targetOffsets.get(tNode.id) ?? 0;

      const y0 = Math.min(sNode.y + sNode.h - strokeWidth / 2, sNode.y + sOff + sThickness / 2);
      const y1 = Math.min(tNode.y + tNode.h - strokeWidth / 2, tNode.y + tOff + tThickness / 2);

      sourceOffsets.set(sNode.id, Math.min(sNode.h, sOff + sRatio * sNode.h));
      targetOffsets.set(tNode.id, Math.min(tNode.h, tOff + tRatio * tNode.h));

      const x0 = sNode.x + sNode.w;
      const x1 = tNode.x;
      const midX = (x0 + x1) / 2;
      const path = `M ${x0} ${y0} C ${midX} ${y0}, ${midX} ${y1}, ${x1} ${y1}`;

      positionedLinks.push({
        ...link,
        path,
        strokeWidth,
        sourceNode: sNode,
        targetNode: tNode,
        color: sNode.color,
      });
    }

    const columnHeaders = columns.map((label, c) => ({
      label,
      x: padLeft + c * colStep,
      align: (c === 0 ? 'start' : c === numCols - 1 ? 'end' : 'middle') as
        | 'start'
        | 'middle'
        | 'end',
      textX:
        c === 0
          ? padLeft
          : c === numCols - 1
            ? padLeft + c * colStep + nodeWidth
            : padLeft + c * colStep + nodeWidth / 2,
    }));

    return { nodes: positionedNodes, links: positionedLinks, columnHeaders, posMap };
  }, [nodes, links, columns, width, height]);

  const activeFocusNodeId =
    hover?.type === 'node' ? hover.id : selectedNodeId;
  const activeFocusLinkId = hover?.type === 'link' ? hover.id : null;

  const connectedNodeIds = useMemo(() => {
    if (!activeFocusNodeId) return null;
    const set = new Set<string>([activeFocusNodeId]);
    for (const l of links) {
      if (l.source === activeFocusNodeId || l.target === activeFocusNodeId) {
        set.add(l.source);
        set.add(l.target);
      }
    }
    return set;
  }, [activeFocusNodeId, links]);

  const hoveredNode =
    hover?.type === 'node' ? layout.posMap.get(hover.id) ?? null : null;
  const hoveredLink =
    hover?.type === 'link'
      ? layout.links.find((l) => `${l.source}>>>${l.target}` === hover.id) ?? null
      : null;

  return (
    <div ref={containerRef} className="relative w-full overflow-x-auto">
      <div className="min-w-[680px]">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Interactive cloud cost-flow Sankey diagram"
          className="block w-full select-none"
          onClick={() => setSelectedNodeId(null)}
        >
          {/* Column stage headers */}
          {layout.columnHeaders.map((col) => (
            <text
              key={col.label}
              x={col.textX}
              y={18}
              textAnchor={col.align}
              className="fill-slate-500 text-[11px] font-semibold uppercase tracking-wider dark:fill-slate-400"
            >
              {col.label}
            </text>
          ))}

          {/* Flow ribbons */}
          <g fill="none">
            {layout.links.map((link) => {
              const linkId = `${link.source}>>>${link.target}`;
              const isLinkHovered = activeFocusLinkId === linkId;
              const isNodeMatch =
                !activeFocusNodeId ||
                link.source === activeFocusNodeId ||
                link.target === activeFocusNodeId;
              const opacity = activeFocusLinkId
                ? isLinkHovered
                  ? 0.85
                  : 0.08
                : activeFocusNodeId
                  ? isNodeMatch
                    ? 0.65
                    : 0.08
                  : 0.34;

              return (
                <path
                  key={linkId}
                  d={link.path}
                  stroke={link.color}
                  strokeWidth={link.strokeWidth}
                  strokeOpacity={opacity}
                  className="cursor-pointer transition-opacity duration-150"
                  onMouseMove={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    if (!rect) return;
                    setHover({
                      type: 'link',
                      id: linkId,
                      clientX: e.clientX - rect.left,
                      clientY: e.clientY - rect.top,
                    });
                  }}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </g>

          {/* Nodes & labels */}
          <g>
            {layout.nodes.map((node) => {
              const isConnected =
                !connectedNodeIds || connectedNodeIds.has(node.id);
              const isLastCol = node.column === columns.length - 1;
              const labelX = isLastCol ? node.x - 8 : node.x + node.w + 8;
              const textAnchor = isLastCol ? 'end' : 'start';
              const showValueInline = node.h >= 24;
              const maxChars = node.column === 0 ? 18 : 24;

              return (
                <g
                  key={node.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${node.full_name}: ${formatCurrency(node.value, currency)} (${node.percentage.toFixed(1)}%)`}
                  className="cursor-pointer outline-none transition-opacity duration-150"
                  style={{ opacity: isConnected ? 1 : 0.25 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId((prev) => (prev === node.id ? null : node.id));
                  }}
                  onFocus={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const parentRect = containerRef.current?.getBoundingClientRect();
                    if (!parentRect) return;
                    setHover({
                      type: 'node',
                      id: node.id,
                      clientX: rect.left - parentRect.left + rect.width / 2,
                      clientY: rect.top - parentRect.top,
                    });
                  }}
                  onBlur={() => setHover(null)}
                  onMouseMove={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    if (!rect) return;
                    setHover({
                      type: 'node',
                      id: node.id,
                      clientX: e.clientX - rect.left,
                      clientY: e.clientY - rect.top,
                    });
                  }}
                  onMouseLeave={() => setHover(null)}
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx={4}
                    fill={node.color}
                    stroke={selectedNodeId === node.id ? '#ffffff' : 'transparent'}
                    strokeWidth={selectedNodeId === node.id ? 2 : 0}
                  />
                  {node.h >= 12 && (
                    <text
                      x={labelX}
                      y={showValueInline ? node.y + node.h / 2 - 4 : node.y + node.h / 2 + 4}
                      textAnchor={textAnchor}
                      className="fill-slate-800 text-[11px] font-semibold dark:fill-slate-100"
                    >
                      {truncateLabel(node.label, maxChars)}
                    </text>
                  )}
                  {showValueInline && (
                    <text
                      x={labelX}
                      y={node.y + node.h / 2 + 10}
                      textAnchor={textAnchor}
                      className="fill-slate-500 text-[10px] tabular-nums dark:fill-slate-400"
                    >
                      {formatCurrency(node.value, currency)} · {node.percentage.toFixed(1)}%
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Floating Tooltip */}
      {hover && (hoveredNode || hoveredLink) && (
        <div
          className="pointer-events-none absolute z-20 max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3.5 py-2.5 text-xs shadow-xl"
          style={{
            left: Math.min(Math.max(12, hover.clientX + 14), Math.max(12, width - 270)),
            top: Math.max(12, hover.clientY - 12),
          }}
        >
          {hoveredNode && (
            <div className="space-y-1.5">
              <div className="border-b border-[var(--border-subtle)] pb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-500">
                  {columns[hoveredNode.column] ?? hoveredNode.layer}
                </span>
                <p className="break-all font-semibold text-slate-900 dark:text-slate-100">
                  {hoveredNode.full_name}
                </p>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Flow Cost</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(hoveredNode.value, currency)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Share of Positive Total</span>
                <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {hoveredNode.percentage.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Line Items</span>
                <span className="tabular-nums text-slate-700 dark:text-slate-200">
                  {formatInteger(hoveredNode.record_count)}
                </span>
              </div>
            </div>
          )}

          {hoveredLink && (
            <div className="space-y-1.5">
              <div className="border-b border-[var(--border-subtle)] pb-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Cost Flow Path
                </p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {hoveredLink.sourceNode.label} → {hoveredLink.targetNode.label}
                </p>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Allocated Flow</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(hoveredLink.value, currency)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Share of Positive Total</span>
                <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {hoveredLink.percentage.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Line Items</span>
                <span className="tabular-nums text-slate-700 dark:text-slate-200">
                  {formatInteger(hoveredLink.record_count)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedNodeId && (
        <div className="mt-2 flex items-center justify-between rounded-lg border border-sky-500/25 bg-sky-500/5 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span>
            Focused on{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {layout.posMap.get(selectedNodeId)?.label ?? selectedNodeId}
            </strong>{' '}
            (showing directly connected flows)
          </span>
          <button
            type="button"
            onClick={() => setSelectedNodeId(null)}
            className="font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400"
          >
            Clear Focus
          </button>
        </div>
      )}
    </div>
  );
}
