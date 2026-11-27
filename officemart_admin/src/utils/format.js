import { categoryNames } from '../data/sample.js';

export const SKU_REGEX = /^[A-Z]{3}-\d{4}$/;

export function formatPrice(price) {
  const num = Number(price);
  if (!Number.isFinite(num)) return '0 ₫';
  return `${num.toLocaleString('vi-VN')} ₫`;
}

export function getCategoryName(categoryId, categories = []) {
  if (Array.isArray(categories) && categories.length > 0) {
    const found = categories.find((c) => c.id === categoryId);
    if (found) return found.name;
  }
  return categoryNames[categoryId] || categoryId || '';
}

export function parsePositiveInt(value, fallback = 1) {
  if (value === null || value === undefined || value === '') return fallback;
  const str = String(value).trim();
  if (!/^\d+$/.test(str)) return fallback;
  const num = Number(str);
  return Number.isInteger(num) && num >= 1 ? num : fallback;
}

export function validateProduct(values, categories = []) {
  const errors = {};

  const name = typeof values.name === 'string' ? values.name.trim() : '';
  if (name.length < 3 || name.length > 100) {
    errors.name = 'Tên sản phẩm từ 3 đến 100 ký tự';
  }

  const sku = typeof values.sku === 'string' ? values.sku.trim() : '';
  if (!SKU_REGEX.test(sku)) {
    errors.sku = 'SKU có dạng ABC-1234';
  }

  const validCategoryIds =
    Array.isArray(categories) && categories.length > 0
      ? categories.map((c) => c.id)
      : Object.keys(categoryNames);

  if (!values.category || !validCategoryIds.includes(values.category)) {
    errors.category = 'Danh mục không hợp lệ';
  }

  const priceStr = values.price === null || values.price === undefined ? '' : String(values.price).trim();
  const price = Number(priceStr);
  if (priceStr === '' || !Number.isFinite(price) || !(price > 0)) {
    errors.price = 'Giá phải lớn hơn 0';
  }

  const stockStr = values.stock === null || values.stock === undefined ? '' : String(values.stock).trim();
  const stock = Number(stockStr);
  if (stockStr === '' || !Number.isInteger(stock) || stock < 0) {
    errors.stock = 'Tồn kho là số nguyên không âm';
  }

  if (!['active', 'inactive'].includes(values.status)) {
    errors.status = 'Trạng thái không hợp lệ';
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  };
}
