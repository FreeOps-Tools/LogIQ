import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCodeFork } from "@fortawesome/free-solid-svg-icons";
import { FiGithub, FiMoon, FiStar, FiSun } from "react-icons/fi";

const REPOSITORY_URL = "https://github.com/FreeOps-Tools/LogIQ";

function Header({ theme, onToggleTheme }) {
  const [repoStats, setRepoStats] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    const fetchRepositoryStats = async () => {
      try {
        const response = await fetch("https://api.github.com/repos/FreeOps-Tools/LogIQ", {
          headers: { Accept: "application/vnd.github+json" },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`GitHub returned ${response.status}`);

        const repository = await response.json();
        if (!Number.isInteger(repository.stargazers_count) || !Number.isInteger(repository.forks_count)) {
          throw new Error("GitHub repository statistics were missing.");
        }

        setRepoStats({
          status: "ready",
          stars: repository.stargazers_count,
          forks: repository.forks_count,
        });
      } catch (error) {
        if (error.name !== "AbortError") setRepoStats({ status: "error" });
      }
    };

    void fetchRepositoryStats();
    return () => controller.abort();
  }, []);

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
        <div className="header-community-stats" aria-label="LogIQ GitHub community">
          {repoStats.status === "loading" && <span className="header-stats-message" role="status">Loading GitHub stats…</span>}
          {repoStats.status === "error" && (
            <a className="header-github" href={REPOSITORY_URL} target="_blank" rel="noreferrer">
              <FiGithub aria-hidden="true" />
              <span>View on GitHub</span>
            </a>
          )}
          {repoStats.status === "ready" && (
            <>
              <a href={`${REPOSITORY_URL}/stargazers`} target="_blank" rel="noreferrer" aria-label={`${repoStats.stars} GitHub stars; star LogIQ`}>
                <FiStar aria-hidden="true" />
                <strong>{repoStats.stars.toLocaleString()}</strong>
                <span>Star</span>
              </a>
              <a href={`${REPOSITORY_URL}/forks`} target="_blank" rel="noreferrer" aria-label={`${repoStats.forks} GitHub forks; fork LogIQ`}>
                <FontAwesomeIcon icon={faCodeFork} aria-hidden="true" />
                <strong>{repoStats.forks.toLocaleString()}</strong>
                <span>Fork</span>
              </a>
            </>
          )}
        </div>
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
