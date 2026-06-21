import { createContext, useContext, useState, useCallback } from 'react';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [sessionId, setSessionId] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('java');
  const [provider, setProvider] = useState('');
  const [model, setModel] = useState('');
  const [testCases, setTestCases] = useState([]);
  const [results, setResults] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [consistency, setConsistency] = useState(null);
  const [mutations, setMutations] = useState(null);
  const [faultLines, setFaultLines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const reset = useCallback(() => {
    setSessionId(null);
    setPrompt('');
    setCode('');
    setLanguage('java');
    setProvider('');
    setModel('');
    setTestCases([]);
    setResults([]);
    setMetrics(null);
    setConsistency(null);
    setMutations(null);
    setFaultLines([]);
    setError(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        sessionId, setSessionId,
        prompt, setPrompt,
        code, setCode,
        language, setLanguage,
        provider, setProvider,
        model, setModel,
        testCases, setTestCases,
        results, setResults,
        metrics, setMetrics,
        consistency, setConsistency,
        mutations, setMutations,
        faultLines, setFaultLines,
        loading, setLoading,
        error, setError,
        reset,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}
