export enum SabotageType {
  REACTOR = 'REACTOR',
  O2 = 'O2',
  LIGHTS = 'LIGHTS',
  COMMS = 'COMMS',
  DOORS = 'DOORS'
}

export class SabotageManager {
  private static sabotageCooldown = 0;
  private static activeCriticalSabotage: SabotageType | null = null;
  
  static updateTimer(deltaSec: number) {
    if (this.sabotageCooldown > 0) {
      this.sabotageCooldown -= deltaSec;
    }
  }

  static get isSabotageReady(): boolean {
    return this.sabotageCooldown <= 0 && this.activeCriticalSabotage === null;
  }

  static triggerSabotage(type: SabotageType) {
    if (!this.isSabotageReady) return;
    
    this.sabotageCooldown = 30; // 30 seconds cooldown
    if (type === SabotageType.REACTOR || type === SabotageType.O2) {
        this.activeCriticalSabotage = type;
    }
    console.log(`[Sabotage Manager] Critical Event Triggered: ${type}`);
  }

  static resolveSabotage() {
    this.activeCriticalSabotage = null;
  }
}
