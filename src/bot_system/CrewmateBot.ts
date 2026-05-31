import { PriorityState, BotMemory } from './states';
import { PredictiveCrewmateEngine } from './utils/PredictiveCrewmateEngine';
import { BayesianDeductionEngine } from './utils/BayesianDeductionEngine';
import { SabotageType } from './utils/SabotageManager';

interface Task {
  id: string;
  name: string;
  location: { x: number; y: number };
}

export class CrewmateBot {
  id: string;
  name: string;
  memory: BotMemory;
  currentState: PriorityState;
  x: number;
  y: number;

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
    this.x = Math.random() * 800;
    this.y = Math.random() * 600;
    
    this.memory = {
      accuseTarget: null,
      observedAnomalies: [],
      tasksCompleted: 0,
      totalTasks: 5,
      bravery: Math.random(),
      suspicionScores: {},
      positionHistory: [],
      absoluteGuilt: {},
      clearedInnocent: {},
      assignedTasks: [
        { id: '1', name: 'Swipe Card', location: { x: 120, y: 300 } },
        { id: '2', name: 'Fix Wiring', location: { x: 450, y: 150 } },
        { id: '3', name: 'Prime Shields', location: { x: 670, y: 480 } },
        { id: '4', name: 'Unlock Manifolds', location: { x: 220, y: 550 } },
        { id: '5', name: 'Empty Garbage', location: { x: 380, y: 250 } }
      ],
      optimizedTasks: [],
      currentTaskIndex: 0,
      currentTaskTimer: 0,
      panelAssignment: null,
      adminMapHistory: {},
      cameraTrapperLogs: [],
      lastCheckedInfrastructure: 0,
    };

    // Optimize task sequence immediately on spawn with Traveling Salesman Routing
    this.memory.optimizedTasks = PredictiveCrewmateEngine.optimizeTaskRoute(this.memory.assignedTasks);
    this.currentState = PriorityState.TASK_ROUTINE;
  }

  // High Frequency Logic Evaluation (Every 0.2 seconds delta check)
  update(gameContext: any, players: any[] = [], bodies: any[] = [], hallwayZones: any = {}) {
    // Record history
    this.memory.positionHistory.push({ x: this.x, y: this.y });
    if (this.memory.positionHistory.length > 50) {
      this.memory.positionHistory.shift();
    }

    // Evaluate waterfall states
    this.currentState = PredictiveCrewmateEngine.evaluateTick(
      this,
      gameContext,
      players,
      bodies,
      hallwayZones
    );

    // Behave according to current high-priority state
    switch (this.currentState) {
      case PriorityState.CRITICAL_SABOTAGE:
        // Crisis Splitting - Dynamically split team evenly
        const crisis = gameContext.isReactorMeltdown ? SabotageType.REACTOR : SabotageType.O2;
        const panelA = { x: 100, y: 100 };
        const panelB = { x: 700, y: 500 };
        this.memory.panelAssignment = PredictiveCrewmateEngine.coordinateSwarmCrisis(
          this.id,
          players,
          crisis,
          panelA,
          panelB
        );
        const targetPanel = this.memory.panelAssignment === 'A' ? panelA : panelB;
        
        // Sprints to designated resolution panel
        this.walkTowards(targetPanel.x, targetPanel.y, 4.5);
        break;

      case PriorityState.THREAT_DETECTION:
        // Sprint to Cafeteria Emergency buzzer
        this.walkTowards(400, 300, 4.8);
        break;

      case PriorityState.TACTICAL_SABOTAGE:
        // Lights are down
        if (gameContext.isLightsOut) {
          if (this.memory.bravery > 0.6) {
             // Bravely go to solve electrical (coordinate: 400, 450)
             this.walkTowards(400, 450, 3.4);
          } else {
             // Quietly group with nearest teammate to prevent isolation kills
             const closestPlayer = this.findClosestLivingCrew(players);
             if (closestPlayer) {
               this.walkTowards(closestPlayer.x, closestPlayer.y, 3.2);
             }
          }
        }
        break;

      case PriorityState.TASK_ROUTINE:
        // Human-like task completion mechanics
        if (this.memory.currentTaskIndex < this.memory.optimizedTasks.length) {
          const currentTask = this.memory.optimizedTasks[this.memory.currentTaskIndex];
          const distToTask = Math.hypot(this.x - currentTask.location.x, this.y - currentTask.location.y);

          if (distToTask < 15) {
            // Arrived. Stand still simulated minigame completion duration
            if (this.memory.currentTaskTimer <= 0) {
              // Standard swipe card/wires takes 2-4 seconds (approx 10-20 simulator cycles of 0.2s)
              this.memory.currentTaskTimer = 15 + Math.random() * 15;
            } else {
              this.memory.currentTaskTimer--;
              if (this.memory.currentTaskTimer <= 1) {
                this.memory.currentTaskIndex++;
                this.memory.tasksCompleted++;
              }
            }
          } else {
            // Pathfind directly along optimal Traveling Salesman TSP path
            this.walkTowards(currentTask.location.x, currentTask.location.y, 3.4);
          }
        }
        break;

      case PriorityState.SURVIVAL_GROUPING:
        // Tasks 100% completed. Activate Bodyguarding mode.
        const clearedInnocentId = Object.keys(this.memory.clearedInnocent).find(id => this.memory.clearedInnocent[id]);
        let guardTarget = players.find(p => p.id === clearedInnocentId && p.role === 'crewmate');
        if (!guardTarget) {
          // If no explicitly cleared innocent, find nearest living crewmate with lowest suspicion
          guardTarget = players
            .filter(p => p.id !== this.id && p.role === 'crewmate')
            .sort((a, b) => (this.memory.suspicionScores[a.id] || 0) - (this.memory.suspicionScores[b.id] || 0))[0];
        }

        if (guardTarget) {
          // Maintain a 1.5m defense perimeter (approx 30 canvas pixels)
          const angle = Math.atan2(this.y - guardTarget.y, this.x - guardTarget.x);
          const targetX = guardTarget.x + Math.cos(angle) * 30;
          const targetY = guardTarget.y + Math.sin(angle) * 30;
          this.walkTowards(targetX, targetY, 3.4);
        }
        break;
    }
  }

  walkTowards(tx: number, ty: number, speed: number) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 2) {
       this.x += (dx / distance) * speed;
       this.y += (dy / distance) * speed;
    }
  }

  findClosestLivingCrew(players: any[]): any | null {
    let closest: any | null = null;
    let minDist = Infinity;
    players.forEach(p => {
      if (p.id !== this.id && p.role === 'crewmate') {
        const d = Math.hypot(p.x - this.x, p.y - this.y);
        if (d < minDist) {
          minDist = d;
          closest = p;
        }
      }
    });
    return closest;
  }

  // Bayesian Evaluation during meetings
  evaluateMeeting(aliveIds: string[], playerNames: Record<string, string>, chatHistory: any[]): string {
    const deduction = BayesianDeductionEngine.generateMeetingDeduction(
      this.memory,
      playerNames,
      aliveIds,
      chatHistory
    );
    return deduction.chatMessage;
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
