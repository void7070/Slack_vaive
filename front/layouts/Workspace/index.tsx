import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import useSWR from 'swr';
import axios from 'axios';
import gravatar from 'gravatar';

import {
  Header,
  RightMenu,
  ProfileImg,
  WorkspaceWrapper,
  Workspaces,
  WorkspaceButton,
  AddWorkspaceButton,
  Channels,
  WorkspaceName,
  MenuScroll,
  AddChannelLink,
  ContentArea,
} from './styles';
import fetcher from '@utils/fetcher';
import { IChannel, IUser } from '@typings/db';
import Modal from '@components/Modal';
import Menu from '@components/Menu';
import useInput from '@hooks/useInput';
import useSocket from '@hooks/useSocket';
import EachChannel from '@components/EachChannel';
import EachDM from '@components/EachDM';
import Channel from '@pages/Channel';
import DirectMessage from '@pages/DirectMessage';

const Workspace = () => {
  const { workspace } = useParams<{ workspace: string }>();
  const navigate = useNavigate();

  const { data: userData, mutate: mutateUser } = useSWR<IUser | false>('/api/users', fetcher);
  const { data: channelData, mutate: mutateChannel } = useSWR<IChannel[]>(
    userData ? `/api/workspaces/${workspace}/channels` : null,
    fetcher,
  );
  const { data: memberData } = useSWR<IUser[]>(
    userData ? `/api/workspaces/${workspace}/members` : null,
    fetcher,
  );

  const [socket, disconnect] = useSocket(workspace);

  // Modal states
  const [showCreateWorkspaceModal, setShowCreateWorkspaceModal] = useState(false);
  const [showCreateChannelModal, setShowCreateChannelModal] = useState(false);
  const [showInviteWorkspaceModal, setShowInviteWorkspaceModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Form inputs
  const [newWorkspace, onChangeNewWorkspace, setNewWorkspace] = useInput('');
  const [newUrl, onChangeNewUrl, setNewUrl] = useInput('');
  const [newChannel, onChangeNewChannel, setNewChannel] = useInput('');
  const [inviteEmail, onChangeInviteEmail, setInviteEmail] = useInput('');

  useEffect(() => {
    if (!userData) return;
    if (socket && channelData) {
      socket.emit('login', {
        id: userData.id,
        channels: channelData.map((c) => c.id),
      });
    }
  }, [socket, userData, channelData]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [workspace, disconnect]);

  const onLogout = useCallback(() => {
    axios
      .post('/api/users/logout', null, { withCredentials: true })
      .then(() => {
        mutateUser(false, false);
        navigate('/login');
      })
      .catch(() => toast.error('로그아웃에 실패했습니다.'));
  }, [mutateUser, navigate]);

  const onCreateWorkspace = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!newWorkspace.trim() || !newUrl.trim()) return;
      axios
        .post('/api/workspaces', { workspace: newWorkspace, url: newUrl }, { withCredentials: true })
        .then(() => {
          mutateUser();
          setShowCreateWorkspaceModal(false);
          setNewWorkspace('');
          setNewUrl('');
          navigate(`/workspace/${newUrl}/channel/general`);
        })
        .catch((err) => {
          toast.error(err.response?.data?.message ?? '워크스페이스 생성에 실패했습니다.');
        });
    },
    [newWorkspace, newUrl, mutateUser, navigate, setNewWorkspace, setNewUrl],
  );

  const onCreateChannel = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!newChannel.trim()) return;
      axios
        .post(
          `/api/workspaces/${workspace}/channels`,
          { name: newChannel },
          { withCredentials: true },
        )
        .then(() => {
          mutateChannel();
          setShowCreateChannelModal(false);
          setNewChannel('');
        })
        .catch((err) => {
          toast.error(err.response?.data?.message ?? '채널 생성에 실패했습니다.');
        });
    },
    [workspace, newChannel, mutateChannel, setNewChannel],
  );

  const onInviteWorkspace = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!inviteEmail.trim()) return;
      axios
        .post(
          `/api/workspaces/${workspace}/members`,
          { email: inviteEmail },
          { withCredentials: true },
        )
        .then(() => {
          toast.success('멤버를 초대했습니다.');
          setShowInviteWorkspaceModal(false);
          setInviteEmail('');
        })
        .catch((err) => {
          toast.error(err.response?.data?.message ?? '초대에 실패했습니다.');
        });
    },
    [workspace, inviteEmail, setInviteEmail],
  );

  if (userData === undefined) return null;
  if (userData === false) return <Navigate to="/login" replace />;

  const currentWorkspace = userData.Workspaces?.find((ws) => ws.url === workspace);

  return (
    <>
      <Header>
        <div style={{ color: '#fff', fontWeight: 'bold', fontSize: 18 }}>Sleact</div>
        <RightMenu>
          <span
            style={{ color: '#c9b4ca', fontSize: 13, cursor: 'pointer' }}
            onClick={() => setShowUserMenu((v) => !v)}
          >
            {userData.nickname}
          </span>
          <div style={{ position: 'relative' }}>
            <ProfileImg
              src={gravatar.url(userData.email, { s: '28px', d: 'retro' })}
              alt={userData.nickname}
              onClick={() => setShowUserMenu((v) => !v)}
            />
            {showUserMenu && (
              <Menu
                style={{ right: 0, top: 38 }}
                show={showUserMenu}
                onCloseModal={() => setShowUserMenu(false)}
              >
                <ProfileImg
                  src={gravatar.url(userData.email, { s: '36px', d: 'retro' })}
                  alt={userData.nickname}
                  style={{ width: 36, height: 36 }}
                />
                <div style={{ padding: '8px 0', color: '#1d1c1d', fontWeight: 700 }}>
                  {userData.nickname}
                </div>
                <div style={{ padding: '4px 0', color: '#616061', fontSize: 13 }}>
                  {userData.email}
                </div>
                <hr style={{ margin: '8px 0' }} />
                <button
                  onClick={onLogout}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px 0',
                    color: '#e01e5a',
                    fontWeight: 600,
                  }}
                >
                  로그아웃
                </button>
              </Menu>
            )}
          </div>
        </RightMenu>
      </Header>

      <WorkspaceWrapper>
        <Workspaces>
          {userData.Workspaces?.map((ws) => (
            <WorkspaceButton
              key={ws.id}
              active={ws.url === workspace}
              onClick={() => navigate(`/workspace/${ws.url}/channel/general`)}
              title={ws.name}
            >
              {ws.name.slice(0, 1).toUpperCase()}
            </WorkspaceButton>
          ))}
          <AddWorkspaceButton
            onClick={() => setShowCreateWorkspaceModal(true)}
            title="워크스페이스 추가"
          >
            +
          </AddWorkspaceButton>
        </Workspaces>

        <Channels>
          <WorkspaceName onClick={() => setShowInviteWorkspaceModal(true)}>
            {currentWorkspace?.name ?? workspace}
          </WorkspaceName>
          <MenuScroll>
            <div style={{ padding: '8px 0' }}>
              <div
                style={{
                  padding: '4px 16px',
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#c9b4ca',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>Channels</span>
              </div>
              {channelData?.map((ch) => (
                <EachChannel key={ch.id} channel={ch} workspace={workspace!} />
              ))}
              <AddChannelLink onClick={() => setShowCreateChannelModal(true)}>
                + 채널 추가
              </AddChannelLink>
            </div>

            <div style={{ padding: '8px 0', marginTop: 8 }}>
              <div
                style={{
                  padding: '4px 16px',
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#c9b4ca',
                }}
              >
                Direct Messages
              </div>
              {memberData?.map((member) => (
                <EachDM key={member.id} member={member} workspace={workspace!} />
              ))}
            </div>
          </MenuScroll>
        </Channels>

        <ContentArea>
          <Routes>
            <Route path="channel/:channel" element={<Channel />} />
            <Route path="dm/:id" element={<DirectMessage />} />
          </Routes>
        </ContentArea>
      </WorkspaceWrapper>

      {/* Create Workspace Modal */}
      <Modal show={showCreateWorkspaceModal} onCloseModal={() => setShowCreateWorkspaceModal(false)}>
        <form onSubmit={onCreateWorkspace} style={{ padding: '16px' }}>
          <h2 style={{ marginBottom: 16 }}>워크스페이스 만들기</h2>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
              워크스페이스 이름
            </label>
            <input
              type="text"
              value={newWorkspace}
              onChange={onChangeNewWorkspace}
              placeholder="Eg. Acme Marketing"
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4 }}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
              워크스페이스 URL
            </label>
            <input
              type="text"
              value={newUrl}
              onChange={onChangeNewUrl}
              placeholder="acme-marketing"
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4 }}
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
            만들기
          </button>
        </form>
      </Modal>

      {/* Create Channel Modal */}
      <Modal show={showCreateChannelModal} onCloseModal={() => setShowCreateChannelModal(false)}>
        <form onSubmit={onCreateChannel} style={{ padding: '16px' }}>
          <h2 style={{ marginBottom: 16 }}>채널 만들기</h2>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>채널 이름</label>
            <input
              type="text"
              value={newChannel}
              onChange={onChangeNewChannel}
              placeholder="general"
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4 }}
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
            만들기
          </button>
        </form>
      </Modal>

      {/* Invite to Workspace Modal */}
      <Modal
        show={showInviteWorkspaceModal}
        onCloseModal={() => setShowInviteWorkspaceModal(false)}
      >
        <form onSubmit={onInviteWorkspace} style={{ padding: '16px' }}>
          <h2 style={{ marginBottom: 16 }}>워크스페이스에 멤버 초대</h2>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>이메일</label>
            <input
              type="email"
              value={inviteEmail}
              onChange={onChangeInviteEmail}
              placeholder="user@example.com"
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4 }}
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
    </>
  );
};

export default Workspace;
