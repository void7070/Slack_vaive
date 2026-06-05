import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Scrollbars } from 'react-custom-scrollbars-2';
import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';
import axios from 'axios';
import { toast } from 'react-toastify';
import styled from '@emotion/styled';
import { OnChangeHandlerFunc } from 'react-mentions';

import { IChannel, IChat, IUser } from '@typings/db';
import fetcher from '@utils/fetcher';
import makeSection from '@utils/makeSection';
import useSocket from '@hooks/useSocket';
import useInput from '@hooks/useInput';
import ChatBox from '@components/ChatBox';
import ChatList from '@components/ChatList';
import Modal from '@components/Modal';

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
  justify-content: space-between;
  background: #fff;
`;

const ChannelNameWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const InviteButton = styled.button`
  background: none;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 4px 10px;
  font-size: 13px;
  cursor: pointer;
  color: #616061;
  &:hover {
    background: #f4f4f4;
  }
`;

const PER_PAGE = 20;

const Channel = () => {
  const { workspace, channel } = useParams<{ workspace: string; channel: string }>();
  const [socket] = useSocket(workspace);
  const scrollbarRef = useRef<Scrollbars>(null);

  const { data: userData } = useSWR<IUser | false>('/api/users', fetcher);
  const { data: channelData } = useSWR<IChannel>(
    userData ? `/api/workspaces/${workspace}/channels/${channel}` : null,
    fetcher,
  );
  const { data: channelMembers } = useSWR<IUser[]>(
    userData ? `/api/workspaces/${workspace}/channels/${channel}/members` : null,
    fetcher,
  );

  const {
    data: chatData,
    mutate: mutateChat,
    setSize,
  } = useSWRInfinite<IChat[]>(
    (index) =>
      userData
        ? `/api/workspaces/${workspace}/channels/${channel}/chats?perPage=${PER_PAGE}&page=${index + 1}`
        : null,
    fetcher,
  );

  const [chat, setChat] = useState('');
  const onChangeChat: OnChangeHandlerFunc = useCallback((_, newValue) => setChat(newValue), []);
  const [showInviteChannelModal, setShowInviteChannelModal] = useState(false);
  const [inviteEmail, onChangeInviteEmail, setInviteEmail] = useInput('');

  const isReachingEnd =
    chatData?.[chatData.length - 1]?.length === 0 ||
    (chatData?.[chatData.length - 1]?.length ?? 0) < PER_PAGE;

  const isEmpty = chatData?.[0]?.length === 0;

  // Flat chat list for sections: combine all pages (page 0 = newest)
  const allChats = chatData ? ([] as IChat[]).concat(...chatData) : [];
  const chatSections = makeSection(allChats);

  // Scroll to bottom on initial load or when new message arrives while at bottom
  const scrollToBottom = useCallback(() => {
    scrollbarRef.current?.scrollToBottom();
  }, []);

  useEffect(() => {
    if (chatData?.length === 1) {
      scrollToBottom();
    }
  }, [chatData, scrollToBottom]);

  const onSubmitForm = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!chat.trim() || !userData || !channelData) return;

      const savedChat = chat;
      const optimisticChat: IChat = {
        id: Date.now(),
        content: savedChat,
        UserId: (userData as IUser).id,
        User: userData as IUser,
        ChannelId: channelData.id,
        Channel: channelData,
        createdAt: new Date(),
      };

      // Optimistic update
      mutateChat((prev) => {
        prev?.[0].unshift(optimisticChat);
        return prev ? [...prev] : prev;
      }, false);
      setChat('');

      try {
        await axios.post(
          `/api/workspaces/${workspace}/channels/${channel}/chats`,
          { content: savedChat },
          { withCredentials: true },
        );
        mutateChat();
        scrollToBottom();
      } catch {
        toast.error('메시지 전송에 실패했습니다.');
        mutateChat();
      }
    },
    [chat, userData, channelData, workspace, channel, mutateChat, setChat, scrollToBottom],
  );

  const onImageUpload = useCallback(
    async (files: FileList) => {
      if (!files.length) return;
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append('image', file));
      try {
        await axios.post(
          `/api/workspaces/${workspace}/channels/${channel}/images`,
          formData,
          { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } },
        );
        mutateChat();
      } catch {
        toast.error('이미지 업로드에 실패했습니다.');
      }
    },
    [workspace, channel, mutateChat],
  );

  const onMessage = useCallback(
    (data: IChat) => {
      if (!channelData) return;
      if (data.ChannelId === channelData.id) {
        const isAtBottom =
          scrollbarRef.current
            ? scrollbarRef.current.getScrollHeight() -
                scrollbarRef.current.getClientHeight() -
                scrollbarRef.current.getScrollTop() <
              150
            : false;

        mutateChat((prev) => {
          prev?.[0].unshift(data);
          return prev ? [...prev] : prev;
        }, false);

        if (isAtBottom) {
          setTimeout(scrollToBottom, 50);
        }
      }
    },
    [channelData, mutateChat, scrollToBottom],
  );

  useEffect(() => {
    socket?.on('message', onMessage);
    return () => {
      socket?.off('message', onMessage);
    };
  }, [socket, onMessage]);

  const onInviteChannel = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!inviteEmail.trim()) return;
      try {
        await axios.post(
          `/api/workspaces/${workspace}/channels/${channel}/members`,
          { email: inviteEmail },
          { withCredentials: true },
        );
        toast.success('멤버를 초대했습니다.');
        setShowInviteChannelModal(false);
        setInviteEmail('');
      } catch (err) {
        const msg = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
        toast.error(msg ?? '초대에 실패했습니다.');
      }
    },
    [workspace, channel, inviteEmail, setInviteEmail],
  );

  if (!userData) return null;

  return (
    <Container>
      <Header>
        <ChannelNameWrapper>
          <span>#</span>
          <span>{channel}</span>
        </ChannelNameWrapper>
        <InviteButton onClick={() => setShowInviteChannelModal(true)}>멤버 초대</InviteButton>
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
        placeholder={`#${channel}에 메시지 보내기`}
        channelMembers={channelMembers}
        onImageUpload={onImageUpload}
      />

      <Modal show={showInviteChannelModal} onCloseModal={() => setShowInviteChannelModal(false)}>
        <form onSubmit={onInviteChannel} style={{ padding: '16px' }}>
          <h2 style={{ marginBottom: 16 }}>채널에 멤버 초대</h2>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>이메일</label>
            <input
              type="email"
              value={inviteEmail}
              onChange={onChangeInviteEmail}
              placeholder="user@example.com"
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: 4,
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              background: '#4a154b',
              color: '#fff',
              border: 'none',
              borderRadius: 4,
              padding: '10px 20px',
              cursor: 'pointer',
              fontWeight: 600,
              width: '100%',
            }}
          >
            초대
          </button>
        </form>
      </Modal>
    </Container>
  );
};

export default Channel;
