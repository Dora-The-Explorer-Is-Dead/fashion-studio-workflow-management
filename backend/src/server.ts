import "dotenv/config";

import app from "./app.js";
import {
  verifyDatabaseConnection,
  closePool,
} from "./config/database.js";

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await verifyDatabaseConnection();

    const server = app.listen(PORT, () => {
      console.log(`Fashion Studio API running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });

    async function shutdown(signal: string) {
      console.log(`${signal} received. Shutting down...`);

      server.close(async () => {
        try {
          await closePool();
          console.log("Server shut down successfully.");
          process.exit(0);
        } catch (error) {
          console.error("Error during shutdown:", error);
          process.exit(1);
        }
      });
    }

    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start Fashion Studio API:", error);
    await closePool();
    process.exit(1);
  }
}

void startServer();