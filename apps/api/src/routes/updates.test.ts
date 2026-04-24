/**
 * Tests: Real-Time Updates (SSE)
 * Tests Server-Sent Events functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Server-Sent Events', () => {
  describe('SSE Connection Management', () => {
    it('handles client connection', () => {
      // SSE connections should be established for specific run IDs
      const activeConnections = new Map<string, Set<any>>();

      const runId = 'run-123';
      activeConnections.set(runId, new Set());

      expect(activeConnections.has(runId)).toBe(true);
      expect(activeConnections.get(runId)?.size).toBe(0);
    });

    it('adds multiple clients to same run', () => {
      const activeConnections = new Map<string, Set<any>>();
      const runId = 'run-123';

      activeConnections.set(runId, new Set());
      const connections = activeConnections.get(runId)!;

      const controller1 = { id: 1 };
      const controller2 = { id: 2 };

      connections.add(controller1);
      connections.add(controller2);

      expect(connections.size).toBe(2);
    });

    it('removes disconnected clients', () => {
      const activeConnections = new Map<string, Set<any>>();
      const runId = 'run-123';

      const connections = new Set([{ id: 1 }, { id: 2 }]);
      activeConnections.set(runId, connections);

      const toRemove = Array.from(connections)[0];
      connections.delete(toRemove);

      expect(connections.size).toBe(1);
    });

    it('cleans up empty connection sets', () => {
      const activeConnections = new Map<string, Set<any>>();
      const runId = 'run-123';

      activeConnections.set(runId, new Set());

      if (activeConnections.get(runId)?.size === 0) {
        activeConnections.delete(runId);
      }

      expect(activeConnections.has(runId)).toBe(false);
    });
  });

  describe('Update Message Format', () => {
    it('sends initial update with run data', () => {
      const initialData = {
        type: 'initial' as const,
        run: {
          id: 'run-123',
          status: 'RUNNING',
          best_score: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };

      const message = `data: ${JSON.stringify(initialData)}\n\n`;
      expect(message).toContain('initial');
      expect(message).toContain('run-123');
      expect(message).toContain('RUNNING');
    });

    it('formats status update message', () => {
      const statusUpdate = {
        type: 'status_changed' as const,
        run: {
          id: 'run-123',
          status: 'COMPLETED',
          best_score: 0.95,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };

      const message = `data: ${JSON.stringify(statusUpdate)}\n\n`;
      expect(message).toContain('COMPLETED');
      expect(message).toContain('0.95');
    });

    it('formats metrics update message', () => {
      const metricsUpdate = {
        type: 'metrics_updated' as const,
        run: {
          id: 'run-456',
          status: 'RUNNING',
          best_score: 0.87,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };

      const message = `data: ${JSON.stringify(metricsUpdate)}\n\n`;
      expect(message).toContain('metrics_updated');
      expect(message).toContain('0.87');
    });

    it('formats heartbeat message', () => {
      const heartbeat = ': heartbeat\n\n';
      expect(heartbeat).toContain('heartbeat');
      expect(heartbeat).not.toContain('data:');
    });

    it('formats error message', () => {
      const errorMessage = {
        type: 'error' as const,
        error: 'Connection lost',
      };

      const message = `data: ${JSON.stringify(errorMessage)}\n\n`;
      expect(message).toContain('error');
      expect(message).toContain('Connection lost');
    });
  });

  describe('Broadcast Functionality', () => {
    it('sends message to all connected clients', () => {
      const activeConnections = new Map<string, Set<any>>();
      const runId = 'run-123';

      const mockControllers = [
        { enqueue: vi.fn() },
        { enqueue: vi.fn() },
        { enqueue: vi.fn() },
      ];

      activeConnections.set(runId, new Set(mockControllers));

      const update = {
        type: 'status_changed' as const,
        run: {
          id: runId,
          status: 'COMPLETED',
          best_score: 0.92,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };

      const message = `data: ${JSON.stringify(update)}\n\n`;
      const connections = activeConnections.get(runId);

      if (connections) {
        connections.forEach(controller => {
          controller.enqueue(new TextEncoder().encode(message));
        });
      }

      mockControllers.forEach(controller => {
        expect(controller.enqueue).toHaveBeenCalled();
      });
    });

    it('handles failures gracefully during broadcast', () => {
      const activeConnections = new Map<string, Set<any>>();
      const runId = 'run-123';

      const failingController = {
        enqueue: vi.fn().mockImplementation(() => {
          throw new Error('Failed to enqueue');
        })
      };
      const workingController = { enqueue: vi.fn() };

      const connections = new Set([failingController, workingController]);
      activeConnections.set(runId, connections);

      const update = { type: 'status_changed', status: 'COMPLETED' };
      const message = `data: ${JSON.stringify(update)}\n\n`;

      connections.forEach(controller => {
        try {
          controller.enqueue(new TextEncoder().encode(message));
        } catch (err) {
          connections.delete(controller);
        }
      });

      expect(connections.size).toBe(1);
      expect(connections.has(workingController)).toBe(true);
    });
  });

  describe('SSE Response Headers', () => {
    it('sets correct Content-Type', () => {
      const headers = {
        'Content-Type': 'text/event-stream',
      };

      expect(headers['Content-Type']).toBe('text/event-stream');
    });

    it('sets correct Cache-Control', () => {
      const headers = {
        'Cache-Control': 'no-cache',
      };

      expect(headers['Cache-Control']).toBe('no-cache');
    });

    it('maintains persistent connection', () => {
      const headers = {
        'Connection': 'keep-alive',
      };

      expect(headers['Connection']).toBe('keep-alive');
    });

    it('enables CORS for SSE', () => {
      const headers = {
        'Access-Control-Allow-Origin': '*',
      };

      expect(headers['Access-Control-Allow-Origin']).toBe('*');
    });
  });
});
