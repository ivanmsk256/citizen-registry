import { cloneElement, type AriaAttributes, type ReactElement } from "react";
import { Form } from "antd";
import layout from "./SectionLayout.module.css";
import type { FieldState } from "./useCollectionEditor";

type ControlProps = { id?: string; disabled?: boolean } & AriaAttributes;

/** Подпись, ошибка и ARIA-связи для одного поля строки; контрол передаётся дочерним элементом. */
export function RowField({
  field,
  label,
  required = false,
  wide = false,
  children,
}: {
  field: FieldState;
  label: string;
  required?: boolean;
  wide?: boolean;
  children: ReactElement<ControlProps>;
}) {
  const errorId = `${field.id}-error`;

  return (
    <Form.Item
      htmlFor={field.id}
      label={label}
      required={required}
      className={wide ? layout.fullWidth : undefined}
      validateStatus={field.error ? "error" : undefined}
      help={field.error && <span id={errorId}>{field.error}</span>}
    >
      {cloneElement(children, {
        id: field.id,
        disabled: field.disabled,
        "aria-required": required || undefined,
        "aria-invalid": field.error ? true : undefined,
        "aria-describedby": field.error ? errorId : undefined,
      })}
    </Form.Item>
  );
}
