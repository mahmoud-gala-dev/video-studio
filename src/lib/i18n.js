import { createContext, useContext } from 'react';

export const LangCtx = createContext({
  lang: 'ar',
  t: (ar, en) => ar,
  setLang: () => {},
});

export const useT = () => useContext(LangCtx);
