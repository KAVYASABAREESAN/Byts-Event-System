import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      enum: [
        "CSE",
        "ECE",
        "EEE",
        "MECH",
        "CIVIL",
        "IT",
        "AIDS",
        "CSBS",
        "All",
      ],
    },
    category: {
      type: String,
      enum: [
        "Technical",
        "Cultural",
        "Sports",
        "Workshop",
        "Seminar",
        "Competition",
        "Fest",
        "Other",
      ],
      required: true,
    },
    eventType: {
      type: String,
      enum: ["online", "offline", "hybrid"],
      default: "offline",
    },
    venue: {
      type: String,
      required: function () {
        return this.eventType !== "online";
      },
    },
    onlineLink: {
      type: String,
      required: function () {
        return this.eventType !== "offline";
      },
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
    },
    registrationDeadline: {
      type: Date,
      required: [true, "Registration deadline is required"],
    },
    maxParticipants: {
      type: Number,
      default: 0,
    },
    currentParticipants: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: [
        "upcoming",
        "ongoing",
        "completed",
        "cancelled",
        "registration_open",
        "registration_closed",
      ],
      default: "upcoming",
    },
    poster: {
      url: String,
      publicId: String,
    },
    gallery: [
      {
        type: {
          type: String,
          enum: ["image", "video"],
        },
        url: String,
        publicId: String,
        caption: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    documents: [
      {
        name: String,
        url: String,
        publicId: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    audio: [
      {
        title: String,
        url: String,
        publicId: String,
        duration: Number,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    organizers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    coordinators: [
      {
        name: String,
        phone: String,
        email: String,
      },
    ],
    registeredParticipants: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        registeredAt: {
          type: Date,
          default: Date.now,
        },
        status: {
          type: String,
          enum: ["registered", "attended", "cancelled"],
          default: "registered",
        },
        teamName: String,
        teamMembers: [
          {
            name: String,
            email: String,
            phone: String,
          },
        ],
      },
    ],
    prizes: [
      {
        position: String,
        prize: String,
        amount: Number,
      },
    ],
    results: {
      published: {
        type: Boolean,
        default: false,
      },
      publishedAt: Date,
      winners: [
        {
          position: String,
          participant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
          teamName: String,
          prize: String,
        },
      ],
      resultDocument: {
        url: String,
        publicId: String,
      },
      resultImage: {
        url: String,
        publicId: String,
      },
    },
    tags: [String],
    isTeamEvent: {
      type: Boolean,
      default: false,
    },
    teamSize: {
      min: Number,
      max: Number,
    },
    registrationFee: {
      type: Number,
      default: 0,
    },
    rules: [String],
    eligibility: String,
    featured: {
      type: Boolean,
      default: false,
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);
eventSchema.index({ department: 1, status: 1 });
eventSchema.index({ startDate: 1 });
eventSchema.index({ category: 1 });
eventSchema.pre("save", function (next) {
  const now = new Date();
  
  if (this.status !== "cancelled") {
    if (now < this.registrationDeadline) {
      this.status = "registration_open";
    } else if (now >= this.registrationDeadline && now < this.startDate) {
      this.status = "registration_closed";
    } else if (now >= this.startDate && now <= this.endDate) {
      this.status = "ongoing";
    } else if (now > this.endDate) {
      this.status = "completed";
    }
  }
  
  next();
});

const Event = mongoose.model("Event", eventSchema);

export default Event;