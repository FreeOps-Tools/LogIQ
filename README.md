# ⏲ LogIQ [![Netlify Status](https://api.netlify.com/api/v1/badges/57ec33bf-514c-459d-a658-fc9a546aa6de/deploy-status)](https://app.netlify.com/sites/logiq/deploys)

LogIQ is an early OpenTelemetry-based GenAI trace explorer. It accepts OTLP/HTTP JSON traces, groups spans into traces, and displays model/provider, latency, errors, and token attributes when they are present.

## Try the sample

```sh
npm install
npm run dev
```

Open the local URL printed by Vite and choose **Try a sample trace**. The sample is generated in your browser and does not require the API. It is illustrative data, not a received trace.

## Run with your own traces

The frontend and API are separate repositories and need to run separately. From the frontend repository root, open one terminal and clone the [API repository](https://github.com/FreeOps-Tools/api) next to it:

```sh
git clone https://github.com/FreeOps-Tools/api.git ../api
cd ../api
npm install
npm run dev
```

In a second terminal at the frontend repository root, run:

```sh
npm install
npm run dev
```

The frontend defaults to `http://localhost:5000`. Send OTLP/HTTP JSON exports to `POST /v1/traces`; see the [API repository](https://github.com/FreeOps-Tools/api) for format and endpoint details.

## Host the frontend

The deployed UI cannot connect to `localhost` on your computer. Deploy the API separately to an HTTPS host, set `VITE_TRACE_API_URL` to the API's base URL in the frontend host's build environment, then rebuild and redeploy the frontend. For example, use the API origin as the variable value, not `/api/traces`.

The current API is an early prototype: it stores up to 10,000 spans in process memory, has no authentication or tenant isolation, and is not safe to expose publicly. Do not send private telemetry or make it publicly accessible without adding appropriate security controls first.

## Project status

This project is being repositioned from one-shot website checks to AI application observability. The legacy website check is still available in the API, but the frontend now focuses on GenAI traces. Durable storage, authentication, deployment comparisons, and evaluation workflows are not implemented yet.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidance and [LICENSE](LICENSE) for license terms.
