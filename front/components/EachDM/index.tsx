import React, { FC, useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import styled from '@emotion/styled';
import gravatar from 'gravatar';
import useSWR from 'swr';
import axios from 'axios';
import { IUser } from '@typings/db';
import fetcher from '@utils/fetcher';
import useSocket from '@hooks/useSocket';

const DMItem = styled(NavLink)`
  display: flex;
  align-items: center;
  padding: 4px 16px;
  font-size: 15px;
  color: #c9b4ca;
  cursor: pointer;
  gap: 8px;
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }
  &.active {
    background: #1164a3;
    color: #fff;
  }
`;

const OnlineDot = styled.span<{ online: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ online }) => (online ? '#2baa69' : '#808080')};
  flex-shrink: 0;
`;

const Badge = styled.span`
  background: #e01e5a;
  color: #fff;
  border-radius: 10px;
  padding: 1px 6px;
  font-size: 11px;
  font-weight: 700;
  margin-left: auto;
`;

interface Props {
  member: IUser;
  workspace: string;
  isOnline?: boolean;
}

const EachDM: FC<Props> = ({ member, workspace, isOnline = false }) => {
  const { data: userData } = useSWR<IUser | false>('/api/users', fetcher);
  const [socket] = useSocket(workspace);
  const [online, setOnline] = useState(isOnline);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const handleOnlineList = (userIds: number[]) => {
      setOnline(userIds.includes(member.id));
    };
    socket?.on('onlineList', handleOnlineList);
    return () => {
      socket?.off('onlineList', handleOnlineList);
    };
  }, [socket, member.id]);

  useEffect(() => {
    if (!userData) return;
    const stored = localStorage.getItem(`lastRead_dm_${workspace}_${member.id}`);
    // fallback: 24시간 전 — 첫 세션에서도 미읽음 배지가 표시되도록
    const after = stored ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    axios
      .get(`/api/workspaces/${workspace}/dms/${member.id}/unreads?after=${after}`, {
        withCredentials: true,
      })
      .then((res) => {
        setUnreadCount(res.data);
      })
      .catch(() => {
        // silently fail — unread count is non-critical
      });
  }, [workspace, member.id, userData]);

  return (
    <DMItem to={`/workspace/${workspace}/dm/${member.id}`}>
      <img
        src={gravatar.url(member.email, { s: '20px', d: 'retro' })}
        alt={member.nickname}
        style={{ width: 20, height: 20, borderRadius: 3 }}
      />
      <OnlineDot online={online} />
      <span>{member.nickname}</span>
      {unreadCount > 0 && <Badge>{unreadCount}</Badge>}
    </DMItem>
  );
};

export default EachDM;
