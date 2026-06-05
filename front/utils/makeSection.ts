import dayjs from 'dayjs';
import { IChat, IDM } from '@typings/db';

type ChatItem = IChat | IDM;

/**
 * Converts a flat array of chats/DMs into sections grouped by date.
 * Keys: 'YYYY년 MM월 DD일' (Korean locale format)
 * The returned record preserves insertion order with oldest dates first.
 */
const makeSection = (chatList: ChatItem[]): Record<string, ChatItem[]> => {
  const sections: Record<string, ChatItem[]> = {};

  // chatList arrives newest-first from the server; we process newest-first
  // but want sections ordered oldest-first for display.
  const reversed = [...chatList].reverse();

  for (const chat of reversed) {
    const date = dayjs(chat.createdAt);
    const key = date.format('YYYY년 MM월 DD일');
    if (!sections[key]) {
      sections[key] = [];
    }
    sections[key].push(chat);
  }

  return sections;
};

export default makeSection;
