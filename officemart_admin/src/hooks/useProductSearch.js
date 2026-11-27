import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api/axiosClient.js';
import { parsePositiveInt } from '../utils/format.js';

export default function useProductSearch(params = {}) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const q = typeof params.q === 'string' ? params.q.trim() : '';
  const category = typeof params.category === 'string' ? params.category.trim() : '';
  const status = typeof params.status === 'string' ? params.status.trim() : '';
  const page = parsePositiveInt(params.page, 1);
  const limit = Math.min(parsePositiveInt(params.limit, 10), 50);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);

      const queryParams = { page, limit };
      if (q) queryParams.q = q;
      if (category) queryParams.category = category;
      if (status) queryParams.status = status;

      try {
        const res = await api.get('/products', {
          params: queryParams,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setData(Array.isArray(res.data?.data) ? res.data.data : []);
        setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
      } catch (err) {
        if (
          controller.signal.aborted ||
          axios.isCancel(err) ||
          err?.code === 'ERR_CANCELED' ||
          err?.name === 'CanceledError'
        ) {
          return;
        }
        setError(err?.response?.data?.message || err?.message || 'Không thể tải danh sách sản phẩm');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      controller.abort();
    };
  }, [q, category, status, page, limit, reloadTick]);

  return { data, total, loading, error, refetch };
}
