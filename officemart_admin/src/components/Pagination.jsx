function getVisiblePages(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push('ellipsis-start');
  }

  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  if (end < totalPages - 1) {
    pages.push('ellipsis-end');
  }

  pages.push(totalPages);
  return pages;
}

export default function Pagination({ page, limit, total, onPageChange, disabled = false }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const endItem = Math.min(safePage * limit, total);
  const visiblePages = getVisiblePages(safePage, totalPages);

  return (
    <div className="pagination-bar" aria-label="Phân trang">
      <div className="pagination-info">
        {total === 0 ? (
          'Không có sản phẩm nào'
        ) : (
          <>
            Hiển thị <strong>{startItem}–{endItem}</strong> / <strong>{total}</strong> sản phẩm
            <span className="pagination-page-label">
              {' '}
              (Trang {safePage}/{totalPages})
            </span>
          </>
        )}
      </div>

      {totalPages > 1 && (
        <nav className="pagination-controls" aria-label="Điều hướng trang">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={disabled || safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            Trước
          </button>

          <div className="pagination-pages">
            {visiblePages.map((item) => {
              if (typeof item !== 'number') {
                return (
                  <span key={item} className="pagination-ellipsis" aria-hidden="true">
                    …
                  </span>
                );
              }
              const isCurrent = item === safePage;
              return (
                <button
                  key={item}
                  type="button"
                  className={`btn btn-sm pagination-num ${
                    isCurrent ? 'btn-primary' : 'btn-outline'
                  }`}
                  aria-current={isCurrent ? 'page' : undefined}
                  disabled={disabled}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={disabled || safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            Sau
          </button>
        </nav>
      )}
    </div>
  );
}
