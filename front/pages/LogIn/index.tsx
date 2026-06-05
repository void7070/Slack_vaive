import React, { useCallback } from 'react';
import { Link, Navigate } from 'react-router-dom';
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

const LogIn = () => {
  const { data: userData, mutate } = useSWR<IUser | false>('/api/users', fetcher);

  const [email, onChangeEmail] = useInput('');
  const [password, onChangePassword] = useInput('');

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim() || !password.trim()) return;
      try {
        const res = await axios.post(
          '/api/users/login',
          { email, password },
          { withCredentials: true },
        );
        mutate(res.data, false);
      } catch (err) {
        const msg = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
        toast.error(msg ?? '로그인에 실패했습니다.');
      }
    },
    [email, password, mutate],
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
            <Label htmlFor="password">비밀번호</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={onChangePassword}
              placeholder="비밀번호"
              autoComplete="current-password"
              required
            />
          </FormGroup>
          <SubmitButton type="submit">로그인</SubmitButton>
        </form>
        <FooterText>
          아직 계정이 없으신가요? <Link to="/signup">회원가입</Link>
        </FooterText>
      </FormBox>
    </Container>
  );
};

export default LogIn;
