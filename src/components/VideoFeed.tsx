import { Eye, EyeOff, ScanSearch } from "lucide-react";
import useRobotoContext from "../hooks/useRobotoContext";

interface VideoFeedProps {
  turboMode?: boolean;
  streamFrame?: string | null;
}

export const VideoFeed = ({
  turboMode = false,
  streamFrame = null,
}: VideoFeedProps) => {
  const { socket, robotoStatus } = useRobotoContext();
  const vision = robotoStatus.vision;
  const overlayEnabled = vision?.overlayEnabled ?? true;
  const detections = vision?.detections ?? [];

  const handleToggleOverlay = () => {
    if (!socket) return;
    socket.emit("set-vision-overlay", !overlayEnabled);
  };

  return (
    <div
      className={`bg-gray-800 rounded-lg p-4 space-y-3 transition-all duration-300 ${
        turboMode ? "border-2 border-yellow-400" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ScanSearch className="w-5 h-5 text-blue-400" />
          <h2 className="text-base md:text-lg font-semibold">Cámara y Visión IA</h2>
          {vision && vision.backend !== "none" && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
              {vision.backend.toUpperCase()} · {vision.inferenceMs.toFixed(1)} ms
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleOverlay}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            overlayEnabled
              ? "bg-blue-600 hover:bg-blue-500 text-white"
              : "bg-gray-700 hover:bg-gray-600 text-gray-300"
          }`}
        >
          {overlayEnabled ? (
            <Eye className="w-3.5 h-3.5" />
          ) : (
            <EyeOff className="w-3.5 h-3.5" />
          )}
          {overlayEnabled ? "Etiquetas IA: ON" : "Etiquetas IA: OFF"}
        </button>
      </div>

      <div
        className={`aspect-video bg-black rounded-lg flex items-center justify-center overflow-hidden ${
          turboMode ? "animate-pulse" : ""
        }`}
      >
        {streamFrame ? (
          <img
            src={`data:image/jpeg;base64,${streamFrame}`}
            alt="Robot camera feed"
            className={`rounded-lg w-full h-full object-cover transition-all duration-300 ${
              turboMode ? "scale-110 saturate-150 contrast-125" : ""
            }`}
          />
        ) : (
          <div className="text-gray-400 text-sm">Cámara desconectada</div>
        )}
      </div>

      {detections.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-gray-400 mr-1">Detectado:</span>
          {detections.slice(0, 6).map((det, idx) => (
            <span
              key={`${det.label}-${idx}`}
              className="text-xs px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 font-mono"
            >
              {det.label} {Math.round(det.confidence * 100)}%
              {det.distance_m > 0 ? ` · ${det.distance_m.toFixed(1)}m` : ""}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
