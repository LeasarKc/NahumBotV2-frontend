import {
  Dispatch,
  SetStateAction,
  useCallback,
  useMemo,
  useState,
} from "react";
import { BombModeEnum } from "./useRobotoBomb";

export interface MotorTelemetry {
  leftPulseUs: number;
  rightPulseUs: number;
  targetLeftPulseUs: number;
  targetRightPulseUs: number;
  leftSpeed: number;
  rightSpeed: number;
  targetLeftSpeed: number;
  targetRightSpeed: number;
  ramping: boolean;
}

export const DEFAULT_MOTOR_TELEMETRY: MotorTelemetry = {
  leftPulseUs: 1500,
  rightPulseUs: 1500,
  targetLeftPulseUs: 1500,
  targetRightPulseUs: 1500,
  leftSpeed: 0,
  rightSpeed: 0,
  targetLeftSpeed: 0,
  targetRightSpeed: 0,
  ramping: false,
};

export default function useRobotoLocation(): RobotoStatusHook {
  const [running, setRunning] = useState<boolean>(false);
  const [movementMode, setMovementMode] = useState<MovementMode>(
    MovementMode.CONTROL
  );
  const [movementSpeed, setMovementSpeed] = useState<number>(0);
  const [bombMode, setBombMode] = useState<BombModeEnum>(BombModeEnum.NONE);
  const [motorTelemetry, setMotorTelemetry] = useState<MotorTelemetry>(
    DEFAULT_MOTOR_TELEMETRY
  );

  const changeRobotoStatus = useCallback((status: RobotoStatus) => {
    setMovementMode(status.movementMode);
    setRunning(status.running);
    setMovementSpeed(status.movementSpeed);
    if (status.bombMode !== undefined) {
      setBombMode(status.bombMode);
    }
    if (status.motors) {
      setMotorTelemetry(status.motors);
    }
  }, []);

  const robotoStatus = useMemo(() => {
    return {
      running,
      movementMode,
      movementSpeed,
      bombMode,
    };
  }, [running, movementMode, movementSpeed, bombMode]);

  return {
    robotoStatus,
    changeRobotoStatus,
    setMovementMode,
    setMovementSpeed,
    setBombMode,
    motorTelemetry,
    setMotorTelemetry,
  };
}

export enum MovementMode {
  CONTROL = "control",
  DOG = "dog",
  MAP = "map",
  PATH = "path",
}

export interface RobotoStatus {
  movementMode: MovementMode;
  running: boolean;
  movementSpeed: number;
  bombMode: BombModeEnum;
  motors?: MotorTelemetry;
}

export interface RobotoStatusHook {
  changeRobotoStatus: (status: RobotoStatus) => void;
  robotoStatus: RobotoStatus;
  setMovementMode: Dispatch<SetStateAction<MovementMode>>;
  setMovementSpeed: Dispatch<SetStateAction<number>>;
  setBombMode: Dispatch<SetStateAction<BombModeEnum>>;
  motorTelemetry: MotorTelemetry;
  setMotorTelemetry: Dispatch<SetStateAction<MotorTelemetry>>;
}
