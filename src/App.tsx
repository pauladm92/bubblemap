import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionLineType,
  ConnectionMode,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeMarker,
  getNodesBounds,
  getViewportForBounds,
} from '@xyflow/react';
import { nanoid } from 'nanoid';
import '@xyflow/react/dist/style.css';
import './app.css';

import BubbleNodeView from './nodes/BubbleNode';
import LinkEdgeView from './edges/LinkEdge';
import AddBubbleDialog from './components/AddBubbleDialog';
import SidePanel from './components/SidePanel';
import Legend, { legendEntries } from './components/Legend';
import MeaningsDialog from './components/MeaningsDialog';
import NoteReader from './components/NoteReader';
import Logo from './components/Logo';
import { useForceLayout } from './layout/useForceLayout';
import { ChartContext, type ViewMode } from './ChartContext';
import { DEFAULT_LINK, type BubbleData, type BubbleNode, type LinkData, type LinkEdge, type LineStyle, type Shape } from './types';
import {
  chartFromFile,
  chartToFile,
  deleteChart,
  download,
  listCharts,
  loadChart,
  newChart,
  openInitialChart,
  safeFilename,
  saveChart,
  setCurrentId,
  type SavedChart,
} from './storage';
import { ChartsMenu } from './components/ChartsMenu';
import { toPng } from 'html-to-image';

const nodeTypes = { bubble: BubbleNodeView };
const edgeTypes = { link: LinkEdgeView };

function marker(color: string): EdgeMarker {
  return { type: MarkerType.ArrowClosed, color, width: 18, height: 18 };
}

/** React Flow draws arrowheads from markerStart/markerEnd, so keep them in step with the line's settings. */
export function withMarkers(e: LinkEdge): LinkEdge {
  const d = e.data ?? DEFAULT_LINK;
  return {
    ...e,
    markerEnd: d.arrow === 'end' || d.arrow === 'both' ? marker(d.color) : undefined,
    markerStart: d.arrow === 'start' || d.arrow === 'both' ? marker(d.color) : undefined,
  };
}

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#f8fafc';

const STRENGTH_LABEL = (s: number) => (s === 0 ? 'Off' : s < 35 ? 'Gentle' : s < 70 ? 'Medium' : 'Strong');

export type Mode = 'edit' | 'view';
export type Theme = 'light' | 'dark';

interface EditorProps {
  mode: Mode;
  setMode: (m: Mode) => void;
  theme: Theme;
  toggleTheme: () => void;
  initial: SavedChart;
  onSwitch: (c: SavedChart) => void;
  onDeleted: (id: string) => void;
}

function Editor({ initial, onSwitch, onDeleted, mode, setMode, theme, toggleTheme }: EditorProps) {
  const editing = mode === 'edit';
  const [readingId, setReadingId] = useState<string | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<BubbleNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<LinkEdge>(initial.edges.map(withMarkers));
  const [title, setTitle] = useState(initial.title);
  const [strength, setStrength] = useState(initial.layout.strength);
  const [view, setView] = useState<ViewMode>(initial.view);
  const [bubbleTypes, setBubbleTypes] = useState(initial.bubbleTypes);
  const [legend, setLegend] = useState(initial.legend);
  const [showLegend, setShowLegend] = useState(initial.showLegend);
  const [editingMeanings, setEditingMeanings] = useState(false);
  const [adding, setAdding] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const rf = useReactFlow<BubbleNode, LinkEdge>();

  const layout = useForceLayout(nodes, edges, setNodes, editing ? strength : 0);

  // Autosave to this browser. Throttled (not debounced) so a running layout can't starve it.
  const latest = useRef<SavedChart>(initial);
  const dirty = useRef(false);
  const deleted = useRef(false);
  useEffect(() => {
    latest.current = { ...initial, title, nodes, edges, bubbleTypes, view, layout: { strength }, legend, showLegend };
    dirty.current = true;
  }, [initial, title, nodes, edges, bubbleTypes, view, strength, legend, showLegend]);
  useEffect(() => {
    const flush = () => {
      if (!dirty.current || deleted.current) return;
      dirty.current = false;
      saveChart(latest.current);
    };
    const timer = setInterval(flush, 600);
    const onHide = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, []);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId);

  const createBubble = useCallback(
    (data: BubbleData) => {
      const pane = document.querySelector('.react-flow')?.getBoundingClientRect();
      const centre = rf.screenToFlowPosition({
        x: (pane?.left ?? 0) + (pane?.width ?? window.innerWidth) / 2,
        y: (pane?.top ?? 0) + (pane?.height ?? window.innerHeight) / 2,
      });
      const anchor = nodes.find((n) => n.id === selectedNodeId);
      const base = anchor ? { x: anchor.position.x + 220, y: anchor.position.y + 40 } : centre;
      const jitter = () => (Math.random() - 0.5) * 80;
      const id = nanoid(8);
      setNodes((nds) => [
        ...nds.map((n) => ({ ...n, selected: false })),
        { id, type: 'bubble', position: { x: base.x - 80 + jitter(), y: base.y - 25 + jitter() }, data, selected: true },
      ]);
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
      setAdding(false);
    },
    [nodes, rf, selectedNodeId, setNodes],
  );

  const onConnect = useCallback(
    (c: Connection) => {
      if (!c.source || !c.target || c.source === c.target) return;
      setEdges((eds) =>
        addEdge(withMarkers({ ...c, id: nanoid(8), type: 'link', data: { ...DEFAULT_LINK } } as LinkEdge), eds),
      );
    },
    [setEdges],
  );

  const updateNode = useCallback(
    (id: string, patch: Partial<BubbleData>) =>
      setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n))),
    [setNodes],
  );

  const updateEdge = useCallback(
    (id: string, patch: Partial<LinkData>) =>
      setEdges((eds) => eds.map((e) => (e.id === id ? withMarkers({ ...e, data: { ...(e.data ?? DEFAULT_LINK), ...patch } }) : e))),
    [setEdges],
  );

  const deleteNode = useCallback(
    (id: string) => {
      setNodes((nds) => nds.filter((n) => n.id !== id));
      setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
      setSelectedNodeId(null);
    },
    [setNodes, setEdges],
  );

  const deleteEdge = useCallback(
    (id: string) => {
      setEdges((eds) => eds.filter((e) => e.id !== id));
      setSelectedEdgeId(null);
    },
    [setEdges],
  );

  const reverseEdge = useCallback(
    (id: string) =>
      setEdges((eds) => eds.map((e) => (e.id === id ? { ...e, source: e.target, target: e.source } : e))),
    [setEdges],
  );

  const unpinAll = () => {
    setNodes((nds) => nds.map((n) => (n.data.pinned ? { ...n, data: { ...n.data, pinned: false } } : n)));
    if (strength === 0) setStrength(50);
    layout.kick(0.8);
  };

  const exportImage = async () => {
    const el = document.querySelector<HTMLElement>('.react-flow__viewport');
    if (!el || nodes.length === 0) return;
    const bounds = getNodesBounds(nodes);
    const pad = 60;
    const scale = 2;
    const width = Math.min(8000, (bounds.width + pad * 2) * scale);
    const height = Math.min(8000, (bounds.height + pad * 2) * scale);
    const vp = getViewportForBounds(bounds, width, height, 0.05, 4, pad * scale);
    const legendEl = document.querySelector<HTMLElement>('.legend-card');
    const url = await toPng(el, {
      backgroundColor: cssVar('--canvas'),
      width,
      height,
      pixelRatio: 1,
      style: { width: `${width}px`, height: `${height}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
    });
    const img = await new Promise<HTMLImageElement>((res) => {
      const i = new Image();
      i.onload = () => res(i);
      i.src = url;
    });
    // Add title and legend so the picture explains itself.
    const legendUrl = legendEl && entries.length ? await toPng(legendEl, { pixelRatio: scale, filter: (n) => !(n instanceof HTMLElement && n.classList.contains('link-btn')) }) : null;
    let li: HTMLImageElement | null = null;
    if (legendUrl) {
      li = await new Promise<HTMLImageElement>((res) => {
        const i = new Image();
        i.onload = () => res(i);
        i.src = legendUrl;
      });
    }
    const head = 60 * scale;
    const side = li ? li.width + 32 * scale : 0;
    const canvas = document.createElement('canvas');
    canvas.width = width + side;
    canvas.height = Math.max(height, li ? li.height + 32 * scale : 0) + head;
    const g = canvas.getContext('2d')!;
    g.fillStyle = cssVar('--canvas');
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = cssVar('--ink');
    g.font = `700 ${22 * scale}px Inter, system-ui, sans-serif`;
    g.fillText(title || 'Untitled chart', 24 * scale, 40 * scale);
    g.drawImage(img, 0, head);
    if (li) g.drawImage(li, width + 8 * scale, head + 16 * scale);
    canvas.toBlob((b) => b && download(b, `${safeFilename(title)}.png`), 'image/png');
  };

  const exportFile = () => download(chartToFile(latest.current), `${safeFilename(title)}.bubblemap.json`);

  const switchTo = (c: SavedChart) => {
    saveChart(latest.current);
    dirty.current = false;
    onSwitch(c);
  };

  const nodeTitle = useCallback((id: string) => nodes.find((n) => n.id === id)?.data.title || 'Untitled', [nodes]);
  const ctx = useMemo(() => ({ bubbleTypes, view, legend, readingId: editing ? null : readingId }), [bubbleTypes, view, legend, editing, readingId]);
  const entries = useMemo(() => legendEntries(legend, bubbleTypes), [legend, bubbleTypes]);
  const usage = useMemo(() => {
    const colors = new Set<string>();
    const shapes = new Set<Shape>();
    const lines = new Set<LineStyle>();
    const types: Record<string, number> = {};
    for (const n of nodes) {
      colors.add(n.data.color.toLowerCase());
      shapes.add(n.data.shape);
      types[n.data.typeId] = (types[n.data.typeId] ?? 0) + 1;
    }
    for (const e of edges) if (e.data) {
      colors.add(e.data.color.toLowerCase());
      lines.add(e.data.lineStyle);
    }
    return { colors: [...colors], shapes, lines, types };
  }, [nodes, edges]);
  const readingNode = !editing ? nodes.find((n) => n.id === readingId) : undefined;
  const pinnedCount = nodes.filter((n) => n.data.pinned).length;

  return (
    <ChartContext.Provider value={ctx}>
      <div className={`app ${editing ? 'editing' : 'viewing'}`}>
        <header className="topbar">
          <div className="brand" title="Bubblemap">
            <Logo size={26} />
          </div>
          <ChartsMenu
            currentId={initial.id}
            list={listCharts}
            onOpen={(id) => {
              const c = loadChart(id);
              if (c) switchTo(c);
            }}
            onNew={() => {
              const c = newChart();
              c.bubbleTypes = bubbleTypes;
              c.legend = legend;
              switchTo(c);
            }}
            onDuplicate={() => switchTo({ ...latest.current, id: nanoid(10), title: `${title || 'Untitled chart'} (copy)` })}
            onDelete={(id) => {
              if (id === initial.id) {
                deleted.current = true;
                onDeleted(id);
              } else deleteChart(id);
            }}
            onImport={async (f) => {
              try {
                switchTo(await chartFromFile(f));
              } catch (err) {
                window.alert(err instanceof Error ? err.message : 'Could not open that file.');
              }
            }}
            onExportFile={exportFile}
            onExportImage={exportImage}
          />
          <input
            className="chart-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            readOnly={!editing}
            aria-label="Chart title"
            placeholder="Untitled chart"
          />

          <div className="topbar-spacer" />

          {editing && (
            <>
          <div className="toolbar-group" title="How strongly bubbles push apart and rearrange themselves">
            <label htmlFor="strength" className="toolbar-label">Layout</label>
            <input
              id="strength"
              type="range"
              min={0}
              max={100}
              step={5}
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
            />
            <span className="strength-value">{STRENGTH_LABEL(strength)}</span>
          </div>
          <button className="btn small" onClick={unpinAll} disabled={pinnedCount === 0} title="Let auto-layout move every bubble again">
            Unpin all{pinnedCount ? ` (${pinnedCount})` : ''}
          </button>

          <button className="btn small" onClick={() => setEditingMeanings(true)} title="Say what colours, shapes, lines and bubble types mean">
            Meanings
          </button>
            </>
          )}

          <div className="segmented small" role="radiogroup" aria-label="View">
            {(
              [
                ['compact', 'Titles', 'Titles only'],
                ['detailed', 'Preview', 'Titles with a short preview of the notes'],
                ['full', 'Full notes', 'Show all notes inside each bubble'],
              ] as [ViewMode, string, string][]
            ).map(([v, label, tip]) => (
              <button key={v} role="radio" aria-checked={view === v} title={tip} className={view === v ? 'on' : ''} onClick={() => setView(v)}>
                {label}
              </button>
            ))}
          </div>

          <div className="segmented small mode-toggle" role="radiogroup" aria-label="Mode">
            <button role="radio" aria-checked={editing} className={editing ? 'on' : ''} onClick={() => setMode('edit')} title="Add and change bubbles and lines">
              ✎ Edit
            </button>
            <button
              role="radio"
              aria-checked={!editing}
              className={!editing ? 'on' : ''}
              onClick={() => {
                setSelectedNodeId(null);
                setSelectedEdgeId(null);
                setMode('view');
              }}
              title="Read-only: click a bubble to read its notes"
            >
              👁 View
            </button>
          </div>

          <button className="icon-btn theme-btn" onClick={toggleTheme} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-label="Toggle dark mode">
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><circle cx="12" cy="12" r="4.5" fill="currentColor" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="currentColor" /></svg>
            )}
          </button>
        </header>

        <main className="canvas">
          <ReactFlow<BubbleNode, LinkEdge>
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeDragStart={layout.onNodeDragStart}
            onNodeDrag={layout.onNodeDrag}
            onNodeDragStop={layout.onNodeDragStop}
            onNodeClick={(_, n) => {
              if (!editing) {
                setReadingId(n.id);
                // Keep the bubble in view once the reading panel has opened.
                setTimeout(() => rf.setCenter(n.position.x + (n.measured?.width ?? 150) / 2, n.position.y + (n.measured?.height ?? 50) / 2, { duration: 350, zoom: rf.getZoom() }), 60);
                return;
              }
              setSelectedNodeId(n.id);
              setSelectedEdgeId(null);
            }}
            onEdgeClick={(_, e) => {
              if (!editing) return;
              setSelectedEdgeId(e.id);
              setSelectedNodeId(null);
            }}
            onPaneClick={() => {
              setReadingId(null);
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            onNodesDelete={(del) => del.some((n) => n.id === selectedNodeId) && setSelectedNodeId(null)}
            onEdgesDelete={(del) => del.some((e) => e.id === selectedEdgeId) && setSelectedEdgeId(null)}
            nodesDraggable={editing}
            nodesConnectable={editing}
            elementsSelectable={editing}
            edgesFocusable={editing}
            forceColorMode={theme}
            connectionMode={ConnectionMode.Loose}
            connectionLineType={ConnectionLineType.Straight}
            connectionLineStyle={{ stroke: 'var(--accent)', strokeWidth: 2, strokeDasharray: '6 4' }}
            connectionRadius={40}
            fitView
            fitViewOptions={{ padding: 0.3, maxZoom: 1.2 }}
            minZoom={0.15}
            maxZoom={2.5}
            deleteKeyCode={editing ? ['Backspace', 'Delete'] : null}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1.3} color={theme === 'dark' ? '#26344b' : '#cbd5e1'} />
            <Controls showInteractive={false} position="bottom-right" style={{ marginBottom: 96 }} />
            <MiniMap
              position="top-right"
              pannable
              zoomable
              nodeColor={(n) => (n.data as BubbleData).color}
              nodeBorderRadius={6}
              maskColor={theme === 'dark' ? 'rgba(11,17,32,.7)' : 'rgba(241,245,249,.7)'}
            />
          </ReactFlow>

          {nodes.length === 0 && editing && (
            <div className="empty-hint">
              <h3>Start your map</h3>
              <p>Press <strong>+</strong> to add your first bubble.</p>
              <p className="muted">Drag from the small dot on a bubble's edge to another bubble to connect them. Click a bubble to open its notes.</p>
            </div>
          )}

          <Legend
            entries={entries}
            open={showLegend}
            onToggle={() => setShowLegend((o) => !o)}
            onEdit={editing ? () => setEditingMeanings(true) : undefined}
          />

          {editing && (
            <button className="fab" aria-label="Add a bubble" title="Add a bubble" onClick={() => setAdding(true)}>
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
          )}
          {!editing && nodes.length > 0 && <div className="view-hint">View mode · click a bubble to read it</div>}
        </main>

        {editing ? (
          <SidePanel
            node={selectedNode}
            edge={selectedEdge}
            nodeTitle={nodeTitle}
            bubbleTypes={bubbleTypes}
            onClose={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            onNodeChange={updateNode}
            onEdgeChange={updateEdge}
            onDeleteNode={deleteNode}
            onDeleteEdge={deleteEdge}
            onReverseEdge={reverseEdge}
          />
        ) : readingNode ? (
          <NoteReader
            node={readingNode}
            nodes={nodes}
            edges={edges}
            bubbleTypes={bubbleTypes}
            colorMeaning={legend.colors[readingNode.data.color.toLowerCase()]?.trim() || undefined}
            onNavigate={(id) => {
              setReadingId(id);
              const n = nodes.find((x) => x.id === id);
              if (n) rf.setCenter(n.position.x + (n.measured?.width ?? 150) / 2, n.position.y + (n.measured?.height ?? 50) / 2, { duration: 400, zoom: rf.getZoom() });
            }}
            onClose={() => setReadingId(null)}
          />
        ) : (
          <aside className="reader-closed" />
        )}

        <MeaningsDialog
          open={editingMeanings}
          onClose={() => setEditingMeanings(false)}
          legend={legend}
          onLegendChange={setLegend}
          bubbleTypes={bubbleTypes}
          onTypesChange={setBubbleTypes}
          usedColors={usage.colors}
          usedShapes={usage.shapes}
          usedLines={usage.lines}
          typeUsage={usage.types}
        />

        <AddBubbleDialog open={adding} bubbleTypes={bubbleTypes} onCancel={() => setAdding(false)} onCreate={createBubble} />
      </div>
    </ChartContext.Provider>
  );
}

function initialTheme(): Theme {
  const saved = localStorage.getItem('bubblemap:theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [chart, setChart] = useState<SavedChart>(() => openInitialChart());
  const [mode, setModeState] = useState<Mode>(() => (localStorage.getItem('bubblemap:mode') === 'view' ? 'view' : 'edit'));
  const [theme, setTheme] = useState<Theme>(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('bubblemap:theme', theme);
  }, [theme]);
  const setMode = useCallback((m: Mode) => {
    localStorage.setItem('bubblemap:mode', m);
    setModeState(m);
  }, []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const open = useCallback((c: SavedChart) => {
    saveChart(c);
    setCurrentId(c.id);
    setChart(c);
  }, []);
  const onDeleted = useCallback((id: string) => {
    deleteChart(id);
    const next = listCharts()[0];
    const c = (next && loadChart(next.id)) || newChart('My first map');
    open(c);
  }, [open]);
  return (
    <ReactFlowProvider key={chart.id}>
      <Editor initial={chart} onSwitch={open} onDeleted={onDeleted} mode={mode} setMode={setMode} theme={theme} toggleTheme={toggleTheme} />
    </ReactFlowProvider>
  );
}
