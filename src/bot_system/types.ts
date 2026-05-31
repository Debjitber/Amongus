export interface Task {
  id: string;
  name: string;
  location: { x: number; y: number };
}

export interface PlayerInfo {
  id: string;
  name: string;
  isImpostor: boolean;
  isInnocentCleared: boolean;
  position: { x: number; y: number };
}
