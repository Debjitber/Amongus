import { SabotageManager, SabotageType } from './SabotageManager';

export class SabotageEvaluator {
  static evaluateBestSabotage(memory: any, gameContext: any): SabotageType | null {
    if (!SabotageManager.isSabotageReady) return null;

    let bestSabotage: SabotageType | null = null;
    let highestUtility = 0;

    // CASE E: The Crisis Finisher
    if (gameContext.aliveCrewmates <= 3) {
       bestSabotage = SabotageType.REACTOR; // Highly critical
       highestUtility = 1.0;
    }
    // CASE A: The Cover-Up
    else if (memory.recentKillRoom) {
       bestSabotage = SabotageType.O2; // Route crew away
       highestUtility = 0.95;
       memory.recentKillRoom = null; // Clear after use
    }
    // CASE B: The Crowd Kill
    else if (memory.killCooldown <= 0 && gameContext.crowdDetectedInCenter) {
       bestSabotage = SabotageType.LIGHTS;
       highestUtility = 0.85;
    }
    // CASE C: The Sense Blind
    else if (gameContext.crewmatesOnSecurity >= 2) {
       bestSabotage = SabotageType.COMMS;
       highestUtility = 0.8;
    }
    // CASE D: The Cornered Trap
    else if (gameContext.loneCrewmateInRoom) {
       bestSabotage = SabotageType.DOORS;
       highestUtility = 0.7;
    }

    // Trigger the highest utility
    if (bestSabotage && highestUtility > 0) {
        SabotageManager.triggerSabotage(bestSabotage);
        return bestSabotage;
    }

    return null;
  }
}
