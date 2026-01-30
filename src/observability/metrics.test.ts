import { describe, it, expect } from 'vitest';
import { emitMetric } from './metrics';

describe('metrics', () => {
  describe('emitMetric', () => {
    it('should accept metric without throwing', () => {
      const metric = {
        name: 'node.execution.duration',
        value: 123,
        unit: 'ms',
        timestamp: new Date().toISOString()
      };

      expect(() => emitMetric(metric)).not.toThrow();
    });
  });
});
