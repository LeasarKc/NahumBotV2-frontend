import { useEffect, useRef, useState } from "react";
import { Radar } from "lucide-react";

export interface LidarScanData {
  frame_id: string;
  range_min: number;
  range_max: number;
  points: [number, number][];
  min_distance_m: number | null;
  valid_count: number;
  total_count: number;
}

interface LidarViewProps {
  scan: LidarScanData | null;
  scanHz: number;
}

const ZOOM_OPTIONS = [2, 5, 10, 15] as const;

export const LidarView = ({ scan, scanHz }: LidarViewProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [maxRangeM, setMaxRangeM] = useState<number>(10);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.44;
    const pxPerMeter = radius / maxRangeM;

    // Fondo radar oscuro
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, size, size);

    // Anillos concéntricos de distancia
    const ringCount = 4;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.18)";
    ctx.lineWidth = 1;
    ctx.font = "11px monospace";
    ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
    for (let i = 1; i <= ringCount; i++) {
      const rPx = (radius / ringCount) * i;
      const distM = (maxRangeM / ringCount) * i;
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText(`${distM.toFixed(distM < 1 ? 1 : 0)}m`, cx + 4, cy - rPx + 12);
    }

    // Ejes cardinales del barco
    ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.stroke();

    ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PROA (+X)", cx, cy - radius - 8);
    ctx.fillText("POPA", cx, cy + radius + 16);
    ctx.textAlign = "left";
    ctx.fillText("BABOR", cx - radius - 2, cy - 6);
    ctx.textAlign = "right";
    ctx.fillText("ESTRIBOR", cx + radius + 2, cy - 6);
    ctx.textAlign = "left";

    // Puntos del LiDAR (REP-103: +X arriba/proa, +Y izquierda/babor)
    if (scan && Array.isArray(scan.points)) {
      for (const [x, y] of scan.points) {
        const dist = Math.hypot(x, y);
        if (dist > maxRangeM) continue;
        const sx = cx - y * pxPerMeter;
        const sy = cy - x * pxPerMeter;

        if (dist < 1.0) {
          ctx.fillStyle = "#ef4444"; // Peligro (< 1m)
        } else if (dist < 2.5) {
          ctx.fillStyle = "#f59e0b"; // Precaución (< 2.5m)
        } else {
          ctx.fillStyle = "#22d3ee"; // Libre / lejano
        }
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      }
    }

    // Icono del USV en el centro mirando hacia PROA (+X arriba)
    ctx.fillStyle = "#3b82f6";
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx - 7, cy + 8);
    ctx.lineTo(cx + 7, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }, [scan, maxRangeM]);

  const hasScan = scan !== null;
  const minDist = scan?.min_distance_m;

  return (
    <div className="bg-gray-800 rounded-lg p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Radar className="w-5 h-5 md:w-6 md:h-6 text-cyan-400" />
          <h2 className="text-lg md:text-xl font-semibold">
            LiDAR 2D (`/scan`)
          </h2>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              hasScan
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-gray-700 text-gray-400"
            }`}
          >
            {hasScan ? `${scanHz.toFixed(1)} Hz` : "Sin datos"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-400 mr-1">Escala:</span>
          {ZOOM_OPTIONS.map((zoom) => (
            <button
              key={zoom}
              type="button"
              onClick={() => setMaxRangeM(zoom)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                maxRangeM === zoom
                  ? "bg-cyan-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              {zoom}m
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-center">
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            width={380}
            height={380}
            className="w-full max-w-[380px] aspect-square rounded-lg border border-gray-700"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gray-700/80 rounded-lg p-3">
            <div className="text-xs text-gray-400">Obstáculo más cercano</div>
            <div
              className={`text-xl font-semibold mt-0.5 ${
                minDist !== null && minDist !== undefined && minDist < 1.0
                  ? "text-red-400"
                  : minDist !== null && minDist !== undefined && minDist < 2.5
                    ? "text-amber-300"
                    : "text-cyan-300"
              }`}
            >
              {minDist !== null && minDist !== undefined
                ? `${minDist.toFixed(2)} m`
                : "Libre"}
            </div>
          </div>

          <div className="bg-gray-700/80 rounded-lg p-3">
            <div className="text-xs text-gray-400">Puntos válidos</div>
            <div className="text-xl font-semibold mt-0.5">
              {scan ? `${scan.valid_count} / ${scan.total_count}` : "N/A"}
            </div>
          </div>

          <div className="bg-gray-700/80 rounded-lg p-3">
            <div className="text-xs text-gray-400">Rango del sensor</div>
            <div className="text-base font-semibold mt-0.5">
              {scan
                ? `${scan.range_min.toFixed(2)}m – ${scan.range_max.toFixed(1)}m`
                : "N/A"}
            </div>
          </div>

          <div className="bg-gray-700/80 rounded-lg p-3">
            <div className="text-xs text-gray-400">Frame TF2</div>
            <div className="text-base font-mono font-semibold mt-0.5 truncate">
              {scan ? scan.frame_id : "lidar_link"}
            </div>
          </div>

          <div className="col-span-2 bg-gray-900/60 border border-gray-700/80 rounded-lg p-3 text-xs text-gray-400 flex flex-wrap gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" />
              &lt; 1.0 m (peligro)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" />
              1.0 – 2.5 m (precaución)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" />
              &gt; 2.5 m
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
