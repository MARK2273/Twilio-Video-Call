const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export interface StartRecordingRequest {
  roomName: string;
  recordingMode?: "audio-video" | "audio-only";
}

export interface StartRecordingResponse {
  success: boolean;
  recordingSid: string;
  status: string;
  message: string;
}

export interface StopRecordingRequest {
  recordingSid: string;
}

export interface StopRecordingResponse {
  success: boolean;
  recordingSid: string;
  status: string;
  message: string;
}

export interface RecordingStatus {
  sid: string;
  status: string;
  duration: number;
  startTime: string;
  endTime: string;
  url: string;
  size: number;
  type: string;
  containerFormat: string;
  codec: string;
  trackNames: string[];
}

export interface GetRecordingResponse {
  success: boolean;
  recording: RecordingStatus;
}

export async function startRecording(request: StartRecordingRequest): Promise<StartRecordingResponse> {
  const response = await fetch(`${API_BASE}/api/video/recording/start`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to start recording");
  }

  return response.json();
}

export async function stopRecording(request: StopRecordingRequest): Promise<StopRecordingResponse> {
  const response = await fetch(`${API_BASE}/api/video/recording/stop`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to stop recording");
  }

  return response.json();
}

export async function getRecordingStatus(recordingSid: string): Promise<GetRecordingResponse> {
  const response = await fetch(`${API_BASE}/api/video/recording/${recordingSid}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to get recording status");
  }

  return response.json();
}

export function formatRecordingDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
