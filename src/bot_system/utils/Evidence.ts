export class Evidence {
    static calculateBayesianSuspicion(oldScore: number, evidenceType: string): number {
      const weight = evidenceType === 'PROXIMITY' ? 0.2 : 0.5;
      return Math.min(1.0, oldScore + weight);
    }
  }
  
