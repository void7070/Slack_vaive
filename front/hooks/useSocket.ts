import { useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

// Workspace-scoped socket cache — lives for the entire session
const socketMap = new Map<string, Socket>();

const useSocket = (workspace?: string): [Socket | undefined, () => void] => {
  const disconnect = useCallback(() => {
    if (workspace && socketMap.has(workspace)) {
      socketMap.get(workspace)?.disconnect();
      socketMap.delete(workspace);
    }
  }, [workspace]);

  if (!workspace) {
    return [undefined, disconnect];
  }

  if (!socketMap.has(workspace)) {
    socketMap.set(
      workspace,
      io(`/ws-${workspace}`, {
        transports: ['websocket'],
        withCredentials: true,
      }),
    );
  }

  return [socketMap.get(workspace), disconnect];
};

export default useSocket;
