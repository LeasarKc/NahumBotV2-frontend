import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react";

export type RobotModuleKey = "motors" | "gps" | "camera" | "lidar";

export interface EnabledModules {
  motors: boolean;
  gps: boolean;
  camera: boolean;
  lidar: boolean;
}

export const DEFAULT_ENABLED_MODULES: EnabledModules = {
  motors: true,
  gps: true,
  camera: true,
  lidar: true,
};

// Nueva clave para limpiar configuraciones previas (ej. solo motores / módulos legacy de agua)
const STORAGE_KEY = "nahumbot.ros2.enabledModules";

function loadInitialModules(): EnabledModules {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ENABLED_MODULES;
    const parsed = JSON.parse(raw) as Partial<EnabledModules>;
    return {
      motors:
        typeof parsed.motors === "boolean"
          ? parsed.motors
          : DEFAULT_ENABLED_MODULES.motors,
      gps:
        typeof parsed.gps === "boolean"
          ? parsed.gps
          : DEFAULT_ENABLED_MODULES.gps,
      camera:
        typeof parsed.camera === "boolean"
          ? parsed.camera
          : DEFAULT_ENABLED_MODULES.camera,
      lidar:
        typeof parsed.lidar === "boolean"
          ? parsed.lidar
          : DEFAULT_ENABLED_MODULES.lidar,
    };
  } catch {
    return DEFAULT_ENABLED_MODULES;
  }
}

export default function useEnabledModules(): EnabledModulesHook {
  const [enabledModules, setEnabledModules] = useState<EnabledModules>(
    loadInitialModules
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(enabledModules));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [enabledModules]);

  const toggleModule = useCallback((moduleKey: RobotModuleKey) => {
    setEnabledModules((prev) => ({
      ...prev,
      [moduleKey]: !prev[moduleKey],
    }));
  }, []);

  const setModuleEnabled = useCallback(
    (moduleKey: RobotModuleKey, enabled: boolean) => {
      setEnabledModules((prev) => ({
        ...prev,
        [moduleKey]: enabled,
      }));
    },
    []
  );

  return {
    enabledModules,
    toggleModule,
    setModuleEnabled,
    setEnabledModules,
  };
}

export interface EnabledModulesHook {
  enabledModules: EnabledModules;
  toggleModule: (moduleKey: RobotModuleKey) => void;
  setModuleEnabled: (moduleKey: RobotModuleKey, enabled: boolean) => void;
  setEnabledModules: Dispatch<SetStateAction<EnabledModules>>;
}
