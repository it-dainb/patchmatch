import { promises as fs } from 'fs';
import path from 'path';

export interface Versions {
  mcpSdk: string;
  zod: string;
  betterSqlite3: string;
  inkTestingLibrary: string;
}

export async function recordVersions(versionsPath: string): Promise<void> {
  const versions: Versions = {
    mcpSdk: '1.25.3',
    zod: '4.3.6',
    betterSqlite3: '12.6.2',
    inkTestingLibrary: '4.0.0'
  };

  const dir = path.dirname(versionsPath);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(versionsPath, JSON.stringify(versions, null, 2), 'utf-8');
}

export async function loadVersions(versionsPath: string): Promise<Versions> {
  const content = await fs.readFile(versionsPath, 'utf-8');
  return JSON.parse(content);
}
