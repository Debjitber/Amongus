import { PriorityState, BotMemory } from './states';
import { Task } from './types';

export class Brain {
  static evaluatePriority(memory: BotMemory, gameContext: any): PriorityState {
    // PRIORITY 1: Critical Sabotages
    if (gameContext.isReactorMeltdown || gameContext.isO2Depletion) {
      return PriorityState.CRITICAL_SABOTAGE;
    }

    // PRIORITY 2: Threat Detection
    if (gameContext.threatDetected) {
      return PriorityState.THREAT_DETECTION;
    }

    // PRIORITY 3: Tactical Sabotages
    if (gameContext.isLightsOut || gameContext.isCommsDown) {
      return PriorityState.TACTICAL_SABOTAGE;
    }

    // PRIORITY 4: Infrastructure
    if (gameContext.shouldMonitorSecurity) {
      return PriorityState.INFRASTRUCTURE;
    }

    // PRIORITY 6: Survival (Late Game / Finished Tasks)
    if (memory.tasksCompleted === memory.totalTasks) {
      return PriorityState.SURVIVAL_GROUPING;
    }

    // PRIORITY 5: Default
    return PriorityState.TASK_ROUTINE;
  }
}
