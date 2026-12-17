import {
  Dispatch,
  SetStateAction,
  useCallback,
  useMemo,
  useState,
} from "react";
import { BombModeEnum } from "./useRobotoBomb";

export interface PropulsionStatus {
  pulseLeftUs: number;
  pulseRightUs: number;
  armed: boolean;
  estop: boolean;
  useSim: boolean;
  watchdogTriggered: boolean;
  backend: string;
}

export interface VisionDetectionItem {
  label: string;
  confidence: number;
  cx_norm: number;
  cy_norm: number;
  distance_m: number;
  bearing_rad: number;
}

export interface VisionStatus {
  overlayEnabled: boolean;
  hasDebugImage: boolean;
  backend: string;
  inferenceMs: number;
  detections: VisionDetectionItem[];
}

export interface CollectorStatus {
  state: string;
  gateOpen: boolean;
  active: boolean;
  useSim: boolean;
  captureConfirmed: boolean;
  totalCollected: number;
}

export default function useRobotoLocation(): RobotoStatusHook {
  const [running, setRunning] = useState<boolean>(false);
  const [movementMode, setMovementMode] = useState<MovementMode>(
    MovementMode.CONTROL
  );
  const [movementSpeed, setMovementSpeed] = useState<number>(0);
  const [bombMode, setBombMode] = useState<BombModeEnum>(BombModeEnum.NONE);
  const [currentAction, setCurrentAction] = useState<string | undefined>(
    undefined
  );
  const [propulsion, setPropulsion] = useState<PropulsionStatus | undefined>(
    undefined
  );
  const [vision, setVision] = useState<VisionStatus | undefined>(undefined);
  const [collector, setCollector] = useState<CollectorStatus | undefined>(
    undefined
  );
  const [hasCamera, setHasCamera] = useState<boolean | undefined>(undefined);
  const [hasGps, setHasGps] = useState<boolean | undefined>(undefined);
  const [hasImu, setHasImu] = useState<boolean | undefined>(undefined);

  const changeRobotoStatus = useCallback((status: RobotoStatus) => {
    setMovementMode(status.movementMode);
    setRunning(status.running);
    setMovementSpeed(status.movementSpeed);
    if (status.bombMode !== undefined) {
      setBombMode(status.bombMode);
    }
    if (status.currentAction !== undefined) {
      setCurrentAction(status.currentAction);
    }
    if (status.propulsion !== undefined) {
      setPropulsion(status.propulsion);
    }
    if (status.vision !== undefined) {
      setVision(status.vision);
    }
    if (status.collector !== undefined) {
      setCollector(status.collector);
    }
    if (status.hasCamera !== undefined) {
      setHasCamera(status.hasCamera);
    }
    if (status.hasGps !== undefined) {
      setHasGps(status.hasGps);
    }
    if (status.hasImu !== undefined) {
      setHasImu(status.hasImu);
    }
  }, []);

  const robotoStatus = useMemo(() => {
    return {
      running,
      movementMode,
      movementSpeed,
      bombMode,
      currentAction,
      propulsion,
      vision,
      collector,
      hasCamera,
      hasGps,
      hasImu,
    };
  }, [
    running,
    movementMode,
    movementSpeed,
    bombMode,
    currentAction,
    propulsion,
    vision,
    collector,
    hasCamera,
    hasGps,
    hasImu,
  ]);

  return {
    robotoStatus,
    changeRobotoStatus,
    setMovementMode,
    setMovementSpeed,
    setBombMode,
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
  currentAction?: string;
  propulsion?: PropulsionStatus;
  vision?: VisionStatus;
  collector?: CollectorStatus;
  hasCamera?: boolean;
  hasGps?: boolean;
  hasImu?: boolean;
}

export interface RobotoStatusHook {
  changeRobotoStatus: (status: RobotoStatus) => void;
  robotoStatus: RobotoStatus;
  setMovementMode: Dispatch<SetStateAction<MovementMode>>;
  setMovementSpeed: Dispatch<SetStateAction<number>>;
  setBombMode: Dispatch<SetStateAction<BombModeEnum>>;
}
