import { createContext } from "react";
import { RobotoLocationHook } from "../hooks/useRobotoLocation";
import { RobotoStreamHook } from "../hooks/useRobotoStream";
import { Socket } from "socket.io-client";
import { KonamiCodeHook } from "../hooks/useKonamiCode";
import {
  DEFAULT_MOTOR_TELEMETRY,
  MovementMode,
  RobotoStatusHook,
} from "../hooks/useRobotoStatus";
import { RobotoSensorsHook } from "../hooks/useRobotoSensors";
import { BombModeEnum } from "../hooks/useRobotoBomb";
import {
  DEFAULT_ENABLED_MODULES,
  EnabledModulesHook,
} from "../hooks/useEnabledModules";
import { TrajectoryLogHook } from "../hooks/useTrajectoryLog";

const RobotoContext = createContext<RobotoContextI>({
  streamFrame: null,
  setStreamFrame: function (): void {
    throw new Error("Function not implemented.");
  },
  robotoLocation: {
    coordinates: null,
    heading: null,
    altitudeInMetters: null,
    direction: null,
    orientation: null,
    speed: null,
  },
  setHeading: function (): void {
    throw new Error("Function not implemented.");
  },
  setDirection: function (): void {
    throw new Error("Function not implemented.");
  },
  setCoordinates: function (): void {
    throw new Error("Function not implemented.");
  },
  setBombMode: function (): void {
    throw new Error("Function not implemented.");
  },
  coordinates: null,
  socket: null,
  konamiActivated: false,
  addToSequence: function (): void {
    throw new Error("Function not implemented.");
  },
  isConnected: false,
  orientation: null,
  setOrientation: function (): void {
    throw new Error("Function not implemented.");
  },
  speed: null,
  setSpeed: function (): void {
    throw new Error("Function not implemented.");
  },
  changeRobotoStatus: function (): void {
    throw new Error("Function not implemented.");
  },
  robotoStatus: {
    movementMode: MovementMode.CONTROL,
    running: false,
    movementSpeed: 0,
    bombMode: BombModeEnum.NONE,
  },
  setMovementMode: function (): void {
    throw new Error("Function not implemented.");
  },
  setMovementSpeed: function (): void {
    throw new Error("Function not implemented.");
  },
  motorTelemetry: DEFAULT_MOTOR_TELEMETRY,
  setMotorTelemetry: () => {},
  setTds: function (): void {
    throw new Error("Function not implemented.");
  },
  tds: null,
  setTurbidez: function (): void {
    throw new Error("Function not implemented.");
  },
  turbidez: null,
  robotoSensors: {
    tds: null,
    turbidez: null,
    ph: null,
    temperaturaAfuera: null,
    temperaturaSumergido: null,
    rayosUV: null,
    latitud: null,
    longitud: null,
  },
  ph: null,
  setPh: function (): void {
    throw new Error("Function not implemented.");
  },
  temperaturaAfuera: null,
  setTemperaturaAfuera: function (): void {
    throw new Error("Function not implemented.");
  },
  temperaturaSumergido: null,
  setTemperaturaSumergido: function (): void {
    throw new Error("Function not implemented.");
  },
  rayosUV: null,
  setRayosUV: function (): void {
    throw new Error("Function not implemented.");
  },
  latitud: null,
  setLatitud: function (): void {
    throw new Error("Function not implemented.");
  },
  longitud: null,
  setLongitud: function (): void {
    throw new Error("Function not implemented.");
  },
  sensorHistory: [],
  setSensorHistory: () => {},
  enabledModules: DEFAULT_ENABLED_MODULES,
  toggleModule: () => {},
  setModuleEnabled: () => {},
  setEnabledModules: () => {},
  trajectoryLog: null,
  setTrajectoryLog: () => {},
  isLoadingTrajectoryLog: false,
  setIsLoadingTrajectoryLog: () => {},
  trajectoryLogError: null,
  setTrajectoryLogError: () => {},
  requestTrajectoryLog: () => {},
});

export type RobotoContextI = RobotoStreamHook &
  RobotoLocationHook &
  KonamiCodeHook &
  RobotoSensorsHook &
  RobotoStatusHook &
  EnabledModulesHook &
  TrajectoryLogHook & {
    socket: Socket | null;
    isConnected: boolean;
  };

export default RobotoContext;
