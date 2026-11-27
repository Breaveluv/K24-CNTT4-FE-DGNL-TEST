import { Link } from 'react-router-dom';

export default function Layout({ children }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="app-brand">
            OfficeMart Admin
          </Link>
        </div>
      </header>
      <main className="app-main">
        <div className="app-container">{children}</div>
      </main>
    </div>
  );
}
