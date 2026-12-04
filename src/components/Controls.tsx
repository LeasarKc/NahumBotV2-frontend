import { useCallback, useEffect, useRef, useState } from "react";
import {
  Navigation,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Hand,
  Dog,
  MapPinned,
  Waypoints,
} from "lucide-react";
import useRobotoContext from "../hooks/useRobotoContext";
import { MoveCommand, MovePayload, MoveSpeed } from "../types/MoveCommand";
import { MovementMode, RobotoStatus } from "../hooks/useRobotoStatus";

interface ControlsProps {
  onKonamiInput?: (input: string) => void;
}

const SPEED_LEVELS: readonly { level: 1 | 2 | 3; speed: Exclude<MoveSpeed, 0> }[] = [
  { level: 1, speed: 30 },
  { level: 2, speed: 60 },
  { level: 3, speed: 90 },
];

const COMMAND_LABELS: Record<MoveCommand, string> = {
  [MoveCommand.Forward]: "Adelante",
  [MoveCommand.Backward]: "Atrás",
  [MoveCommand.TurnLeft]: "Izquierda",
  [MoveCommand.TurnRight]: "Derecha",
  [MoveCommand.Stop]: "Detenido",
  [MoveCommand.StopMotors]: "Motores detenidos",
};

const DirectionArrows = ({
  command,
  count,
}: {
  command:
    | MoveCommand.Forward
    | MoveCommand.Backward
    | MoveCommand.TurnLeft
    | MoveCommand.TurnRight;
  count: 1 | 2 | 3;
}) => {
  const isVertical =
    command === MoveCommand.Forward || command === MoveCommand.Backward;
  const Icon =
    command === MoveCommand.Forward
      ? ChevronUp
      : command === MoveCommand.Backward
        ? ChevronDown
        : command === MoveCommand.TurnLeft
          ? ChevronLeft
          : ChevronRight;

  return (
    <span
      className={`flex items-center justify-center pointer-events-none ${
        isVertical
          ? "flex-col -space-y-2.5 sm:-space-y-3"
          : "flex-row -space-x-2 sm:-space-x-2.5"
      }`}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Icon key={index} className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
      ))}
    </span>
  );
};

const formatSignedSpeed = (speed: number) => {
  const rounded = Math.round(speed);
  if (rounded > 0) return `+${rounded}%`;
  return `${rounded}%`;
};

const MotorRampGauge = ({
  label,
  pinLabel,
  currentSpeed,
  targetSpeed,
  currentPulseUs,
}: {
  label: string;
  pinLabel: string;
  currentSpeed: number;
  targetSpeed: number;
  currentPulseUs: number;
}) => {
  const clampedCurrent = Math.max(-100, Math.min(100, currentSpeed));
  const clampedTarget = Math.max(-100, Math.min(100, targetSpeed));
  const isRamping = Math.abs(clampedTarget - clampedCurrent) >= 1;
  const isAccelerating =
    isRamping && Math.abs(clampedTarget) > Math.abs(clampedCurrent);

  // Posición de la barra desde el centro (50% = neutro / 0%)
  const fillLeftPct =
    clampedCurrent >= 0 ? 50 : 50 - Math.abs(clampedCurrent) / 2;
  const fillWidthPct = Math.abs(clampedCurrent) / 2;
  const targetMarkerLeftPct = 50 + clampedTarget / 2;

  return (
    <div className="bg-gray-900/60 border border-gray-700/80 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-white truncate">{label}</span>
          <span className="text-[11px] font-mono text-gray-400">
            {pinLabel}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isRamping ? (
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                isAccelerating
                  ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              }`}
            >
              {isAccelerating ? "Acelerando" : "Desacelerando"}
            </span>
          ) : (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-700 text-gray-300">
              Estable
            </span>
          )}
          <span className="font-mono text-xs text-gray-300">
            {currentPulseUs} µs
          </span>
        </div>
      </div>

      {/* Barra bidireccional (-100% reversa | 0% neutro | +100% avance) */}
      <div className="relative h-3.5 bg-gray-700 rounded-full overflow-hidden">
        {/* Línea central de neutro (0%) */}
        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-gray-400/70 -translate-x-1/2 z-10" />

        {/* Potencia actual real del ESC */}
        {fillWidthPct > 0 && (
          <div
            className={`absolute top-0 bottom-0 transition-[left,width] duration-75 ease-linear ${
              clampedCurrent >= 0 ? "bg-blue-500" : "bg-amber-500"
            }`}
            style={{
              left: `${fillLeftPct}%`,
              width: `${fillWidthPct}%`,
            }}
          />
        )}

        {/* Indicador de velocidad objetivo */}
        <div
          className="absolute top-0 bottom-0 w-1 bg-white shadow z-20 -translate-x-1/2 transition-[left] duration-75"
          style={{ left: `${targetMarkerLeftPct}%` }}
          title={`Objetivo: ${formatSignedSpeed(clampedTarget)}`}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-gray-400 font-mono">
        <span>-100%</span>
        <span className="text-gray-200 font-semibold">
          Real: {formatSignedSpeed(clampedCurrent)} · Obj:{" "}
          {formatSignedSpeed(clampedTarget)}
        </span>
        <span>+100%</span>
      </div>
    </div>
  );
};

export const Controls = ({ onKonamiInput }: ControlsProps) => {
  const { socket, robotoStatus, isConnected, enabledModules, motorTelemetry } =
    useRobotoContext();
  const [activeMove, setActiveMove] = useState<MovePayload>({
    command: MoveCommand.Stop,
    speed: 0,
  });

  const isHoldingRef = useRef(false);
  const pressIdRef = useRef(0);
  const lastConfirmedSpeedRef = useRef<number>(robotoStatus.movementSpeed);
  const cancelPendingMoveRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    lastConfirmedSpeedRef.current = robotoStatus.movementSpeed;
  }, [robotoStatus.movementSpeed]);

  const cancelPendingMove = useCallback(() => {
    cancelPendingMoveRef.current?.();
    cancelPendingMoveRef.current = null;
  }, []);

  const stopMove = useCallback(
    (force = false) => {
      cancelPendingMove();
      pressIdRef.current += 1;

      const wasHolding = isHoldingRef.current;
      isHoldingRef.current = false;

      if (!force && !wasHolding) return;

      setActiveMove({ command: MoveCommand.Stop, speed: 0 });

      if (!socket || !enabledModules.motors) return;
      socket.emit("move", MoveCommand.Stop);
    },
    [cancelPendingMove, enabledModules.motors, socket]
  );

  const startMove = useCallback(
    (command: MoveCommand, speed: Exclude<MoveSpeed, 0>) => {
      if (!enabledModules.motors) return;
      onKonamiInput?.(command);
      cancelPendingMove();

      pressIdRef.current += 1;
      const currentPressId = pressIdRef.current;
      isHoldingRef.current = true;
      setActiveMove({ command, speed });

      if (!socket) return;

      if (lastConfirmedSpeedRef.current === speed) {
        socket.emit("move", command);
        return;
      }

      const handleSpeedConfirmed = (status: RobotoStatus) => {
        if (Number(status.movementSpeed) !== speed) return;

        cancelPendingMove();
        lastConfirmedSpeedRef.current = speed;

        if (pressIdRef.current !== currentPressId || !isHoldingRef.current) {
          return;
        }

        socket.emit("move", command);
      };

      socket.on("receive-current-status", handleSpeedConfirmed);
      cancelPendingMoveRef.current = () => {
        socket.off("receive-current-status", handleSpeedConfirmed);
      };

      socket.emit("speed", speed);
    },
    [cancelPendingMove, enabledModules.motors, onKonamiInput, socket]
  );

  const isDogMode = robotoStatus.movementMode === MovementMode.DOG;
  const isMapMode = robotoStatus.movementMode === MovementMode.MAP;
  const isPathMode = robotoStatus.movementMode === MovementMode.PATH;
  const isControlMode = robotoStatus.movementMode === MovementMode.CONTROL;

  useEffect(() => {
    const handleWindowBlur = () => {
      stopMove(false);
    };

    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("blur", handleWindowBlur);
      stopMove(false);
    };
  }, [stopMove]);

  useEffect(() => {
    if (!isControlMode) {
      stopMove(false);
    }
  }, [isControlMode, stopMove]);

  const isActive = (command: MoveCommand, speed: MoveSpeed) =>
    activeMove.command === command && activeMove.speed === speed;

  const renderOverlayIcon = () => {
    if (isDogMode)
      return (
        <Dog className="w-12 h-12 md:w-16 md:h-16 mx-auto text-gray-500" />
      );
    if (isMapMode)
      return (
        <MapPinned className="w-12 h-12 md:w-16 md:h-16 mx-auto text-gray-500" />
      );
    if (isPathMode)
      return (
        <Waypoints className="w-12 h-12 md:w-16 md:h-16 mx-auto text-gray-500" />
      );
    return null;
  };

  const renderSpeedButton = (
    command:
      | MoveCommand.Forward
      | MoveCommand.Backward
      | MoveCommand.TurnLeft
      | MoveCommand.TurnRight,
    level: 1 | 2 | 3,
    speed: Exclude<MoveSpeed, 0>
  ) => {
    const active = isActive(command, speed);
    return (
      <button
        key={`${command}-${speed}`}
        type="button"
        title={`Mantener presionado: ${COMMAND_LABELS[command]} - Velocidad ${level} (${speed})`}
        aria-label={`${COMMAND_LABELS[command]} velocidad ${speed}`}
        onPointerDown={(e) => {
          if (!isControlMode) return;
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignorar si el dispositivo/evento no soporta pointer capture
          }
          startMove(command, speed);
        }}
        onPointerUp={() => stopMove(false)}
        onPointerCancel={() => stopMove(false)}
        onLostPointerCapture={() => stopMove(false)}
        onKeyDown={(e) => {
          if (!isControlMode || e.repeat) return;
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            startMove(command, speed);
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            stopMove(false);
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`flex flex-col items-center justify-center gap-0.5 w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-lg transition-colors select-none touch-none ${
          active
            ? "bg-blue-600 hover:bg-blue-500 ring-2 ring-blue-300"
            : "bg-gray-700 hover:bg-gray-600 active:bg-gray-500"
        } ${!isControlMode ? "opacity-50 cursor-not-allowed" : ""}`}
        disabled={!isControlMode}
      >
        <DirectionArrows command={command} count={level} />
        <span className="text-[10px] sm:text-xs font-medium leading-none text-gray-300 pointer-events-none">
          {speed}
        </span>
      </button>
    );
  };

  return (
    <div
      className={`bg-gray-800 rounded-lg p-4 sm:p-6 relative ${
        !isControlMode ? "overlay" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 md:w-6 md:h-6 text-blue-400" />
          <h2 className="text-lg md:text-xl font-semibold">
            Controles de Movimiento
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="text-gray-300">
            Comando:{" "}
            <strong className="text-white">
              {COMMAND_LABELS[activeMove.command]} ({activeMove.speed})
            </strong>
          </span>
          <span className="text-gray-300">
            Robot:{" "}
            <strong className="text-white">
              {robotoStatus.running ? "En marcha" : "Detenido"} · Vel:{" "}
              {robotoStatus.movementSpeed}
            </strong>
          </span>
          <div className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full animate-pulse ${
                isConnected ? "bg-green-500" : "bg-red-500"
              }`}
            ></div>
            <span>{isConnected ? "Conectado" : "Desconectado"}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
        <MotorRampGauge
          label="Motor Izquierdo"
          pinLabel="GPIO 18"
          currentSpeed={motorTelemetry.leftSpeed}
          targetSpeed={motorTelemetry.targetLeftSpeed}
          currentPulseUs={motorTelemetry.leftPulseUs}
        />
        <MotorRampGauge
          label="Motor Derecho"
          pinLabel="GPIO 13"
          currentSpeed={motorTelemetry.rightSpeed}
          targetSpeed={motorTelemetry.targetRightSpeed}
          currentPulseUs={motorTelemetry.rightPulseUs}
        />
      </div>

      <div className="flex flex-col items-center justify-center gap-2 sm:gap-3">
        {/* Adelante: de mayor velocidad (90) afuera hacia menor (30) cerca del centro */}
        <div className="flex flex-col items-center gap-2 sm:gap-3">
          {[...SPEED_LEVELS]
            .reverse()
            .map(({ level, speed }) =>
              renderSpeedButton(MoveCommand.Forward, level, speed)
            )}
        </div>

        {/* Fila central: Izquierda (90 -> 60 -> 30) | Parar | Derecha (30 -> 60 -> 90) */}
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            {[...SPEED_LEVELS]
              .reverse()
              .map(({ level, speed }) =>
                renderSpeedButton(MoveCommand.TurnLeft, level, speed)
              )}
          </div>

          <button
            type="button"
            title="Parar motores (0)"
            aria-label="Parar motores"
            onClick={() => stopMove(true)}
            className={`flex flex-col items-center justify-center gap-0.5 w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-lg transition-colors select-none touch-none ${
              isActive(MoveCommand.Stop, 0)
                ? "bg-red-600 hover:bg-red-500 ring-2 ring-red-300"
                : "bg-red-700/80 hover:bg-red-600 active:bg-red-500"
            } ${!isControlMode ? "opacity-50 cursor-not-allowed" : ""}`}
            disabled={!isControlMode}
          >
            <Hand className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 mx-auto pointer-events-none" />
            <span className="text-[10px] sm:text-xs font-medium leading-none pointer-events-none">
              0
            </span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {SPEED_LEVELS.map(({ level, speed }) =>
              renderSpeedButton(MoveCommand.TurnRight, level, speed)
            )}
          </div>
        </div>

        {/* Atrás: de menor velocidad (30) cerca del centro hacia mayor (90) afuera */}
        <div className="flex flex-col items-center gap-2 sm:gap-3">
          {SPEED_LEVELS.map(({ level, speed }) =>
            renderSpeedButton(MoveCommand.Backward, level, speed)
          )}
        </div>
      </div>

      {!isControlMode && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
          {renderOverlayIcon()}
        </div>
      )}
    </div>
  );
};
