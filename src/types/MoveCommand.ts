export enum MoveCommand {
    Forward = 'forward',
    Backward = 'backward',
    TurnLeft = 'turn_left',
    TurnRight = 'turn_right',
    Stop = 'stop',
    StopMotors = 'stop_motors',
}

export type MoveSpeed = 0 | 30 | 60 | 90;

export interface MovePayload {
    command: MoveCommand;
    speed: MoveSpeed;
}
