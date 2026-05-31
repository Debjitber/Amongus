export enum PriorityState {
  CRITICAL_SABOTAGE = 'CRITICAL_SABOTAGE',
  THREAT_DETECTION = 'THREAT_DETECTION',
  TACTICAL_SABOTAGE = 'TACTICAL_SABOTAGE',
  INFRASTRUCTURE = 'INFRASTRUCTURE',
  TASK_ROUTINE = 'TASK_ROUTINE',
  SURVIVAL_GROUPING = 'SURVIVAL_GROUPING',
  
  // Impostor States
  EMERGENCY_EVADE = 'EMERGENCY_EVADE',
  ASSASSINATE = 'ASSASSINATE',
  MANIPULATE = 'MANIPULATE',
  TRAVERSE = 'TRAVERSE',
  IDLE_ALIBI = 'IDLE_ALIBI',
  FLEE_SCENE = 'FLEE_SCENE',
}

export type BotMemory = {
  accuseTarget: string | null;
  observedAnomalies: any[];
  tasksCompleted: number;
  totalTasks: number;
  bravery: number; // 0.0 to 1.0
  suspicionScores: Record<string, number>;
  positionHistory: { x: number, y: number }[];
  absoluteGuilt: Record<string, boolean>;
  clearedInnocent: Record<string, boolean>;
  assignedTasks: any[];
  optimizedTasks: any[];
  currentTaskIndex: number;
  currentTaskTimer: number;
  panelAssignment: 'A' | 'B' | null;
  adminMapHistory: Record<string, { roomId: string; x: number; y: number; timestamp: number }[]>;
  cameraTrapperLogs: { playerId: string; timestamp: number; hallway: string; direction: 'enter' | 'exit' }[];
  lastCheckedInfrastructure: number;
};

export type ImpostorMemory = BotMemory & {
  killCooldown: number;
  fakeTasks: any[];
  targetHistory: any[];
  impostorTeammates: string[];
  recentKillRoom: string | null;
  lastKillTime: number;
};
