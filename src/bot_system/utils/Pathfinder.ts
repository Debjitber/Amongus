export class Pathfinder {
  static optimizeRoute(tasks: any[]): any[] {
    // Traveling Salesman Algorithm approximation
    return [...tasks].sort((a, b) => a.location.x - b.location.x);
  }
}
