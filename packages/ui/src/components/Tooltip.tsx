import { Fragment } from "react";
import { Transition } from "@headlessui/react";

export interface TooltipProps {
  children: React.ReactNode;
  content: string;
  hotkey?: string;
  side?: "top" | "bottom" | "left" | "right";
}

export function Tooltip({ children, content, hotkey, side = "top" }: TooltipProps) {
  return (
    <div className="relative group">
      {children}
      <Transition
        as={Fragment}
        enter="transition-opacity duration-200"
        enterFrom="opacity-0"
        enterTo="opacity-100"
        leave="transition-opacity duration-150"
        leaveFrom="opacity-100"
        leaveTo="opacity-0"
        show={false}
      >
        <div
          className={`absolute z-50 px-2 py-1 text-xs text-white bg-gray-900 rounded shadow-lg pointer-events-none whitespace-nowrap group-hover:opacity-100 opacity-0 transition-opacity duration-200 ${
            side === "top" ? "bottom-full mb-2 left-1/2 transform -translate-x-1/2" :
            side === "bottom" ? "top-full mt-2 left-1/2 transform -translate-x-1/2" :
            side === "left" ? "right-full mr-2 top-1/2 transform -translate-y-1/2" :
            "left-full ml-2 top-1/2 transform -translate-y-1/2"
          }`}
        >
          {content}
          {hotkey && (
            <span className="ml-2 px-1 py-0.5 text-xs bg-gray-700 rounded">
              {hotkey}
            </span>
          )}
        </div>
      </Transition>
    </div>
  );
}
