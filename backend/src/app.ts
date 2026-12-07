import express from "express";

const app = express();

// Parse incoming JSON request bodies.
app.use(express.json());

// Temporary root endpoint.
app.get("/", (_req, res) => {
  res.json({
    message: "Fashion Studio API is running."
  });
});

export default app;