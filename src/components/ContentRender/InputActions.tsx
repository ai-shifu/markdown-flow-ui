import React from "react";
import type { ImageInputOptions } from "./ImageInputGroup";
import type { TextAreaRef } from "rc-textarea";
import { InputGroupTextarea } from "../ui/inputGroup/input-group";

/** Actions edit the current input only. Submission stays with the composer. */
export interface InputActionProps {
  /** Current draft, including whitespace. */
  value: string;
  /** True while an upload blocks edits from actions. */
  disabled: boolean;
  /** Replace the selection or insert at the caret. Returns false for a stale draft. */
  insertText: (text: string) => boolean;
}

export type RenderInputActions = (props: InputActionProps) => React.ReactNode;

interface DraftTextareaProps extends React.ComponentPropsWithoutRef<
  typeof InputGroupTextarea
> {
  value?: string;
  onValueChange?: (value: string) => void;
  renderInputActions?: RenderInputActions;
  actionKey?: string;
  imageInput?: ImageInputOptions;
}

/** Share editing behavior across the regular composer and multi-select answers. */
export function DraftTextarea({
  value,
  onChange,
  onValueChange,
  renderInputActions,
  actionKey,
  imageInput,
  ...props
}: DraftTextareaProps) {
  const field = React.useRef<TextAreaRef>(null);
  const enabled =
    !!renderInputActions &&
    !!onValueChange &&
    value !== undefined &&
    !props.disabled &&
    !props.readOnly;
  const uploading = Boolean(imageInput?.uploading);
  const images = enabled ? JSON.stringify(imageInput?.images ?? []) : undefined;
  // Invalidate delayed results even if the user edits and then restores the text.
  const draft = React.useMemo(
    () => ({ value, actionKey, images, uploading, enabled }),
    [value, actionKey, images, uploading, enabled]
  );
  const current = React.useRef<{
    draft: typeof draft;
    update: (value: string) => void;
  } | null>(null);
  const pendingCaret = React.useRef<{ value: string; position: number } | null>(
    null
  );

  React.useLayoutEffect(() => {
    current.current = enabled ? { draft, update: onValueChange } : null;
    const pending = pendingCaret.current;
    pendingCaret.current = null;
    if (pending && pending.value === value) {
      field.current?.resizableTextArea.textArea.setSelectionRange(
        pending.position,
        pending.position
      );
    }
    return () => {
      current.current = null;
    };
  });

  function insertText(text: string) {
    const input = field.current?.resizableTextArea.textArea;
    // Textarea selection offsets count each line break as a single LF.
    const previous = value?.replace(/\r\n?/g, "\n");
    if (
      current.current?.draft !== draft ||
      // Another action already queued an edit against this controlled value.
      pendingCaret.current !== null ||
      !input?.isConnected ||
      input.disabled ||
      input.readOnly ||
      uploading ||
      previous === undefined ||
      input.value !== previous ||
      !text
    )
      return false;
    const start = input.selectionStart;
    const replacement = text.replace(/\r\n?/g, "\n");
    const next =
      previous.slice(0, start) +
      replacement +
      previous.slice(input.selectionEnd);
    const position = start + replacement.length;
    if (next === previous) {
      input.setSelectionRange(position, position);
    } else {
      pendingCaret.current = { value: next, position };
      current.current.update(next);
    }
    return true;
  }

  return (
    <>
      <InputGroupTextarea
        {...props}
        ref={field}
        value={value}
        onChange={
          onValueChange
            ? (event) => {
                onValueChange(event.target.value);
                onChange?.(event);
              }
            : onChange
        }
      />
      {enabled &&
        renderInputActions({ value, disabled: uploading, insertText })}
    </>
  );
}
