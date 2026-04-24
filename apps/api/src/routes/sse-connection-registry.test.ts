import { describe, expect, it, vi } from 'vitest';
import { SseConnectionRegistry } from './sse-connection-registry';

describe('SseConnectionRegistry', () => {
  it('removes a connection and clears its heartbeat interval', () => {
    const registry = new SseConnectionRegistry();
    const controller = { enqueue: vi.fn() } as any;
    const heartbeatInterval = setInterval(() => {}, 1000);
    const clearSpy = vi.spyOn(globalThis, 'clearInterval');

    const connectionId = registry.add('run-123', {
      controller,
      heartbeatInterval,
    });

    registry.remove('run-123', connectionId);

    expect(registry.count('run-123')).toBe(0);
    expect(clearSpy).toHaveBeenCalledWith(heartbeatInterval);
    clearSpy.mockRestore();
  });

  it('drops dead connections during broadcast', () => {
    const registry = new SseConnectionRegistry();
    const workingController = { enqueue: vi.fn() } as any;
    const failingController = {
      enqueue: vi.fn(() => {
        throw new Error('connection closed');
      }),
    } as any;

    registry.add('run-123', {
      controller: workingController,
      heartbeatInterval: setInterval(() => {}, 1000),
    });
    registry.add('run-123', {
      controller: failingController,
      heartbeatInterval: setInterval(() => {}, 1000),
    });

    registry.broadcast('run-123', new TextEncoder().encode('data: {}\n\n'));

    expect(workingController.enqueue).toHaveBeenCalled();
    expect(registry.count('run-123')).toBe(1);
  });
});
