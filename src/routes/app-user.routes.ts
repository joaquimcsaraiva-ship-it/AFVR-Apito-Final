import { Router } from "express";

import {
  register,
  login
} from "../controllers/app-user.controller";

import {
  registerRateLimit
} from "../middleware/register-rate-limit";


const router = Router();

router.post("/register", registerRateLimit, register);
router.post("/user/login", login);

export default router;