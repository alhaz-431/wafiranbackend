import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import routes from "./routes";
import offerRoutes from "./modules/offer/offers.routes";
import { NoticeRoutes } from "./modules/notice/notice.routes";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL.split(","), credentials: true }));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/api/v1/notices", NoticeRoutes);
if (env.NODE_ENV === "development") app.use(morgan("dev"));

app.use("/api/v1/offers", offerRoutes);
app.use("/api/v1", routes);

app.use(notFound);
app.use(errorHandler);

export default app;