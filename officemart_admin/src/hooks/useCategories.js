import { useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api/axiosClient.js';
import { categoryNames } from '../data/sample.js';

const FALLBACK_CATEGORIES = Object.entries(categoryNames).map(([id, name]) => ({
  id,
  name,
}));

export default function useCategories() {
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const res = await api.get('/categories', { signal: controller.signal });
        if (!controller.signal.aborted && Array.isArray(res.data) && res.data.length > 0) {
          setCategories(res.data);
        }
      } catch (err) {
        if (axios.isCancel(err) || err?.code === 'ERR_CANCELED' || controller.signal.aborted) {
          return;
        }
        // Keep fallback categories if request fails
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCategories();

    return () => {
      controller.abort();
    };
  }, []);

  return { categories, loading };
}
