export const DEFAULT_MESSAGE_PAGE_SIZE = 50;
export const MAX_MESSAGE_PAGE_SIZE = 100;
export const ROOM_CHANNEL_PREFIX = 'room';

export function getRoomChannel(roomId: number): string {
  return `${ROOM_CHANNEL_PREFIX}:${roomId}`;
}
