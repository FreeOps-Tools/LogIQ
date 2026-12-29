# LogIQ direction

LogIQ is an early OpenTelemetry-based GenAI trace explorer. The first milestone ingests OTLP/HTTP JSON, displays trace summaries and spans, and filters stored attributes to avoid retaining prompt/completion content by default.

## Current boundaries

- The API keeps a bounded set of spans in process memory; restarts clear it.
- The API has no authentication or tenant isolation and must not be exposed publicly.
- Only OTLP JSON is supported; protobuf, durable retention, and partial-success responses are not implemented.
- The UI displays selected GenAI provider/model/operation and token attributes when the instrumentation emits them.

The frontend and API are maintained in separate repositories. Their HTTP endpoints and payload shapes are the integration contract; update both sides and their API documentation together when that contract changes.
