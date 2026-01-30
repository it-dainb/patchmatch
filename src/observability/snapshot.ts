import { promises as fs } from 'fs';
import path from 'path';

export type SnapshotId = string;

export async function takeSnapshot(
  snapshotDir: string,
  runId: string,
  nodeId: string,
  state: object
): Promise<SnapshotId> {
  const timestamp = Date.now();
  const snapshotId = `${runId}/node-${nodeId}-${timestamp}`;
  const snapshotPath = path.join(snapshotDir, snapshotId + '.json');
  
  await fs.mkdir(path.dirname(snapshotPath), { recursive: true });
  await fs.writeFile(snapshotPath, JSON.stringify(state, null, 2), 'utf-8');
  
  return snapshotId;
}

export async function loadSnapshot(snapshotDir: string, snapshotId: SnapshotId): Promise<object> {
  const snapshotPath = path.join(snapshotDir, snapshotId + '.json');
  const content = await fs.readFile(snapshotPath, 'utf-8');
  return JSON.parse(content);
}
