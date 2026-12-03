import express from "express";
import jobRoutes from "./routes/job.js";
import cors from "cors";

const app = express();

app.use(cors());

// 2 MB: OA proctoring snapshots (small JPEGs) and code submissions
app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => res.send("Job service is running"));
app.use("/api/job", jobRoutes);

export default app;
