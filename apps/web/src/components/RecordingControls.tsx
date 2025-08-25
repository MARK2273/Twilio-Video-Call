import React, { useState, useCallback } from 'react';
import { useRoomStore } from '../state/useRoomStore';
import { startRecording, stopRecording, formatRecordingDuration } from '../lib/recording';
import { Button } from '@twilio-video-app/ui';
import { Record, Square, Clock, Download } from 'lucide-react';
import toast from 'react-hot-toast';

export function RecordingControls() {
  const { room, isRecording, recordingSid, recordingStartTime, setRecording } = useRoomStore();
  const [isLoading, setIsLoading] = useState(false);

  const handleStartRecording = useCallback(async () => {
    if (!room) {
      toast.error('No active room');
      return;
    }

    setIsLoading(true);
    try {
      const response = await startRecording({
        roomName: room.sid, // Use room SID for Twilio API
        recordingMode: 'audio-video'
      });

      setRecording({
        isRecording: true,
        recordingSid: response.recordingSid,
        recordingStartTime: new Date()
      });

      toast.success('Recording started successfully');
    } catch (error) {
      console.error('Failed to start recording:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to start recording');
    } finally {
      setIsLoading(false);
    }
  }, [room, setRecording]);

  const handleStopRecording = useCallback(async () => {
    if (!recordingSid) {
      toast.error('No active recording');
      return;
    }

    setIsLoading(true);
    try {
      const response = await stopRecording({
        recordingSid
      });

      setRecording({
        isRecording: false,
        recordingSid: null,
        recordingStartTime: null
      });

      toast.success('Recording stopped successfully');
    } catch (error) {
      console.error('Failed to stop recording:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to stop recording');
    } finally {
      setIsLoading(false);
    }
  }, [recordingSid, setRecording]);

  const getRecordingDuration = () => {
    if (!recordingStartTime) return '00:00';
    
    const duration = Math.floor((Date.now() - recordingStartTime.getTime()) / 1000);
    return formatRecordingDuration(duration);
  };

  if (!room) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg">
      {/* Recording Status */}
      <div className="flex items-center gap-2">
        {isRecording ? (
          <>
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
            <span className="text-red-400 text-sm font-medium">Recording</span>
          </>
        ) : (
          <>
            <div className="w-3 h-3 bg-gray-500 rounded-full" />
            <span className="text-gray-400 text-sm">Not Recording</span>
          </>
        )}
      </div>

      {/* Recording Duration */}
      {isRecording && recordingStartTime && (
        <div className="flex items-center gap-1 text-gray-300">
          <Clock className="w-4 h-4" />
          <span className="text-sm font-mono">{getRecordingDuration()}</span>
        </div>
      )}

      {/* Recording Controls */}
      <div className="flex items-center gap-2">
        {!isRecording ? (
          <Button
            onClick={handleStartRecording}
            disabled={isLoading}
            variant="danger"
            size="sm"
            className="flex items-center gap-2"
          >
            <Record className="w-4 h-4" />
            {isLoading ? 'Starting...' : 'Start Recording'}
          </Button>
        ) : (
          <Button
            onClick={handleStopRecording}
            disabled={isLoading}
            variant="secondary"
            size="sm"
            className="flex items-center gap-2"
          >
            <Square className="w-4 h-4" />
            {isLoading ? 'Stopping...' : 'Stop Recording'}
          </Button>
        )}
      </div>

      {/* Recording Info */}
      {recordingSid && (
        <div className="text-xs text-gray-400">
          ID: {recordingSid.slice(0, 8)}...
        </div>
      )}
    </div>
  );
}
