import express from "express";
import {
  forgotPassword,
  loginUser,
  registerUser,
  resetPassword,
} from "../controllers/auth.js";
import { googleAuth, googleComplete } from "../controllers/google.js";
import uploadFile from "../middleware/multer.js";

const router = express.Router();

router.post("/google", googleAuth);
router.post("/google/complete", uploadFile, googleComplete);

router.post("/register", uploadFile, registerUser);
router.post("/login", loginUser);
router.post("/forgot", forgotPassword);
router.post("/reset/:token", resetPassword);

export default router;
