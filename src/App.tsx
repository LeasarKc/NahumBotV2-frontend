import { useEffect, useRef } from "react";
import { Text } from "lucide-react";
import { VideoFeed } from "./components/VideoFeed";
import { Controls } from "./components/Controls";
import { GPSInfo } from "./components/GPSInfo";
import { ModuleSelector } from "./components/ModuleSelector";
import useRobotoContext from "./hooks/useRobotoContext";
import { BombModeEnum } from "./hooks/useRobotoBomb";
import { MotorTelemetry, RobotoStatus } from "./hooks/useRobotoStatus";
import { CoordinatesI, Direction } from "./hooks/useRobotoLocation";
import { TrajectoryLogData } from "./hooks/useTrajectoryLog";

interface IncomingSensorData {
  tds: number;
  turbidez: number;
  ph: number;
  temperaturaMuestra: number;
  temperaturaSumergido: number;
  rayosUV: number;
  latitud?: number;
  longitud?: number;
}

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
    setSensorHistory,
    sensorHistory,
    setBombMode,
    robotoStatus,
    coordinates,
    enabledModules,
    setTrajectoryLog,
    setIsLoadingTrajectoryLog,
    setTrajectoryLogError,
    setMotorTelemetry,
  } = useRobotoContext();

  const { bombMode } = robotoStatus;
  const coordinatesRef = useRef(coordinates);

  useEffect(() => {
    coordinatesRef.current = coordinates;
  }, [coordinates]);

  const handleSensorsRequest = () => {
    if (!socket || !enabledModules.arduino) return;
    socket.emit("sensors");
  };

  const handleFillingBombToggle = () => {
    if (!socket || !enabledModules.waterbomb) return;
    if (robotoStatus.bombMode === BombModeEnum.FILL) {
      socket.emit("change-water-bomb-mode", BombModeEnum.NONE);
    } else {
      socket.emit("change-water-bomb-mode", BombModeEnum.FILL);
    }
  };

  const handleEmptyBombToggle = () => {
    if (!socket || !enabledModules.waterbomb) return;
    if (robotoStatus.bombMode === BombModeEnum.EMPTY) {
      socket.emit("change-water-bomb-mode", BombModeEnum.NONE);
    } else {
      socket.emit("change-water-bomb-mode", BombModeEnum.EMPTY);
    }
  };

  // Limpiar frame cuando la cámara se desactiva
  useEffect(() => {
    if (!enabledModules.camera) {
      setStreamFrame(null);
    }
  }, [enabledModules.camera, setStreamFrame]);

  // Informar al backend qué módulos están activos en este cliente
  useEffect(() => {
    if (!socket) return;

    const syncActiveModules = () => {
      socket.emit("set-active-modules", enabledModules);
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
    const handleWaterBombStatus = (
      data: BombModeEnum | { bombMode?: BombModeEnum }
    ) => {
      if (typeof data === "string") {
        setBombMode(data);
      } else if (data?.bombMode) {
        setBombMode(data.bombMode);
      }
    };
    const handleCurrentSensors = (data: IncomingSensorData) => {
      const latestCoords = coordinatesRef.current;
      setSensorHistory((prev) => [
        {
          tds: Number(data.tds ?? 0),
          turbidez: Number(data.turbidez ?? 0),
          ph: Number(data.ph ?? 0),
          temperaturaAfuera: Number(data.temperaturaMuestra ?? 0),
          temperaturaSumergido: Number(data.temperaturaSumergido ?? 0),
          rayosUV: Number(data.rayosUV ?? 0),
          latitud: latestCoords
            ? latestCoords.latitude
            : Number(data.latitud ?? 0),
          longitud: latestCoords
            ? latestCoords.longitude
            : Number(data.longitud ?? 0),
        },
        ...prev,
      ]);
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

    const handleMotorTelemetry = (data: MotorTelemetry) => {
      setMotorTelemetry(data);
    };

    socket.on("receive-trajectory-log", handleTrajectoryLog);
    socket.on("robot-error", handleRobotError);

    if (enabledModules.motors) {
      socket.on("receive-motor-telemetry", handleMotorTelemetry);
    }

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

    if (enabledModules.motors || enabledModules.waterbomb || enabledModules.gps) {
      socket.on("receive-current-status", handleCurrentStatus);
    }

    if (enabledModules.waterbomb) {
      socket.on("receive-water-bomb-status", handleWaterBombStatus);
    }

    if (enabledModules.arduino) {
      socket.on("receive-current-sensors", handleCurrentSensors);
    }

    return () => {
      socket.off("receive-video-stream", handleVideoStream);
      socket.off("receive-gps-update", handleGpsUpdate);
      socket.off("receive-gps-speed", handleGpsSpeed);
      socket.off("receive-gps-orientation", handleGpsOrientation);
      socket.off("receive-direction", handleDirection);
      socket.off("receive-heading", handleHeading);
      socket.off("receive-current-status", handleCurrentStatus);
      socket.off("receive-water-bomb-status", handleWaterBombStatus);
      socket.off("receive-current-sensors", handleCurrentSensors);
      socket.off("receive-trajectory-log", handleTrajectoryLog);
      socket.off("robot-error", handleRobotError);
      socket.off("receive-motor-telemetry", handleMotorTelemetry);
    };
  }, [
    changeRobotoStatus,
    enabledModules.arduino,
    enabledModules.camera,
    enabledModules.gps,
    enabledModules.motors,
    enabledModules.waterbomb,
    setBombMode,
    setCoordinates,
    setDirection,
    setHeading,
    setIsLoadingTrajectoryLog,
    setMotorTelemetry,
    setOrientation,
    setSensorHistory,
    setSpeed,
    setStreamFrame,
    setTrajectoryLog,
    setTrajectoryLogError,
    socket,
  ]);

  const showTopRow = enabledModules.camera || enabledModules.gps;
  const showOperationsPanel = enabledModules.arduino || enabledModules.waterbomb;
  const hasAnyModuleEnabled =
    showTopRow || enabledModules.motors || showOperationsPanel;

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
              Despliega el menú &ldquo;Módulos activos&rdquo; arriba para
              habilitar solo los que esté ejecutando el robot.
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

            {showOperationsPanel && (
              <div className="bg-gray-800 rounded-lg p-4 flex flex-col gap-4">
                <div className="flex flex-wrap justify-between gap-3 items-center">
                  <div className="flex items-center gap-2">
                    <Text className="w-5 h-5 md:w-6 md:h-6 text-blue-400" />
                    <h2 className="text-lg font-semibold">
                      {enabledModules.arduino && enabledModules.waterbomb
                        ? "Sensores y Bombas de Agua"
                        : enabledModules.arduino
                          ? "Historial de Sensores"
                          : "Control de Bombas de Agua"}
                    </h2>
                  </div>

                  {enabledModules.waterbomb && (
                    <p className="text-center text-sm text-gray-300">
                      Modo de Bomba:{" "}
                      <span className="text-white font-semibold">
                        {bombMode === BombModeEnum.EMPTY && "Vaciar"}
                        {bombMode === BombModeEnum.FILL && "Llenar"}
                        {bombMode === BombModeEnum.NONE && "Ninguno"}
                      </span>
                    </p>
                  )}

                  <div className="flex flex-wrap gap-3 items-center">
                    {enabledModules.waterbomb && (
                      <>
                        <button
                          type="button"
                          className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                            bombMode === BombModeEnum.FILL
                              ? "bg-blue-700 ring-2 ring-blue-300"
                              : "bg-blue-500 hover:bg-blue-600"
                          }`}
                          onClick={handleFillingBombToggle}
                        >
                          Llenar Muestra
                        </button>
                        <button
                          type="button"
                          className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                            bombMode === BombModeEnum.EMPTY
                              ? "bg-blue-700 ring-2 ring-blue-300"
                              : "bg-blue-500 hover:bg-blue-600"
                          }`}
                          onClick={handleEmptyBombToggle}
                        >
                          Vaciar Muestra
                        </button>
                      </>
                    )}

                    {enabledModules.arduino && (
                      <button
                        type="button"
                        className="bg-blue-500 hover:bg-blue-600 py-2 px-3 rounded-lg text-sm font-medium transition-colors"
                        onClick={handleSensorsRequest}
                      >
                        Tomar Medidas
                      </button>
                    )}
                  </div>
                </div>

                {enabledModules.arduino && (
                  <div className="flex flex-col border-solid border-2 border-gray-900 max-h-80 rounded-lg gap-3 overflow-y-auto py-4 px-4">
                    {sensorHistory.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-4">
                        Sin lecturas todavía. Pulsa &ldquo;Tomar Medidas&rdquo;
                        para consultar los sensores del Arduino.
                      </p>
                    ) : (
                      sensorHistory.map((item, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 bg-gray-700 rounded-lg items-center px-2"
                        >
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">Turbidez</h3>
                            <h2 className="text-lg font-semibold">
                              {item.turbidez.toFixed(2)}
                            </h2>
                          </div>
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">
                              Sólidos disueltos
                            </h3>
                            <h2 className="text-lg font-semibold">
                              {item.tds.toFixed(2)} ppm
                            </h2>
                          </div>
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">pH</h3>
                            <h2 className="text-lg font-semibold">
                              {item.ph.toFixed(2)}
                            </h2>
                          </div>
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">
                              Temp. muestra
                            </h3>
                            <h2 className="text-lg font-semibold">
                              {item.temperaturaAfuera.toFixed(2)} °C
                            </h2>
                          </div>
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">
                              Temp. sumergido
                            </h3>
                            <h2 className="text-lg font-semibold">
                              {item.temperaturaSumergido.toFixed(2)} °C
                            </h2>
                          </div>
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">Rayos UV</h3>
                            <h2 className="text-lg font-semibold">
                              {(item.rayosUV / 10).toFixed(2)} IUV
                            </h2>
                          </div>
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">Latitud</h3>
                            <h2 className="text-lg font-semibold">
                              {item.latitud.toFixed(5)}°
                            </h2>
                          </div>
                          <div className="text-center py-3">
                            <h3 className="text-xs text-gray-400">Longitud</h3>
                            <h2 className="text-lg font-semibold">
                              {item.longitud.toFixed(5)}°
                            </h2>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
