import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Scrollbars } from 'react-custom-scrollbars-2';
import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';
import axios from 'axios';
import { toast } from 'react-toastify';
import gravatar from 'gravatar';
import styled from '@emotion/styled';
import { OnChangeHandlerFunc } from 'react-mentions';

import { IDM, IUser } from '@typings/db';
import fetcher from '@utils/fetcher';
import makeSection from '@utils/makeSection';
import useSocket from '@hooks/useSocket';
import ChatBox from '@components/ChatBox';
import ChatList from '@components/ChatList';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const Header = styled.div`
  padding: 12px 20px;
  border-bottom: 1px solid #e0e0e0;
  font-size: 15px;
  font-weight: 700;
  color: #1d1c1d;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
`;

const PER_PAGE = 20;

const DirectMessage = () => {
  const { workspace, id } = useParams<{ workspace: string; id: string }>();
  const [socket] = useSocket(workspace);
  const scrollbarRef = useRef<Scrollbars>(null);

  const { data: userData } = useSWR<IUser | false>('/api/users', fetcher);
  const { data: memberData } = useSWR<IUser>(
    userData ? `/api/workspaces/${workspace}/users/${id}` : null,
    fetcher,
  );

  const {
    data: dmData,
    mutate: mutateDM,
    setSize,
  } = useSWRInfinite<IDM[]>(
    (index) =>
      userData
        ? `/api/workspaces/${workspace}/dms/${id}/chats?perPage=${PER_PAGE}&page=${index + 1}`
        : null,
    fetcher,
  );

  const [chat, setChat] = useState('');
  const onChangeChat: OnChangeHandlerFunc = useCallback((_, newValue) => setChat(newValue), []);

  const isReachingEnd =
    dmData?.[dmData.length - 1]?.length === 0 ||
    (dmData?.[dmData.length - 1]?.length ?? 0) < PER_PAGE;
  const isEmpty = dmData?.[0]?.length === 0;

  const allDMs = dmData ? ([] as IDM[]).concat(...dmData) : [];
  const chatSections = makeSection(allDMs);

  const scrollToBottom = useCallback(() => {
    scrollbarRef.current?.scrollToBottom();
  }, []);

  useEffect(() => {
    if (dmData?.length === 1) {
      scrollToBottom();
    }
  }, [dmData, scrollToBottom]);

  // Update "last read" timestamp when entering DM
  useEffect(() => {
    if (workspace && id) {
      localStorage.setItem(`lastRead_dm_${workspace}_${id}`, new Date().toISOString());
    }
  }, [workspace, id]);

  const onSubmitForm = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!chat.trim() || !userData || !memberData) return;

      const savedChat = chat;
      const optimisticDM: IDM = {
        id: Date.now(),
        content: savedChat,
        SenderId: (userData as IUser).id,
        Sender: userData as IUser,
        ReceiverId: memberData.id,
        Receiver: memberData,
        createdAt: new Date(),
      };

      mutateDM((prev) => {
        prev?.[0].unshift(optimisticDM);
        return prev ? [...prev] : prev;
      }, false);
      setChat('');

      try {
        await axios.post(
          `/api/workspaces/${workspace}/dms/${id}/chats`,
          { content: savedChat },
          { withCredentials: true },
        );
        mutateDM();
        scrollToBottom();
      } catch {
        toast.error('메시지 전송에 실패했습니다.');
        mutateDM();
      }
    },
    [chat, userData, memberData, workspace, id, mutateDM, setChat, scrollToBottom],
  );

  const onImageUpload = useCallback(
    async (files: FileList) => {
      if (!files.length) return;
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append('image', file));
      try {
        await axios.post(
          `/api/workspaces/${workspace}/dms/${id}/images`,
          formData,
          { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } },
        );
        mutateDM();
      } catch {
        toast.error('이미지 업로드에 실패했습니다.');
      }
    },
    [workspace, id, mutateDM],
  );

  const onDM = useCallback(
    (data: IDM) => {
      if (!userData || !memberData) return;
      const myId = (userData as IUser).id;
      const isRelevant =
        (data.SenderId === memberData.id && data.ReceiverId === myId) ||
        (data.SenderId === myId && data.ReceiverId === memberData.id);

      if (isRelevant) {
        const isAtBottom =
          scrollbarRef.current
            ? scrollbarRef.current.getScrollHeight() -
                scrollbarRef.current.getClientHeight() -
                scrollbarRef.current.getScrollTop() <
              150
            : false;

        mutateDM((prev) => {
          prev?.[0].unshift(data);
          return prev ? [...prev] : prev;
        }, false);

        if (isAtBottom) {
          setTimeout(scrollToBottom, 50);
        }
      }
    },
    [userData, memberData, mutateDM, scrollToBottom],
  );

  useEffect(() => {
    socket?.on('dm', onDM);
    return () => {
      socket?.off('dm', onDM);
    };
  }, [socket, onDM]);

  if (!userData || !memberData) return null;

  return (
    <Container>
      <Header>
        <img
          src={gravatar.url(memberData.email, { s: '28px', d: 'retro' })}
          alt={memberData.nickname}
          style={{ width: 28, height: 28, borderRadius: 4 }}
        />
        <span>{memberData.nickname}</span>
      </Header>

      <ChatList
        chatSections={chatSections}
        setSize={setSize}
        isReachingEnd={isReachingEnd || isEmpty}
        scrollbarRef={scrollbarRef}
      />

      <ChatBox
        chat={chat}
        onChangeChat={onChangeChat}
        onSubmitForm={onSubmitForm}
        placeholder={`${memberData.nickname}에게 메시지 보내기`}
        onImageUpload={onImageUpload}
      />
    </Container>
  );
};

export default DirectMessage;
