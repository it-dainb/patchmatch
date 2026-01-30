import React from 'react';
import { Box, Text } from 'ink';
import type { StatusJSON } from '../contracts/cli/status.schema.js';

interface Props {
  status: StatusJSON;
}

export const StatusView: React.FC<Props> = ({ status }) => {
  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text bold>PatchMatch Status</Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text>
          <Text color="cyan">Run ID:</Text> {status.runId}
        </Text>
        <Text>
          <Text color="cyan">DAG Version:</Text> {status.dagVersion}
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text bold>Summary</Text>
      </Box>

      <Box flexDirection="column" marginLeft={2}>
        <Text>
          <Text color="green">Ready:</Text> {status.summary.ready}
        </Text>
        <Text>
          <Text color="yellow">Running:</Text> {status.summary.running}
        </Text>
        <Text>
          <Text color="gray">Blocked:</Text> {status.summary.blocked}
        </Text>
        <Text>
          <Text color="blue">Completed:</Text> {status.summary.completed}
        </Text>
        <Text>
          <Text color={status.summary.error > 0 ? 'red' : 'gray'}>Error:</Text>{' '}
          {status.summary.error}
        </Text>
      </Box>

      {status.nodes.length > 0 && (
        <Box flexDirection="column" marginTop={1}>
          <Text bold>Nodes</Text>
          <Box flexDirection="column" marginLeft={2} marginTop={1}>
            {status.nodes.map((node) => (
              <Box key={node.nodeId}>
                <Text>
                  <Text color="cyan">{node.nodeId}</Text>
                  {' - '}
                  <Text color={getStateColor(node.state)}>{node.state}</Text>
                  {' ('}
                  <Text dimColor>{node.type}</Text>
                  {')'}
                </Text>
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};

function getStateColor(state: string): string {
  switch (state) {
    case 'ready':
      return 'green';
    case 'running':
      return 'yellow';
    case 'completed':
      return 'blue';
    case 'error':
      return 'red';
    case 'blocked':
      return 'gray';
    default:
      return 'white';
  }
}
