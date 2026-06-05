import React, { FC, memo, useMemo } from 'react';
import styled from '@emotion/styled';
import gravatar from 'gravatar';
import dayjs from 'dayjs';
import { IChat, IDM } from '@typings/db';

const ChatWrapper = styled.div`
  display: flex;
  padding: 8px 20px;
  gap: 12px;
  &:hover {
    background: #f8f8f8;
  }
`;

const Avatar = styled.img`
  width: 36px;
  height: 36px;
  border-radius: 4px;
  flex-shrink: 0;
`;

const ContentWrapper = styled.div`
  flex: 1;
  min-width: 0;
`;

const AuthorRow = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
`;

const AuthorName = styled.span`
  font-weight: 700;
  font-size: 15px;
  color: #1d1c1d;
`;

const Timestamp = styled.span`
  font-size: 12px;
  color: #616061;
`;

const MessageContent = styled.p`
  font-size: 15px;
  color: #1d1c1d;
  word-break: break-word;
  white-space: pre-wrap;
  line-height: 1.5;
  margin: 0;
`;

const ImageContent = styled.img`
  max-width: 360px;
  max-height: 300px;
  border-radius: 4px;
  object-fit: contain;
`;

/**
 * Replaces @[nickname](id) mention syntax with bold @nickname spans.
 */
const regMention = /@\[([^\]]+)\]\(([^)]+)\)/g;

const renderContent = (content: string) => {
  if (content.startsWith('uploads/')) {
    return <ImageContent src={`/${content}`} alt="uploaded" />;
  }
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  regMention.lastIndex = 0;
  while ((match = regMention.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }
    parts.push(
      <strong key={match.index} style={{ color: '#1264a3' }}>
        @{match[1]}
      </strong>,
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }
  return <MessageContent>{parts.length > 0 ? parts : content}</MessageContent>;
};

interface Props {
  data: IChat | IDM;
}

const isChat = (data: IChat | IDM): data is IChat => 'ChannelId' in data;

const Chat: FC<Props> = memo(({ data }) => {
  const user = isChat(data) ? data.User : data.Sender;

  const formattedTime = useMemo(() => {
    return dayjs(data.createdAt).format('A h:mm');
  }, [data.createdAt]);

  return (
    <ChatWrapper>
      <Avatar
        src={gravatar.url(user.email, { s: '36px', d: 'retro' })}
        alt={user.nickname}
      />
      <ContentWrapper>
        <AuthorRow>
          <AuthorName>{user.nickname}</AuthorName>
          <Timestamp>{formattedTime}</Timestamp>
        </AuthorRow>
        {renderContent(data.content)}
      </ContentWrapper>
    </ChatWrapper>
  );
});

Chat.displayName = 'Chat';

export default Chat;
