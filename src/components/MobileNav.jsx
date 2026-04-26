import { Home, Music, ListMusic, Library } from 'lucide-react';

const navItems = [
  { id: 'home',        label: 'Home',    icon: Home },
  { id: 'browse',      label: 'Browse',  icon: Music },
  { id: 'now-playing', label: 'Queue',   icon: ListMusic },
  { id: 'library',     label: 'Library', icon: Library },
];

/**
 * Bottom navigation bar — visible only on mobile (CSS: display:flex only on <768px).
 */
export default function MobileNav({ currentPage, onNavigate }) {
  return (
    <nav className="sp-mobile-nav" aria-label="Mobile navigation">
      {navItems.map(({ id, label, icon: Icon }) => {
        const active = currentPage === id || (id === 'library' && currentPage === 'playlist');
        return (
          <button
            key={id}
            className={`sp-mobile-nav-item ${active ? 'active' : ''}`}
            onClick={() => onNavigate(id)}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
          >
            <Icon
              size={22}
              strokeWidth={active ? 2.5 : 2}
              style={{ color: active ? '#fff' : '#b3b3b3' }}
            />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
