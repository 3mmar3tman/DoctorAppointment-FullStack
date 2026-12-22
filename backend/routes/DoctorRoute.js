const express = require("express");
const Doctor = require("../models/DoctorSchema");
const auth = require("../auth/Middleware");
const {
  doctorImageUpload,
  storeDoctorImage,
  removeStoredImage,
} = require("../config/upload");
const router = express.Router();

router.post(
  "/addDoctors",
  auth("admin"),
  doctorImageUpload,
  async (req, res, next) => {
    let storedImage;

    try {
      const { name, specialty, description, experienceYears } = req.body;
      if (!name || !specialty || !description || !experienceYears || !req.file) {
        return res.status(400).json({ message: "all Fields are required" });
      }

      storedImage = await storeDoctorImage(req.file);
      const newDoctor = new Doctor({
        name,
        specialty,
        description,
        experienceYears,
        image: storedImage.filename,
      });

      const savedDoctors = await newDoctor.save();
      return res.status(201).json(savedDoctors);
    } catch (error) {
      if (storedImage) {
        await removeStoredImage(storedImage.filePath).catch(() => {
          console.error("Doctor image cleanup failed");
        });
      }
      return next(error);
    }
  }
);

router.get("/count", async (req, res) => {
  try {
    const doctorCount = await Doctor.countDocuments();
    res.status(200).json({ count: doctorCount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "error in counting doctors" });
  }
});
router.get("/allDoctors", async (req, res) => {
  const doctors = await Doctor.find();

  res.json(doctors);
});
router.get("/doctor/bySpecialty/:specialty", async (req, res) => {
  const specialty = req.params.specialty;
  try {
    const doctors = await Doctor.find({
      specialty: { $regex: new RegExp(specialty, "i") },
    });
    res.status(200).json(doctors);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
});

router.get("/getDoctor/:id", async (req, res) => {
  const doctorId = req.params.id;
  //   const doctor = await Doctor.findById(doctorId);
  //   res.status(200).json(doctor);
  try {
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }
    res.status(200).json(doctor);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
});
module.exports = router;
