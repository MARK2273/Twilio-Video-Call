import { forwardRef } from "react";
import { Button, type ButtonProps } from "./Button";
import { Tooltip } from "./Tooltip";

export interface IconButtonProps extends Omit<ButtonProps, "size"> {
  icon: React.ReactNode;
  tooltip?: string;
  pressed?: boolean;
  hotkey?: string;
}

const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon, tooltip, pressed, hotkey, className, ...props }, ref) => {
    const button = (
      <Button
        ref={ref}
        size="icon"
        variant={pressed ? "default" : "ghost"}
        className={className}
        aria-pressed={pressed}
        {...props}
      >
        {icon}
      </Button>
    );

    if (tooltip) {
      return (
        <Tooltip content={tooltip} hotkey={hotkey}>
          {button}
        </Tooltip>
      );
    }

    return button;
  }
);
IconButton.displayName = "IconButton";

export { IconButton };
