<<<<<<< HEAD
# LogIQ
=======
# ⏲ LogIQ [![Netlify Status](https://api.netlify.com/api/v1/badges/57ec33bf-514c-459d-a658-fc9a546aa6de/deploy-status)](https://app.netlify.com/sites/logiq/deploys)
>>>>>>> origin/main

LogIQ is an early OpenTelemetry-based GenAI trace explorer. It accepts OTLP/HTTP JSON traces, groups spans into traces, and displays model/provider, latency, errors, and token attributes when they are present.

## Run the frontend

```sh
npm install
npm run dev
```

By default, the UI expects the API at `http://localhost:5000`. Set `VITE_TRACE_API_URL` to use another API base URL.

## Run the API

See the separate [API repository](https://github.com/FreeOps-Tools/api) for setup, ingestion format, endpoints, and current limitations. Send OTLP/HTTP JSON exports to `POST /v1/traces`.

The current API stores up to 10,000 spans in memory only. It has no authentication or tenant isolation and is not safe to expose publicly. Do not send sensitive telemetry to this prototype.

## Project status

This project is being repositioned from one-shot website checks to AI application observability. The legacy website check is still available in the API, but the frontend now focuses on GenAI traces. Durable storage, authentication, deployment comparisons, and evaluation workflows are not implemented yet.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidance and [LICENSE](LICENSE) for license terms.
