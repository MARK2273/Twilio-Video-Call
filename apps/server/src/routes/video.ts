import { Router } from "express";
import { z } from "zod";
import AccessToken, {  VideoGrant } from "twilio/lib/jwt/AccessToken";
// import VideoGrant from "twilio/lib/jwt/AccessToken/VideoGrant";
import { env } from "../env";
import { logger } from "../logger";
import type { TokenRequest, TokenResponse, ErrorResponse } from "../types";

// Initialize Twilio client for recording
const twilioClient = require("twilio")(env.TWILIO_API_KEY_SID, env.TWILIO_API_KEY_SECRET, {
  accountSid: env.TWILIO_ACCOUNT_SID,
});

const router = Router();

const tokenRequestSchema = z.object({
  identity: z.string().min(1, "Identity is required").max(50, "Identity too long"),
  room: z.string().min(1, "Room name is required").max(50, "Room name too long"),
  ttlMinutes: z.number().min(1).max(1440).optional().default(120), // Max 24 hours
});

const recordingRequestSchema = z.object({
  roomName: z.string().min(1, "Room name is required"),
  recordingMode: z.enum(["audio-video", "audio-only"]).optional().default("audio-video"),
});

// Rate limiting map (in production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  
  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  
  record.count++;
  return true;
}

router.post("/token", (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress || "unknown";
  
  try {
    // Rate limiting
    if (!checkRateLimit(clientIp)) {
      logger.warn({ ip: clientIp }, "Rate limit exceeded for token request");
      return res.status(429).json({
        error: "Too Many Requests",
        message: "Rate limit exceeded. Please try again later.",
      } as ErrorResponse);
    }

    // Validate request body
    const validation = tokenRequestSchema.safeParse(req.body);
    if (!validation.success) {
      logger.warn({ errors: validation.error.errors }, "Invalid token request");
      return res.status(400).json({
        error: "Bad Request",
        message: "Invalid request data",
        details: validation.error.errors,
      } as ErrorResponse);
    }

    const { identity, room, ttlMinutes } = validation.data;

    // Create Twilio Access Token
    const token = new AccessToken(
      env.TWILIO_ACCOUNT_SID,
      env.TWILIO_API_KEY_SID,
      env.TWILIO_API_KEY_SECRET,
      { 
        identity: identity,
        ttl: ttlMinutes * 60 // Convert to seconds
      }
    );

    // Create Video Grant
    const videoGrant = new VideoGrant({
      room: room,
    });

    // Add grant to token
    token.addGrant(videoGrant);

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

    const response: TokenResponse = {
      token: token.toJwt(),
      identity,
      room,
      expiresAt,
    };

    logger.info({ identity, room, ttlMinutes, ip: clientIp }, "Token generated successfully");

    res.json(response);
  } catch (error) {
    logger.error({ error, ip: clientIp }, "Error generating token");
    res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to generate access token",
    } as ErrorResponse);
  }
});

// Start recording a video call
router.post("/recording/start", async (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress || "unknown";
  
  try {
    // Rate limiting
    if (!checkRateLimit(clientIp)) {
      logger.warn({ ip: clientIp }, "Rate limit exceeded for recording start request");
      return res.status(429).json({
        error: "Too Many Requests",
        message: "Rate limit exceeded. Please try again later.",
      } as ErrorResponse);
    }

    // Validate request body
    const validation = recordingRequestSchema.safeParse(req.body);
    if (!validation.success) {
      logger.warn({ errors: validation.error.errors }, "Invalid recording start request");
      return res.status(400).json({
        error: "Bad Request",
        message: "Invalid request data",
        details: validation.error.errors,
      } as ErrorResponse);
    }

    const { roomName, recordingMode } = validation.data;

    // Start recording using Twilio Video API
    const recording = await twilioClient.video.recordings.create({
      roomSid: roomName, // This should be the actual room SID, not room name
      recordingMode: recordingMode,
      statusCallback: `http://localhost:4000/api/video/recording/status`,
      statusCallbackEvent: ['completed', 'failed'],
    });

    logger.info({ roomName, recordingSid: recording.sid, mode: recordingMode, ip: clientIp }, "Recording started successfully");

    res.json({
      success: true,
      recordingSid: recording.sid,
      status: recording.status,
      message: "Recording started successfully",
    });

  } catch (error) {
    logger.error({ error, roomName: req.body.roomName, ip: clientIp }, "Error starting recording");
    
    // Handle specific Twilio errors
    if (error && typeof error === 'object' && 'code' in error && error.code === 20404) {
      return res.status(404).json({
        error: "Room Not Found",
        message: "The specified room does not exist or is not active",
      } as ErrorResponse);
    }
    
    res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to start recording",
    } as ErrorResponse);
  }
});

// Stop recording a video call
router.post("/recording/stop", async (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress || "unknown";
  
  try {
    // Rate limiting
    if (!checkRateLimit(clientIp)) {
      logger.warn({ ip: clientIp }, "Rate limit exceeded for recording stop request");
      return res.status(429).json({
        error: "Too Many Requests",
        message: "Rate limit exceeded. Please try again later.",
      } as ErrorResponse);
    }

    const { recordingSid } = req.body;
    
    if (!recordingSid) {
      return res.status(400).json({
        error: "Bad Request",
        message: "Recording SID is required",
      } as ErrorResponse);
    }

    // Stop recording using Twilio Video API
    const recording = await twilioClient.video.recordings(recordingSid).update({
      status: 'stopped'
    });

    logger.info({ recordingSid, status: recording.status, ip: clientIp }, "Recording stopped successfully");

    res.json({
      success: true,
      recordingSid: recording.sid,
      status: recording.status,
      message: "Recording stopped successfully",
    });

  } catch (error) {
    logger.error({ error, recordingSid: req.body.recordingSid, ip: clientIp }, "Error stopping recording");
    
    if (error && typeof error === 'object' && 'code' in error && error.code === 20404) {
      return res.status(404).json({
        error: "Recording Not Found",
        message: "The specified recording does not exist",
      } as ErrorResponse);
    }
    
    res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to stop recording",
    } as ErrorResponse);
  }
});

// Get recording status
router.get("/recording/:recordingSid", async (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress || "unknown";
  const { recordingSid } = req.params;
  
  try {
    // Rate limiting
    if (!checkRateLimit(clientIp)) {
      logger.warn({ ip: clientIp }, "Rate limit exceeded for recording status request");
      return res.status(429).json({
        error: "Too Many Requests",
        message: "Rate limit exceeded. Please try again later.",
      } as ErrorResponse);
    }

    // Get recording details from Twilio
    const recording = await twilioClient.video.recordings(recordingSid).fetch();

    logger.info({ recordingSid, status: recording.status, ip: clientIp }, "Recording status retrieved");

    res.json({
      success: true,
      recording: {
        sid: recording.sid,
        status: recording.status,
        duration: recording.duration,
        startTime: recording.startTime,
        endTime: recording.endTime,
        url: recording.url,
        size: recording.size,
        type: recording.type,
        containerFormat: recording.containerFormat,
        codec: recording.codec,
        trackNames: recording.trackNames,
      },
    });

  } catch (error) {
    logger.error({ error, recordingSid, ip: clientIp }, "Error getting recording status");
    
    if (error && typeof error === 'object' && 'code' in error && error.code === 20404) {
      return res.status(404).json({
        error: "Recording Not Found",
        message: "The specified recording does not exist",
      } as ErrorResponse);
    }
    
    res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to get recording status",
    } as ErrorResponse);
  }
});

// Recording status callback (webhook)
router.post("/recording/status", (req, res) => {
  const { RecordingSid, RecordingStatus, RecordingUrl, RecordingDuration, ErrorCode } = req.body;
  
  logger.info({ 
    recordingSid: RecordingSid, 
    status: RecordingStatus, 
    url: RecordingUrl, 
    duration: RecordingDuration,
    errorCode: ErrorCode 
  }, "Recording status callback received");

  // Here you could implement additional logic like:
  // - Storing recording metadata in database
  // - Sending notifications to participants
  // - Processing the recording file
  
  res.status(200).send('OK');
});

export { router as videoRouter };
