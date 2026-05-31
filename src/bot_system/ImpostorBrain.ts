import { PriorityState, ImpostorMemory } from './states';

export class ImpostorBrain {
  static evaluatePriority(memory: ImpostorMemory, gameContext: any): PriorityState {
    // 0: Post-Kill Fleeing (High Priority Fleeing)
    if (Date.now() - memory.lastKillTime < 5000) {
      return PriorityState.FLEE_SCENE;
    }

    // 1: Emergency Evade & Cover-up
    if (gameContext.isWitnessPresent) {
      return PriorityState.EMERGENCY_EVADE;
    }

    // 2: Assassination
    if (gameContext.canKill && gameContext.isTargetIsolated) {
      return PriorityState.ASSASSINATE;
    }

    // 3: Sabotage
    if (gameContext.isSabotageAdvantageous) {
      return PriorityState.MANIPULATE;
    }
    
    // 4: Traverse (Vents)
    if (gameContext.needsStealthTraversal) {
        return PriorityState.TRAVERSE;
    }

    // 5: Default Idle (Alibi)
    return PriorityState.IDLE_ALIBI;
  }
}
