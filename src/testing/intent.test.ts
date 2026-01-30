import { describe, it, expect } from 'vitest';
import { IntentSchema } from '../contracts/intent.schema.js';
import intentSample from './fixtures/intent.sample.json';

describe('Intent Schema', () => {
  it('should validate sample intent fixture', () => {
    const result = IntentSchema.safeParse(intentSample);
    
    expect(result.success).toBe(true);
    
    if (result.success) {
      expect(result.data.requestId).toBe('req-001-sample');
      expect(result.data.goal).toBe('Add dark mode toggle to settings page');
      expect(result.data.constraints).toHaveLength(3);
      expect(result.data.subsystems).toHaveLength(3);
      expect(result.data.acceptance).toHaveLength(4);
    }
  });

  it('should reject invalid intent missing required fields', () => {
    const invalidIntent = {
      requestId: 'req-002',
      goal: 'Test goal'
    };
    
    const result = IntentSchema.safeParse(invalidIntent);
    
    expect(result.success).toBe(false);
  });

  it('should reject intent with invalid types', () => {
    const invalidIntent = {
      requestId: 'req-003',
      goal: 'Test goal',
      constraints: 'not an array',
      subsystems: [],
      acceptance: []
    };
    
    const result = IntentSchema.safeParse(invalidIntent);
    
    expect(result.success).toBe(false);
  });
});
