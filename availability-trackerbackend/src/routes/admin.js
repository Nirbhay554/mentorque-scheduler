import { Router } from "express";
import {
  listUsers,
  listMentors,
  createUser,
  getAvailabilityForUser,
  getMutualOverlappingSlots,
  scheduleMeeting,
  updateMentorMetadata,
  recommendMentors
} from "../controllers/adminController.js";
import { authenticate, requireRole } from "../middleware/auth.js";

export const adminRoutes = Router();

adminRoutes.use(authenticate);
adminRoutes.use(requireRole("ADMIN"));

adminRoutes.get("/users", listUsers);
adminRoutes.get("/mentors", listMentors);
adminRoutes.post("/create-user", createUser);
adminRoutes.get("/availability/:userId", getAvailabilityForUser);
adminRoutes.get("/overlap/:userId/:mentorId", getMutualOverlappingSlots);
adminRoutes.post("/meetings", scheduleMeeting);
adminRoutes.patch("/mentors/:mentorId/metadata", updateMentorMetadata);
adminRoutes.get("/recommendations", recommendMentors);
