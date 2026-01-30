import React from 'react';
import { Box, Text } from 'ink';
import type { LogsJSON } from '../contracts/cli/logs.schema.js';

interface Props {
  logs: LogsJSON;
}

export const LogsView: React.FC<Props> = ({ logs }) => {
  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text bold>Event Logs</Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text>
          <Text color="cyan">Run ID:</Text> {logs.runId}
        </Text>
        {logs.cursor && (
          <Text>
            <Text color="cyan">Cursor:</Text> {logs.cursor}
          </Text>
        )}
      </Box>

      {logs.events.length === 0 ? (
        <Box marginTop={1}>
          <Text dimColor>No events</Text>
        </Box>
      ) : (
        <Box flexDirection="column" marginTop={1}>
          {logs.events.map((event) => (
            <Box key={event.eventId}>
              <Text>
                <Text dimColor>[{event.ts}]</Text>
                {' '}
                <Text color="yellow">{event.eventId}</Text>
                {' - '}
                <Text color="green">{event.type}</Text>
                {event.nodeId && (
                  <>
                    {' '}
                    <Text dimColor>({event.nodeId})</Text>
                  </>
                )}
              </Text>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};
