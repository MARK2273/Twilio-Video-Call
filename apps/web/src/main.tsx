import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "@twilio-video-app/ui/src/styles/tailwind.css";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "hsl(var(--color-card))",
            color: "hsl(var(--color-card-foreground))",
            border: "1px solid hsl(var(--color-border))",
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
