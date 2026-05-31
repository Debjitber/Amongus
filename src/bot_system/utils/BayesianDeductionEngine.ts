import { BotMemory } from '../states';

interface SuspicionFactor {
  timeUnobserved: number;       // seconds unobserved
  closenessToCorpse: number;    // distance to bodies
  routingInconsistency: number;  // frequency of sudden position changes
}

export class BayesianDeductionEngine {

  /**
   * Calculates the exact probability of guilt using Bayesian elements:
   * P(Guilt | Evidence) = ( P(Evidence | Guilt) * P(Guilt) ) / P(Evidence)
   */
  static calculateGuiltProbability(
    playerId: string,
    memory: BotMemory,
    factors: SuspicionFactor,
    totalPlayersAlive: number
  ): number {
    // If we have absolute hard evidence or vent conviction
    if (memory.absoluteGuilt[playerId]) {
      return 1.0;
    }

    // Prior probability of being an impostor: 1 / total initial crew
    const prior = 1.0 / (totalPlayersAlive || 4.0);

    // Conditional probability of evidence if they ARE an impostor:
    // Impostors spend more time unobserved, are closer to corpses, and have route inconsistencies
    const unobservedWeight = Math.min(1.0, factors.timeUnobserved / 40.0) * 0.7;
    const closenessWeight = Math.max(0, 1.0 - factors.closenessToCorpse / 1000.0) * 0.8;
    const routeWeight = Math.min(1.0, factors.routingInconsistency / 5.0) * 0.5;

    const pEvidenceGivenGuilt = Math.min(1.0, (unobservedWeight + closenessWeight + routeWeight) / 2.0);

    // Prior of finding this evidence on a random innocent: much lower
    const pEvidenceGivenInnocence = Math.max(0.01, (unobservedWeight * 0.2 + closenessWeight * 0.15 + routeWeight * 0.1) / 2.0);

    // P(Evidence) = P(Evidence|Guilt)*P(Guilt) + P(Evidence|Innocent)*P(Innocent)
    const pEvidence = (pEvidenceGivenGuilt * prior) + (pEvidenceGivenInnocence * (1 - prior));

    // Bayesian output
    const bayesianProbability = (pEvidenceGivenGuilt * prior) / pEvidence;

    // Blend it with our existing suspicion score
    const oldScore = memory.suspicionScores[playerId] || 0.0;
    const finalScore = Math.max(oldScore, Math.min(0.99, bayesianProbability));
    
    // Save to memory
    memory.suspicionScores[playerId] = finalScore;

    return finalScore;
  }

  /**
   * Generates powerful, high-esports conversation tokens during emergency meetings
   */
  static generateMeetingDeduction(
    memory: BotMemory,
    playerNames: Record<string, string>,
    aliveIds: string[],
    chatHistory: { playerId: string; text: string }[]
  ): { targetId: string | null; chatMessage: string } {
    
    // TIER 1: absolute hard proof conviction
    for (const pId of aliveIds) {
      if (memory.absoluteGuilt[pId]) {
        const name = playerNames[pId] || `Player ${pId}`;
        return {
          targetId: pId,
          chatMessage: `I have 100% mathematical proof ${name} vented/killed! Vote them now, do not throw!`
        };
      }
    }

    // TIER 2: Bayesian Suspicion Scoring
    let maxSuspicion = 0;
    let primarySuspect: string | null = null;

    aliveIds.forEach(pId => {
      const score = memory.suspicionScores[pId] || 0;
      if (score > maxSuspicion && score > 0.45 && !memory.clearedInnocent[pId]) {
        maxSuspicion = score;
        primarySuspect = pId;
      }
    });

    if (primarySuspect) {
      const name = playerNames[primarySuspect] || `Player ${primarySuspect}`;
      const probPercent = Math.round(maxSuspicion * 100);
      return {
        targetId: primarySuspect,
        chatMessage: `According to my positional routing logs, ${name} has a ${probPercent}% probability of guilt. They were highly unobserved and near the crime scenes.`
      };
    }

    // TIER 3: MOB DEFENSIVE DEFAULTING (Analyze metadata of chat flow for consensus)
    const votesCount: Record<string, number> = {};
    chatHistory.forEach(msg => {
      // Look for accusations
      const accused = aliveIds.find(pId => {
        const name = playerNames[pId];
        return name && msg.text.toLowerCase().includes(name.toLowerCase());
      });
      if (accused) {
        votesCount[accused] = (votesCount[accused] || 0) + 1;
      }
    });

    // Find the person with the most consensus/momentum
    let consensusTarget: string | null = null;
    let maxConsensusVotes = 0;
    Object.entries(votesCount).forEach(([pId, count]) => {
      if (count > maxConsensusVotes) {
        maxConsensusVotes = count;
        consensusTarget = pId;
      }
    });

    if (consensusTarget) {
      const name = playerNames[consensusTarget] || `Player ${consensusTarget}`;
      return {
        targetId: consensusTarget,
        chatMessage: `I have insufficient physical tracking logs, but consensus points to ${name}. Voting with the group to secure the vote.`
      };
    }

    // Complete fallback: skip or default
    return {
      targetId: null,
      chatMessage: `Positions are too balanced. No significant metadata found. Accumulating more tracking logs before voting.`
    };
  }
}
