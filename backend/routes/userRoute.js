const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/UserSchema");
const { signToken } = require("../utils/jwt");
const { ROLES } = require("../constants/roles");
const {
  registrationLimiter,
  signinLimiter,
} = require("../config/rateLimit");
const router = express.Router();

// Register a new use
router.post("/register", registrationLimiter, async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ msg: "Please enter all fields" });

  const existingUser = await User.findOne({ email });
  if (existingUser) return res.status(400).json({ msg: "User already exists" });

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = await User.create({
    name,
    email,
    password: hashedPassword,
    role: ROLES.USER,
  });
  const token = signToken({
    email: newUser.email,
    id: newUser._id,
    role: newUser.role,
  });

  return res.status(201).json({
    message: "user registerd successfully",
    token,
    user: {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    },
  });
});

router.post("/signin", signinLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "Email and password are required" });

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ message: "Invalid credentials" });

  const token = signToken({
    email: user.email,
    id: user._id,
    role: user.role,
  });

  return res.status(201).json({
    message: "user Logged In successfully",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});
module.exports = router;
