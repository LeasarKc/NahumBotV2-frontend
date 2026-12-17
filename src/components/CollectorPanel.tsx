import { useState } from "react";
import { Crosshair, DoorClosed, DoorOpen, PackageCheck } from "lucide-react";
import useRobotoContext from "../hooks/useRobotoContext";

export const CollectorPanel = () => {
  const { socket, robotoStatus } = useRobotoContext();
  const [servoingOn, setServoingOn] = useState(false);

  const collector = robotoStatus.collector;
  const state = collector?.state ?? "CLOSED";
  const isActive = Boolean(collector?.active);
  const totalCollected = collector?.totalCollected ?? 0;

  const handleGate = (open: boolean) => {
    if (!socket) return;
    socket.emit("collector-gate", open);
  };

  const handleCollect = () => {
    if (!socket || isActive) return;
    socket.emit("collector-collect", 2.5);
  };

  const handleToggleServoing = () => {
    if (!socket) return;
    const next = !servoingOn;
    setServoingOn(next);
    socket.emit("set-visual-servoing", next);
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4 border border-gray-700/80">
      <div className="flex flex-wrap items-center gap-3">
        <PackageCheck className="w-5 h-5 text-emerald-400" />
        <h2 className="text-base md:text-lg font-semibold">
          Recolección y Seguimiento Visual (Fase 3)
        </h2>
        <span
          className={`text-xs px-2.5 py-0.5 rounded-full font-mono ${
            isActive
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
              : collector?.gateOpen
                ? "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                : "bg-gray-700 text-gray-300"
          }`}
        >
          Compuerta: {state}
        </span>
        <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
          Recolectadas: {totalCollected}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isActive}
          onClick={() => handleGate(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-gray-700 hover:bg-gray-600 disabled:opacity-50 transition-colors"
        >
          <DoorOpen className="w-4 h-4" />
          Abrir
        </button>
        <button
          type="button"
          disabled={isActive}
          onClick={() => handleGate(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-gray-700 hover:bg-gray-600 disabled:opacity-50 transition-colors"
        >
          <DoorClosed className="w-4 h-4" />
          Cerrar
        </button>
        <button
          type="button"
          disabled={isActive}
          onClick={handleCollect}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition-colors"
        >
          <PackageCheck className="w-4 h-4" />
          {isActive ? "Recolectando..." : "Recolectar (Action)"}
        </button>
        <button
          type="button"
          onClick={handleToggleServoing}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            servoingOn
              ? "bg-amber-600 hover:bg-amber-500 text-white"
              : "bg-gray-700 hover:bg-gray-600 text-gray-200"
          }`}
        >
          <Crosshair className="w-4 h-4" />
          {servoingOn ? "Seguimiento IA: ON" : "Seguimiento IA: OFF"}
        </button>
      </div>
    </div>
  );
};
