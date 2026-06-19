import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import uploadRouter from "./routes/upload";
import jobsRouter from "./routes/jobs";
import rulesRouter from "./routes/rules";

const app = express();
const port = process.env.PORT || 3001;

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:3000",
}));
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { message: "Too many requests from this IP, please try again later" }
});
app.use(limiter);

// Route mounts
app.use("/api", uploadRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/rules", rulesRouter);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(port, () => {
  console.log(`Drydock API listening at http://localhost:${port}`);
});
