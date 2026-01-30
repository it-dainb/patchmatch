export interface Metric {
  name: string;
  value: number;
  unit: string;
  timestamp: string;
  tags?: Record<string, string>;
}

export function emitMetric(_metric: Metric): void {
  // Placeholder - future implementation will send to monitoring system
}
