import { useState } from "react";
import {
  ChevronDown,
  Compass,
  Navigation,
  Radar,
  SlidersHorizontal,
  Video,
} from "lucide-react";
import useRobotoContext from "../hooks/useRobotoContext";
import {
  DEFAULT_ENABLED_MODULES,
  EnabledModules,
  RobotModuleKey,
} from "../hooks/useEnabledModules";

interface ModuleItem {
  key: RobotModuleKey;
  label: string;
  description: string;
  rosHint: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MODULE_ITEMS: readonly ModuleItem[] = [
  {
    key: "motors",
    label: "Motores",
    description: "Propulsión diferencial y control manual (/cmd_vel_manual)",
    rosHint: "propulsion_node",
    icon: Navigation,
  },
  {
    key: "gps",
    label: "GPS / IMU y Mapa",
    description: "Ubicación (/gps/fix) y rumbo (/imu/data)",
    rosHint: "enable_gps:=false",
    icon: Compass,
  },
  {
    key: "camera",
    label: "Cámara",
    description: "Transmisión en vivo (/camera/image_raw/compressed)",
    rosHint: "enable_camera:=false",
    icon: Video,
  },
  {
    key: "lidar",
    label: "LiDAR 2D",
    description: "Radar de obstáculos en tiempo real (/scan)",
    rosHint: "/scan (LaserScan)",
    icon: Radar,
  },
];

export const ModuleSelector = () => {
  const { enabledModules, toggleModule, setEnabledModules } = useRobotoContext();
  const [isOpen, setIsOpen] = useState(false);

  const activeItems = MODULE_ITEMS.filter((item) => enabledModules[item.key]);
  const activeCount = activeItems.length;

  const applyPreset = (preset: EnabledModules) => {
    setEnabledModules(preset);
  };

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-gray-700/50 transition-colors text-left"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <SlidersHorizontal className="w-5 h-5 text-blue-400 shrink-0" />
          <span className="font-semibold text-sm sm:text-base">
            Módulos activos (ROS 2)
          </span>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
            {activeCount}/{MODULE_ITEMS.length}
          </span>

          <div className="hidden md:flex flex-wrap items-center gap-1.5 ml-1">
            {activeCount > 0 ? (
              activeItems.map((item) => (
                <span
                  key={item.key}
                  className="text-xs px-2 py-0.5 rounded-md bg-gray-700 text-gray-200"
                >
                  {item.label}
                </span>
              ))
            ) : (
              <span className="text-xs text-gray-400">Ninguno activo</span>
            )}
          </div>
        </div>

        <ChevronDown
          className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-3 border-t border-gray-700/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-gray-400">
              Selecciona los módulos activos en el USV para mostrar solo los
              paneles y streams que estén corriendo en ROS 2.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    motors: true,
                    gps: false,
                    camera: false,
                    lidar: false,
                  })
                }
                className="text-xs px-2.5 py-1 rounded-md bg-blue-600/20 hover:bg-blue-600/35 text-blue-300 border border-blue-500/30 transition-colors"
              >
                Solo Motores
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    motors: false,
                    gps: false,
                    camera: false,
                    lidar: true,
                  })
                }
                className="text-xs px-2.5 py-1 rounded-md bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/30 transition-colors"
              >
                Solo LiDAR
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    motors: false,
                    gps: true,
                    camera: false,
                    lidar: false,
                  })
                }
                className="text-xs px-2.5 py-1 rounded-md bg-blue-600/20 hover:bg-blue-600/35 text-blue-300 border border-blue-500/30 transition-colors"
              >
                Solo GPS
              </button>
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_ENABLED_MODULES)}
                className="text-xs px-2.5 py-1 rounded-md bg-gray-700 hover:bg-gray-600 text-gray-200 transition-colors"
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    motors: false,
                    gps: false,
                    camera: false,
                    lidar: false,
                  })
                }
                className="text-xs px-2.5 py-1 rounded-md bg-gray-700/70 hover:bg-gray-600 text-gray-300 transition-colors"
              >
                Ninguno
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {MODULE_ITEMS.map((item) => {
              const Icon = item.icon;
              const enabled = enabledModules[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleModule(item.key)}
                  className={`flex items-start justify-between gap-2 p-3 rounded-lg border text-left transition-all ${
                    enabled
                      ? "bg-blue-600/15 border-blue-500/60 hover:bg-blue-600/25"
                      : "bg-gray-900/50 border-gray-700 hover:border-gray-600 opacity-75"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          enabled ? "text-blue-400" : "text-gray-500"
                        }`}
                      />
                      <span className="font-medium text-sm text-white truncate">
                        {item.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 leading-snug">
                      {item.description}
                    </p>
                    <span className="inline-block text-[10px] font-mono text-gray-500">
                      {enabled ? "Activo" : item.rosHint}
                    </span>
                  </div>

                  <span
                    className={`mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      enabled ? "bg-blue-500" : "bg-gray-600"
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white transition-transform ${
                        enabled ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
