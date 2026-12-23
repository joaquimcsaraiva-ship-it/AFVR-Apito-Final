import { Router } from "express";

import {
  register
} from "../controllers/app-user.controller";

import {
  registerRateLimit
} from "../middleware/register-rate-limit";


const router = Router();

router.post("/register", registerRateLimit, register);

export default router;