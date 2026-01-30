import React from 'react';
import { Box, Text } from 'ink';
import { StatusView } from './StatusView.js';
import { LogsView } from './LogsView.js';
import { RecoveryView } from './RecoveryView.js';
import type { StatusJSON } from '../contracts/cli/status.schema.js';
import type { LogsJSON } from '../contracts/cli/logs.schema.js';
import type { RecoveryJSON } from '../contracts/cli/recovery.schema.js';

interface Props {
  view: string;
  data: StatusJSON | LogsJSON | RecoveryJSON | Record<string, unknown>;
}

export const App: React.FC<Props> = ({ view, data }) => {
  if (view === 'status') {
    return <StatusView status={data as StatusJSON} />;
  }

  if (view === 'logs') {
    return <LogsView logs={data as LogsJSON} />;
  }

  if (view === 'recovery') {
    return <RecoveryView recovery={data as RecoveryJSON} />;
  }

  return (
    <Box padding={1}>
      <Text color="red">Unknown view: {view}</Text>
    </Box>
  );
};
