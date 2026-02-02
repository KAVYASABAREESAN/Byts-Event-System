import express from "express";
import {
  getAllUsers,
  getUserById,
  updateUserRole,
  toggleUserActive,
  getDashboardStats,
  deleteUser,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();
router.use(protect, authorize("admin"));

router.route("/users").get(getAllUsers);
router.route("/users/:id").get(getUserById).delete(deleteUser);
router.route("/users/:id/role").put(updateUserRole);
router.route("/users/:id/toggle-active").put(toggleUserActive);
router.route("/stats").get(getDashboardStats);

export default router;