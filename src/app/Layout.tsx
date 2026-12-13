import styles from "./Layout.module.css";
import { useEffect, useState } from "react";
import {
  AppstoreOutlined,
  MenuOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Button, Drawer } from "antd";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      to="/dashboard"
      className={styles.brand}
      onClick={onNavigate}
      aria-label="Реестр граждан — главная страница"
    >
      <span className={styles.brandSymbol} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className={styles.brandText}>Реестр граждан</span>
    </Link>
  );
}

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <Brand onNavigate={onNavigate} />
      <nav aria-label="Основная навигация" className={styles.mainNav}>
        <NavLink to="/dashboard" onClick={onNavigate}>
          <AppstoreOutlined className={styles.navIcon} />
          <span>Обзор реестра</span>
        </NavLink>
        <NavLink to="/citizens" onClick={onNavigate}>
          <TeamOutlined className={styles.navIcon} />
          <span>Граждане</span>
        </NavLink>
      </nav>
    </>
  );
}

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className={styles.appShell}>
      <a
        href="#main-content"
        className={styles.skipLink}
        onClick={(event) => {
          if (import.meta.env.MODE !== "pages") return;
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Перейти к содержимому
      </a>
      <header className={styles.mobileBar}>
        <Button
          type="text"
          icon={<MenuOutlined />}
          aria-label="Открыть навигацию"
          onClick={() => setMenuOpen(true)}
          className={styles.mobileMenuButton}
        />
        <Brand />
      </header>
      <aside className={styles.sidebar}>
        <Navigation />
      </aside>
      <Drawer
        title="Навигация"
        placement="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        size={280}
        classNames={{ body: styles.drawerBody }}
      >
        <Navigation onNavigate={() => setMenuOpen(false)} />
      </Drawer>
      <div className={styles.workspace}>
        <main id="main-content" tabIndex={-1} className={styles.mainContent}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
