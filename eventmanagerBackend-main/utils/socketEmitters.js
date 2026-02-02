export const emitEventUpdate = (io, eventId, updateData) => {
  io.to(`event_${eventId}`).emit("eventUpdate", {
    eventId,
    type: "update",
    data: updateData,
    timestamp: new Date(),
  });
};
export const emitNewRegistration = (io, eventId, userData) => {
  io.to(`event_${eventId}`).emit("newRegistration", {
    eventId,
    user: userData,
    timestamp: new Date(),
  });
};
export const emitResultPublished = (io, eventId, results) => {
  io.to(`event_${eventId}`).emit("resultsPublished", {
    eventId,
    results,
    timestamp: new Date(),
  });
};
export const emitNotification = (io, userId, notification) => {
  io.to(`user_${userId}`).emit("notification", {
    notification,
    timestamp: new Date(),
  });
};
export const emitEventStatusChange = (io, eventId, oldStatus, newStatus) => {
  io.to(`event_${eventId}`).emit("statusChange", {
    eventId,
    oldStatus,
    newStatus,
    timestamp: new Date(),
  });
};
export const emitEventCancelled = (io, eventId, reason) => {
  io.to(`event_${eventId}`).emit("eventCancelled", {
    eventId,
    reason,
    timestamp: new Date(),
  });
};
export const emitEventDetailsChange = (io, eventId, changes) => {
  io.to(`event_${eventId}`).emit("eventDetailsChange", {
    eventId,
    changes,
    timestamp: new Date(),
  });
};
export const broadcastAnnouncement = (io, announcement) => {
  io.emit("announcement", {
    ...announcement,
    timestamp: new Date(),
  });
};