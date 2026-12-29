import { useCallback, useEffect, useMemo, useState } from "react";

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

function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds)) return "—";
  return milliseconds >= 1000 ? `${(milliseconds / 1000).toFixed(2)} s` : `${milliseconds.toFixed(0)} ms`;
}

function formatTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown time" : date.toLocaleString();
}

function attributeLabel(key) {
  return key.replaceAll(".", " ");
}

export default function GenAITraceExplorer() {
  const [traces, setTraces] = useState([]);
  const [selectedTraceId, setSelectedTraceId] = useState(null);
  const [selectedTrace, setSelectedTrace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sendingExample, setSendingExample] = useState(false);
  const [error, setError] = useState("");

  const refreshTraces = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/traces`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || `Trace API returned ${response.status}`);
      setTraces(body.traces);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Unable to load traces.");
    } finally {
      setLoading(false);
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
    const loadTrace = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/traces/${selectedTraceId}`, {
          signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || `Trace API returned ${response.status}`);
        setSelectedTrace(body);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Unable to load this trace.");
        }
      }
    };

    void loadTrace();
    return () => controller.abort();
  }, [selectedTraceId]);

  const errorCount = useMemo(() => traces.filter((trace) => trace.hasError).length, [traces]);

  const sendExample = async () => {
    setSendingExample(true);
    try {
      const response = await fetch(`${API_BASE_URL}/v1/traces`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createExampleTrace()),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || `Trace API returned ${response.status}`);
      await refreshTraces();
    } catch (requestError) {
      setError(requestError.message || "Unable to send the example trace.");
    } finally {
      setSendingExample(false);
    }
  };

  return (
    <main className="trace-explorer">
      <section className="trace-hero">
        <div>
          <p className="eyebrow">OpenTelemetry · GenAI</p>
          <h2>Understand every AI request.</h2>
          <p className="trace-hero__description">
            Explore agent and model traces with latency, errors, and token usage.
            LogIQ does not store prompts, completions, or span events.
          </p>
        </div>
        <button className="button trace-refresh" type="button" onClick={() => void refreshTraces()} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </button>
      </section>

      <section className="trace-overview" aria-label="Trace overview">
        <article className="trace-stat">
          <span>Traces in memory</span>
          <strong>{traces.length}</strong>
        </article>
        <article className="trace-stat">
          <span>Errored traces</span>
          <strong className={errorCount ? "trace-stat__error" : ""}>{errorCount}</strong>
        </article>
        <article className="trace-stat">
          <span>GenAI calls</span>
          <strong>{traces.reduce((sum, trace) => sum + trace.genAiCallCount, 0)}</strong>
        </article>
        <article className="trace-stat">
          <span>Tokens observed</span>
          <strong>
            {traces.reduce((sum, trace) => sum + trace.inputTokens + trace.outputTokens, 0).toLocaleString()}
          </strong>
        </article>
      </section>

      {error && <p className="trace-error" role="alert">{error}</p>}

      <section className="trace-workspace">
        <div className="trace-list-panel">
          <div className="trace-panel-heading">
            <div>
              <p className="eyebrow">Recent activity</p>
              <h3>Traces</h3>
            </div>
            <span>{traces.length} shown</span>
          </div>

          {loading && traces.length === 0 ? (
            <p className="trace-empty">Connecting to the LogIQ API…</p>
          ) : traces.length === 0 ? (
            <div className="trace-empty">
              <h4>No traces received yet</h4>
              <p>Send OTLP/HTTP JSON to <code>{API_BASE_URL}/v1/traces</code> to see your first trace.</p>
              <button className="button" type="button" onClick={sendExample} disabled={sendingExample}>
                {sendingExample ? "Sending…" : "Send an example trace"}
              </button>
            </div>
          ) : (
            <ul className="trace-list">
              {traces.map((trace) => (
                <li key={trace.traceId}>
                  <button
                    className={`trace-list-item ${selectedTraceId === trace.traceId ? "selected" : ""}`}
                    type="button"
                    onClick={() => setSelectedTraceId(trace.traceId)}
                  >
                    <span className={`trace-state ${trace.hasError ? "failed" : "ok"}`}>
                      {trace.hasError ? "Error" : "OK"}
                    </span>
                    <span className="trace-list-item__main">
                      <strong>{trace.name}</strong>
                      <span>{trace.serviceName} · {formatTimestamp(trace.startedAt)}</span>
                    </span>
                    <span className="trace-list-item__duration">{formatDuration(trace.durationMs)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="trace-detail-panel">
          {!selectedTrace ? (
            <div className="trace-empty trace-detail-empty">
              <h3>Select a trace</h3>
              <p>Trace details include the span timeline and only allowlisted, non-content attributes.</p>
            </div>
          ) : (
            <>
              <div className="trace-panel-heading">
                <div>
                  <p className="eyebrow">{selectedTrace.serviceName}</p>
                  <h3>{selectedTrace.name}</h3>
                </div>
                <span className={`trace-state ${selectedTrace.hasError ? "failed" : "ok"}`}>
                  {selectedTrace.hasError ? "Error" : "OK"}
                </span>
              </div>
              <div className="trace-detail-summary">
                <span>{formatDuration(selectedTrace.durationMs)}</span>
                <span>{selectedTrace.spanCount} spans</span>
                <span>{selectedTrace.inputTokens + selectedTrace.outputTokens} tokens</span>
                {selectedTrace.models.map((model) => <span key={model}>{model}</span>)}
              </div>
              <ol className="span-list">
                {selectedTrace.spans.map((span) => (
                  <li className="span-item" key={`${span.traceId}-${span.spanId}`}>
                    <div className="span-item__top">
                      <strong>{span.name}</strong>
                      <span>{formatDuration((Number(BigInt(span.endTimeUnixNano) - BigInt(span.startTimeUnixNano)) / 1e6))}</span>
                    </div>
                    <div className="span-item__meta">{span.serviceName} · {formatTimestamp(new Date(Number(BigInt(span.startTimeUnixNano) / 1000000n)).toISOString())}</div>
                    {Object.keys(span.attributes).length > 0 && (
                      <dl className="span-attributes">
                        {Object.entries(span.attributes).map(([key, value]) => (
                          <div key={key}>
                            <dt>{attributeLabel(key)}</dt>
                            <dd>{String(value)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                ))}
              </ol>
              <p className="trace-id">Trace ID <code>{selectedTrace.traceId}</code></p>
            </>
          )}
        </div>
      </section>
      <p className="trace-storage-note">
        Prototype: data is held in API memory (max 10,000 spans) and is cleared when the API restarts.
        Put the API behind authentication before using it with private telemetry.
      </p>
    </main>
  );
}
