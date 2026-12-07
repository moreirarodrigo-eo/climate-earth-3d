import { useEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";

const EARTH_TEXTURE =
  "https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg";

const REGIONS = {
  nino34: {
    label: "Niño 3.4 (170°W–120°W)",
    coords: [
      { lat: 5, lng: -170 },
      { lat: 5, lng: -120 },
      { lat: -5, lng: -120 },
      { lat: -5, lng: -170 },
      { lat: 5, lng: -170 }
    ]
  },
  nino3: {
    label: "Niño 3 (150°W–90°W · mais próximo da América do Sul)",
    coords: [
      { lat: 5, lng: -150 },
      { lat: 5, lng: -90 },
      { lat: -5, lng: -90 },
      { lat: -5, lng: -150 },
      { lat: 5, lng: -150 }
    ]
  },
  nino12: {
    label: "Niño 1+2 (90°W–80°W · costa do Peru/Equador)",
    coords: [
      { lat: 0, lng: -90 },
      { lat: 0, lng: -80 },
      { lat: -10, lng: -80 },
      { lat: -10, lng: -90 },
      { lat: 0, lng: -90 }
    ]
  }
};

interface TimeFrame {
  date: string;
  label: string;
  nino12: number;
  nino3: number;
  nino34: number;
  nino4: number;
  texture: string;
}

interface TimeSeriesData {
  source: string;
  cadence: string;
  frames: TimeFrame[];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar imagem: ${src}`));
    img.src = src;
  });
}

function fmtTemp(val: number) {
  return `${val > 0 ? "+" : ""}${val.toFixed(2).replace(".", ",")} °C`;
}

function getTempColor(val: number) {
  if (val >= 0.5) return "#f97316";
  if (val <= -0.5) return "#38bdf8";
  return "#cbd5e1";
}

function EnsoLiveChart({
  frames,
  currentIdx,
  onSelectIdx,
  layer
}: {
  frames: TimeFrame[];
  currentIdx: number;
  onSelectIdx?: (idx: number) => void;
  layer: string;
}) {
  if (frames.length === 0) {
    return (
      <div className="metric-card">
        <div className="metric-label">EVOLUÇÃO ENSO (NIÑO 3.4)</div>
        <div className="metric-note">Aguardando dados...</div>
      </div>
    );
  }

  const current = frames[currentIdx] ?? frames[0];
  const width = 800; 
  const height = 180; 
  const padL = 40;
  const padR = 20;
  const padT = 20;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const isSst = layer === "sst";
  
  // Calcula a média histórica para a anomalia (baseada em todos os dados do JSON)
  const avgNino34 = frames.reduce((acc, f) => acc + f.nino34, 0) / frames.length;
  
  // Cria os valores do gráfico: se for SST, usa o valor bruto; se for anomalia, subtrai a média
  const chartVals = frames.map(f => isSst ? f.nino34 : f.nino34 - avgNino34);
  const currentVal = isSst ? current.nino34 : current.nino34 - avgNino34;

  // Ajuste dinâmico do eixo Y
  const minVal = isSst ? Math.min(20, ...chartVals) : Math.min(-2.5, ...chartVals);
  const maxVal = isSst ? Math.max(30, ...chartVals) : Math.max(2.5, ...chartVals);
  const range = maxVal - minVal || 1;

  const xOf = (i: number) =>
    frames.length <= 1 ? padL : padL + (i / (frames.length - 1)) * plotW;
  const yOf = (v: number) => padT + ((maxVal - v) / range) * plotH;

  const fullPath = frames
    .map((f, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(chartVals[i]).toFixed(1)}`)
    .join(" ");

  const activePath = frames
    .slice(0, currentIdx + 1)
    .map((f, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(chartVals[i]).toFixed(1)}`)
    .join(" ");

  const cx = xOf(currentIdx);
  const cy = yOf(currentVal);
  
  // Linhas de referência dinâmicas
  const yZero = yOf(isSst ? 25 : 0);
  const yWarm = yOf(isSst ? 28 : 0.5);
  const yCool = yOf(isSst ? 22 : -0.5);
  
  const accentColor = isSst ? "#f97316" : getTempColor(currentVal);

  return (
    <div className="metric-card" style={{ padding: 0, background: "transparent", border: "none" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 10,
          padding: "0 10px"
        }}
      >
        <div className="metric-label" style={{ margin: 0, fontSize: 12 }}>
          EVOLUÇÃO TEMPORAL DO ÍNDICE NIÑO 3.4 ({isSst ? "SST" : "ANOMALIA"})
        </div>
        <div style={{ display: "flex", gap: 15, alignItems: "baseline" }}>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }}>
            {current.label}
          </span>
          <strong style={{ fontSize: 16, color: accentColor }}>
            {isSst ? `${currentVal.toFixed(1)} °C` : fmtTemp(currentVal)}
          </strong>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
        aria-label="Gráfico temporal do índice Niño 3.4"
        onClick={(e) => {
          if (!onSelectIdx) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = ((e.clientX - rect.left) / rect.width) * width;
          const pct = (clickX - padL) / plotW;
          const idx = Math.round(pct * (frames.length - 1));
          onSelectIdx(Math.max(0, Math.min(frames.length - 1, idx)));
        }}
      >
        {/* Faixas de fundo */}
        <rect x={padL} y={yWarm} width={plotW} height={yZero - yWarm} fill="rgba(249,115,22,0.08)" />
        <rect x={padL} y={yZero} width={plotW} height={yCool - yZero} fill="rgba(56,189,248,0.08)" />

        {/* Linhas de referência */}
        <line x1={padL} y1={yWarm} x2={width - padR} y2={yWarm} stroke="rgba(249,115,22,0.4)" strokeDasharray="2 2" strokeWidth={1} />
        <line x1={padL} y1={yZero} x2={width - padR} y2={yZero} stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
        <line x1={padL} y1={yCool} x2={width - padR} y2={yCool} stroke="rgba(56,189,248,0.4)" strokeDasharray="2 2" strokeWidth={1} />

        {/* Rótulos Y */}
        <text x={padL - 5} y={yWarm + 4} fontSize="10" fill="rgba(249,115,22,0.8)" textAnchor="end">
          {isSst ? "28°" : "+0.5"}
        </text>
        <text x={padL - 5} y={yZero + 4} fontSize="10" fill="rgba(255,255,255,0.5)" textAnchor="end">
          {isSst ? "25°" : "0"}
        </text>
        <text x={padL - 5} y={yCool + 4} fontSize="10" fill="rgba(56,189,248,0.8)" textAnchor="end">
          {isSst ? "22°" : "-0.5"}
        </text>

        {/* Série completa */}
        <path d={fullPath} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} />
        
        {/* Série ativa */}
        <path d={activePath} fill="none" stroke={accentColor} strokeWidth={2.5} strokeLinejoin="round" />

        {/* Cursor */}
        <line x1={cx} y1={padT} x2={cx} y2={height - padB} stroke="rgba(255,255,255,0.5)" strokeDasharray="3 3" strokeWidth={1} />
        <circle cx={cx} cy={cy} r={5} fill={accentColor} stroke="#0b1220" strokeWidth={2} />

        {/* Rótulos X (Anos) */}
        <text x={padL} y={height - 5} fontSize="10" fill="rgba(255,255,255,0.5)">{frames[0].label.slice(0, 4)}</text>
        <text x={width / 2} y={height - 5} fontSize="10" fill="rgba(255,255,255,0.5)" textAnchor="middle">
          {frames[Math.floor(frames.length / 2)].label.slice(0, 4)}
        </text>
        <text x={width - padR} y={height - 5} fontSize="10" fill="rgba(255,255,255,0.5)" textAnchor="end">{frames[frames.length - 1].label.slice(0, 4)}</text>
      </svg>
    </div>
  );
}

export default function App() {
  const globeRef = useRef<any>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const earthImgRef = useRef<HTMLImageElement | null>(null);
  const textureCacheRef = useRef<Map<string, string>>(new Map());
  const cameraInitializedRef = useRef(false);

  const [stageSize, setStageSize] = useState({ width: 700, height: 480 });
  const [series, setSeries] = useState<TimeSeriesData | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [globeTexture, setGlobeTexture] = useState<string>(EARTH_TEXTURE);
  const [playing, setPlaying] = useState(false);
  const [layer, setLayer] = useState("anomaly");
  const [showNino, setShowNino] = useState(true);
  const [highlightRegion, setHighlightRegion] = useState<keyof typeof REGIONS>("nino3");
  const [statusMsg, setStatusMsg] = useState("CARREGANDO SÉRIE NOAA...");

  const currentFrame = series?.frames[frameIdx] ?? null;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const base = import.meta.env.BASE_URL;
    fetch(`${base}datasets/timeseries.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: TimeSeriesData) => {
        setSeries(data);
        setFrameIdx(Math.max(0, data.frames.length - 1));
        setStatusMsg(`NOAA OISST V2.1 · ${data.frames.length} MESES`);
      })
      .catch(() => {
        setStatusMsg("ERRO AO LER timeseries.json");
      });
  }, []);

  useEffect(() => {
    if (!playing || !series || series.frames.length === 0) return;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % series.frames.length);
    }, 800);
    return () => window.clearInterval(timer);
  }, [playing, series]);

  useEffect(() => {
    let cancelled = false;

    async function buildTexture() {
      if (layer === "precip" || layer === "wind") {
        setGlobeTexture(EARTH_TEXTURE);
        setStatusMsg(`CAMADA ${layer.toUpperCase()} EM PREPARAÇÃO`);
        return;
      }

      if (!currentFrame) return;

      const isAnomaly = layer === "anomaly";
      const imageName = isAnomaly 
        ? `datasets/anomaly/oisst_anom_${currentFrame.label}.png` 
        : `datasets/sst/oisst_sst_${currentFrame.label}.png`;
        
      const cacheKey = imageName; 

      const cached = textureCacheRef.current.get(cacheKey);
      if (cached) {
        setGlobeTexture(cached);
        setStatusMsg(`NOAA OISST V2.1 · ${currentFrame.label} (${isAnomaly ? "Anomalia" : "SST"})`);
        return;
      }

      const base = import.meta.env.BASE_URL;
      const overlayUrl = `${base}${imageName}`;

      try {
        if (!earthImgRef.current) {
          earthImgRef.current = await loadImage(EARTH_TEXTURE);
        }
        const overlayImg = await loadImage(overlayUrl);
        if (cancelled) return;

        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(earthImgRef.current, 0, 0, canvas.width, canvas.height);
        
        if (isAnomaly) {
          ctx.fillStyle = "rgba(4, 12, 24, 0.28)";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.globalAlpha = isAnomaly ? 0.88 : 1.0;
        ctx.drawImage(overlayImg, 0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1.0;

        const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
        textureCacheRef.current.set(cacheKey, dataUrl);

        if (!cancelled) {
          setGlobeTexture(dataUrl);
          setStatusMsg(`NOAA OISST V2.1 · ${currentFrame.label} (${isAnomaly ? "Anomalia" : "SST"})`);
        }
      } catch (err: any) {
        console.error("Erro ao compor textura climática:", err);
        if (!cancelled) {
          setStatusMsg(`ERRO TEXTURA: ${err?.message ?? "desconhecido"}`);
          setGlobeTexture(EARTH_TEXTURE);
        }
      }
    }

    buildTexture();
    return () => {
      cancelled = true;
    };
  }, [currentFrame, layer]);

  const highlightPaths = useMemo(
    () =>
      showNino
        ? [{ coords: REGIONS[highlightRegion].coords, name: REGIONS[highlightRegion].label }]
        : [],
    [showNino, highlightRegion]
  );

  const formattedDate = currentFrame
    ? new Date(`${currentFrame.date}T12:00:00`).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric"
      })
    : "Carregando...";

  const firstYear = series?.frames[0]?.label.slice(0, 4) ?? "1981";
  const lastYear = series?.frames[series.frames.length - 1]?.label.slice(0, 4) ?? "2026";

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">CE</div>
          <div>
            <div className="brand-name">CLIMATE EARTH <span>3D</span></div>
            <div className="brand-subtitle">GLOBAL CLIMATE EXPLORER</div>
          </div>
        </div>
        <div className="topbar-right">
          <span className="status-dot" /> {statusMsg}
        </div>
      </header>

      <section className="workspace">
        <aside className="sidebar">
          <div className="section-kicker">EXPLORADOR CLIMÁTICO</div>
          <h1>Ocean &<br />Atmosphere</h1>
          <p className="intro">
            Explore a dinâmica do sistema climático terrestre por meio de
            observações e indicadores climáticos.
          </p>

          <div className="control-group">
            <label htmlFor="month-select">MÊS DE VISUALIZAÇÃO</label>
            <select id="month-select" value={frameIdx} onChange={(e) => { setPlaying(false); setFrameIdx(Number(e.target.value)); }}>
              {series?.frames.map((f, idx) => (
                <option key={f.label} value={idx}>{f.label}</option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="layer">CAMADA DE DADOS</label>
            <select id="layer" value={layer} onChange={(e) => setLayer(e.target.value)}>
              <option value="anomaly">Anomalia de temperatura (SST)</option>
              <option value="sst">Temperatura absoluta do mar (SST)</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="region-select">ÁREA DE DESTAQUE (HIGHLIGHT)</label>
            <select id="region-select" value={highlightRegion} onChange={(e) => setHighlightRegion(e.target.value as keyof typeof REGIONS)}>
              <option value="nino3">Niño 3 (mais próximo da América do Sul)</option>
              <option value="nino34">Niño 3.4 (Pacífico Central)</option>
              <option value="nino12">Niño 1+2 (costa Peru/Equador)</option>
            </select>
          </div>

          <div className="toggle-row">
            <div>
              <strong>Mostrar destaque</strong>
              <small>{REGIONS[highlightRegion].label}</small>
            </div>
            <button className={`toggle ${showNino ? "active" : ""}`} onClick={() => setShowNino(!showNino)} aria-label="Alternar área de destaque"><span /></button>
          </div>

          <div className="notice">
            <span className="notice-icon">i</span>
            <p>Médias mensais de TSM global extraídas do NOAA OISST v2.1 via Google Earth Engine.</p>
          </div>
          <div className="sidebar-footer">CLIMATE EARTH 3D · VERSÃO 0.3</div>
        </aside>

        <section className="visual-area">
          <div className="visual-toolbar">
            <div>
              <span className="eyebrow">VISUALIZAÇÃO GLOBAL</span>
              <h2>Earth system view</h2>
            </div>
            <div className="toolbar-chip">3D GLOBE <span>●</span></div>
          </div>

          <div className="globe-stage" ref={stageRef}>
            <Globe
              ref={globeRef}
              width={stageSize.width}
              height={stageSize.height}
              backgroundColor="rgba(0,0,0,0)"
              globeImageUrl={globeTexture}
              showAtmosphere
              atmosphereColor="#4b9bd8"
              atmosphereAltitude={0.16}
              pathsData={highlightPaths}
              pathPoints="coords"
              pathPointLat="lat"
              pathPointLng="lng"
              pathPointAlt={0.012}
              pathColor={() => "#ffffff"}
              pathStroke={2.2}
              pathLabel="name"
              onGlobeReady={() => {
                if (!cameraInitializedRef.current) {
                  cameraInitializedRef.current = true;
                  globeRef.current?.pointOfView({ lat: -5, lng: -115, altitude: 2.0 }, 0);
                }
              }}
            />
            <div className="globe-caption">
              <span className="caption-line" /> PACÍFICO EQUATORIAL
            </div>
            <div className="globe-coordinates">0° N&nbsp;&nbsp; 115° W</div>
          </div>

          <div className="chart-panel" style={{ marginTop: 20, background: "rgba(10, 26, 46, 0.6)", padding: 20, borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)" }}>
            <EnsoLiveChart 
              frames={series?.frames ?? []} 
              currentIdx={frameIdx} 
              layer={layer}
              onSelectIdx={(idx) => {
                setPlaying(false);
                setFrameIdx(idx);
              }}
            />
          </div>

          <div className="bottom-panel">
            <div className="timeline-heading">
              <div>
                <span className="eyebrow">CONTROLE TEMPORAL</span>
                <strong style={{ textTransform: "capitalize" }}>{formattedDate}</strong>
              </div>
              <button className="play-button" onClick={() => setPlaying(!playing)}>
                {playing ? "Ⅱ  PAUSAR" : "▶  REPRODUZIR"}
              </button>
            </div>
            <input
              className="date-range"
              type="range"
              min={0}
              max={Math.max(0, (series?.frames.length ?? 1) - 1)}
              value={frameIdx}
              onChange={(e) => { setPlaying(false); setFrameIdx(Number(e.target.value)); }}
              aria-label="Linha temporal"
            />
            <div className="timeline-years">
              <span>{firstYear}</span>
              <span>{currentFrame?.label ?? "—"}</span>
              <span>{lastYear}</span>
            </div>
          </div>

          <div className="data-footer">
            <span>CAMADA: {layer.toUpperCase()}</span>
            <span>PERÍODO: {currentFrame?.label ?? "—"}</span>
            <span>STATUS: {statusMsg}</span>
          </div>
        </section>
      </section>
      <footer className="app-footer">
        <div className="footer-left">
          <span>CLIMATE EARTH 3D</span>
          <span>VERSÃO 0.3</span>
          <span style={{ opacity: 0.7 }}>
            FONTE:{" "}
            <a href="https://developers.google.com/earth-engine/datasets/catalog/NOAA_CDR_OISST_V2_1" target="_blank" rel="noreferrer" style={{ color: "#4b9bd8", textDecoration: "none" }}>
              NOAA OISST V2.1
            </a>{" "}
            via{" "}
            <a href="https://earthengine.google.com/" target="_blank" rel="noreferrer" style={{ color: "#4b9bd8", textDecoration: "none" }}>
              Google Earth Engine
            </a>
          </span>
        </div>
        <div className="footer-right">
          <span>DESENVOLVIDO POR PROF. DR. RODRIGO MOREIRA - UNIR</span>
          <a href="mailto:rodrigo.moreira@unir.br" style={{ color: "#4b9bd8", textDecoration: "none" }}>
            rodrigo.moreira@unir.br
          </a>
          <span>2024</span>
        </div>
      </footer>
    </main>
  );
}