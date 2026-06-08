const express = require("express");
const router = express.Router();
const User = require("../models/User");
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",

  auth: {
    user: process.env.EMAIL,
    pass: process.env.APP_PASSWORD
  }
});

router.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;

    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();
    let user = await User.findOne({ email });

    if (!user) {
      user = new User({ email });
    }

    user.otp = otp;

    user.otpExpire =
      new Date(Date.now() + 5 * 60 * 1000);

    await user.save();

    await transporter.sendMail({
      from: process.env.EMAIL,
      to: email,
      subject: "Email Verification OTP",

      html: `
      <h2>Your OTP is:</h2>
      <h1>${otp}</h1>
      <p>Valid for 5 minutes</p>
      `
    });

    console.log("sucess");

    res.json({
      success: true,
      message: "OTP Sent"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.post("/verify-otp", async (req, res) => {

  try {

    const { email, otp } = req.body;

    const user =
      await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User Not Found"
      });
    }

    if (user.otp !== otp) {
      return res.status(400).json({
        message: "Wrong OTP"
      });
    }

    if (user.otpExpire < Date.now()) {
      return res.status(400).json({
        message: "OTP Expired"
      });
    }

    user.isVerified = true;

    user.otp = null;
    user.otpExpire = null;

    await user.save();

    res.json({
      success: true,
      message: "Email Verified"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;