import React, { CSSProperties, FC, MouseEvent, ReactNode, useCallback } from 'react';
import styled from '@emotion/styled';

const MenuContainer = styled.div`
  position: absolute;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  z-index: 300;
  min-width: 160px;
  padding: 8px;
`;

interface Props {
  show: boolean;
  onCloseModal: () => void;
  children: ReactNode;
  style?: CSSProperties;
}

const Menu: FC<Props> = ({ show, onCloseModal, children, style }) => {
  const onStopPropagation = useCallback((e: MouseEvent) => {
    e.stopPropagation();
  }, []);

  if (!show) return null;

  return (
    <>
      {/* Invisible overlay to capture outside clicks */}
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 290 }}
        onClick={onCloseModal}
      />
      <MenuContainer style={style} onClick={onStopPropagation}>
        {children}
      </MenuContainer>
    </>
  );
};

export default Menu;
