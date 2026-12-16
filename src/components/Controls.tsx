import { useCallback, useEffect, useState } from "react";
import {
  AlertOctagon,
  Navigation,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Hand,
  Dog,
  MapPinned,
  Power,
  ShieldCheck,
  Waypoints,
} from "lucide-react";
import useRobotoContext from "../hooks/useRobotoContext";
import { MoveCommand, MovePayload, MoveSpeed } from "../types/MoveCommand";
import { MovementMode } from "../hooks/useRobotoStatus";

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

export const Controls = ({ onKonamiInput }: ControlsProps) => {
  const { socket, robotoStatus, isConnected, enabledModules } =
    useRobotoContext();
  const [activeMove, setActiveMove] = useState<MovePayload>({
    command: MoveCommand.Stop,
    speed: 0,
  });
  const [pendingSafetyAction, setPendingSafetyAction] = useState<
    "estop" | "arm" | "disarm" | null
  >(null);
  const [safetyFeedback, setSafetyFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const propulsion = robotoStatus.propulsion;
  const isEstopActive = Boolean(propulsion?.estop);
  const isArmed = propulsion ? propulsion.armed : true;
  const canDrive =
    robotoStatus.movementMode === MovementMode.CONTROL &&
    !isEstopActive &&
    isArmed;

  useEffect(() => {
    if (!socket) return;

    const handlePropulsionAction = (payload: {
      action?: string;
      status?: string;
      message?: string;
    }) => {
      setPendingSafetyAction(null);
      if (payload?.message) {
        setSafetyFeedback({
          type: payload.status === "error" ? "error" : "success",
          message: payload.message,
        });
      }
    };

    const handleRobotError = (err: { event?: string; message?: string }) => {
      if (err?.event === "estop" || err?.event === "arm") {
        setPendingSafetyAction(null);
        setSafetyFeedback({
          type: "error",
          message: err.message || "Error al ejecutar comando de seguridad",
        });
      }
    };

    socket.on("receive-propulsion-action", handlePropulsionAction);
    socket.on("robot-error", handleRobotError);

    return () => {
      socket.off("receive-propulsion-action", handlePropulsionAction);
      socket.off("robot-error", handleRobotError);
    };
  }, [socket]);

  useEffect(() => {
    if (isEstopActive || !isArmed) {
      setActiveMove({ command: MoveCommand.Stop, speed: 0 });
    }
  }, [isArmed, isEstopActive]);

  const stopMove = useCallback(() => {
    setActiveMove({ command: MoveCommand.Stop, speed: 0 });

    if (!socket || !enabledModules.motors) return;
    socket.emit("move", MoveCommand.Stop);
  }, [enabledModules.motors, socket]);

  const startMove = useCallback(
    (command: MoveCommand, speed: Exclude<MoveSpeed, 0>) => {
      if (!enabledModules.motors || isEstopActive || !isArmed) return;
      onKonamiInput?.(command);
      setActiveMove({ command, speed });

      if (!socket) return;
      // Enviar dirección y velocidad juntos en una sola petición atómica
      socket.emit("move", { command, speed });
    },
    [enabledModules.motors, isArmed, isEstopActive, onKonamiInput, socket]
  );

  const handleEstop = useCallback(() => {
    setActiveMove({ command: MoveCommand.Stop, speed: 0 });
    if (!socket) return;
    setPendingSafetyAction("estop");
    setSafetyFeedback(null);
    socket.emit("estop");
  }, [socket]);

  const handleArmToggle = useCallback(() => {
    if (!socket) return;
    const nextArm = isEstopActive || !isArmed;
    if (!nextArm) {
      setActiveMove({ command: MoveCommand.Stop, speed: 0 });
    }
    setPendingSafetyAction(nextArm ? "arm" : "disarm");
    setSafetyFeedback(null);
    socket.emit("arm", nextArm);
  }, [isArmed, isEstopActive, socket]);

  const isDogMode = robotoStatus.movementMode === MovementMode.DOG;
  const isMapMode = robotoStatus.movementMode === MovementMode.MAP;
  const isPathMode = robotoStatus.movementMode === MovementMode.PATH;
  const isControlMode = robotoStatus.movementMode === MovementMode.CONTROL;

  useEffect(() => {
    if (!isControlMode) {
      setActiveMove({ command: MoveCommand.Stop, speed: 0 });
    }
  }, [isControlMode]);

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
        title={`${COMMAND_LABELS[command]} - Velocidad ${level} (${speed})`}
        aria-label={`${COMMAND_LABELS[command]} velocidad ${speed}`}
        aria-pressed={active}
        onClick={() => {
          if (!canDrive) return;
          startMove(command, speed);
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`flex flex-col items-center justify-center gap-0.5 w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-lg transition-colors select-none touch-none ${
          active
            ? "bg-blue-600 hover:bg-blue-500 ring-2 ring-blue-300"
            : "bg-gray-700 hover:bg-gray-600 active:bg-gray-500"
        } ${!canDrive ? "opacity-50 cursor-not-allowed" : ""}`}
        disabled={!canDrive}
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

      {/* Barra de seguridad y estado de propulsión (ROS 2: /estop, /arm, /propulsion/status) */}
      <div className="mb-6 p-3 rounded-lg bg-gray-900/60 border border-gray-700/80 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {propulsion ? (
              <>
                <span
                  className={`px-2.5 py-1 rounded-full font-semibold border ${
                    propulsion.estop
                      ? "bg-red-600 text-white border-red-400 animate-pulse"
                      : propulsion.armed
                        ? "bg-green-500/20 text-green-300 border-green-500/40"
                        : "bg-yellow-500/20 text-yellow-300 border-yellow-500/40"
                  }`}
                >
                  {propulsion.estop
                    ? "E-STOP ACTIVO"
                    : propulsion.armed
                      ? "Armado"
                      : "Desarmado"}
                </span>

                {propulsion.watchdogTriggered && (
                  <span className="px-2 py-1 rounded-full font-medium bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Watchdog activo
                  </span>
                )}

                <span className="px-2 py-1 rounded-md bg-gray-800 text-gray-300 font-mono">
                  {propulsion.useSim ? "SIM" : "HW"} · {propulsion.backend}
                </span>

                <span className="px-2 py-1 rounded-md bg-gray-800 text-gray-300 font-mono">
                  Izq: {propulsion.pulseLeftUs} µs · Der:{" "}
                  {propulsion.pulseRightUs} µs
                </span>
              </>
            ) : (
              <span className="text-gray-400">
                Seguridad de propulsión (ROS 2)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleArmToggle}
              disabled={!socket || pendingSafetyAction !== null}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                isEstopActive || !isArmed
                  ? "bg-green-600 hover:bg-green-500 text-white"
                  : "bg-gray-700 hover:bg-gray-600 text-gray-100 border border-gray-600"
              }`}
            >
              {isEstopActive || !isArmed ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <Power className="w-4 h-4" />
              )}
              <span>
                {pendingSafetyAction === "arm"
                  ? "Armando..."
                  : pendingSafetyAction === "disarm"
                    ? "Desarmando..."
                    : isEstopActive
                      ? "Rearmar ESCs"
                      : isArmed
                        ? "Desarmar"
                        : "Armar ESCs"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleEstop}
              disabled={!socket || pendingSafetyAction === "estop"}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold bg-red-600 hover:bg-red-500 active:bg-red-700 text-white ring-1 ring-red-400/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <AlertOctagon className="w-4 h-4" />
              <span>
                {pendingSafetyAction === "estop" ? "Deteniendo..." : "E-STOP"}
              </span>
            </button>
          </div>
        </div>

        {(isEstopActive || (propulsion && !propulsion.armed)) && (
          <div
            className={`text-xs px-3 py-2 rounded-md border ${
              isEstopActive
                ? "bg-red-950/60 border-red-500/40 text-red-200"
                : "bg-yellow-950/50 border-yellow-500/30 text-yellow-200"
            }`}
          >
            {isEstopActive
              ? 'Parada de emergencia activa: el movimiento está bloqueado. Pulsa "Rearmar ESCs" cuando sea seguro continuar.'
              : 'Motores desarmados: pulsa "Armar ESCs" para habilitar el control de movimiento.'}
          </div>
        )}

        {safetyFeedback && (
          <div
            className={`text-xs px-3 py-1.5 rounded-md ${
              safetyFeedback.type === "error"
                ? "bg-red-900/40 text-red-300 border border-red-500/30"
                : "bg-blue-900/30 text-blue-200 border border-blue-500/30"
            }`}
          >
            {safetyFeedback.message}
          </div>
        )}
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
            onClick={() => stopMove()}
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
