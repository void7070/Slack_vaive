import React, { CSSProperties, FC, MouseEvent, ReactNode, useCallback } from 'react';
import styled from '@emotion/styled';

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ModalBox = styled.div`
  background: #fff;
  border-radius: 6px;
  min-width: 360px;
  max-width: 480px;
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  position: relative;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 12px;
  right: 12px;
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #616061;
  line-height: 1;
  &:hover {
    color: #1d1c1d;
  }
`;

interface Props {
  show: boolean;
  onCloseModal: () => void;
  children: ReactNode;
  style?: CSSProperties;
}

const Modal: FC<Props> = ({ show, onCloseModal, children, style }) => {
  const onStopPropagation = useCallback((e: MouseEvent) => {
    e.stopPropagation();
  }, []);

  if (!show) return null;

  return (
    <Backdrop onClick={onCloseModal}>
      <ModalBox style={style} onClick={onStopPropagation}>
        <CloseButton onClick={onCloseModal} aria-label="닫기">
          ×
        </CloseButton>
        {children}
      </ModalBox>
    </Backdrop>
  );
};

export default Modal;
