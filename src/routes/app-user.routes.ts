import { Router } from "express";

import {
  register
} from "../controllers/app-user.controller";

const router = Router();

router.post("/register", register);

export default router;