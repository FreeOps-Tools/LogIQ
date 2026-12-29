import { FiGithub, FiMoon, FiSun } from "react-icons/fi";

function Header({ theme, onToggleTheme }) {
  return (
    <header className="app-header">
      <a className="brand" href="/" aria-label="LogIQ home">
        <img src="/logiq.svg" alt="" width={38} height={38} />
        <span className="brand__text">
          <strong>LogIQ</strong>
          <small>AI observability</small>
        </span>
      </a>
      <div className="app-header__right">
        <span className="header-section-label"><span /> Trace explorer</span>
        <a
          className="header-github"
          href="https://github.com/FreeOps-Tools/LogIQ"
          target="_blank"
          rel="noreferrer"
        >
          <FiGithub aria-hidden="true" />
          <span>GitHub</span>
        </a>
        <button
          className="theme-toggle-button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          type="button"
        >
          {theme === "light" ? <FiMoon aria-hidden="true" /> : <FiSun aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}

export default Header;
