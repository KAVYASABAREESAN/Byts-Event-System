import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

export const sendEmail = async (options) => {
  try {
    const message = {
      from: `College Events <${process.env.EMAIL_USER}>`,
      to: options.email,
      subject: options.subject,
      html: options.html || options.message,
    };

    const info = await transporter.sendMail(message);
    console.log("Email sent: ", info.messageId);
    return info;
  } catch (error) {
    console.error("Email error: ", error);
    throw error;
  }
};

export const emailTemplates = {
  registrationSuccess: (eventTitle, eventDate, venue) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Registration Successful!</h2>
      <p>You have successfully registered for the following event:</p>
      <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #1f2937;">${eventTitle}</h3>
        <p><strong>Date:</strong> ${new Date(eventDate).toLocaleDateString()}</p>
        <p><strong>Venue:</strong> ${venue}</p>
      </div>
      <p>You will receive further updates about this event.</p>
      <p style="color: #6b7280; font-size: 14px;">Thank you for participating!</p>
    </div>
  `,

  eventUpdate: (eventTitle, updateMessage) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Event Update</h2>
      <p>There's an update for the event: <strong>${eventTitle}</strong></p>
      <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
        <p style="margin: 0;">${updateMessage}</p>
      </div>
      <p style="color: #6b7280; font-size: 14px;">Stay tuned for more updates!</p>
    </div>
  `,

  resultPublished: (eventTitle, position, prize) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #059669;">🎉 Results Published!</h2>
      <p>The results for <strong>${eventTitle}</strong> have been announced!</p>
      ${position ? `
        <div style="background-color: #d1fae5; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
          <h3 style="margin-top: 0; color: #065f46;">Congratulations! 🏆</h3>
          <p style="font-size: 18px; margin: 10px 0;">You secured <strong>${position}</strong> position!</p>
          ${prize ? `<p style="font-size: 16px; color: #047857;">Prize: ${prize}</p>` : ''}
        </div>
      ` : `
        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p>Check out the complete results on the platform.</p>
        </div>
      `}
      <p style="color: #6b7280; font-size: 14px;">Thank you for participating!</p>
    </div>
  `,

  eventReminder: (eventTitle, eventDate, venue, daysLeft) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #dc2626;">⏰ Event Reminder</h2>
      <p>Just ${daysLeft} day(s) left for your registered event!</p>
      <div style="background-color: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
        <h3 style="margin-top: 0; color: #991b1b;">${eventTitle}</h3>
        <p><strong>Date:</strong> ${new Date(eventDate).toLocaleDateString()}</p>
        <p><strong>Venue:</strong> ${venue}</p>
      </div>
      <p>Make sure you're prepared and mark your calendar!</p>
      <p style="color: #6b7280; font-size: 14px;">See you at the event!</p>
    </div>
  `,
};