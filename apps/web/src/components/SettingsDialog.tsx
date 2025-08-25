import { Fragment } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { X } from "lucide-react";
import { IconButton } from "@twilio-video-app/ui";
import { DeviceSelector } from "./DeviceSelector";

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-gray-800 p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <Dialog.Title className="text-lg font-medium text-white">
                    Settings
                  </Dialog.Title>
                  <IconButton
                    icon={<X className="w-5 h-5" />}
                    onClick={onClose}
                    variant="ghost"
                  />
                </div>

                <div className="space-y-6">
                  <DeviceSelector />
                  
                  <div className="pt-4 border-t border-gray-700">
                    <h3 className="text-white text-sm font-medium mb-2">
                      About
                    </h3>
                    <p className="text-gray-400 text-sm">
                      Twilio Video Call App v1.0.0
                    </p>
                    <p className="text-gray-400 text-xs mt-1">
                      Built with React, TypeScript, and Twilio Programmable Video
                    </p>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
