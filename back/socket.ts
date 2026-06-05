import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Namespace } from 'socket.io';

interface LoginData {
  id: number;
  channels: number[];
}

const setupSocket = (server: HttpServer): SocketIOServer => {
  const io = new SocketIOServer(server, {
    cors: {
      origin: 'http://localhost:3090',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Per-namespace online map: nsp.name → Map<socketId, userId>
  const namespaceMaps = new Map<string, Map<string, number>>();

  io.of(/^\/ws-.+$/).on('connection', (socket) => {
    const nsp: Namespace = socket.nsp;

    if (!namespaceMaps.has(nsp.name)) {
      namespaceMaps.set(nsp.name, new Map<string, number>());
    }
    const onlineMap = namespaceMaps.get(nsp.name)!;

    socket.on('login', (data: LoginData) => {
      onlineMap.set(socket.id, data.id);

      if (Array.isArray(data.channels)) {
        data.channels.forEach((channelId: number) => {
          socket.join(`channel-${channelId}`);
        });
      }

      nsp.emit('onlineList', [...onlineMap.values()]);
    });

    socket.on('disconnect', () => {
      onlineMap.delete(socket.id);
      nsp.emit('onlineList', [...onlineMap.values()]);
    });
  });

  return io;
};

export default setupSocket;
