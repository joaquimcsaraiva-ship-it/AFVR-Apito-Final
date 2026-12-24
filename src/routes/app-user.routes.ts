import { Router } from "express";

import {
  register,
  login
} from "../controllers/app-user.controller";

import {
  registerRateLimit
} from "../middleware/register-rate-limit";

import {
  userLoginRateLimit
} from "../middleware/user-login-rate-limit";


const router = Router();

router.post("/register", registerRateLimit, register);
router.post("/user/login", userLoginRateLimit, login);

export default router;
