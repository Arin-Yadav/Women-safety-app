import express from "express";
import Message from "../models/messages.models.js";
import Room from "../models/rooms.models.js";
// import User from "../models/user.js";
// import { sendSosEmail } from "../helpers/sendSosEmail.js";

const router = express.Router();

// router.post("/sos/alert", async (req, res) => {
//   try {
//     const { roomId, message } = req.body;

//     if (!roomId || !message?.userId || !message?.lat || !message?.lng) {
//       return res.status(400).json({
//         success: false,
//         message: "roomId, userId, lat and lng are required",
//       });
//     }

//     let savedMessage = await Message.create({
//       room: roomId,
//       sender: message.userId,
//       type: "location",
//       lat: message.lat,
//       lng: message.lng,
//     });

//     savedMessage = await savedMessage.populate("sender", "username fullName");

//     const room = await Room.findById(roomId).populate(
//       "roomMembers",
//       "email username fullName",
//     );

//     const senderUser = await User.findById(message.userId).select(
//       "username fullName email",
//     );

//     const registeredEmails = room.roomMembers
//       .filter((member) => member._id.toString() !== message.userId)
//       .map((member) => member.email)
//       .filter(Boolean);

//     const emergencyEmails =
//       room.emergencyEmails?.map((item) => item.email).filter(Boolean) || [];

//     const emails = [...new Set([...registeredEmails, ...emergencyEmails])];

//     if (emails.length > 0) {
//       await sendSosEmail({
//         to: emails,
//         senderName: senderUser?.fullName || senderUser?.username || "Someone",
//         lat: message.lat,
//         lng: message.lng,
//       });
//     }

//     res.status(200).json({
//       success: true,
//       message: savedMessage,
//       emailsSentTo: emails,
//     });
//   } catch (error) {
//     console.error("SOS Error:", error);

//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// });

router.post("/alert", async (req, res) => {
  try {
    const { lat, lng } = req.body;
    const userId = req.user.id ?? req.user._id ?? req.user.userId;
    // console.log(userId)

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Could not identify the authenticated user.",
      });
    }

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required.",
      });
    }

    const rooms = await Room.find({
      createdBy: userId,
      roomType: "private",
    }).select("_id");

    // console.log(rooms);

    if (rooms.length === 0) {
      return res.status(409).json({
        success: false,
        message: "Create a private group with trusted contacts first.",
      });
    }

    const savedMessages = await Message.insertMany(
      rooms.map((room) => ({
        room: room._id,
        sender: userId,
        type: "location",
        lat,
        lng,
      })),
    );

    // console.log(savedMessages)

    return res.status(201).json({
      success: true,
      roomsNotified: savedMessages.length,
      messages: savedMessages,
    });
  } catch (error) {
    console.error("SOS Error:", error);

    return res.status(500).json({
      success: false,
      message: "The SOS could not be saved.",
    });
  }
});

export default router;
