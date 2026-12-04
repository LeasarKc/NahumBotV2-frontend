import useKonamiCode from "../hooks/useKonamiCode";
import useRobotoLocation from "../hooks/useRobotoLocation";
import useRobotoStream from "../hooks/useRobotoStream";
import useSocket from "../hooks/useSockets";
import RobotoContext from "./RobotoContext";
import useIsConnected from "../hooks/useIsConnected";
import useRobotoStatus from "../hooks/useRobotoStatus";
import useRobotoSensors from "../hooks/useRobotoSensors";
import useEnabledModules from "../hooks/useEnabledModules";
import useTrajectoryLog from "../hooks/useTrajectoryLog";

export const RobotoContextProvider = ({ children }: Props) => {
  const socket = useSocket();
  const robotoLocationHook = useRobotoLocation();
  const robotoStreamHook = useRobotoStream();
  const robotoKonamiHook = useKonamiCode();
  const robotoStatusHook = useRobotoStatus();
  const robotoSensorsHook = useRobotoSensors();
  const enabledModulesHook = useEnabledModules();
  const trajectoryLogHook = useTrajectoryLog(socket);

  const isConnected = useIsConnected(socket);

  const contextValue = {
    ...robotoLocationHook,
    ...robotoStreamHook,
    ...robotoKonamiHook,
    ...robotoStatusHook,
    ...robotoSensorsHook,
    ...enabledModulesHook,
    ...trajectoryLogHook,

    socket,
    isConnected,
  };

  return (
    <RobotoContext.Provider value={contextValue}>
      {children}
    </RobotoContext.Provider>
  );
};

interface Props {
  children: React.ReactNode;
}

export default RobotoContextProvider;
