import { useState } from "react";
import {
  Activity,
  ChevronDown,
  Compass,
  Droplets,
  Navigation,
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
  flagHint: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MODULE_ITEMS: readonly ModuleItem[] = [
  {
    key: "motors",
    label: "Motores",
    description: "Control de dirección y velocidad",
    flagHint: "--no-motors",
    icon: Navigation,
  },
  {
    key: "gps",
    label: "GPS y Mapa",
    description: "Ubicación en vivo y objetivos",
    flagHint: "--no-gps",
    icon: Compass,
  },
  {
    key: "camera",
    label: "Cámara",
    description: "Transmisión de video en vivo",
    flagHint: "--no-camera",
    icon: Video,
  },
  {
    key: "arduino",
    label: "Sensores",
    description: "Lecturas de agua (Arduino)",
    flagHint: "--no-arduino",
    icon: Activity,
  },
  {
    key: "waterbomb",
    label: "Bombas de agua",
    description: "Llenado y vaciado de muestra",
    flagHint: "--no-waterbomb",
    icon: Droplets,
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
            Módulos activos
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
              Selecciona solo los módulos que están corriendo en el robot para no
              enviar peticiones ni procesar eventos de módulos desactivados.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    motors: false,
                    gps: true,
                    camera: false,
                    arduino: false,
                    waterbomb: false,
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
                Básico
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    motors: true,
                    gps: true,
                    camera: true,
                    arduino: true,
                    waterbomb: true,
                  })
                }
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
                    arduino: false,
                    waterbomb: false,
                  })
                }
                className="text-xs px-2.5 py-1 rounded-md bg-gray-700/70 hover:bg-gray-600 text-gray-300 transition-colors"
              >
                Ninguno
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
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
                      {enabled ? "Activo" : item.flagHint}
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
