export default function FilterBar({
  searchValue,
  onSearchChange,
  category,
  onCategoryChange,
  status,
  onStatusChange,
  categories = [],
  hasActiveFilters,
  onReset,
}) {
  return (
    <div className="filter-bar">
      <div className="filter-field filter-search">
        <input
          type="search"
          className="form-control"
          placeholder="Tìm theo tên hoặc SKU..."
          aria-label="Tìm kiếm sản phẩm"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-field">
        <select
          className="form-control"
          aria-label="Lọc theo danh mục"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <select
          className="form-control"
          aria-label="Lọc theo trạng thái"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang bán</option>
          <option value="inactive">Ngừng bán</option>
        </select>
      </div>

      {hasActiveFilters && (
        <button type="button" className="btn btn-outline filter-reset" onClick={onReset}>
          Xoá bộ lọc
        </button>
      )}
    </div>
  );
}
