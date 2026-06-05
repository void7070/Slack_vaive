import React, { FC } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import styled from '@emotion/styled';
import { IChannel } from '@typings/db';

const ChannelItem = styled(NavLink)`
  display: flex;
  align-items: center;
  padding: 4px 16px;
  font-size: 15px;
  color: #c9b4ca;
  cursor: pointer;
  gap: 6px;
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }
  &.active {
    background: #1164a3;
    color: #fff;
  }
`;

interface Props {
  channel: IChannel;
  workspace: string;
}

const EachChannel: FC<Props> = ({ channel, workspace }) => {
  return (
    <ChannelItem to={`/workspace/${workspace}/channel/${channel.name}`}>
      <span>#</span>
      <span>{channel.name}</span>
    </ChannelItem>
  );
};

export default EachChannel;
