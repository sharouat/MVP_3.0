export interface SseConnection {
  controller: ReadableStreamDefaultController;
  heartbeatInterval: ReturnType<typeof setInterval>;
}

export class SseConnectionRegistry {
  private connections = new Map<string, Map<string, SseConnection>>();
  private nextId = 0;

  add(runId: string, connection: SseConnection): string {
    const connectionId = `conn-${this.nextId++}`;
    if (!this.connections.has(runId)) {
      this.connections.set(runId, new Map());
    }
    this.connections.get(runId)!.set(connectionId, connection);
    return connectionId;
  }

  remove(runId: string, connectionId: string): void {
    const runConnections = this.connections.get(runId);
    if (!runConnections) {
      return;
    }

    const connection = runConnections.get(connectionId);
    if (connection) {
      clearInterval(connection.heartbeatInterval);
      runConnections.delete(connectionId);
    }

    if (runConnections.size === 0) {
      this.connections.delete(runId);
    }
  }

  broadcast(runId: string, message: Uint8Array): void {
    const runConnections = this.connections.get(runId);
    if (!runConnections) {
      return;
    }

    for (const [connectionId, connection] of runConnections.entries()) {
      try {
        connection.controller.enqueue(message);
      } catch {
        this.remove(runId, connectionId);
      }
    }
  }

  count(runId: string): number {
    return this.connections.get(runId)?.size ?? 0;
  }
}
