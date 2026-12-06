import { useEffect, useRef, useState } from 'react';

function useFetchData(fetchFunction: () => Promise<any>) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setLoading] = useState<boolean>(true);
  const [isSuccess, setSuccess] = useState<boolean>(false);
  const [error, setError] = useState<unknown>(null);

  const fetchRef = useRef(fetchFunction);
  fetchRef.current = fetchFunction;

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetchRef.current();
      if (res && typeof res === 'object' && 'result' in res) {
        setData(res.result ?? []);
        setSuccess(Boolean(res.success));
      } else {
        setData(res);
        setSuccess(true);
      }
    } catch (e) {
      setError(e);
      setSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return { data, result: data, isLoading, isSuccess, error, fetchData };
}

export default function useFetch(fetchFunction: () => Promise<any>) {
  return useFetchData(fetchFunction);
}
