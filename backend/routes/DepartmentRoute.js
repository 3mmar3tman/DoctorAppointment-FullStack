const express = require("express");
const Departments = require("../models/DepartmentSchema");
const auth = require("../auth/Middleware");
const router = express.Router();

// create a new department
router.post("/addDepartment", auth("admin"), async (req, res) => {
  try {
    const { name, destination } = req.body;
    const image = req.file ? req.file.path : null;
    const newDepartment = new Departments({
      name,
      destination,
      image,
    });
    await newDepartment.save();
    res.status(201).json({
      message: "Department created successfully",
      Departments: newDepartment,
    });
  } catch (err) {
    res.status(500).json({ message: "Server Error" });
  }
});
router.get("/allDepartment", async (req, res) => {
  try {
    const departments = await Departments.find();
    res.status(200).json(departments);
  } catch (error) {
    res.status(500).json({ message: "error in fetching departments" });
  }
});
router.get("/count", async (req, res) => {
  try {
    const departmentsCount = await Departments.countDocuments();
    res.status(200).json({ count: departmentsCount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "error in counting doctors" });
  }
});

module.exports = router;
