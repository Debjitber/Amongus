import { PriorityState, BotMemory } from '../states';
import { SabotageManager, SabotageType } from './SabotageManager';

interface MapNode {
  id: string;
  x: number;
  y: number;
}

interface Player {
  id: string;
  name: string;
  x: number;
  y: number;
  role: 'crewmate' | 'impostor' | 'ghost';
  roomId: string | null;
  lastActiveTime: number;
}

interface DeadBody {
  id: string;
  x: number;
  y: number;
  roomId: string | null;
  discovered: boolean;
}

export class PredictiveCrewmateEngine {

  // 1. TRAVELING SALESMAN ROUTE OPTIMIZATION (PRIORITY 5)
  static optimizeTaskRoute(tasks: any[]): any[] {
    if (tasks.length <= 1) return tasks;
    
    // Nearest neighbor TSP implementation for optimal shortest path navigation
    const unvisited = [...tasks];
    const optimized: any[] = [];
    
    // Start from the first task or top/left
    let current = unvisited.shift();
    if (current) optimized.push(current);
    
    while (unvisited.length > 0) {
      let nearestIndex = 0;
      let minDist = Infinity;
      
      for (let i = 0; i < unvisited.length; i++) {
        const dist = Math.hypot(
          current.location.x - unvisited[i].location.x,
          current.location.y - unvisited[i].location.y
        );
        if (dist < minDist) {
          minDist = dist;
          nearestIndex = i;
        }
      }
      
      current = unvisited.splice(nearestIndex, 1)[0];
      optimized.push(current);
    }
    
    return optimized;
  }

  // 2. PRIORITY 1: GLOBAL SWARM CRISIS ASSIGNMENT (Predictive Sabotage Splitting)
  static coordinateSwarmCrisis(
    botId: string,
    bots: any[],
    crisisType: SabotageType,
    panelAPos: { x: number; y: number },
    panelBPos: { x: number; y: number }
  ): 'A' | 'B' {
    const aliveCrew = bots.filter(b => b.memory && b.currentState !== PriorityState.FLEE_SCENE);
    
    // Sort alive crew by physical proximity to panel A
    const crewWithDist = aliveCrew.map(c => {
      const distA = Math.hypot(c.memory.positionHistory[c.memory.positionHistory.length - 1]?.x - panelAPos.x || 0, c.memory.positionHistory[c.memory.positionHistory.length - 1]?.y - panelAPos.y || 0);
      const distB = Math.hypot(c.memory.positionHistory[c.memory.positionHistory.length - 1]?.x - panelBPos.x || 0, c.memory.positionHistory[c.memory.positionHistory.length - 1]?.y - panelBPos.y || 0);
      return { id: c.id, distA, distB };
    });

    // Assign half the nearest crewmate bots to panel A, the other half to Panel B
    crewWithDist.sort((a, b) => a.distA - b.distA);
    const halfSize = Math.ceil(crewWithDist.length / 2);
    
    const assignedToA = crewWithDist.slice(0, halfSize).map(x => x.id);
    return assignedToA.includes(botId) ? 'A' : 'B';
  }

  // 3. PRIORITY 2: ADVANCED 360° RAYCAST EVIDENCE GENERATION
  static processRaycastVision(
    bot: { id: string; x: number; y: number; memory: BotMemory },
    players: Player[],
    bodies: DeadBody[],
    visionRange: number
  ): { bodyFound: DeadBody | null; visualKilledId: string | null; venterId: string | null } {
    let bodyFound: DeadBody | null = null;
    let visualKilledId: string | null = null;
    let venterId: string | null = null;

    const currentRange = SabotageManager.isSabotageReady ? visionRange : visionRange * 0.2; // 80% vision reduction if light is down

    // Simulate 360 degrees scanning
    for (const body of bodies) {
      if (body.discovered) continue;
      const d = Math.hypot(bot.x - body.x, bot.y - body.y);
      if (d <= currentRange) {
        bodyFound = body;
      }
    }

    // Capture visual anomalies such as vent actions or sudden kills in vision field
    for (const p of players) {
      if (p.id === bot.id || p.role === 'ghost') continue;
      const d = Math.hypot(bot.x - p.x, bot.y - p.y);
      if (d <= currentRange) {
        // Did player teleport instantaneously (e.g. venting)?
        const hist = bot.memory.adminMapHistory[p.id];
        if (hist && hist.length > 0) {
          const lastLoc = hist[hist.length - 1];
          const timeDiff = (Date.now() - lastLoc.timestamp) / 1000;
          const distWalked = Math.hypot(p.x - lastLoc.x, p.y - lastLoc.y);
          // Standard speed is ~150px/sec. If teleport exceeds 350px/sec, they vented!
          if (timeDiff > 0.1 && distWalked / timeDiff > 400 && p.roomId !== lastLoc.roomId) {
            venterId = p.id;
          }
        }
      }
    }

    return { bodyFound, visualKilledId, venterId };
  }

  // 4. PRIORITY 4: INFRASTRUCTURE CORE: ADMIN MAP & CAMERA FRAME TRAPPER
  static monitorAdminMap(
    memory: BotMemory,
    players: Player[]
  ): { ventConvictionId: string | null; suspectedCorpseRoom: string | null } {
    const timestamp = Date.now();
    let ventConvictionId: string | null = null;
    let suspectedCorpseRoom: string | null = null;

    players.forEach(p => {
      if (p.role === 'ghost') return;
      
      if (!memory.adminMapHistory[p.id]) {
        memory.adminMapHistory[p.id] = [];
      }
      
      const history = memory.adminMapHistory[p.id];
      history.push({
        roomId: p.roomId || 'hallway',
        x: p.x,
        y: p.y,
        timestamp
      });

      // Keep only last 100 entries to prevent memory leak
      if (history.length > 100) {
        history.shift();
      }

      // Check Vent Conviction: Teleporting between non-adjacent rooms faster than standard speed allows
      if (history.length >= 2) {
        const last = history[history.length - 2];
        const timeDelta = (timestamp - last.timestamp) / 1000;
        const distance = Math.hypot(p.x - last.x, p.y - last.y);
        
        // If speed > 400 pixels/sec and physical boundary changes, flag vent conviction
        if (timeDelta > 0.1 && distance / timeDelta > 450 && last.roomId !== p.roomId) {
          ventConvictionId = p.id;
          memory.absoluteGuilt[p.id] = true;
          console.warn(`[Infrastructure Admin Map] VENT CONVICTION! Player ${p.name} teleported from ${last.roomId} to ${p.roomId}`);
        }
      }

      // Check Corpse Discovery via long stationaries (icon completely motionless for > 12 seconds)
      if (history.length >= 24) {
        // Approx 12 seconds in 0.5s ticks
        let stationaryCount = 0;
        const lastIndex = history.length - 1;
        for (let i = lastIndex; i >= Math.max(0, lastIndex - 24); i--) {
          const first = history[i];
          const curr = history[lastIndex];
          if (Math.hypot(first.x - curr.x, first.y - curr.y) < 5) {
            stationaryCount++;
          }
        }
        if (stationaryCount >= 24 && p.roomId && p.roomId !== 'cafeteria' && p.roomId !== 'corridor') {
          suspectedCorpseRoom = p.roomId;
          console.log(`[Infrastructure Admin Map] CORPSE DISCOVERY RISK! Dynamic signal stagnant in ${p.roomId}`);
        }
      }
    });

    return { ventConvictionId, suspectedCorpseRoom };
  }

  static monitorCameraTrapper(
    memory: BotMemory,
    players: Player[],
    bodies: DeadBody[],
    hallwayZones: Record<string, { x1: number; y1: number; x2: number; y2: number }>
  ): string | null {
    const timestamp = Date.now();
    let suspectId: string | null = null;

    players.forEach(p => {
      // Find hallway
      for (const [hallName, bounds] of Object.entries(hallwayZones)) {
        const inHall = p.x >= bounds.x1 && p.x <= bounds.x2 && p.y >= bounds.y1 && p.y <= bounds.y2;
        const logs = memory.cameraTrapperLogs;
        const lastLog = logs.filter(l => l.playerId === p.id).pop();

        if (inHall && (!lastLog || lastLog.hallway !== hallName || lastLog.direction === 'exit')) {
          logs.push({ playerId: p.id, timestamp, hallway: hallName, direction: 'enter' });
        } else if (!inHall && lastLog && lastLog.hallway === hallName && lastLog.direction === 'enter') {
          logs.push({ playerId: p.id, timestamp, hallway: hallName, direction: 'exit' });
        }
      }
    });

    // Solve crime logic: If Player B's body is in hallway, and Player A entered but never exited across any logs
    bodies.forEach(body => {
      if (body.discovered) return;
      for (const [hallName, bounds] of Object.entries(hallwayZones)) {
        const bodyInHall = body.x >= bounds.x1 && body.x <= bounds.x2 && body.y >= bounds.y1 && body.y <= bounds.y2;
        if (bodyInHall) {
          const recentEntrants = memory.cameraTrapperLogs.filter(
            l => l.hallway === hallName && l.direction === 'enter' && timestamp - l.timestamp < 10000
          );
          recentEntrants.forEach(entry => {
            const exitFound = memory.cameraTrapperLogs.some(
              l => l.playerId === entry.playerId && l.hallway === hallName && l.direction === 'exit' && l.timestamp > entry.timestamp
            );
            if (!exitFound && entry.playerId !== body.id) {
              suspectId = entry.playerId;
              memory.suspicionScores[suspectId] = Math.min(1.0, (memory.suspicionScores[suspectId] || 0) + 0.6);
              console.log(`[Camera Trapper] CAMERA FRAME TRAPPED: Player ${entry.playerId} entered ${hallName} with deceased body, never exited!`);
            }
          });
        }
      }
    });

    return suspectId;
  }

  // 5. HYER-INTELLIGENT TICK EVALUATOR (Waterfall Priority Control)
  static evaluateTick(
    bot: { id: string; x: number; y: number; memory: BotMemory },
    gameContext: any,
    players: Player[],
    bodies: DeadBody[],
    hallwayZones: Record<string, { x1: number; y1: number; x2: number; y2: number }>
  ): PriorityState {
    
    // PRIORITY 1: Critical Sabotage control
    if (gameContext.isReactorMeltdown || gameContext.isO2Depletion) {
      return PriorityState.CRITICAL_SABOTAGE;
    }

    // PRIORITY 2: Hard-Evidence Capture (Instant Body/Visual Kill Detection)
    const visionRange = 250;
    const { bodyFound, visualKilledId, venterId } = this.processRaycastVision(
      bot,
      players,
      bodies,
      visionRange
    );

    if (bodyFound || visualKilledId || venterId) {
      if (visualKilledId) bot.memory.absoluteGuilt[visualKilledId] = true;
      if (venterId) bot.memory.absoluteGuilt[venterId] = true;
      return PriorityState.THREAT_DETECTION;
    }

    // PRIORITY 3: Strategic Tactical Adaptation (Lights / Comms down)
    if (gameContext.isLightsOut || gameContext.isCommsDown) {
      return PriorityState.TACTICAL_SABOTAGE;
    }

    // PRIORITY 4: Structural Surveillance Meta Mining (Admin Map / Cameras)
    // Gather information frame-by-frame if in Security or Admin terminals or randomly (15% round time spent)
    const isStationaryTerminal = bot.x < 300 && bot.y < 300; // Mock terminal coordinates
    if (isStationaryTerminal || Math.random() < 0.15) {
       const { ventConvictionId, suspectedCorpseRoom } = this.monitorAdminMap(bot.memory, players);
       const trapSuspect = this.monitorCameraTrapper(bot.memory, players, bodies, hallwayZones);
       
       if (ventConvictionId || trapSuspect) {
          return PriorityState.THREAT_DETECTION; // Instant alarm trigger state
       }
    }

    // PRIORITY 6: Dynamic Grouping & Defensive Bodyguarding
    const allTasksCompleted = bot.memory.tasksCompleted >= bot.memory.totalTasks;
    if (allTasksCompleted) {
      return PriorityState.SURVIVAL_GROUPING;
    }

    // PRIORITY 5: Optimal Router task Routine
    return PriorityState.TASK_ROUTINE;
  }
}
