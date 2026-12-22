const express = require("express");
const Doctor = require("../models/DoctorSchema");
const auth = require("../auth/Middleware");
const {
  LIMITS,
  HttpError,
  escapeRegExp,
  requireObjectBody,
  validateNonNegativeInteger,
  validateObjectId,
  validateString,
} = require("../utils/validation");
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
      const body = requireObjectBody(req.body);
      const name = validateString(body.name, "Name", {
        maxLength: LIMITS.DOCTOR_NAME_MAX,
      });
      const specialty = validateString(body.specialty, "Specialty", {
        maxLength: LIMITS.DOCTOR_SPECIALTY_MAX,
      });
      const description = validateString(body.description, "Description", {
        maxLength: LIMITS.DOCTOR_DESCRIPTION_MAX,
      });
      const experienceYears = validateNonNegativeInteger(
        body.experienceYears,
        "Experience years",
        { max: LIMITS.DOCTOR_EXPERIENCE_MAX }
      );

      if (!req.file) {
        throw new HttpError(400, "A doctor profile image is required.");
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
  const doctorCount = await Doctor.countDocuments();
  res.status(200).json({ count: doctorCount });
});
router.get("/allDoctors", async (req, res) => {
  const doctors = await Doctor.find();

  res.json(doctors);
});
router.get("/doctor/bySpecialty/:specialty", async (req, res) => {
  const specialty = validateString(req.params.specialty, "Specialty", {
    maxLength: LIMITS.DOCTOR_SPECIALTY_MAX,
  });
  const doctors = await Doctor.find({
    specialty: { $regex: new RegExp(escapeRegExp(specialty), "i") },
  });
  res.status(200).json(doctors);
});

router.get("/getDoctor/:id", async (req, res) => {
  const doctorId = validateObjectId(req.params.id, "Doctor ID");
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(404).json({ message: "Doctor not found" });
  }
  res.status(200).json(doctor);
});
module.exports = router;
