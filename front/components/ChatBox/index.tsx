import React, { FC, useCallback, useRef } from 'react';
import styled from '@emotion/styled';
import { Mention, MentionsInput, OnChangeHandlerFunc, SuggestionDataItem } from 'react-mentions';
import gravatar from 'gravatar';
import { IUser } from '@typings/db';

const ChatBoxContainer = styled.div`
  padding: 0 20px 20px;
`;

const MentionTextarea = styled.div`
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 0;
  & textarea {
    min-height: 44px;
    padding: 10px 14px;
    font-size: 14px;
    line-height: 1.5;
    resize: none;
    background: #fff;
    &::placeholder {
      color: #999;
    }
  }
`;

const Toolbar = styled.div`
  display: flex;
  justify-content: flex-end;
  padding: 8px 12px;
  border-top: 1px solid #f0f0f0;
  background: #fafafa;
  border-radius: 0 0 4px 4px;
`;

const SendButton = styled.button<{ disabled?: boolean }>`
  background: ${({ disabled }) => (disabled ? '#ddd' : '#4a154b')};
  color: ${({ disabled }) => (disabled ? '#999' : '#fff')};
  border: none;
  border-radius: 4px;
  padding: 6px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: ${({ disabled }) => (disabled ? 'not-allowed' : 'pointer')};
`;

const mentionStyle = {
  control: {
    minHeight: 44,
    fontSize: 14,
  },
  input: {
    padding: '10px 14px',
    minHeight: 44,
    outline: 'none',
    border: 'none',
  },
  suggestions: {
    list: {
      backgroundColor: '#fff',
      border: '1px solid #ddd',
      borderRadius: 4,
      boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      maxHeight: 200,
      overflowY: 'auto' as const,
    },
    item: {
      padding: '6px 12px',
      fontSize: 14,
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      '&focused': {
        backgroundColor: '#f4f4f4',
      },
    },
  },
};

interface Props {
  chat: string;
  onChangeChat: OnChangeHandlerFunc;
  onSubmitForm: (e: React.FormEvent) => void;
  placeholder?: string;
  channelMembers?: IUser[];
  onImageUpload?: (files: FileList) => void;
}

const ChatBox: FC<Props> = ({
  chat,
  onChangeChat,
  onSubmitForm,
  placeholder = '메시지를 입력하세요',
  channelMembers,
  onImageUpload,
}) => {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (chat.trim()) {
          onSubmitForm(e as unknown as React.FormEvent);
        }
      }
    },
    [chat, onSubmitForm],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (onImageUpload && e.dataTransfer.files.length > 0) {
        onImageUpload(e.dataTransfer.files);
      }
    },
    [onImageUpload],
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const renderSuggestion = useCallback(
    (suggestion: SuggestionDataItem) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <img
          src={gravatar.url(suggestion.display ?? '', { s: '20px', d: 'retro' })}
          alt={suggestion.display ?? ''}
          style={{ width: 20, height: 20, borderRadius: 3 }}
        />
        <span>{suggestion.display}</span>
      </div>
    ),
    [],
  );

  const mentionData: SuggestionDataItem[] = (channelMembers ?? []).map((m) => ({
    id: m.id,
    display: m.nickname,
  }));

  return (
    <ChatBoxContainer onDrop={onDrop} onDragOver={onDragOver}>
      <MentionTextarea>
        <MentionsInput
          value={chat}
          onChange={onChangeChat}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          style={mentionStyle}
          inputRef={inputRef}
          allowSuggestionsAboveCursor
        >
          <Mention
            trigger="@"
            data={mentionData}
            renderSuggestion={renderSuggestion}
            appendSpaceOnAdd
          />
        </MentionsInput>
        <Toolbar>
          <SendButton disabled={!chat.trim()} onClick={onSubmitForm}>
            전송
          </SendButton>
        </Toolbar>
      </MentionTextarea>
    </ChatBoxContainer>
  );
};

export default ChatBox;
