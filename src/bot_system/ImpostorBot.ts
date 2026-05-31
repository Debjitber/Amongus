import { ImpostorBrain } from './ImpostorBrain';
import { PriorityState, ImpostorMemory } from './states';
import { SabotageEvaluator } from './utils/SabotageEvaluator';

export class ImpostorBot {
  id: string;
  name: string;
  memory: ImpostorMemory;
  currentState: PriorityState;

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
    this.memory = {
      accuseTarget: null,
      observedAnomalies: [],
      tasksCompleted: 0,
      totalTasks: 5,
      bravery: 1.0, // Impostor is always brave
      killCooldown: 30,
      fakeTasks: [],
      targetHistory: [],
      impostorTeammates: [],
      suspicionScores: {},
      positionHistory: [],
      recentKillRoom: null,
      lastKillTime: 0,
      absoluteGuilt: {},
      clearedInnocent: {},
      assignedTasks: [],
      optimizedTasks: [],
      currentTaskIndex: 0,
      currentTaskTimer: 0,
      panelAssignment: null,
      adminMapHistory: {},
      cameraTrapperLogs: [],
      lastCheckedInfrastructure: 0,
    };
    this.currentState = PriorityState.IDLE_ALIBI;
  }

  update(gameContext: any) {
    this.currentState = ImpostorBrain.evaluatePriority(this.memory, gameContext);
    
    // Sabotage Evaluation Check
    const triggeredSabotage = SabotageEvaluator.evaluateBestSabotage(this.memory, gameContext);
    if (triggeredSabotage) {
        this.currentState = PriorityState.MANIPULATE;
    }
    
    // Execute state-specific behavior
    switch (this.currentState) {
      case PriorityState.EMERGENCY_EVADE:
        // Handle cornered protocol
        break;
      case PriorityState.ASSASSINATE:
        // Handle killing isolation
        this.memory.lastKillTime = Date.now();
        break;
      case PriorityState.MANIPULATE:
        // Handle sabotage chaos
        break;
      case PriorityState.IDLE_ALIBI:
        // Handle fake tasks
        break;
      case PriorityState.FLEE_SCENE:
        // Move rapidly away from crime scene coordinates
        break;
    }
  }

  async generateMessage(persona: string, prompt: string): Promise<string> {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ persona, prompt }),
    });
    const data = await response.json();
    return data.message;
  }
}
