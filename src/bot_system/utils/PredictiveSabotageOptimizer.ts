import { SabotageManager, SabotageType } from './SabotageManager';

interface MapNode {
  id: string;
  x: number;
  y: number;
  type: string; // 'ROOM', 'CORRIDOR', etc.
}

interface PlayerData {
  id: string;
  x: number;
  y: number;
  isStationary: boolean;
  stationaryTime: number;
  isInRoom: string | null;
  role: 'CREWMATE' | 'IMPOSTOR' | 'GHOST';
}

export interface SabotageGameState {
  totalCrewAlive: number;
  totalImpostorsAlive: number;
  players: PlayerData[];
  corpseNodes: {x: number, y: number, roomId: string | null}[];
  rooms: MapNode[];
  killCooldown: number;
}

export class PredictiveSabotageOptimizer {
  
  // 1. INPUT METRICS CALCULATORS
  
  private static calculateCrewDensity(players: PlayerData[], radius: number): boolean {
    const aliveCrew = players.filter(p => p.role === 'CREWMATE');
    if (aliveCrew.length < 3) return false;
    
    // Check if 3 or more are within the distance radius of each other
    for (const p1 of aliveCrew) {
      let closeCount = 1;
      for (const p2 of aliveCrew) {
        if (p1.id !== p2.id) {
           const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
           if (dist < radius) closeCount++;
        }
      }
      // Since closeCount includes p1 implicitly via the first initialization (1), we check if >= 3
      if (closeCount >= 3) return true;
    }
    return false;
  }

  private static getFarthestRoomFromCorpse(corpsePos: {x: number, y: number}, rooms: MapNode[]): MapNode | null {
    let farthestRoom: MapNode | null = null;
    let maxDist = -1;
    
    for (const room of rooms) {
       const dist = Math.hypot(room.x - corpsePos.x, room.y - corpsePos.y);
       if (dist > maxDist) {
         maxDist = dist;
         farthestRoom = room;
       }
    }
    return farthestRoom;
  }
  
  private static getTrackers(players: PlayerData[]): number {
    // Detect players stationary in Security or Admin for > 10 seconds
    return players.filter(p => 
      p.role === 'CREWMATE' && 
      p.isStationary && 
      p.stationaryTime > 10 && 
      (p.isInRoom === 'Security' || p.isInRoom === 'Admin')
    ).length;
  }

  // 2. OPTIMIZATION TREE
  
  static evaluate(state: SabotageGameState): { type: SabotageType, targetRoomId?: string } | null {
     if (!SabotageManager.isSabotageReady) return null;

     const criticalWinWindow = state.totalCrewAlive === (state.totalImpostorsAlive + 1);
     const crewDensityCluster = this.calculateCrewDensity(state.players, 150); // 150 units as radius
     const trackersCount = this.getTrackers(state.players);
     
     // STATE A: THE CRITICAL FINISHER
     if (criticalWinWindow) {
         const crisisType = Math.random() > 0.5 ? SabotageType.REACTOR : SabotageType.O2;
         SabotageManager.triggerSabotage(crisisType);
         console.log(`[Sabotage Optimizer] State A: Triggered Critical Finisher (${crisisType})`);
         return { type: crisisType };
     }
     
     // STATE B: THE MACRO-DISTRACTION
     if (state.corpseNodes.length > 0 && crewDensityCluster) {
         const latestCorpse = state.corpseNodes[state.corpseNodes.length - 1];
         const farthestRoom = this.getFarthestRoomFromCorpse(latestCorpse, state.rooms);
         
         if (farthestRoom) {
             const crisisType = Math.random() > 0.5 ? SabotageType.REACTOR : SabotageType.O2;
             SabotageManager.triggerSabotage(crisisType);
             console.log(`[Sabotage Optimizer] State B: Triggered Macro-Distraction away from body in ${farthestRoom.id}`);
             return { type: crisisType, targetRoomId: farthestRoom.id };
         }
     }
     
     // STATE C: THE VISUAL BLIND SPOT
     if (state.killCooldown <= 0 && crewDensityCluster) {
         SabotageManager.triggerSabotage(SabotageType.LIGHTS);
         console.log(`[Sabotage Optimizer] State C: Triggered Lights-Out Chaos Kill`);
         return { type: SabotageType.LIGHTS };
     }
     
     // STATE D: THE TRACKER BLIND
     if (trackersCount >= 2) {
         SabotageManager.triggerSabotage(SabotageType.COMMS);
         console.log(`[Sabotage Optimizer] State D: Triggered Tracker Blind vs ${trackersCount} operators`);
         return { type: SabotageType.COMMS };
     }
     
     // STATE E: THE CHOKEPOINT ISOLATION
     const loneTargetsInRoom = state.players.filter(p => p.role === 'CREWMATE' && p.isInRoom !== null);
     const roomsWithInnocents = new Map<string, number>();
     loneTargetsInRoom.forEach(p => {
         const count = roomsWithInnocents.get(p.isInRoom!) || 0;
         roomsWithInnocents.set(p.isInRoom!, count + 1);
     });
     
     for (const [roomId, count] of roomsWithInnocents.entries()) {
         if (count === 1) {
             // We found a room with exactly one crewmate.
             SabotageManager.triggerSabotage(SabotageType.DOORS);
             console.log(`[Sabotage Optimizer] State E: Triggered Door Lock in ${roomId}`);
             return { type: SabotageType.DOORS, targetRoomId: roomId };
         }
     }
     
     return null;
  }
}
