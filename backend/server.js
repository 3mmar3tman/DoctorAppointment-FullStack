const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const conectDB = require("./config/db");

const userRoute = require("./routes/userRoute");
const doctorRoute = require("./routes/DoctorRoute");
const appointmentRoute = require("./routes/AppointmentRoute");
const departmentRoute = require("./routes/DepartmentRoute");

dotenv.config();
const app = express();
const DEFAULT_PORT = 5000;

const validateEnvironment = (env = process.env) => {
  const requiredVariables = ["MONGO_URI", "SECRET_KEY"];
  const missingVariables = requiredVariables.filter(
    (name) => typeof env[name] !== "string" || env[name].trim() === ""
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVariables.join(", ")}`
    );
  }

  const port = Number(env.PORT || DEFAULT_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  return { port };
};

//  Middleware setup
app.use(express.json());
app.use(cors());

//  Main API routes
app.use("/user", userRoute);
app.use("/doctor", doctorRoute);
app.use("/appointment", appointmentRoute);
app.use("/department", departmentRoute);
//  Serve static files (e.g., uploaded images)
app.use("/uploads", express.static("uploads"));

// Default route (for testing server status)
app.get("/", (req, res) => {
  res.send("Server is running successfully");
});

// Handle 404 errors (route not found)
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Global error handler (for unexpected server errors)
app.use((err, req, res, next) => {
  console.error("Server error:", err.stack);
  res.status(500).json({ message: "Internal Server Error" });
});

// Start the server only when this file is executed directly.
const startServer = () => {
  const { port } = validateEnvironment();

  // Preserve the existing database connection behavior.
  conectDB();

  return app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer, validateEnvironment };
