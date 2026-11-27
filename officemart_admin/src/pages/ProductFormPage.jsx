import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import api from '../api/axiosClient.js';
import useCategories from '../hooks/useCategories.js';
import { validateProduct } from '../utils/format.js';

const INITIAL_VALUES = {
  name: '',
  sku: '',
  category: '',
  price: '',
  stock: '',
  status: 'active',
};

export default function ProductFormPage({ mode = 'create' }) {
  const { id } = useParams();
  const isEdit = mode === 'edit' || Boolean(id);
  const navigate = useNavigate();
  const { categories } = useCategories();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Set default category in create mode when categories are ready
  useEffect(() => {
    if (!isEdit && categories.length > 0) {
      setValues((prev) => (prev.category ? prev : { ...prev, category: categories[0].id }));
    }
  }, [isEdit, categories]);

  // Load existing product in edit mode
  useEffect(() => {
    if (!isEdit || !id) {
      setLoadingProduct(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoadingProduct(true);
    setLoadError(null);

    async function fetchProduct() {
      try {
        const res = await api.get(`/products/${id}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        const p = res.data;
        setValues({
          name: p.name ?? '',
          sku: p.sku ?? '',
          category: p.category ?? '',
          price: p.price !== undefined && p.price !== null ? String(p.price) : '',
          stock: p.stock !== undefined && p.stock !== null ? String(p.stock) : '',
          status: p.status ?? 'active',
        });
      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err) || err?.code === 'ERR_CANCELED') {
          return;
        }
        setLoadError(
          err?.response?.data?.message || err?.message || 'Không thể tải thông tin sản phẩm',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProduct(false);
        }
      }
    }

    fetchProduct();

    return () => controller.abort();
  }, [isEdit, id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (formError) {
      setFormError(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    const { errors: validationErrors, isValid } = validateProduct(values, categories);
    if (!isValid) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const payload = {
      name: values.name.trim(),
      sku: values.sku.trim(),
      category: values.category,
      price: Number(values.price),
      stock: Number(values.stock),
      status: values.status,
    };

    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        navigate('/', {
          state: { toast: `Đã cập nhật sản phẩm "${payload.name}"` },
        });
      } else {
        await api.post('/products', payload);
        navigate('/', {
          state: { toast: `Đã thêm sản phẩm "${payload.name}"` },
        });
      }
    } catch (err) {
      const apiData = err?.response?.data;
      if (apiData?.field && apiData?.message) {
        setErrors((prev) => ({ ...prev, [apiData.field]: apiData.message }));
      } else {
        setFormError(
          apiData?.message || err?.message || 'Lưu sản phẩm thất bại, vui lòng thử lại',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProduct) {
    return (
      <section className="page-section">
        <div className="state-card" role="status">
          <div className="spinner" aria-hidden="true" />
          <p className="state-desc">Đang tải thông tin sản phẩm...</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="page-section">
        <div className="state-card state-error" role="alert">
          <p className="state-title">Không thể mở sản phẩm</p>
          <p className="state-desc">{loadError}</p>
          <Link to="/" className="btn btn-primary">
            Quay lại danh sách
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h1>
        <Link to="/" className="btn btn-outline">
          Quay lại
        </Link>
      </div>

      <div className="form-card">
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group form-group-full">
              <label htmlFor="product-name" className="form-label">
                Tên sản phẩm <span className="required">*</span>
              </label>
              <input
                id="product-name"
                name="name"
                type="text"
                className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                placeholder="VD: Bàn phím cơ K87"
                value={values.name}
                onChange={handleChange}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'error-name' : undefined}
              />
              {errors.name && (
                <p id="error-name" className="field-error" role="alert">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="product-sku" className="form-label">
                SKU <span className="required">*</span>
              </label>
              <input
                id="product-sku"
                name="sku"
                type="text"
                className={`form-control ${errors.sku ? 'is-invalid' : ''}`}
                placeholder="VD: KEY-0121"
                value={values.sku}
                onChange={handleChange}
                aria-invalid={Boolean(errors.sku)}
                aria-describedby={errors.sku ? 'error-sku' : undefined}
              />
              {errors.sku && (
                <p id="error-sku" className="field-error" role="alert">
                  {errors.sku}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="product-category" className="form-label">
                Danh mục <span className="required">*</span>
              </label>
              <select
                id="product-category"
                name="category"
                className={`form-control ${errors.category ? 'is-invalid' : ''}`}
                value={values.category}
                onChange={handleChange}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'error-category' : undefined}
              >
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p id="error-category" className="field-error" role="alert">
                  {errors.category}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="product-price" className="form-label">
                Giá (VNĐ) <span className="required">*</span>
              </label>
              <input
                id="product-price"
                name="price"
                type="number"
                min="1"
                step="1000"
                className={`form-control ${errors.price ? 'is-invalid' : ''}`}
                placeholder="VD: 1290000"
                value={values.price}
                onChange={handleChange}
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? 'error-price' : undefined}
              />
              {errors.price && (
                <p id="error-price" className="field-error" role="alert">
                  {errors.price}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="product-stock" className="form-label">
                Tồn kho <span className="required">*</span>
              </label>
              <input
                id="product-stock"
                name="stock"
                type="number"
                min="0"
                step="1"
                className={`form-control ${errors.stock ? 'is-invalid' : ''}`}
                placeholder="VD: 10"
                value={values.stock}
                onChange={handleChange}
                aria-invalid={Boolean(errors.stock)}
                aria-describedby={errors.stock ? 'error-stock' : undefined}
              />
              {errors.stock && (
                <p id="error-stock" className="field-error" role="alert">
                  {errors.stock}
                </p>
              )}
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="product-status" className="form-label">
                Trạng thái <span className="required">*</span>
              </label>
              <select
                id="product-status"
                name="status"
                className={`form-control ${errors.status ? 'is-invalid' : ''}`}
                value={values.status}
                onChange={handleChange}
                aria-invalid={Boolean(errors.status)}
                aria-describedby={errors.status ? 'error-status' : undefined}
              >
                <option value="active">Đang bán</option>
                <option value="inactive">Ngừng bán</option>
              </select>
              {errors.status && (
                <p id="error-status" className="field-error" role="alert">
                  {errors.status}
                </p>
              )}
            </div>
          </div>

          <div className="form-actions">
            <Link to="/" className="btn btn-outline">
              Huỷ
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
