/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { CrewmateBot } from './bot_system/CrewmateBot';
import { ImpostorBot } from './bot_system/ImpostorBot';
import { SabotageManager } from './bot_system/utils/SabotageManager';

export default function App() {
  const botsRef = useRef<any[]>([
    new CrewmateBot('1', 'Crew A'),
    new CrewmateBot('2', 'Crew B'),
    new CrewmateBot('4', 'Crew C'),
    new ImpostorBot('3', 'Master Impostor'),
  ]);

  const [botMessages, setBotMessages] = useState<Record<string, string>>({});
  const [observedBotId, setObservedBotId] = useState<string | null>(null);
  const [, setRenderTick] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isGeneratingMessage = useRef(false);

  useEffect(() => {
    if (isPaused) return;

    // Logic Loop: Runs math, state machines, and API interactions in the background (headless/culled)
    const logicInterval = setInterval(() => {
      // 0.2 seconds delta
      SabotageManager.updateTimer(0.2);

      const mockGameContext = {
        isReactorMeltdown: false,
        threatDetected: false,
        isLightsOut: false,
        isCommsDown: false,
        shouldMonitorSecurity: false,
        isWitnessPresent: false,
        canKill: true,
        isTargetIsolated: true,
        isSabotageAdvantageous: false,
        needsStealthTraversal: false,
        aliveCrewmates: 8,
        crowdDetectedInCenter: false,
        crewmatesOnSecurity: 0,
        loneCrewmateInRoom: false,
        crowdedCorridors: 0,
      };

      const simulatedPlayers = botsRef.current.map(b => ({
        id: b.id,
        name: b.name,
        x: b.x || Math.random() * 800,
        y: b.y || Math.random() * 600,
        role: b.name.toLowerCase().includes('impostor') ? 'impostor' : 'crewmate',
        roomId: b.currentState === 'CRITICAL_SABOTAGE' ? 'Reactor' : 'Admin',
        lastActiveTime: Date.now()
      }));

      const mockBodies = [
        { id: '99', x: 450, y: 150, roomId: 'Electrical', discovered: false }
      ];

      const mockHallways = {
        SecurityHall: { x1: 50, y1: 50, x2: 200, y2: 200 }
      };

      botsRef.current.forEach((bot) => {
        // "in reality it is solving" -> Always processes core logic
        bot.update(mockGameContext, simulatedPlayers, mockBodies, mockHallways);
        
        // Prevent concurrent network spam which causes API lag
        if (Math.random() < 0.02 && !isGeneratingMessage.current) {
          isGeneratingMessage.current = true;
          bot.generateMessage(bot.name, "What is your status?").then((msg: string) => {
            setBotMessages((prev) => ({ ...prev, [bot.id]: msg }));
          }).catch(console.error).finally(() => {
            isGeneratingMessage.current = false;
          });
        }
      });
    }, 200);

    // UI Render Loop: Only updates the visible DOM at a safe rate, decoupling GPU drawing from background logic
    const renderInterval = setInterval(() => {
      setRenderTick(t => t + 1);
    }, 500);

    return () => {
      clearInterval(logicInterval);
      clearInterval(renderInterval);
    };
  }, [isPaused]);

  const observedBot = botsRef.current.find(b => b.id === observedBotId);

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8 font-sans">
      <div className="flex justify-center mb-6">
        <button 
          onClick={() => setIsPaused(!isPaused)}
          className={`px-6 py-2 rounded-full font-bold text-sm tracking-wide transition-all ${isPaused ? 'bg-green-600 text-white hover:bg-green-500' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
        >
          {isPaused ? '▶ RESUME SIMULATION' : '⏸ PAUSE SIMULATION'}
        </button>
      </div>
      <h1 className="text-3xl font-bold mb-4 text-center text-gray-100">AI Simulation Cortex</h1>
      <p className="text-center text-gray-400 mb-8 max-w-xl mx-auto text-sm">
        Simulation runs globally at high-frequency in the background. Bots not under camera observation are mathematically solved but culled from rendering to optimize GPU load.
      </p>

      {/* Select active camera feed for Visibility Culling */}
      <div className="mb-8 flex flex-wrap gap-3 justify-center">
        <button 
          onClick={() => setObservedBotId(null)}
          className={`px-5 py-2.5 rounded-md font-bold text-sm tracking-wide transition-all ${!observedBotId ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(220,38,38,0.5)]' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
        >
          [ CAMERAS OFF (Culling Active) ]
        </button>
        {botsRef.current.map(bot => (
          <button 
            key={bot.id}
            onClick={() => setObservedBotId(bot.id)}
            className={`px-5 py-2.5 rounded-md font-semibold text-sm transition-all ${observedBotId === bot.id ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.5)]' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
          >
            Watch: {bot.name}
          </button>
        ))}
      </div>

      <div className="max-w-2xl mx-auto">
        {observedBot ? (
          <div className="bg-gray-900 border border-blue-500/50 p-6 rounded-xl relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-transparent opacity-75"></div>
            <div className="flex justify-between items-center mb-6 border-b border-gray-800 pb-3">
              <h2 className="text-2xl font-semibold text-blue-100 tracking-wide">
                {observedBot.name} <span className="text-xs font-mono text-gray-500 ml-2">[{observedBot.id}]</span>
              </h2>
              <div className="flex items-center space-x-2 text-[10px] font-mono text-green-400 bg-green-900/20 px-2 py-1 rounded border border-green-800/50">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                <span>RENDERING ON GPU</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                 <p className="text-xs text-gray-500 uppercase tracking-widest font-mono mb-2">Cortex State</p>
                 <div className="p-3 bg-gray-800 rounded font-mono text-sm border-l-4 border-blue-500 shadow-inner">
                    <span className="text-blue-400">{observedBot.currentState}</span>
                 </div>
               </div>
               <div>
                  <p className="text-xs text-gray-500 uppercase tracking-widest font-mono mb-2">Tactical Parameters</p>
                  <div className="p-3 bg-gray-800/80 rounded font-mono text-xs text-gray-300 border border-gray-800 space-y-1.5">
                    {observedBot.memory && observedBot.memory.bravery !== undefined ? (
                      <>
                        <div className="flex justify-between">
                          <span>Bravery Coefficient:</span>
                          <span className="text-yellow-400">{(observedBot.memory.bravery * 100).toFixed(0)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Task Progress (TSP):</span>
                          <span className="text-emerald-400">
                            {observedBot.memory.tasksCompleted} / {observedBot.memory.totalTasks}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Current Target:</span>
                          <span className="text-indigo-400 truncate max-w-[120px]">
                            {observedBot.memory.optimizedTasks?.[observedBot.memory.currentTaskIndex]?.name || 'N/A'}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between">
                          <span>Kill Cooldown:</span>
                          <span className="text-red-400">{observedBot.memory?.killCooldown ?? 'Ready'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Role Assignment:</span>
                          <span className="text-red-500 font-bold uppercase">Impostor Agent</span>
                        </div>
                      </>
                    )}
                  </div>
               </div>
            </div>

            {observedBot.memory && observedBot.memory.optimizedTasks && observedBot.memory.optimizedTasks.length > 0 && (
              <div className="mt-4 p-4 bg-gray-950 border border-gray-800 rounded-lg">
                <p className="text-xs text-gray-500 uppercase tracking-widest font-mono mb-2">TSP Pathfinding Queue (Salesman Optimisation)</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs font-mono">
                  {observedBot.memory.optimizedTasks.map((task: any, idx: number) => {
                    const isCurrent = idx === observedBot.memory.currentTaskIndex;
                    const isDone = idx < observedBot.memory.currentTaskIndex;
                    return (
                      <div 
                        key={task.id} 
                        className={`p-2 rounded border flex justify-between items-center ${isCurrent ? 'bg-blue-900/30 border-blue-500 text-blue-300 shadow' : isDone ? 'bg-emerald-950/20 border-emerald-900/40 text-emerald-500' : 'bg-gray-900/40 border-gray-800 text-gray-500'}`}
                      >
                        <span className="truncate">{task.name}</span>
                        <span>{isCurrent ? '▶' : isDone ? '✓' : '○'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {observedBot.memory && observedBot.memory.suspicionScores && Object.keys(observedBot.memory.suspicionScores).length > 0 && (
              <div className="mt-4 p-4 bg-gray-950 border border-gray-800 rounded-lg">
                <p className="text-xs text-gray-500 uppercase tracking-widest font-mono mb-2">Neural Bayesian Suspicion Ledger</p>
                <div className="space-y-1 font-mono text-xs">
                  {Object.entries(observedBot.memory.suspicionScores).map(([pId, score]) => (
                    <div key={pId} className="flex justify-between border-b border-gray-900 pb-1">
                      <span className="text-gray-400">Player ID [{pId}]:</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-24 bg-gray-800 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-red-500 h-full" style={{ width: `${(score as number) * 100}%` }}></div>
                        </div>
                        <span className={(score as number) > 0.7 ? 'text-red-400 font-bold' : 'text-gray-300'}>
                          {((score as number) * 100).toFixed(0)}% GUILT
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {botMessages[observedBot.id] && (
              <div className="mt-6 p-4 bg-purple-900/10 border border-purple-800/40 rounded-lg shadow-inner">
                 <p className="text-[10px] text-purple-400 uppercase tracking-widest font-mono mb-2 flex items-center">
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    Neural Vector Log
                 </p>
                 <div className="text-sm italic text-gray-300 font-serif tracking-wide border-l-2 border-purple-500/50 pl-3">
                   "{botMessages[observedBot.id]}"
                 </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-gray-900/30 border-2 border-dashed border-gray-800 p-12 rounded-xl flex flex-col justify-center items-center py-20">
            <svg className="w-12 h-12 text-gray-700 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
            <p className="text-gray-500 font-mono text-sm tracking-[0.2em] mb-3">ALL CAMERAS OFFLINE</p>
            <p className="text-xs text-gray-600 max-w-[280px] text-center leading-relaxed">
              Bots are mathematically executing pathfinding and core logic in the invisible background process. UI render overhead has been nullified.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

