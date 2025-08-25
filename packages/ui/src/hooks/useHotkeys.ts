import { useEffect } from "react";

export interface HotkeyConfig {
  key: string;
  callback: () => void;
  preventDefault?: boolean;
  enabled?: boolean;
}

export function useHotkeys(hotkeys: HotkeyConfig[]) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      for (const hotkey of hotkeys) {
        if (hotkey.enabled === false) continue;
        
        const key = event.key.toLowerCase();
        const hotkeyKey = hotkey.key.toLowerCase();
        
        if (key === hotkeyKey || key === hotkeyKey.toLowerCase()) {
          if (hotkey.preventDefault !== false) {
            event.preventDefault();
          }
          hotkey.callback();
          break;
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [hotkeys]);
}

export function useHotkey(
  key: string, 
  callback: () => void, 
  options: { preventDefault?: boolean; enabled?: boolean } = {}
) {
  useHotkeys([{ key, callback, ...options }]);
}
