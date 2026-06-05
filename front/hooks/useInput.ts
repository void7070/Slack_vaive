import { ChangeEvent, useCallback, useState } from 'react';

type InputHandler = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
type Setter = (value: string) => void;

const useInput = (initialValue: string): [string, InputHandler, Setter] => {
  const [value, setValue] = useState(initialValue);

  const handler: InputHandler = useCallback((e) => {
    setValue(e.target.value);
  }, []);

  return [value, handler, setValue];
};

export default useInput;
