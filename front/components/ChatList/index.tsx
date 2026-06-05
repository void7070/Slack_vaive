import React, { FC, RefObject, useCallback, useLayoutEffect, useRef } from 'react';
import { Scrollbars } from 'react-custom-scrollbars-2';
import styled from '@emotion/styled';
import { IChat, IDM } from '@typings/db';
import Chat from '@components/Chat';
import makeSection from '@utils/makeSection';

const ChatListContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const DateSection = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  padding: 8px 20px;
`;

const DateLabel = styled.div`
  position: relative;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 24px;
  padding: 3px 12px;
  font-size: 12px;
  font-weight: 700;
  color: #616061;
  margin: 0 auto;
  z-index: 1;
`;

const DateLine = styled.div`
  position: absolute;
  left: 20px;
  right: 20px;
  top: 50%;
  height: 1px;
  background: #e0e0e0;
`;

interface Props {
  chatSections: Record<string, (IChat | IDM)[]>;
  setSize: (f: (size: number) => number) => Promise<(IChat | IDM)[][] | undefined>;
  isReachingEnd: boolean;
  scrollbarRef: RefObject<Scrollbars>;
}

const ChatList: FC<Props> = ({ chatSections, setSize, isReachingEnd, scrollbarRef }) => {
  const prevScrollHeightRef = useRef(0);

  const onScroll = useCallback(
    (values: { scrollTop: number; scrollHeight: number; clientHeight: number }) => {
      if (values.scrollTop === 0 && !isReachingEnd) {
        prevScrollHeightRef.current = values.scrollHeight;
        setSize((s) => s + 1);
      }
    },
    [isReachingEnd, setSize],
  );

  // Restore scroll position after loading older messages — must run before paint
  useLayoutEffect(() => {
    if (scrollbarRef.current && prevScrollHeightRef.current > 0) {
      const scrollHeight = scrollbarRef.current.getScrollHeight();
      scrollbarRef.current.scrollTop(scrollHeight - prevScrollHeightRef.current);
      prevScrollHeightRef.current = 0;
    }
  }, [chatSections]);

  return (
    <ChatListContainer>
      <Scrollbars autoHide ref={scrollbarRef} onScrollFrame={onScroll}>
        {Object.entries(chatSections).map(([date, chats]) => (
          <div key={date}>
            <DateSection>
              <DateLine />
              <DateLabel>{date}</DateLabel>
            </DateSection>
            {chats.map((chat) => (
              <Chat key={chat.id} data={chat} />
            ))}
          </div>
        ))}
      </Scrollbars>
    </ChatListContainer>
  );
};

export default ChatList;
