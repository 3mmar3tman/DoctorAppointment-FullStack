const express = require("express");
const Departments = require("../models/DepartmentSchema");
const auth = require("../auth/Middleware");
const {
  LIMITS,
  escapeRegExp,
  normalizeDepartmentName,
  requireObjectBody,
  validateString,
} = require("../utils/validation");
const router = express.Router();

// create a new department
router.post("/addDepartment", auth("admin"), async (req, res) => {
  const body = requireObjectBody(req.body);
  const name = normalizeDepartmentName(
    validateString(body.name, "Name", {
      maxLength: LIMITS.DEPARTMENT_NAME_MAX,
    })
  );
  const existingDepartment = await Departments.findOne({
    name: { $regex: new RegExp(`^${escapeRegExp(name)}$`, "i") },
  });
  if (existingDepartment) {
    return res.status(409).json({ message: "Department already exists" });
  }

  const newDepartment = new Departments({ name });

  await newDepartment.save();
  res.status(201).json({
    message: "Department created successfully",
    Departments: newDepartment,
  });
});
router.get("/allDepartment", async (req, res) => {
  const departments = await Departments.find();
  res.status(200).json(departments);
});
router.get("/count", async (req, res) => {
  const departmentsCount = await Departments.countDocuments();
  res.status(200).json({ count: departmentsCount });
});

module.exports = router;
