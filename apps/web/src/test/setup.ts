import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock Twilio Video SDK
vi.mock("twilio-video", () => ({
  connect: vi.fn(),
  createLocalTracks: vi.fn(),
  createLocalVideoTrack: vi.fn(),
  createLocalAudioTrack: vi.fn(),
  LocalDataTrack: vi.fn(),
}));

// Mock MediaDevices API
Object.defineProperty(window, "navigator", {
  value: {
    mediaDevices: {
      getUserMedia: vi.fn(),
      enumerateDevices: vi.fn(),
      getDisplayMedia: vi.fn(),
    },
  },
  writable: true,
});

// Mock localStorage
Object.defineProperty(window, "localStorage", {
  value: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  },
  writable: true,
});
