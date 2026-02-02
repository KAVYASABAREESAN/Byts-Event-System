import Event from "../models/Event.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
  getResourceType,
} from "../utils/fileUpload.js";
import {
  createNotification,
  notifyEventParticipants,
} from "../utils/notifications.js";
import { sendEmail, emailTemplates } from "../utils/email.js";

// @desc    Get all events with filters
// @route   GET /api/events
// @access  Public
export const getAllEvents = async (req, res) => {
  try {
    const {
      department,
      category,
      status,
      search,
      page = 1,
      limit = 10,
      sort = "-createdAt",
    } = req.query;

    const query = {};

    if (department && department !== "All") {
      query.department = { $in: [department, "All"] };
    }

    if (category) {
      query.category = category;
    }

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $in: [new RegExp(search, "i")] } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const events = await Event.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate("organizers", "name email")
      .select("-registeredParticipants");

    const total = await Event.countDocuments(query);

    res.json({
      success: true,
      data: {
        events,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get events by department
// @route   GET /api/events/department/:department
// @access  Public
export const getDeptEvents = async (req, res) => {
  try {
    const { department } = req.params;

    const events = await Event.find({
      department: { $in: [department, "All"] },
      status: { $ne: "cancelled" },
    })
      .sort("-startDate")
      .populate("organizers", "name email")
      .select("-registeredParticipants");

    res.json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get single event by ID
// @route   GET /api/events/:id
// @access  Public
export const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizers", "name email phone")
      .populate({
        path: "registeredParticipants.user",
        select: "name email department",
      })
      .populate("results.winners.participant", "name email department");

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    event.views += 1;
    await event.save();

    res.json({
      success: true,
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create new event
// @route   POST /api/events
// @access  Private (Admin, Organizer)
export const createEvent = async (req, res) => {
  try {
    req.body.organizers = [req.user._id];

    const event = await Event.create(req.body);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private (Admin, Organizer)
export const updateEvent = async (req, res) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      !event.organizers.includes(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this event",
      });
    }

    const changedFields = {};
    if (req.body.venue && req.body.venue !== event.venue) {
      changedFields.venue = { old: event.venue, new: req.body.venue };
    }
    if (req.body.startDate && req.body.startDate !== event.startDate) {
      changedFields.startDate = {
        old: event.startDate,
        new: req.body.startDate,
      };
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (Object.keys(changedFields).length > 0) {
      let updateMessage = "Important update for the event:\n";
      if (changedFields.venue) {
        updateMessage += `Venue changed from ${changedFields.venue.old} to ${changedFields.venue.new}\n`;
      }
      if (changedFields.startDate) {
        updateMessage += `Date changed from ${new Date(
          changedFields.startDate.old
        ).toLocaleDateString()} to ${new Date(
          changedFields.startDate.new
        ).toLocaleDateString()}\n`;
      }

      await notifyEventParticipants(
        event._id,
        changedFields.venue ? "venue_change" : "date_change",
        `Update: ${event.title}`,
        updateMessage,
        true,
        emailTemplates.eventUpdate(event.title, updateMessage)
      );
    }

    res.json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private (Admin)
export const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (event.poster?.publicId) {
      await deleteFromCloudinary(event.poster.publicId, "image");
    }

    for (const media of event.gallery) {
      if (media.publicId) {
        await deleteFromCloudinary(
          media.publicId,
          media.type === "video" ? "video" : "image"
        );
      }
    }

    await event.deleteOne();

    res.json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Register for event
// @route   POST /api/events/:id/register
// @access  Private
export const registerForEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (
      event.status !== "registration_open" &&
      event.status !== "upcoming"
    ) {
      return res.status(400).json({
        success: false,
        message: "Registration is closed for this event",
      });
    }

    if (new Date() > event.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: "Registration deadline has passed",
      });
    }

    const alreadyRegistered = event.registeredParticipants.some(
      (p) => p.user.toString() === req.user._id.toString()
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: "You are already registered for this event",
      });
    }

    if (
      event.maxParticipants > 0 &&
      event.currentParticipants >= event.maxParticipants
    ) {
      return res.status(400).json({
        success: false,
        message: "Event is full",
      });
    }

    const registration = {
      user: req.user._id,
      registeredAt: Date.now(),
      status: "registered",
    };

    if (event.isTeamEvent) {
      registration.teamName = req.body.teamName;
      registration.teamMembers = req.body.teamMembers || [];
    }

    event.registeredParticipants.push(registration);
    event.currentParticipants += 1;
    await event.save();

    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        registeredEvents: {
          event: event._id,
          registeredAt: Date.now(),
          status: "registered",
        },
      },
    });

    await createNotification(
      req.user._id,
      "registration_success",
      "Registration Successful",
      `You have successfully registered for ${event.title}`,
      event._id
    );

    await sendEmail({
      email: req.user.email,
      subject: `Registration Confirmed: ${event.title}`,
      html: emailTemplates.registrationSuccess(
        event.title,
        event.startDate,
        event.venue || event.onlineLink
      ),
    }).catch((err) => console.error("Email send error:", err));

    res.json({
      success: true,
      message: "Successfully registered for the event",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Cancel registration
// @route   DELETE /api/events/:id/register
// @access  Private
export const cancelRegistration = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const registrationIndex = event.registeredParticipants.findIndex(
      (p) => p.user.toString() === req.user._id.toString()
    );

    if (registrationIndex === -1) {
      return res.status(400).json({
        success: false,
        message: "You are not registered for this event",
      });
    }

    event.registeredParticipants.splice(registrationIndex, 1);
    event.currentParticipants -= 1;
    await event.save();

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { registeredEvents: { event: event._id } },
    });

    res.json({
      success: true,
      message: "Registration cancelled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Upload event poster
// @route   POST /api/events/:id/poster
// @access  Private (Admin, Organizer)
export const uploadPoster = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a file",
      });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (event.poster?.publicId) {
      await deleteFromCloudinary(event.poster.publicId, "image");
    }

    const result = await uploadToCloudinary(req.file.buffer, "posters", "image");
    event.poster = { url: result.url, publicId: result.publicId };
    await event.save();

    res.json({
      success: true,
      message: "Poster uploaded successfully",
      data: event.poster,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Add media to gallery
// @route   POST /api/events/:id/gallery
// @access  Private (Admin, Organizer)
export const addToGallery = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one file",
      });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const uploadedMedia = [];
    for (const file of req.files) {
      const resourceType = getResourceType(file.mimetype);
      const result = await uploadToCloudinary(file.buffer, "gallery", resourceType);
      const mediaItem = {
        type: file.mimetype.startsWith("video/") ? "video" : "image",
        url: result.url,
        publicId: result.publicId,
        caption: req.body.caption || "",
      };
      event.gallery.push(mediaItem);
      uploadedMedia.push(mediaItem);
    }
    await event.save();

    res.json({
      success: true,
      message: "Media added to gallery successfully",
      data: uploadedMedia,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Upload audio files
// @route   POST /api/events/:id/audio
// @access  Private (Admin, Organizer)
export const uploadAudio = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an audio file",
      });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const result = await uploadToCloudinary(req.file.buffer, "audio", "raw");
    const audioItem = {
      title: req.body.title || req.file.originalname,
      url: result.url,
      publicId: result.publicId,
      duration: req.body.duration || 0,
    };
    event.audio.push(audioItem);
    await event.save();

    res.json({
      success: true,
      message: "Audio uploaded successfully",
      data: audioItem,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Publish results
// @route   POST /api/events/:id/results
// @access  Private (Admin, Organizer)
export const publishResults = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate("registeredParticipants.user");
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const { winners } = req.body;
    event.results.published = true;
    event.results.publishedAt = Date.now();
    event.results.winners = winners;
    await event.save();

    for (const participant of event.registeredParticipants) {
      const winner = winners.find((w) => w.participant.toString() === participant.user._id.toString());
      if (winner) {
        await createNotification(
          participant.user._id,
          "result_published",
          `🎉 Results Published: ${event.title}`,
          `Congratulations! You secured ${winner.position} position!`,
          event._id
        );
        await sendEmail({
          email: participant.user.email,
          subject: `Results Published: ${event.title}`,
          html: emailTemplates.resultPublished(event.title, winner.position, winner.prize),
        }).catch((err) => console.error("Email error:", err));
      } else {
        await createNotification(
          participant.user._id,
          "result_published",
          `Results Published: ${event.title}`,
          `The results for ${event.title} have been published.`,
          event._id
        );
        await sendEmail({
          email: participant.user.email,
          subject: `Results Published: ${event.title}`,
          html: emailTemplates.resultPublished(event.title, null, null),
        }).catch((err) => console.error("Email error:", err));
      }
    }

    res.json({
      success: true,
      message: "Results published successfully",
      data: event.results,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Upload result document/image
// @route   POST /api/events/:id/results/upload
// @access  Private (Admin, Organizer)
export const uploadResultMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a file",
      });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const { type } = req.body;
    const resourceType = type === "image" ? "image" : "raw";
    const result = await uploadToCloudinary(req.file.buffer, "results", resourceType);

    if (type === "image") {
      if (event.results.resultImage?.publicId) {
        await deleteFromCloudinary(event.results.resultImage.publicId, "image");
      }
      event.results.resultImage = { url: result.url, publicId: result.publicId };
    } else {
      if (event.results.resultDocument?.publicId) {
        await deleteFromCloudinary(event.results.resultDocument.publicId, "raw");
      }
      event.results.resultDocument = { url: result.url, publicId: result.publicId };
    }
    await event.save();

    res.json({
      success: true,
      message: `Result ${type} uploaded successfully`,
      data: type === "image" ? event.results.resultImage : event.results.resultDocument,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get registered participants
// @route   GET /api/events/:id/participants
// @access  Private (Admin, Organizer)
export const getParticipants = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      "registeredParticipants.user",
      "name email phone department year studentId"
    );
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.json({
      success: true,
      count: event.registeredParticipants.length,
      data: event.registeredParticipants,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update participant status
// @route   PUT /api/events/:id/participants/:userId/status
// @access  Private (Admin, Organizer)
export const updateParticipantStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const participant = event.registeredParticipants.find(
      (p) => p.user.toString() === req.params.userId
    );
    if (!participant) {
      return res.status(404).json({
        success: false,
        message: "Participant not found",
      });
    }

    participant.status = status;
    await event.save();

    await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { "registeredEvents.$[elem].status": status } },
      { arrayFilters: [{ "elem.event": event._id }] }
    );

    res.json({
      success: true,
      message: "Participant status updated",
      data: participant,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get featured events
// @route   GET /api/events/featured
// @access  Public
export const getFeaturedEvents = async (req, res) => {
  try {
    const events = await Event.find({
      featured: true,
      status: { $in: ["upcoming", "registration_open"] },
    })
      .sort("-createdAt")
      .limit(5)
      .populate("organizers", "name email");

    res.json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get user's registered events
// @route   GET /api/events/my-events
// @access  Private
export const getMyEvents = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "registeredEvents.event",
      populate: { path: "organizers", select: "name email" },
    });

    res.json({
      success: true,
      count: user.registeredEvents.length,
      data: user.registeredEvents,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};