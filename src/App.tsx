import { useEffect } from "react";
import { VideoFeed } from "./components/VideoFeed";
import { Controls } from "./components/Controls";
import { GPSInfo } from "./components/GPSInfo";
import { ModuleSelector } from "./components/ModuleSelector";
import useRobotoContext from "./hooks/useRobotoContext";
import { RobotoStatus } from "./hooks/useRobotoStatus";
import { CoordinatesI, Direction } from "./hooks/useRobotoLocation";
import { TrajectoryLogData } from "./hooks/useTrajectoryLog";

export default function App() {
  const {
    konamiActivated,
    addToSequence,
    streamFrame,
    socket,
    setStreamFrame,
    setCoordinates,
    setDirection,
    setHeading,
    setOrientation,
    setSpeed,
    changeRobotoStatus,
    enabledModules,
    setTrajectoryLog,
    setIsLoadingTrajectoryLog,
    setTrajectoryLogError,
  } = useRobotoContext();

  // Limpiar frame cuando la cámara se desactiva
  useEffect(() => {
    if (!enabledModules.camera) {
      setStreamFrame(null);
    }
  }, [enabledModules.camera, setStreamFrame]);

  // Informar al backend intermedio qué módulos están activos (manteniendo legacy en false)
  useEffect(() => {
    if (!socket) return;

    const syncActiveModules = () => {
      socket.emit("set-active-modules", {
        ...enabledModules,
        arduino: false,
        waterbomb: false,
      });
    };

    if (socket.connected) {
      syncActiveModules();
    }
    socket.on("connect", syncActiveModules);

    return () => {
      socket.off("connect", syncActiveModules);
    };
  }, [enabledModules, socket]);

  useEffect(() => {
    if (!socket) return;

    const handleVideoStream = (data: string | null) => {
      setStreamFrame(data);
    };
    const handleGpsUpdate = (data: CoordinatesI | null) => {
      setCoordinates(data);
    };
    const handleGpsSpeed = (data: number | null) => {
      setSpeed(data);
    };
    const handleGpsOrientation = (data: number | null) => {
      setOrientation(data);
    };
    const handleDirection = (data: Direction | null) => {
      setDirection(data);
    };
    const handleHeading = (data: number | null) => {
      setHeading(data);
    };
    const handleCurrentStatus = (data: RobotoStatus) => {
      changeRobotoStatus(data);
    };
    const handleTrajectoryLog = (data: TrajectoryLogData) => {
      setTrajectoryLog(data);
      setIsLoadingTrajectoryLog(false);
      setTrajectoryLogError(null);
    };
    const handleRobotError = (err: { event?: string; message?: string }) => {
      if (err?.event === "get-trajectory-log") {
        setTrajectoryLogError(
          err.message || "Error obteniendo el archivo de trayectoria"
        );
        setIsLoadingTrajectoryLog(false);
      }
    };

    socket.on("receive-trajectory-log", handleTrajectoryLog);
    socket.on("robot-error", handleRobotError);

    if (enabledModules.camera) {
      socket.on("receive-video-stream", handleVideoStream);
    }

    if (enabledModules.gps) {
      socket.on("receive-gps-update", handleGpsUpdate);
      socket.on("receive-gps-speed", handleGpsSpeed);
      socket.on("receive-gps-orientation", handleGpsOrientation);
      socket.on("receive-direction", handleDirection);
      socket.on("receive-heading", handleHeading);
    }

    if (enabledModules.motors || enabledModules.gps) {
      socket.on("receive-current-status", handleCurrentStatus);
    }

    return () => {
      socket.off("receive-video-stream", handleVideoStream);
      socket.off("receive-gps-update", handleGpsUpdate);
      socket.off("receive-gps-speed", handleGpsSpeed);
      socket.off("receive-gps-orientation", handleGpsOrientation);
      socket.off("receive-direction", handleDirection);
      socket.off("receive-heading", handleHeading);
      socket.off("receive-current-status", handleCurrentStatus);
      socket.off("receive-trajectory-log", handleTrajectoryLog);
      socket.off("robot-error", handleRobotError);
    };
  }, [
    changeRobotoStatus,
    enabledModules.camera,
    enabledModules.gps,
    enabledModules.motors,
    setCoordinates,
    setDirection,
    setHeading,
    setIsLoadingTrajectoryLog,
    setOrientation,
    setSpeed,
    setStreamFrame,
    setTrajectoryLog,
    setTrajectoryLogError,
    socket,
  ]);

  const showTopRow = enabledModules.camera || enabledModules.gps;
  const hasAnyModuleEnabled = showTopRow || enabledModules.motors;

  return (
    <div
      className={`min-h-screen bg-gray-900 text-white p-4 md:p-6 transition-all duration-300 ${
        konamiActivated ? "turbo-mode" : ""
      }`}
    >
      <div className="w-full max-w-7xl mx-auto space-y-4 md:space-y-6">
        <ModuleSelector />

        {!hasAnyModuleEnabled ? (
          <div className="bg-gray-800 rounded-lg p-8 text-center border border-gray-700/80">
            <p className="text-gray-300 font-medium">
              No hay módulos activos en la interfaz.
            </p>
            <p className="text-sm text-gray-400 mt-1">
              Despliega el menú &ldquo;Módulos activos (ROS 2)&rdquo; arriba
              para habilitar los módulos del USV.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {showTopRow && (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  enabledModules.camera && enabledModules.gps
                    ? "lg:grid-cols-[4fr_2fr]"
                    : ""
                }`}
              >
                {enabledModules.camera && (
                  <VideoFeed
                    turboMode={konamiActivated}
                    streamFrame={streamFrame}
                  />
                )}
                {enabledModules.gps && <GPSInfo />}
              </div>
            )}

            {enabledModules.motors && (
              <div>
                <Controls onKonamiInput={addToSequence} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
