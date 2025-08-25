import { createLocalTracks, createLocalVideoTrack, createLocalAudioTrack, LocalTrack } from "twilio-video";

export interface MediaDevice {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
}

export interface MediaDevices {
  audioInputs: MediaDevice[];
  videoInputs: MediaDevice[];
  audioOutputs: MediaDevice[];
}

export async function getMediaDevices(): Promise<MediaDevices> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    
    return {
      audioInputs: devices
        .filter(device => device.kind === "audioinput")
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Microphone ${device.deviceId.slice(0, 8)}`,
          kind: device.kind,
        })),
      videoInputs: devices
        .filter(device => device.kind === "videoinput")
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${device.deviceId.slice(0, 8)}`,
          kind: device.kind,
        })),
      audioOutputs: devices
        .filter(device => device.kind === "audiooutput")
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Speaker ${device.deviceId.slice(0, 8)}`,
          kind: device.kind,
        })),
    };
  } catch (error) {
    console.error("Failed to enumerate media devices:", error);
    return {
      audioInputs: [],
      videoInputs: [],
      audioOutputs: [],
    };
  }
}

export async function createPreviewTracks(
  audioDeviceId?: string,
  videoDeviceId?: string
): Promise<LocalTrack[]> {
  try {
    const tracks = await createLocalTracks({
      audio: audioDeviceId ? { deviceId: audioDeviceId } : true,
      video: videoDeviceId ? { deviceId: videoDeviceId, width: 640, height: 480 } : { width: 640, height: 480 },
    });
    
    return tracks;
  } catch (error) {
    console.error("Failed to create preview tracks:", error);
    throw error;
  }
}

export async function createAudioTrack(deviceId?: string) {
  try {
    return await createLocalAudioTrack({
      deviceId,
    });
  } catch (error) {
    console.error("Failed to create audio track:", error);
    throw error;
  }
}

export async function createVideoTrack(deviceId?: string) {
  try {
    return await createLocalVideoTrack({
      deviceId,
      width: 640,
      height: 480,
    });
  } catch (error) {
    console.error("Failed to create video track:", error);
    throw error;
  }
}

export async function startScreenShare(): Promise<LocalTrack | null> {
  try {
    if (!navigator.mediaDevices.getDisplayMedia) {
      throw new Error("Screen sharing is not supported in this browser");
    }

    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 30 },
      },
      audio: false,
    });

    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) {
      throw new Error("No video track found in screen share stream");
    }

    // Create Twilio video track from MediaStreamTrack
    const twilioTrack = await createLocalVideoTrack({
      track: videoTrack,
    });

    return twilioTrack;
  } catch (error) {
    console.error("Failed to start screen share:", error);
    return null;
  }
}

export function stopScreenShare(track: LocalTrack) {
  if (track) {
    track.stop();
  }
}

export function stopAllTracks(tracks: LocalTrack[]) {
  tracks.forEach(track => {
    track.stop();
  });
}

export async function requestMediaPermissions(): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });
    
    // Stop the tracks immediately as we just needed permissions
    stream.getTracks().forEach(track => track.stop());
    
    return true;
  } catch (error) {
    console.error("Failed to get media permissions:", error);
    return false;
  }
}

export function getStoredDevicePreferences() {
  return {
    audioInputId: localStorage.getItem("twilio-audio-input") || "",
    videoInputId: localStorage.getItem("twilio-video-input") || "",
    audioOutputId: localStorage.getItem("twilio-audio-output") || "",
  };
}

export function storeDevicePreferences(
  audioInputId: string,
  videoInputId: string,
  audioOutputId: string
) {
  localStorage.setItem("twilio-audio-input", audioInputId);
  localStorage.setItem("twilio-video-input", videoInputId);
  localStorage.setItem("twilio-audio-output", audioOutputId);
}

export function getStoredUserPreferences() {
  return {
    displayName: localStorage.getItem("twilio-display-name") || "",
    lastRoom: localStorage.getItem("twilio-last-room") || "",
  };
}

export function storeUserPreferences(displayName: string, roomName: string) {
  localStorage.setItem("twilio-display-name", displayName);
  localStorage.setItem("twilio-last-room", roomName);
}
