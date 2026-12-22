import express from "express";
import path from "node:path";
import { UPLOAD_DIR } from "./utils/files";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import routes from "./routes";
import { errorHandler, notFound } from "./middleware/errorHandler";

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

// Uploaded photos and PDFs. File names are random, so a link only works for people who were given it.
app.use("/uploads", express.static(UPLOAD_DIR, { index: false, dotfiles: "deny" }));
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;
