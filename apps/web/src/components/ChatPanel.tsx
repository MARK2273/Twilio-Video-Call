import { useState, useRef, useEffect } from "react";
import { X, Send, Check, CheckCheck } from "lucide-react";
import { IconButton, Input, Button } from "@twilio-video-app/ui";
import { useRoomStore } from "../state/useRoomStore";
import { sendChatMessage } from "../lib/twilio";
import { formatTimestamp } from "../lib/format";

interface ChatPanelProps {
  dataTrack: any;
  onClose: () => void;
}

export function ChatPanel({ dataTrack, onClose }: ChatPanelProps) {
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { chatMessages, identity, addChatMessage, markMessageDelivered } = useRoomStore();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Focus input when panel opens
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSendMessage = () => {
    if (!message.trim() || !dataTrack) return;

    const success = sendChatMessage(dataTrack, message.trim());
    
    if (success) {
      // Add message to local state
      addChatMessage({
        text: message.trim(),
        sender: identity,
      });

      setMessage("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h2 className="text-lg font-semibold text-white">Chat</h2>
        <IconButton
          icon={<X className="w-5 h-5" />}
          onClick={onClose}
          variant="ghost"
        />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatMessages.length === 0 ? (
          <div className="text-center text-gray-400 mt-8">
            <p>No messages yet</p>
            <p className="text-sm mt-1">Start the conversation!</p>
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.sender === identity ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg ${
                  msg.sender === identity
                    ? "bg-blue-600 text-white"
                    : "bg-gray-700 text-gray-100"
                }`}
              >
                {msg.sender !== identity && (
                  <div className="text-xs text-gray-300 mb-1 font-medium">
                    {msg.sender}
                  </div>
                )}
                
                <div className="text-sm">{msg.text}</div>
                
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs opacity-75">
                    {formatTimestamp(msg.timestamp)}
                  </span>
                  
                  {msg.sender === identity && (
                    <div className="ml-2">
                      {msg.delivered ? (
                        <CheckCheck className="w-3 h-3 text-green-400" />
                      ) : (
                        <Check className="w-3 h-3 opacity-50" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex space-x-2">
          <Input
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="flex-1"
            maxLength={500}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim()}
            size="icon"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        
        {isTyping && (
          <div className="text-xs text-gray-400 mt-2">
            Someone is typing...
          </div>
        )}
      </div>
    </div>
  );
}
