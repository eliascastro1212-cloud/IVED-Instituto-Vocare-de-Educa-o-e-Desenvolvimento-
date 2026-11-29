import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";

const app = express();
const port = Number(process.env.PORT ?? 3333);
const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:5173";

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: webOrigin, credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "ived-api",
    timestamp: new Date().toISOString(),
  });
});

app.listen(port, () => {
  console.info(`IVED API listening on port ${port}`);
});
