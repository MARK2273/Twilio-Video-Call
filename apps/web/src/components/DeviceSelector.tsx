import { useState, useEffect } from "react";
import { Select } from "@twilio-video-app/ui";
import { getMediaDevices, getStoredDevicePreferences, storeDevicePreferences } from "../lib/media";
import type { MediaDevices } from "../lib/media";

export function DeviceSelector() {
  const [devices, setDevices] = useState<MediaDevices>({
    audioInputs: [],
    videoInputs: [],
    audioOutputs: [],
  });
  const [selectedDevices, setSelectedDevices] = useState({
    audioInputId: "",
    videoInputId: "",
    audioOutputId: "",
  });

  useEffect(() => {
    loadDevices();
    loadStoredPreferences();
  }, []);

  const loadDevices = async () => {
    try {
      const mediaDevices = await getMediaDevices();
      setDevices(mediaDevices);
    } catch (error) {
      console.error("Failed to load media devices:", error);
    }
  };

  const loadStoredPreferences = () => {
    const preferences = getStoredDevicePreferences();
    setSelectedDevices(preferences);
  };

  const handleDeviceChange = (deviceType: keyof typeof selectedDevices, deviceId: string) => {
    const newSelection = { ...selectedDevices, [deviceType]: deviceId };
    setSelectedDevices(newSelection);
    storeDevicePreferences(
      newSelection.audioInputId,
      newSelection.videoInputId,
      newSelection.audioOutputId
    );
  };

  return (
    <div className="space-y-4">
      <h3 className="text-white text-sm font-medium">Device Settings</h3>
      
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-300 mb-1">
            Microphone
          </label>
          <Select
            value={selectedDevices.audioInputId}
            onChange={(value) => handleDeviceChange("audioInputId", value)}
            options={[
              { value: "", label: "Default Microphone" },
              ...devices.audioInputs.map(device => ({
                value: device.deviceId,
                label: device.label,
              })),
            ]}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-xs text-gray-300 mb-1">
            Camera
          </label>
          <Select
            value={selectedDevices.videoInputId}
            onChange={(value) => handleDeviceChange("videoInputId", value)}
            options={[
              { value: "", label: "Default Camera" },
              ...devices.videoInputs.map(device => ({
                value: device.deviceId,
                label: device.label,
              })),
            ]}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-xs text-gray-300 mb-1">
            Speaker
          </label>
          <Select
            value={selectedDevices.audioOutputId}
            onChange={(value) => handleDeviceChange("audioOutputId", value)}
            options={[
              { value: "", label: "Default Speaker" },
              ...devices.audioOutputs.map(device => ({
                value: device.deviceId,
                label: device.label,
              })),
            ]}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
