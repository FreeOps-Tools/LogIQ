import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCodeFork } from "@fortawesome/free-solid-svg-icons";
import { FiHeart, FiStar } from "react-icons/fi";

const REPOSITORY_URL = "https://github.com/FreeOps-Tools/LogIQ";

function Footer() {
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
    <footer className="app-footer">
      <div className="app-footer__identity">
        <a className="app-footer__brand" href="/">
          <img src="/logiq.svg" alt="" width={24} height={24} />
          <span>LogIQ</span>
        </a>
        <span className="app-footer__credit">
          Made with <FiHeart aria-label="love" /> by{" "}
          <a href="https://github.com/FreeOps-Tools" target="_blank" rel="noreferrer">
            the FreeOps Tools community
          </a>
        </span>
      </div>

      <p className="app-footer__tagline">Open-source GenAI observability, built on OpenTelemetry.</p>

      <div className="app-footer__right">
        <div className="app-footer__stats" aria-label="LogIQ GitHub statistics">
          {repoStats.status === "loading" && <span role="status">Loading GitHub stats…</span>}
          {repoStats.status === "error" && <span role="status">GitHub stats unavailable</span>}
          {repoStats.status === "ready" && (
            <>
              <a href={`${REPOSITORY_URL}/stargazers`} target="_blank" rel="noreferrer" aria-label={`${repoStats.stars} GitHub stars`}>
                <FiStar aria-hidden="true" />
                <strong>{repoStats.stars.toLocaleString()}</strong>
                <span>Stars</span>
              </a>
              <a href={`${REPOSITORY_URL}/forks`} target="_blank" rel="noreferrer" aria-label={`${repoStats.forks} GitHub forks`}>
                <FontAwesomeIcon icon={faCodeFork} aria-hidden="true" />
                <strong>{repoStats.forks.toLocaleString()}</strong>
                <span>Forks</span>
              </a>
            </>
          )}
        </div>
        <nav aria-label="Project repositories">
          <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">Frontend</a>
          <a href="https://github.com/FreeOps-Tools/api" target="_blank" rel="noreferrer">API</a>
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
