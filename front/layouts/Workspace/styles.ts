import styled from '@emotion/styled';

export const Header = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 38px;
  background: #350d36;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  z-index: 100;
`;

export const RightMenu = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const ProfileImg = styled.img`
  width: 28px;
  height: 28px;
  border-radius: 4px;
  cursor: pointer;
`;

export const WorkspaceWrapper = styled.div`
  display: flex;
  height: 100vh;
  padding-top: 38px;
`;

export const Workspaces = styled.div`
  width: 65px;
  min-width: 65px;
  background: #19171d;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0;
  overflow-y: auto;
`;

export const WorkspaceButton = styled.button<{ active?: boolean }>`
  width: 45px;
  height: 45px;
  border-radius: 8px;
  background: ${({ active }) => (active ? '#1164a3' : '#522653')};
  color: #fff;
  font-size: 18px;
  font-weight: bold;
  border: none;
  cursor: pointer;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  &:hover {
    background: #1164a3;
  }
`;

export const AddWorkspaceButton = styled.button`
  width: 45px;
  height: 45px;
  border-radius: 50%;
  background: transparent;
  color: #49a28b;
  font-size: 28px;
  font-weight: bold;
  border: 2px dashed #49a28b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 8px;
  &:hover {
    background: rgba(73, 162, 139, 0.1);
  }
`;

export const Channels = styled.nav`
  width: 260px;
  min-width: 260px;
  background: #3f0e40;
  color: #c9b4ca;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
`;

export const WorkspaceName = styled.div`
  padding: 16px;
  font-size: 15px;
  font-weight: bold;
  color: #fff;
  cursor: pointer;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  &:hover {
    background: rgba(255, 255, 255, 0.05);
  }
`;

export const MenuScroll = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
`;

export const SectionLabel = styled.div`
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 700;
  color: #c9b4ca;
  text-transform: uppercase;
  letter-spacing: 0.04em;
`;

export const AddChannelLink = styled.button`
  background: none;
  border: none;
  color: #c9b4ca;
  padding: 4px 16px;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  &:hover {
    color: #fff;
  }
`;

export const ContentArea = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;
