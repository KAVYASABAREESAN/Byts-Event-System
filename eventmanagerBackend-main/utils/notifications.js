import Notification from "../models/Notification.js";
import User from "../models/User.js";
import Event from "../models/Event.js";
import { sendEmail, emailTemplates } from "./email.js";

export const createNotification = async (
  recipientId,
  type,
  title,
  message,
  eventId = null,
  link = null
) => {
  try {
    const notification = await Notification.create({
      recipient: recipientId,
      event: eventId,
      type,
      title,
      message,
      link,
    });

    return notification;
  } catch (error) {
    console.error("Error creating notification:", error);
    throw error;
  }
};

export const createBulkNotifications = async (
  recipientIds,
  type,
  title,
  message,
  eventId = null,
  link = null
) => {
  try {
    const notifications = recipientIds.map((recipientId) => ({
      recipient: recipientId,
      event: eventId,
      type,
      title,
      message,
      link,
    }));

    await Notification.insertMany(notifications);
    return true;
  } catch (error) {
    console.error("Error creating bulk notifications:", error);
    throw error;
  }
};
export const notifyEventParticipants = async (
  eventId,
  type,
  title,
  message,
  sendEmailNotification = false,
  emailTemplate = null
) => {
  try {
    const event = await Event.findById(eventId).populate(
      "registeredParticipants.user"
    );

    if (!event) {
      throw new Error("Event not found");
    }

    const participantIds = event.registeredParticipants.map((p) => p.user._id);
    await createBulkNotifications(
      participantIds,
      type,
      title,
      message,
      eventId
    );
    if (sendEmailNotification && emailTemplate) {
      const emailPromises = event.registeredParticipants.map((participant) => {
        return sendEmail({
          email: participant.user.email,
          subject: title,
          html: emailTemplate,
        }).catch((err) => console.error(`Email failed for ${participant.user.email}:`, err));
      });

      await Promise.allSettled(emailPromises);
    }

    return true;
  } catch (error) {
    console.error("Error notifying event participants:", error);
    throw error;
  }
};
export const sendEventReminders = async () => {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const dayAfter = new Date(tomorrow);
    dayAfter.setDate(dayAfter.getDate() + 1);
    const upcomingEvents = await Event.find({
      startDate: {
        $gte: tomorrow,
        $lt: dayAfter,
      },
      status: { $in: ["upcoming", "registration_closed"] },
    }).populate("registeredParticipants.user");

    for (const event of upcomingEvents) {
      const participantIds = event.registeredParticipants.map(
        (p) => p.user._id
      );

      const title = `Reminder: ${event.title} starts tomorrow!`;
      const message = `Don't forget! ${event.title} is scheduled for tomorrow at ${event.venue}.`;
      await createBulkNotifications(
        participantIds,
        "event_reminder",
        title,
        message,
        event._id
      );
      const emailPromises = event.registeredParticipants.map((participant) => {
        return sendEmail({
          email: participant.user.email,
          subject: title,
          html: emailTemplates.eventReminder(
            event.title,
            event.startDate,
            event.venue,
            1
          ),
        }).catch((err) => console.error(`Email failed:`, err));
      });

      await Promise.allSettled(emailPromises);
    }

    console.log(`Sent reminders for ${upcomingEvents.length} events`);
  } catch (error) {
    console.error("Error sending event reminders:", error);
  }
};