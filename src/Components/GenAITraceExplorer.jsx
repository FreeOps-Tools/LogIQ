import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiAlertCircle,
  FiArrowDownRight,
  FiArrowUpRight,
  FiCheck,
  FiChevronRight,
  FiClock,
  FiCopy,
  FiCpu,
  FiFilter,
  FiRefreshCw,
  FiSearch,
  FiZap,
} from "react-icons/fi";

const API_BASE_URL = (import.meta.env.VITE_TRACE_API_URL || "http://localhost:5000").replace(/\/$/, "");

function randomHex(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(Math.ceil(length / 2)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, length);
}

function createExampleTrace() {
  const traceId = randomHex(32);
  const rootSpanId = randomHex(16);
  const modelSpanId = randomHex(16);
  const start = BigInt(Date.now()) * 1000000n;
  const attribute = (key, value) => ({ key, value: { stringValue: value } });
  const count = (key, value) => ({ key, value: { intValue: String(value) } });

  return {
    resourceSpans: [{
      resource: {
        attributes: [
          attribute("service.name", "demo-agent"),
          attribute("deployment.environment.name", "local"),
        ],
      },
      scopeSpans: [{
        scope: { name: "logiq-demo", version: "1.0.0" },
        spans: [
          {
            traceId,
            spanId: rootSpanId,
            name: "agent run",
            kind: 1,
            startTimeUnixNano: start.toString(),
            endTimeUnixNano: (start + 400000000n).toString(),
            status: { code: 0 },
            attributes: [],
          },
          {
            traceId,
            spanId: modelSpanId,
            parentSpanId: rootSpanId,
            name: "chat gpt-4.1-mini",
            kind: 3,
            startTimeUnixNano: (start + 50000000n).toString(),
            endTimeUnixNano: (start + 350000000n).toString(),
            status: { code: 0 },
            attributes: [
              attribute("gen_ai.provider.name", "openai"),
              attribute("gen_ai.operation.name", "chat"),
              attribute("gen_ai.request.model", "gpt-4.1-mini"),
              count("gen_ai.usage.input_tokens", 256),
              count("gen_ai.usage.output_tokens", 73),
            ],
          },
        ],
      }],
    }],
  };
}

async function readResponse(response) {
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error(`LogIQ API returned an unreadable response (${response.status}).`);
  }
  if (!response.ok) throw new Error(body.error || `LogIQ API returned ${response.status}.`);
  return body;
}

function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds)) return "—";
  if (milliseconds >= 1000) return `${(milliseconds / 1000).toFixed(2)} s`;
  return `${milliseconds.toFixed(0)} ms`;
}

function formatTimestamp(value, options = {}) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...options,
  }).format(date);
}

function getSpanStart(span) {
  return Number(BigInt(span.startTimeUnixNano) / 1000000n);
}

function getSpanDuration(span) {
  return Number(BigInt(span.endTimeUnixNano) - BigInt(span.startTimeUnixNano)) / 1e6;
}

function getSpanPosition(span, trace) {
  const starts = trace.spans.map((item) => BigInt(item.startTimeUnixNano));
  const ends = trace.spans.map((item) => BigInt(item.endTimeUnixNano));
  const traceStart = starts.reduce((min, value) => value < min ? value : min);
  const traceEnd = ends.reduce((max, value) => value > max ? value : max);
  const total = traceEnd - traceStart;
  if (total <= 0n) return { left: 0, width: 100 };

  const left = Number((BigInt(span.startTimeUnixNano) - traceStart) * 10000n / total) / 100;
  const width = Number(
    (BigInt(span.endTimeUnixNano) - BigInt(span.startTimeUnixNano)) * 10000n / total,
  ) / 100;
  return { left, width: Math.max(Math.min(width, 100 - left), 1.5) };
}

function getSpanModel(span) {
  return span.attributes["gen_ai.response.model"] || span.attributes["gen_ai.request.model"];
}

function getSpanProvider(span) {
  return span.attributes["gen_ai.provider.name"] || span.attributes["gen_ai.system"];
}

function isGenAiSpan(span) {
  return Boolean(
    span.attributes["gen_ai.operation.name"] ||
    span.attributes["gen_ai.provider.name"] ||
    span.attributes["gen_ai.system"],
  );
}

function prettifyAttribute(key) {
  return key.replaceAll(".", " ");
}

function TraceRow({ trace, selected, onSelect }) {
  return (
    <button
      className={`trace-row ${selected ? "is-selected" : ""}`}
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className={`trace-row__status ${trace.hasError ? "is-error" : "is-success"}`}>
        {trace.hasError ? <FiAlertCircle aria-hidden="true" /> : <FiCheck aria-hidden="true" />}
      </span>
      <span className="trace-row__content">
        <span className="trace-row__title">{trace.name}</span>
        <span className="trace-row__meta">{trace.serviceName} <span aria-hidden="true">·</span> {formatTimestamp(trace.startedAt)}</span>
      </span>
      <span className="trace-row__duration">{formatDuration(trace.durationMs)}</span>
      <FiChevronRight className="trace-row__chevron" aria-hidden="true" />
    </button>
  );
}

function TraceDetails({ trace }) {
  const [copyState, setCopyState] = useState("idle");

  useEffect(() => {
    setCopyState("idle");
  }, [trace.traceId]);

  const copyTraceId = async () => {
    try {
      await navigator.clipboard.writeText(trace.traceId);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    window.setTimeout(() => setCopyState("idle"), 1600);
  };

  return (
    <>
      <header className="trace-detail__header">
        <div className="trace-detail__title-group">
          <div className="trace-detail__kicker">
            <span className="trace-detail__service">{trace.serviceName}</span>
            <span className={`trace-state ${trace.hasError ? "is-error" : "is-success"}`}>
              {trace.hasError ? "Error" : "Success"}
            </span>
          </div>
          <h2>{trace.name}</h2>
          <p>Started {formatTimestamp(trace.startedAt, { year: "numeric" })}</p>
        </div>
        <button className="icon-button trace-copy" type="button" onClick={copyTraceId} aria-label="Copy trace ID">
          {copyState === "copied" ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
          <span>{copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy ID"}</span>
        </button>
      </header>

      <div className="trace-detail__metrics">
        <div className="detail-metric detail-metric--primary">
          <FiClock aria-hidden="true" />
          <span>Duration</span>
          <strong>{formatDuration(trace.durationMs)}</strong>
        </div>
        <div className="detail-metric">
          <FiZap aria-hidden="true" />
          <span>AI calls</span>
          <strong>{trace.genAiCallCount}</strong>
        </div>
        <div className="detail-metric">
          <FiArrowUpRight aria-hidden="true" />
          <span>Input tokens</span>
          <strong>{trace.inputTokens.toLocaleString()}</strong>
        </div>
        <div className="detail-metric">
          <FiArrowDownRight aria-hidden="true" />
          <span>Output tokens</span>
          <strong>{trace.outputTokens.toLocaleString()}</strong>
        </div>
      </div>

      <section className="span-section" aria-labelledby="span-section-title">
        <div className="span-section__heading">
          <div>
            <p className="eyebrow">Request breakdown</p>
            <h3 id="span-section-title">Span timeline</h3>
          </div>
          <span>{trace.spanCount} spans</span>
        </div>

        <ol className="span-timeline">
          {trace.spans.map((span) => {
            const position = getSpanPosition(span, trace);
            const model = getSpanModel(span);
            const provider = getSpanProvider(span);
            const genAi = isGenAiSpan(span);
            return (
              <li className="span-timeline__item" key={`${span.traceId}-${span.spanId}`}>
                <span className={`span-timeline__marker ${span.statusCode === 2 ? "is-error" : genAi ? "is-ai" : ""}`}>
                  {genAi ? <FiCpu aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
                </span>
                <div className="span-timeline__body">
                  <div className="span-timeline__row">
                    <div className="span-timeline__name">
                      <strong>{span.name}</strong>
                      {model && <span className="metadata-chip">{model}</span>}
                      {provider && <span className="metadata-chip metadata-chip--muted">{provider}</span>}
                    </div>
                    <span className="span-timeline__duration">{formatDuration(getSpanDuration(span))}</span>
                  </div>
                  <div className="span-timeline__track" aria-label={`${span.name} timing`}>
                    <span
                      className={`span-timeline__bar ${span.statusCode === 2 ? "is-error" : genAi ? "is-ai" : ""}`}
                      style={{ left: `${position.left}%`, width: `${position.width}%` }}
                    />
                  </div>
                  <div className="span-timeline__meta">
                    <span>{span.serviceName}</span>
                    <span>{formatTimestamp(new Date(getSpanStart(span)).toISOString(), { second: "2-digit" })}</span>
                  </div>
                  {Object.keys(span.attributes).length > 0 && (
                    <details className="span-attributes">
                      <summary>Attributes <span>{Object.keys(span.attributes).length}</span></summary>
                      <dl>
                        {Object.entries(span.attributes).map(([key, value]) => (
                          <div key={key}>
                            <dt>{prettifyAttribute(key)}</dt>
                            <dd>{String(value)}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <footer className="trace-detail__footer">
        <span>Trace ID</span>
        <code>{trace.traceId}</code>
      </footer>
    </>
  );
}

export default function GenAITraceExplorer() {
  const [traces, setTraces] = useState([]);
  const [selectedTraceId, setSelectedTraceId] = useState(null);
  const [selectedTrace, setSelectedTrace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [sendingExample, setSendingExample] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");

  const refreshTraces = useCallback(async () => {
    setRefreshing(true);
    try {
      const body = await readResponse(await fetch(`${API_BASE_URL}/api/traces`));
      if (!Array.isArray(body.traces)) throw new Error("LogIQ API response is missing the traces list.");
      const nextTraces = body.traces;
      setTraces(nextTraces);
      setSelectedTraceId((current) =>
        nextTraces.some((trace) => trace.traceId === current)
          ? current
          : nextTraces[0]?.traceId || null,
      );
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Unable to load traces.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshTraces();
  }, [refreshTraces]);

  useEffect(() => {
    if (!selectedTraceId) {
      setSelectedTrace(null);
      return undefined;
    }

    const controller = new AbortController();
    setDetailLoading(true);
    setSelectedTrace(null);
    const loadTrace = async () => {
      try {
        const body = await readResponse(await fetch(`${API_BASE_URL}/api/traces/${selectedTraceId}`, {
          signal: controller.signal,
        }));
        setSelectedTrace(body);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Unable to load this trace.");
        }
      } finally {
        if (!controller.signal.aborted) setDetailLoading(false);
      }
    };

    void loadTrace();
    return () => controller.abort();
  }, [selectedTraceId]);

  const filteredTraces = useMemo(() => {
    const query = search.trim().toLowerCase();
    return traces.filter((trace) => {
      if (statusFilter === "errors" && !trace.hasError) return false;
      if (statusFilter === "success" && trace.hasError) return false;
      if (!query) return true;
      return [
        trace.name,
        trace.serviceName,
        ...trace.models,
        ...trace.providers,
      ].some((value) => String(value).toLowerCase().includes(query));
    });
  }, [search, statusFilter, traces]);

  const totals = useMemo(() => traces.reduce((result, trace) => ({
    errors: result.errors + Number(trace.hasError),
    calls: result.calls + trace.genAiCallCount,
    tokens: result.tokens + trace.inputTokens + trace.outputTokens,
  }), { errors: 0, calls: 0, tokens: 0 }), [traces]);

  const sendExample = async () => {
    setSendingExample(true);
    const example = createExampleTrace();
    const exampleTraceId = example.resourceSpans[0].scopeSpans[0].spans[0].traceId;
    try {
      await readResponse(await fetch(`${API_BASE_URL}/v1/traces`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(example),
      }));
      await refreshTraces();
      setSelectedTraceId(exampleTraceId);
    } catch (requestError) {
      setError(requestError.message || "Unable to send the example trace.");
    } finally {
      setSendingExample(false);
    }
  };

  const noTraces = !loading && traces.length === 0;

  return (
    <main className="trace-explorer">
      <section className="trace-welcome">
        <div className="trace-welcome__copy">
          <div className="trace-welcome__eyebrow"><span className="eyebrow-dot" /> OPEN TELEMETRY · GENAI</div>
          <h1>See what your AI is doing.</h1>
          <p>Follow every request from your agent to the model. Find slow calls, errors, and token usage without collecting prompt content.</p>
        </div>
        <div className="trace-welcome__actions">
          <button className="button button--secondary" type="button" onClick={() => void refreshTraces()} disabled={refreshing}>
            <FiRefreshCw className={refreshing ? "is-spinning" : ""} aria-hidden="true" />
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
          <button className="button button--primary" type="button" onClick={sendExample} disabled={sendingExample}>
            <FiZap aria-hidden="true" />
            {sendingExample ? "Sending demo…" : "Try a demo trace"}
          </button>
        </div>
      </section>

      <section className="trace-overview" aria-label="Recent trace metrics">
        <article className="overview-card">
          <span className="overview-card__icon overview-card__icon--blue"><FiCpu aria-hidden="true" /></span>
          <div><span className="overview-card__label">Traces</span><strong>{loading ? "—" : traces.length}</strong></div>
          <small>in current API buffer</small>
        </article>
        <article className="overview-card">
          <span className="overview-card__icon overview-card__icon--red"><FiAlertCircle aria-hidden="true" /></span>
          <div><span className="overview-card__label">Errors</span><strong>{loading ? "—" : totals.errors}</strong></div>
          <small>of recent traces</small>
        </article>
        <article className="overview-card">
          <span className="overview-card__icon overview-card__icon--violet"><FiZap aria-hidden="true" /></span>
          <div><span className="overview-card__label">Model calls</span><strong>{loading ? "—" : totals.calls.toLocaleString()}</strong></div>
          <small>GenAI spans observed</small>
        </article>
        <article className="overview-card">
          <span className="overview-card__icon overview-card__icon--green"><FiArrowUpRight aria-hidden="true" /></span>
          <div><span className="overview-card__label">Tokens</span><strong>{loading ? "—" : totals.tokens.toLocaleString()}</strong></div>
          <small>input + output observed</small>
        </article>
      </section>

      {error && traces.length > 0 && (
        <div className="trace-alert" role="alert">
          <FiAlertCircle aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={() => void refreshTraces()}>Retry</button>
        </div>
      )}

      <section className="trace-workspace">
        <div className="trace-list-panel">
          <header className="trace-list-panel__header">
            <div>
              <p className="eyebrow">Activity</p>
              <h2>Recent traces <span>{filteredTraces.length}</span></h2>
            </div>
            <span className="live-indicator"><i /> Local buffer</span>
          </header>

          <div className="trace-filters">
            <label className="trace-search">
              <FiSearch aria-hidden="true" />
              <input
                type="search"
                placeholder="Search service, model…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search traces by service, model, or operation"
              />
              {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search">×</button>}
            </label>
            <label className="trace-status-filter">
              <FiFilter aria-hidden="true" />
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter traces by status">
                <option value="all">All status</option>
                <option value="errors">Errors</option>
                <option value="success">Success</option>
              </select>
            </label>
          </div>

          {loading && traces.length === 0 ? (
            <div className="trace-skeleton-list" aria-label="Loading traces">
              {Array.from({ length: 5 }, (_, index) => <div className="trace-skeleton" key={index} />)}
            </div>
          ) : noTraces ? (
            <div className="trace-empty-state" role={error ? "alert" : undefined}>
              <span className="trace-empty-state__icon">{error ? <FiAlertCircle aria-hidden="true" /> : <FiZap aria-hidden="true" />}</span>
              <h3>{error ? "Can’t reach the LogIQ API" : "Your traces will show up here"}</h3>
              <p>
                {error
                  ? `Check that the API is running at ${API_BASE_URL}, then try again.`
                  : "Send OTLP/HTTP JSON to the local endpoint, or try a sample trace to explore the interface."}
              </p>
              {error ? (
                <button className="button button--secondary" type="button" onClick={() => void refreshTraces()} disabled={refreshing}>
                  <FiRefreshCw aria-hidden="true" /> Retry connection
                </button>
              ) : (
                <>
                  <code>{API_BASE_URL}/v1/traces</code>
                  <button className="button button--primary" type="button" onClick={sendExample} disabled={sendingExample}>
                    <FiZap aria-hidden="true" /> {sendingExample ? "Sending demo…" : "Send demo trace"}
                  </button>
                </>
              )}
            </div>
          ) : filteredTraces.length === 0 ? (
            <div className="trace-no-results">
              <FiSearch aria-hidden="true" />
              <h3>No matching traces</h3>
              <p>Try a different query or clear the status filter.</p>
              <button type="button" onClick={() => { setSearch(""); setStatusFilter("all"); }}>Clear filters</button>
            </div>
          ) : (
            <ul className="trace-list">
              {filteredTraces.map((trace) => (
                <li key={trace.traceId}>
                  <TraceRow
                    trace={trace}
                    selected={selectedTraceId === trace.traceId}
                    onSelect={() => setSelectedTraceId(trace.traceId)}
                  />
                </li>
              ))}
            </ul>
          )}
          <footer className="trace-list-panel__footer">
            <span>Showing {filteredTraces.length} of {traces.length} traces</span>
            <span>Updates when you refresh</span>
          </footer>
        </div>

        <section className="trace-detail-panel" aria-label="Selected trace details">
          {detailLoading ? (
            <div className="trace-detail-loading"><div className="detail-skeleton" /><div className="detail-skeleton" /><div className="detail-skeleton" /></div>
          ) : selectedTrace ? (
            <TraceDetails trace={selectedTrace} key={selectedTrace.traceId} />
          ) : (
            <div className="trace-detail-empty">
              <span className="trace-detail-empty__icon"><FiChevronRight aria-hidden="true" /></span>
              <h2>{noTraces ? "Nothing to inspect yet" : "Select a trace"}</h2>
              <p>{noTraces ? "Try the demo trace to see an agent request and model call." : "Choose a trace to inspect its timing, model calls, and safe attributes."}</p>
            </div>
          )}
        </section>
      </section>

      <p className="trace-storage-note">
        <FiAlertCircle aria-hidden="true" />
        Prototype only: traces are held in API memory (max 10,000 spans) and cleared on restart.
        Protect the API before sending private telemetry.
      </p>
    </main>
  );
}
