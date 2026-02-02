import express from "express"
import health from "./health.js"
const router = express.Router()
router.route("/health").get(health.getHealth)
router.route("/").get(EventCtrl.getAllEvents)
router.route("/department/:department").get(EventCtrl.getDeptEvents)
export default router;