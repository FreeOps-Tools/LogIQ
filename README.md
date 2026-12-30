# ⏲ LogIQ [![Netlify Status](https://api.netlify.com/api/v1/badges/57ec33bf-514c-459d-a658-fc9a546aa6de/deploy-status)](https://app.netlify.com/sites/logiq/deploys)

## What is LogIQ? 🤔

LogIQ is a small open-source experiment for peeking inside GenAI app traces. Follow a request from your agent to a model and check timing, errors, and token counts — without keeping prompt or completion text.

It speaks OpenTelemetry OTLP/HTTP JSON, so bring traces from your own app or just click around with the built-in sample. Still a work in progress; ideas, bugs, and contributions are welcome!

## Take it for a spin 🚀

```sh
npm install
npm run dev
```

Open the local URL printed by Vite and choose **Try a sample trace**. The sample runs entirely in your browser, so you can explore without setting up the API.

## Bring your own traces 🔌

The frontend and API are separate repositories. To run both locally, start the API from a terminal at the frontend repository root:

```sh
git clone https://github.com/FreeOps-Tools/api.git ../api
cd ../api
npm install
npm run dev
```

In a second terminal at the frontend repository root:

```sh
npm install
npm run dev
```

Send OTLP/HTTP JSON to `POST http://localhost:5000/v1/traces`. The API setup and endpoint details live in the [API repository](https://github.com/FreeOps-Tools/api).

## Tiny prototype warning ⚠️

The API keeps up to 10,000 spans in memory and forgets them when it restarts. It has no authentication or tenant isolation, so don't send private telemetry or expose it publicly. For a hosted frontend, deploy the API separately, set `VITE_TRACE_API_URL` to its HTTPS base URL in the frontend build settings, then rebuild and redeploy. A visitor's `localhost` is their own computer, not the hosted API.

## 🧰 Contributing

- Contributions make open source a great place to _learn_, _share_, and _build_.
- Found a bug or have an idea? Open an issue or send a pull request.
- New to the project? The [contributing guide](CONTRIBUTING.md) has you covered.
- Let's keep experimenting, improving, and having fun along the way!

## 🤝 Contributors

Thanks to everyone who has helped make LogIQ a little better! Want to join the list? Your first contribution counts.

<a href="https://github.com/FreeOps-Tools/LogIQ/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=FreeOps-Tools/LogIQ" alt="LogIQ contributors" />
</a>

## 📈 Project pulse

> [![Analytics image](https://repobeats.axiom.co/api/embed/c941da3ab86064a4f482d148f005eb1427abe599.svg)](https://github.com/FreeOps-Tools/LogIQ/pulse)

## 🛡️ License

See the [LICENSE](LICENSE) file for license details.

## 🙏 Like the project?

If LogIQ made you curious, leave it a ⭐ on GitHub or tell us what you'd like to see next!
