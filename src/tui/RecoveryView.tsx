import React from 'react';
import { Box, Text } from 'ink';
import type { RecoveryJSON } from '../contracts/cli/recovery.schema.js';

interface Props {
  recovery: RecoveryJSON;
}

export const RecoveryView: React.FC<Props> = ({ recovery }) => {
  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text bold>Recovery</Text>
      </Box>

      <Box flexDirection="column">
        <Text>
          <Text color="cyan">Action:</Text> {recovery.action}
        </Text>
        {recovery.nodeId && (
          <Text>
            <Text color="cyan">Node:</Text> {recovery.nodeId}
          </Text>
        )}
        <Text>
          <Text color={recovery.ok ? 'green' : 'red'}>Status:</Text>{' '}
          {recovery.ok ? 'Success' : 'Failed'}
        </Text>
        {recovery.error && (
          <Box marginTop={1} flexDirection="column">
            <Text color="red" bold>Error:</Text>
            <Text color="red">
              [{recovery.error.code}] {recovery.error.message}
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
};
