import express from "express";
import * as EventCtrl from "../controllers/eventController.js";
import { getHealth } from "../controllers/healthController.js";
import { protect, authorize } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = express.Router();

router.route("/health").get(getHealth);
router.route("/").get(EventCtrl.getAllEvents);
router.route("/featured").get(EventCtrl.getFeaturedEvents);
router.route("/department/:department").get(EventCtrl.getDeptEvents);
router.route("/:id").get(EventCtrl.getEventById);
router.route("/my-events").get(protect, EventCtrl.getMyEvents);
router.route("/:id/register").post(protect, EventCtrl.registerForEvent);
router.route("/:id/register").delete(protect, EventCtrl.cancelRegistration);
router
  .route("/")
  .post(protect, authorize("admin", "organizer"), EventCtrl.createEvent);

router
  .route("/:id")
  .put(protect, authorize("admin", "organizer"), EventCtrl.updateEvent)
  .delete(protect, authorize("admin"), EventCtrl.deleteEvent);
router
  .route("/:id/poster")
  .post(
    protect,
    authorize("admin", "organizer"),
    upload.single("poster"),
    EventCtrl.uploadPoster
  );

router
  .route("/:id/gallery")
  .post(
    protect,
    authorize("admin", "organizer"),
    upload.array("media", 10),
    EventCtrl.addToGallery
  );

router
  .route("/:id/audio")
  .post(
    protect,
    authorize("admin", "organizer"),
    upload.single("audio"),
    EventCtrl.uploadAudio
  );

router
  .route("/:id/results")
  .post(protect, authorize("admin", "organizer"), EventCtrl.publishResults);

router
  .route("/:id/results/upload")
  .post(
    protect,
    authorize("admin", "organizer"),
    upload.single("file"),
    EventCtrl.uploadResultMedia
  );
router
  .route("/:id/participants")
  .get(protect, authorize("admin", "organizer"), EventCtrl.getParticipants);

router
  .route("/:id/participants/:userId/status")
  .put(
    protect,
    authorize("admin", "organizer"),
    EventCtrl.updateParticipantStatus
  );

export default router;