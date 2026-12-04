import { Dispatch, SetStateAction, useCallback, useState } from "react";
import { Socket } from "socket.io-client";

export interface TrajectoryRow {
  timestamp: string;
  lat: number | null;
  lng: number | null;
  alt_m: number | null;
  error_m: number | null;
  epx_m: number | null;
  epy_m: number | null;
  epv_m: number | null;
  hdop: number | null;
  pdop: number | null;
  sats_used: number | null;
  sats_visible: number | null;
  snr_avg_db: number | null;
  fix_mode: string;
  speed_ms: number | null;
  orientation_deg: number | null;
  delta_m: number | null;
  total_m: number | null;
  age_s: number | null;
  outlier: boolean;
}

export interface TrajectorySummary {
  started_at: string | null;
  ended_at: string | null;
  total_samples: number;
  samples_with_fix: number;
  samples_no_fix: number;
  fix_availability_pct: number;
  fix_modes: Record<string, number>;
  error_m_min: number | null;
  error_m_avg: number | null;
  error_m_max: number | null;
  error_m_p95: number | null;
  hdop_avg: number | null;
  sats_used_avg: number | null;
  snr_avg_db: number | null;
  total_distance_m: number;
  speed_avg_ms: number | null;
  speed_max_ms: number | null;
  outliers_count: number;
  signal_drops_count: number;
  max_signal_drop_s: number;
}

export interface TrajectoryLogData {
  exists: boolean;
  logging_active: boolean;
  filename: string;
  csv: string;
  rows: TrajectoryRow[];
  summary: TrajectorySummary | null;
}

export default function useTrajectoryLog(
  socket: Socket | null
): TrajectoryLogHook {
  const [trajectoryLog, setTrajectoryLog] = useState<TrajectoryLogData | null>(
    null
  );
  const [isLoadingTrajectoryLog, setIsLoadingTrajectoryLog] = useState(false);
  const [trajectoryLogError, setTrajectoryLogError] = useState<string | null>(
    null
  );

  const requestTrajectoryLog = useCallback(() => {
    if (!socket) return;
    setIsLoadingTrajectoryLog(true);
    setTrajectoryLogError(null);
    socket.emit("get-trajectory-log");
  }, [socket]);

  return {
    trajectoryLog,
    setTrajectoryLog,
    isLoadingTrajectoryLog,
    setIsLoadingTrajectoryLog,
    trajectoryLogError,
    setTrajectoryLogError,
    requestTrajectoryLog,
  };
}

export interface TrajectoryLogHook {
  trajectoryLog: TrajectoryLogData | null;
  setTrajectoryLog: Dispatch<SetStateAction<TrajectoryLogData | null>>;
  isLoadingTrajectoryLog: boolean;
  setIsLoadingTrajectoryLog: Dispatch<SetStateAction<boolean>>;
  trajectoryLogError: string | null;
  setTrajectoryLogError: Dispatch<SetStateAction<string | null>>;
  requestTrajectoryLog: () => void;
}
