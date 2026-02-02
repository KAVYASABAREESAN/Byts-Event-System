import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import connectDB from "./config/database.js";

dotenv.config();

connectDB();

const createAdminUser = async () => {
  try {
    const adminExists = await User.findOne({ role: "admin" });

    if (adminExists) {
      console.log("Admin user already exists!");
      console.log("Email:", adminExists.email);
      process.exit(0);
    }

    const admin = await User.create({
      name: "Admin User",
      email: "admin@college.edu",
      password: "admin123", 
      role: "admin",
      department: "Administration",
      phone: "9999999999",
      isActive: true,
    });

    console.log("╔═══════════════════════════════════════════════════════╗");
    console.log("║                                                       ║");
    console.log("║   Admin User Created Successfully!                    ║");
    console.log("║                                                       ║");
    console.log("║   Email: admin@college.edu                            ║");
    console.log("║   Password: admin123                                  ║");
    console.log("║                                                       ║");
    console.log("║   ⚠️  IMPORTANT: Change password after first login!   ║");
    console.log("║                                                       ║");
    console.log("╚═══════════════════════════════════════════════════════╝");

    process.exit(0);
  } catch (error) {
    console.error("Error creating admin user:", error);
    process.exit(1);
  }
};

createAdminUser();