export type Task = {
  taskId: string;
  description: string;
  subsystem: string;
  [key: string]: unknown;
};

export function decomposeTask(task: Task): Task[] {
  return [task];
}
