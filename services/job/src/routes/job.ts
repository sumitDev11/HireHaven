import express from "express";
import { isAuth } from "../middlewares/auth.js";
import uploadFile from "../middlewares/multer.js";
import {
  createCompany,
  createJob,
  deleteCompany,
  deleteJob,
  getAllActiveJobs,
  getAllApplicationForJob,
  getAllCompany,
  getCompanyDetails,
  getSingleJob,
  updateApplication,
  updateJob,
} from "../controllers/job.js";
import {
  bookInterview,
  getAssessmentInfo,
  getInterviewInfo,
  internalProcessApplication,
  reportProctorEvent,
  rescheduleInterview,
  rescreenApplication,
  runAssessmentCode,
  startAssessment,
  submitAssessment,
  updateHiringSettings,
} from "../controllers/hiring.js";

const router = express.Router();

// --- Automated hiring pipeline (registered before "/:jobId" routes) ---
router.post("/internal/process-application/:id", internalProcessApplication);
router.get("/assessment/:token", getAssessmentInfo);
router.post("/assessment/:token/start", startAssessment);
router.post("/assessment/:token/run", runAssessmentCode);
router.post("/assessment/:token/submit", submitAssessment);
router.post("/assessment/:token/proctor", reportProctorEvent);
router.get("/interview/:token", getInterviewInfo);
router.post("/interview/:token/book", bookInterview);
router.post("/application/:id/screen", isAuth, rescreenApplication);
router.put("/application/:id/interview", isAuth, rescheduleInterview);
router.put("/:jobId/hiring", isAuth, updateHiringSettings);

router.post("/company/new", isAuth, uploadFile, createCompany);
router.delete("/company/:companyId", isAuth, deleteCompany);
router.post("/new", isAuth, createJob);
router.put("/:jobId", isAuth, updateJob);
router.delete("/:jobId", isAuth, deleteJob);
router.get("/company/all", isAuth, getAllCompany);
router.get("/company/:id", getCompanyDetails);
router.get("/all", getAllActiveJobs);
router.get("/:jobId", getSingleJob);
router.get("/application/:jobId", isAuth, getAllApplicationForJob);
router.put("/application/update/:id", isAuth, updateApplication);

export default router;
