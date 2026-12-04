import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react";

export type RobotModuleKey =
  | "motors"
  | "gps"
  | "camera"
  | "arduino"
  | "waterbomb";

export interface EnabledModules {
  motors: boolean;
  gps: boolean;
  camera: boolean;
  arduino: boolean;
  waterbomb: boolean;
}

export const DEFAULT_ENABLED_MODULES: EnabledModules = {
  motors: true,
  gps: true,
  camera: true,
  arduino: false,
  waterbomb: false,
};

const STORAGE_KEY = "nahumbot.enabledModules";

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
      arduino:
        typeof parsed.arduino === "boolean"
          ? parsed.arduino
          : DEFAULT_ENABLED_MODULES.arduino,
      waterbomb:
        typeof parsed.waterbomb === "boolean"
          ? parsed.waterbomb
          : DEFAULT_ENABLED_MODULES.waterbomb,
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
