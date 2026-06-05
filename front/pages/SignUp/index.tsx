import React, { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import useSWR from 'swr';
import { toast } from 'react-toastify';
import styled from '@emotion/styled';
import useInput from '@hooks/useInput';
import fetcher from '@utils/fetcher';
import { IUser } from '@typings/db';

const Container = styled.div`
  min-height: 100vh;
  background: #4a154b;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const FormBox = styled.div`
  background: #fff;
  border-radius: 8px;
  padding: 40px;
  width: 100%;
  max-width: 400px;
`;

const Logo = styled.h1`
  color: #4a154b;
  font-size: 32px;
  text-align: center;
  margin-bottom: 32px;
  font-weight: 900;
  letter-spacing: -1px;
`;

const FormGroup = styled.div`
  margin-bottom: 16px;
`;

const Label = styled.label`
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #1d1c1d;
  margin-bottom: 6px;
`;

const Input = styled.input`
  width: 100%;
  padding: 10px 14px;
  font-size: 15px;
  border: 1px solid #ddd;
  border-radius: 4px;
  outline: none;
  &:focus {
    border-color: #4a154b;
    box-shadow: 0 0 0 3px rgba(74, 21, 75, 0.15);
  }
`;

const ErrorMessage = styled.p`
  color: #e01e5a;
  font-size: 13px;
  margin-top: 4px;
`;

const SubmitButton = styled.button`
  width: 100%;
  padding: 12px;
  background: #4a154b;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 8px;
  &:hover {
    background: #611f69;
  }
`;

const FooterText = styled.p`
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
  color: #616061;
  a {
    color: #1264a3;
    font-weight: 600;
    &:hover {
      text-decoration: underline;
    }
  }
`;

const SignUp = () => {
  const { data: userData } = useSWR<IUser | false>('/api/users', fetcher);
  const navigate = useNavigate();

  const [email, onChangeEmail] = useInput('');
  const [nickname, onChangeNickname] = useInput('');
  const [password, onChangePassword] = useInput('');
  const [passwordCheck, onChangePasswordCheck] = useInput('');
  const [mismatchError, setMismatchError] = useState(false);

  const handlePasswordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChangePassword(e);
      setMismatchError(e.target.value !== passwordCheck);
    },
    [onChangePassword, passwordCheck],
  );

  const handlePasswordCheckChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChangePasswordCheck(e);
      setMismatchError(password !== e.target.value);
    },
    [onChangePasswordCheck, password],
  );

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (mismatchError) return;
      if (!email.trim() || !nickname.trim() || !password.trim()) return;

      try {
        await axios.post(
          '/api/users',
          { email, nickname, password },
          { withCredentials: true },
        );
        toast.success('회원가입이 완료되었습니다! 로그인해주세요.');
        navigate('/login');
      } catch (err) {
        const msg = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
        toast.error(msg ?? '회원가입에 실패했습니다.');
      }
    },
    [email, nickname, password, mismatchError, navigate],
  );

  if (userData) {
    const firstWorkspace = userData.Workspaces?.[0];
    if (firstWorkspace) {
      return <Navigate to={`/workspace/${firstWorkspace.url}/channel/general`} replace />;
    }
    return <Navigate to="/workspace/sleact/channel/general" replace />;
  }

  return (
    <Container>
      <FormBox>
        <Logo>Sleact</Logo>
        <form onSubmit={onSubmit}>
          <FormGroup>
            <Label htmlFor="email">이메일</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={onChangeEmail}
              placeholder="name@example.com"
              autoComplete="email"
              required
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="nickname">닉네임</Label>
            <Input
              id="nickname"
              type="text"
              value={nickname}
              onChange={onChangeNickname}
              placeholder="홍길동"
              required
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="password">비밀번호</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={handlePasswordChange}
              placeholder="8자 이상 권장"
              autoComplete="new-password"
              required
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="passwordCheck">비밀번호 확인</Label>
            <Input
              id="passwordCheck"
              type="password"
              value={passwordCheck}
              onChange={handlePasswordCheckChange}
              placeholder="비밀번호를 다시 입력해주세요"
              autoComplete="new-password"
              required
            />
            {mismatchError && <ErrorMessage>비밀번호가 일치하지 않습니다.</ErrorMessage>}
          </FormGroup>
          <SubmitButton type="submit" disabled={mismatchError}>
            회원가입
          </SubmitButton>
        </form>
        <FooterText>
          이미 계정이 있으신가요? <Link to="/login">로그인</Link>
        </FooterText>
      </FormBox>
    </Container>
  );
};

export default SignUp;
