const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const multer = require("multer");
const conectDB = require("./config/db");
const { createCorsOptions } = require("./config/cors");
const { UPLOAD_DIRECTORY } = require("./config/upload");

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

const parseTrustProxyHops = (value) => {
  if (value === undefined || value === "" || Number(value) === 0) return false;

  const hops = Number(value);
  if (!Number.isInteger(hops) || hops < 1 || hops > 10) {
    throw new Error("TRUST_PROXY_HOPS must be an integer between 0 and 10.");
  }

  return hops;
};

//  Middleware setup
app.set("trust proxy", parseTrustProxyHops(process.env.TRUST_PROXY_HOPS));
app.use(helmet());
app.use(cors(createCorsOptions()));
app.use(express.json());

//  Main API routes
app.use("/user", userRoute);
app.use("/doctor", doctorRoute);
app.use("/appointment", appointmentRoute);
app.use("/department", departmentRoute);
//  Serve existing and newly uploaded doctor images from a fixed backend path.
app.use(
  "/uploads",
  helmet.crossOriginResourcePolicy({ policy: "cross-origin" }),
  express.static(UPLOAD_DIRECTORY, { dotfiles: "deny", index: false })
);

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
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON body." });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large." });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        message: "Image size exceeds the 2 MB limit.",
      });
    }
    return res.status(400).json({ message: "Invalid file upload." });
  }

  if (
    err.publicMessage &&
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode < 500
  ) {
    return res.status(err.statusCode).json({ message: err.publicMessage });
  }

  if (err.code === 11000 || err.code === "11000") {
    return res
      .status(409)
      .json({ message: "A record with these details already exists." });
  }

  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: "Invalid request data." });
  }

  console.error("Internal server error");
  return res.status(500).json({ message: "Internal Server Error" });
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

module.exports = {
  app,
  startServer,
  validateEnvironment,
  parseTrustProxyHops,
};
