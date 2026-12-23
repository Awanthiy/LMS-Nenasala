import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import routes from "./routes";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { rolloverMonths } from "./utils/rollover";

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

// Uploaded photos and PDFs are stored in the database. File names are random.
app.get("/uploads/:name", async (req, res, next) => {
  const file = await prisma.storedFile.findUnique({ where: { name: String(req.params.name) } });
  if (!file) return next();
  res.type(file.mime).send(Buffer.from(file.data));
});

// Creates this month's payment rows. Checked at most every 6 hours.
let lastRun = 0;
let running: Promise<unknown> = Promise.resolve();
app.use("/api", async (_req, _res, next) => {
  if (Date.now() - lastRun > 6 * 60 * 60 * 1000) {
    lastRun = Date.now();
    running = Promise.resolve(rolloverMonths()).catch((error) => {
      lastRun = 0;
      console.error("Month rollover failed:", error);
    });
  }
  await running;
  next();
});

app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

export default app;
