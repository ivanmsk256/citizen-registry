import { Input, type InputProps } from "antd";
import { forwardRef, useState, type ComponentRef } from "react";

function formatDigits(digits: string) {
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join(".");
}

export const CalendarDateInput = forwardRef<
  ComponentRef<typeof Input>,
  Omit<InputProps, "type">
>(function CalendarDateInput(
  { value, defaultValue, onChange, onKeyDown, ...props },
  ref,
) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value ?? uncontrolledValue;

  return (
    <Input
      autoComplete="off"
      placeholder="ДД.ММ.ГГГГ"
      {...props}
      ref={ref}
      type="text"
      inputMode="numeric"
      value={currentValue ?? ""}
      onChange={(event) => {
        const raw = event.target.value;
        const native = event.nativeEvent as InputEvent;
        let formatted = raw;

        if (!native.isComposing) {
          if (/^\d{1,8}$/.test(raw)) {
            formatted = formatDigits(raw);
          } else if (
            native.inputType === "insertText" &&
            /^\d{2}\.\d{2}\d$/.test(raw) &&
            event.target.selectionStart === raw.length &&
            raw.slice(0, -1) === currentValue
          ) {
            formatted = raw.slice(0, -1) + "." + raw.slice(-1);
          }
        }

        if (formatted !== raw) {
          const input = native.target;
          if (input instanceof HTMLInputElement) {
            const { selectionStart, selectionEnd, selectionDirection } = input;
            // Каждая граница выделения сдвигается на разделители, добавленные перед ней.
            const offset = (position: number) =>
              formatDigits(raw.slice(0, position).replaceAll(".", "")).length;
            input.value = formatted;
            if (selectionStart !== null && selectionEnd !== null)
              input.setSelectionRange(
                offset(selectionStart),
                offset(selectionEnd),
                selectionDirection ?? undefined,
              );
          }
          event.target.value = formatted;
        }

        if (value === undefined) setUncontrolledValue(formatted);
        onChange?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        )
          return;

        const input = event.currentTarget;
        const caret = input.selectionStart;
        if (
          caret === null ||
          caret !== input.selectionEnd ||
          !/^\d{2}\.\d{1,2}(?:\.\d{1,4})?$/.test(input.value)
        )
          return;

        // Браузер удаляет соседнюю цифру, а разделитель сохраняется.
        if (event.key === "Backspace" && input.value[caret - 1] === ".")
          input.setSelectionRange(caret - 1, caret - 1);
        if (event.key === "Delete" && input.value[caret] === ".")
          input.setSelectionRange(caret + 1, caret + 1);
      }}
    />
  );
});
