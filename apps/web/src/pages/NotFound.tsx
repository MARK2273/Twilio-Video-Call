import { Link } from "react-router-dom";
import { Button } from "@twilio-video-app/ui";
import { Home, Video } from "lucide-react";

export function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <Video className="w-24 h-24 text-gray-400 mx-auto mb-4" />
          <h1 className="text-6xl font-bold text-gray-900 mb-2">404</h1>
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">
            Page Not Found
          </h2>
          <p className="text-gray-600 mb-8">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>
        
        <div className="space-y-4">
          <Link to="/">
            <Button className="w-full" size="lg">
              <Home className="w-5 h-5 mr-2" />
              Go to Lobby
            </Button>
          </Link>
          
          <p className="text-sm text-gray-500">
            Return to the lobby to join or create a video call room.
          </p>
        </div>
      </div>
    </div>
  );
}
