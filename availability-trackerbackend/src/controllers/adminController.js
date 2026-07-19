import bcrypt from "bcryptjs";
import { DateTime } from "luxon";
import { prisma } from "../lib/prisma.js";
import { getWeekStart } from "../utils/time.js";
import { loadWeeklyAvailability, isAvailableBetween } from "../services/availabilityWeek.js";
import { v4 as uuidv4 } from "uuid";
import { isPastTime } from "../utils/time.js";
import { getRecommendations } from "../services/recommendation.js";

export async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      where: { role: "USER" },
      select: { id: true, name: true, email: true, timezone: true, createdAt: true, tags: true, description: true },
      orderBy: { name: "asc" },
    });
    res.json(users);
  } catch (e) {
    next(e);
  }
}

export async function listMentors(req, res, next) {
  try {
    const mentors = await prisma.user.findMany({
      where: { role: "MENTOR" },
      select: { id: true, name: true, email: true, timezone: true, createdAt: true, tags: true, description: true },
      orderBy: { name: "asc" },
    });
    res.json(mentors);
  } catch (e) {
    next(e);
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    if (!role || !["USER", "MENTOR"].includes(role)) {
      return res.status(400).json({ error: "Role must be USER or MENTOR" });
    }
    const existing = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (existing) {
      return res.status(409).json({ error: "Email already registered" });
    }
    const displayName = name?.trim() || email.trim().split("@")[0] || "User";
    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        id: uuidv4(),
        name: displayName,
        email: email.trim().toLowerCase(),
        password: hashed,
        role,
        timezone: "UTC",
      },
      select: { id: true, name: true, email: true, role: true, timezone: true, createdAt: true },
    });
    res.status(201).json(user);
  } catch (e) {
    next(e);
  }
}

export async function getAvailabilityForUser(req, res, next) {
  try {
    const { userId } = req.params;
    const { weekStart } = req.query;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const owner =
      user.role === "MENTOR"
        ? { userId: null, mentorId: userId, role: "MENTOR" }
        : { userId, mentorId: null, role: "USER" };

    const weekStartDate = weekStart ? new Date(weekStart) : getWeekStart(new Date());
    weekStartDate.setUTCHours(0, 0, 0, 0);

    const result = await loadWeeklyAvailability(owner, weekStartDate);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function updateMentorMetadata(req, res, next) {
  try {
    const { mentorId } = req.params;
    const { tags, description } = req.body;
    
    const mentor = await prisma.user.update({
      where: { id: mentorId },
      data: { tags: tags || [], description: description || "" },
      select: { id: true, name: true, tags: true, description: true }
    });
    res.json(mentor);
  } catch (e) {
    next(e);
  }
}

export async function recommendMentors(req, res, next) {
  try {
    const { userId, callType } = req.query;
    if (!userId || !callType) {
      return res.status(400).json({ error: "userId and callType required" });
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const recommendations = await getRecommendations(user, callType);
    res.json(recommendations);
  } catch (e) {
    next(e);
  }
}

export async function getMutualOverlappingSlots(req, res, next) {
  try {
    const { userId, mentorId } = req.params;
    const { startTime, endTime } = req.query;
    if (!startTime || !endTime) {
      return res.status(400).json({ error: "startTime and endTime required" });
    }

    const userAvailable = await isAvailableBetween({ userId, mentorId: null, role: "USER" }, startTime, endTime);
    const mentorAvailable = await isAvailableBetween({ userId: null, mentorId, role: "MENTOR" }, startTime, endTime);
    
    res.json({ overlap: userAvailable && mentorAvailable });
  } catch (e) {
    next(e);
  }
}

export async function scheduleMeeting(req, res, next) {
  try {
    const adminId = req.userId;
    const { title, userId, mentorId, callType, startTime, endTime, date, timezone } = req.body;

    if (!title?.trim() || !userId || !mentorId || !callType) {
      return res.status(400).json({ error: "title, userId, mentorId, callType are required" });
    }

    let start;
    let end;

    if (date && timezone && typeof startTime === "string" && typeof endTime === "string") {
      const startDt = DateTime.fromFormat(`${date} ${startTime}`, "dd-MM-yyyy HH:mm", { zone: timezone });
      const endDt = DateTime.fromFormat(`${date} ${endTime}`, "dd-MM-yyyy HH:mm", { zone: timezone });
      if (!startDt.isValid || !endDt.isValid) {
        return res.status(400).json({ error: "Invalid date or time." });
      }
      start = startDt.toJSDate();
      end = endDt.toJSDate();
    } else if (startTime && endTime) {
      start = new Date(startTime);
      end = new Date(endTime);
    } else {
      return res.status(400).json({ error: "Time parameters are required." });
    }

    if (start >= end) {
      return res.status(400).json({ error: "endTime must be after startTime" });
    }
    if (isPastTime(start)) {
      return res.status(400).json({ error: "Cannot schedule meeting in the past" });
    }

    const userAvailable = await isAvailableBetween({ userId, mentorId: null, role: "USER" }, start.toISOString(), end.toISOString());
    const mentorAvailable = await isAvailableBetween({ userId: null, mentorId, role: "MENTOR" }, start.toISOString(), end.toISOString());

    if (!userAvailable || !mentorAvailable) {
      return res.status(400).json({ error: "Overlap check failed. User and Mentor must both be available." });
    }

    const meeting = await prisma.meeting.create({
      data: {
        id: uuidv4(),
        adminId,
        userId,
        mentorId,
        callType,
        title: title.trim(),
        startTime: start,
        endTime: end,
        meetLink: null
      },
      include: {
        user: { select: { name: true, email: true } },
        mentor: { select: { name: true, email: true } },
      }
    });

    res.status(201).json(meeting);
  } catch (e) {
    next(e);
  }
}
