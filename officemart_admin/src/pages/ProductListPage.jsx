import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import FilterBar from '../components/FilterBar.jsx';
import Pagination from '../components/Pagination.jsx';
import ProductTable from '../components/ProductTable.jsx';
import useCategories from '../hooks/useCategories.js';
import useProductSearch from '../hooks/useProductSearch.js';
import { parsePositiveInt } from '../utils/format.js';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

function buildSearchParams({ q, category, status, page }) {
  const next = new URLSearchParams();
  const cleanQ = typeof q === 'string' ? q.trim() : '';
  if (cleanQ) next.set('q', cleanQ);
  if (category) next.set('category', category);
  if (status === 'active' || status === 'inactive') next.set('status', status);
  if (page > 1) next.set('page', String(page));
  return next;
}

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const rawQ = searchParams.get('q') || '';
  const q = rawQ.trim();
  const category = searchParams.get('category') || '';
  const rawStatus = searchParams.get('status') || '';
  const status = rawStatus === 'active' || rawStatus === 'inactive' ? rawStatus : '';
  const rawPage = searchParams.get('page');
  const page = parsePositiveInt(rawPage, 1);

  const [searchInput, setSearchInput] = useState(q);
  const lastPushedQRef = useRef(q);
  const searchTimerRef = useRef(null);

  const [toast, setToast] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const { categories } = useCategories();
  const { data: products, total, loading, error, refetch } = useProductSearch({
    q,
    category,
    status,
    page,
    limit: PAGE_SIZE,
  });

  const clearPendingSearch = useCallback(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  }, []);

  const updateQueryParams = useCallback(
    (overrides, options = {}) => {
      const next = buildSearchParams({
        q: overrides.q !== undefined ? overrides.q : q,
        category: overrides.category !== undefined ? overrides.category : category,
        status: overrides.status !== undefined ? overrides.status : status,
        page: overrides.page !== undefined ? overrides.page : page,
      });
      setSearchParams(next, options);
    },
    [q, category, status, page, setSearchParams],
  );

  // Clean up debounce timer on unmount
  useEffect(() => clearPendingSearch, [clearPendingSearch]);

  // Show toast passed from create/edit page navigation
  useEffect(() => {
    if (location.state?.toast) {
      setToast(location.state.toast);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  // Auto-hide toast after 4 seconds
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sanitize invalid URL query parameters (e.g. page=-3, page=abc, whitespace-only q)
  useEffect(() => {
    const hasInvalidPage =
      rawPage !== null && (!/^\d+$/.test(rawPage.trim()) || Number(rawPage.trim()) < 1);
    const hasWhitespaceOnlyQ = rawQ !== '' && q === '';
    const hasInvalidStatus = rawStatus !== '' && status === '';

    if (hasInvalidPage || hasWhitespaceOnlyQ || hasInvalidStatus) {
      updateQueryParams({ q, status, page }, { replace: true });
    }
  }, [rawPage, rawQ, rawStatus, q, status, page, updateQueryParams]);

  // Keep search input synced when URL changes externally (e.g. Back/Forward, reset)
  useEffect(() => {
    if (q !== lastPushedQRef.current) {
      clearPendingSearch();
      lastPushedQRef.current = q;
      setSearchInput(q);
    }
  }, [q, clearPendingSearch]);

  // Clamp out-of-range page (e.g. page=999) once total is loaded
  useEffect(() => {
    if (loading || error) return;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > totalPages) {
      updateQueryParams({ page: totalPages }, { replace: true });
    }
  }, [loading, error, total, page, updateQueryParams]);

  const handleSearchChange = (value) => {
    setSearchInput(value);
    clearPendingSearch();
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null;
      const trimmed = value.trim();
      setSearchParams((prev) => {
        const currentQ = (prev.get('q') || '').trim();
        if (trimmed === currentQ) return prev;
        lastPushedQRef.current = trimmed;
        return buildSearchParams({
          q: trimmed,
          category: prev.get('category') || '',
          status: prev.get('status') || '',
          page: 1,
        });
      });
    }, SEARCH_DEBOUNCE_MS);
  };

  const handleCategoryChange = (nextCategory) => {
    clearPendingSearch();
    const trimmed = searchInput.trim();
    lastPushedQRef.current = trimmed;
    updateQueryParams({ q: trimmed, category: nextCategory, page: 1 });
  };

  const handleStatusChange = (nextStatus) => {
    clearPendingSearch();
    const trimmed = searchInput.trim();
    lastPushedQRef.current = trimmed;
    updateQueryParams({ q: trimmed, status: nextStatus, page: 1 });
  };

  const handlePageChange = (nextPage) => {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    updateQueryParams({ page: clamped });
  };

  const handleResetFilters = () => {
    clearPendingSearch();
    lastPushedQRef.current = '';
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const handleOpenDelete = (product) => {
    setDeleteError(null);
    setDeletingProduct(product);
  };

  const handleCloseDelete = () => {
    if (deleteLoading) return;
    setDeletingProduct(null);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      await api.delete(`/products/${deletingProduct.id}`);
      const deletedName = deletingProduct.name;
      setDeletingProduct(null);
      setToast(`Đã xoá sản phẩm "${deletedName}"`);

      if (products.length === 1 && page > 1) {
        updateQueryParams({ page: page - 1 }, { replace: true });
      } else {
        refetch();
      }
    } catch (err) {
      setDeleteError(
        err?.response?.data?.message || err?.message || 'Không thể xoá sản phẩm, vui lòng thử lại',
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasActiveFilters = Boolean(q || category || status || searchInput.trim());

  return (
    <section className="page-section">
      <div className="page-header">
        <h1 className="page-title">Sản phẩm</h1>
        <Link to="/products/new" className="btn btn-primary">
          Thêm sản phẩm
        </Link>
      </div>

      {toast && (
        <div className="alert alert-success" role="status">
          <span>{toast}</span>
          <button
            type="button"
            className="alert-close"
            aria-label="Đóng thông báo"
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}

      <FilterBar
        searchValue={searchInput}
        onSearchChange={handleSearchChange}
        category={category}
        onCategoryChange={handleCategoryChange}
        status={status}
        onStatusChange={handleStatusChange}
        categories={categories}
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      />

      {error ? (
        <div className="state-card state-error" role="alert">
          <p className="state-title">Đã xảy ra lỗi khi tải danh sách sản phẩm</p>
          <p className="state-desc">{error}</p>
          <button type="button" className="btn btn-primary" onClick={refetch}>
            Thử lại
          </button>
        </div>
      ) : loading && products.length === 0 ? (
        <div className="state-card" role="status">
          <div className="spinner" aria-hidden="true" />
          <p className="state-desc">Đang tải danh sách sản phẩm...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="state-card">
          <p className="state-title">
            {hasActiveFilters ? 'Không tìm thấy sản phẩm phù hợp' : 'Chưa có sản phẩm nào'}
          </p>
          <p className="state-desc">
            {hasActiveFilters
              ? 'Thử thay đổi từ khoá hoặc xoá bộ lọc hiện tại.'
              : 'Nhấn "Thêm sản phẩm" để tạo sản phẩm đầu tiên.'}
          </p>
          {hasActiveFilters && (
            <button type="button" className="btn btn-outline" onClick={handleResetFilters}>
              Xoá bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className={`table-region ${loading ? 'is-loading' : ''}`}>
          {loading && (
            <div className="loading-banner" role="status">
              Đang cập nhật danh sách...
            </div>
          )}
          <ProductTable
            products={products}
            categories={categories}
            onDelete={handleOpenDelete}
          />
          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            disabled={loading}
            onPageChange={handlePageChange}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        title="Xác nhận xoá sản phẩm"
        message={
          deletingProduct
            ? `Bạn có chắc chắn muốn xoá sản phẩm "${deletingProduct.name}" (${deletingProduct.sku})? Hành động này không thể hoàn tác.`
            : ''
        }
        confirmLabel="Xoá"
        cancelLabel="Huỷ"
        loading={deleteLoading}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={handleCloseDelete}
      />
    </section>
  );
}
