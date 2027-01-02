import React from "react";
import type { ImageInputOptions } from "./ImageInputGroup";
import type { TextAreaRef } from "rc-textarea";
import { InputGroupTextarea } from "../ui/inputGroup/input-group";

/** UTF-16 offsets into the draft with line endings normalized to LF. */
export interface InputSelection {
  /** Inclusive start offset, or the caret position for an empty selection. */
  start: number;
  /** Exclusive end offset. An empty selection ends where it starts. */
  end: number;
  /** Direction in which the range was selected, or "none" if unspecified. */
  direction?: "forward" | "backward" | "none";
  /** Read by getSelection. Setting a range never changes focus. */
  readonly focused?: boolean;
}

/** Actions edit the current input only. Submission stays with the composer. */
export interface InputActionProps {
  /** Current draft, including whitespace. */
  value: string;
  /** True while an upload blocks edits from actions. */
  disabled: boolean;
  /** Opaque identity of the current editable draft, including choices and images. */
  draftRevision?: symbol;
  /** Read the live selection. Returns null if this action is stale or disabled. */
  getSelection?: () => InputSelection | null;
  /** Restore a selection without focusing or submitting the input. */
  setSelection?: (range: InputSelection) => boolean;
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
    () => Symbol(),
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

  function editable() {
    const input = field.current?.resizableTextArea.textArea;
    if (
      current.current?.draft !== draft ||
      pendingCaret.current !== null ||
      !input?.isConnected ||
      input.disabled ||
      input.readOnly ||
      uploading ||
      input.value !== value?.replace(/\r\n?/g, "\n")
    )
      return null;
    return { input, update: current.current.update };
  }

  function getSelection(): InputSelection | null {
    const input = editable()?.input;
    if (!input) return null;
    return {
      start: input.selectionStart,
      end: input.selectionEnd,
      direction: input.selectionDirection,
      focused: input.matches(":focus"),
    };
  }

  function setSelection({ start, end, direction }: InputSelection) {
    const input = editable()?.input;
    if (
      !input ||
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      start > end ||
      end > input.value.length
    )
      return false;
    input.setSelectionRange(start, end, direction);
    return true;
  }

  function insertText(text: string) {
    const target = editable();
    if (!target || !text) return false;
    const { input, update } = target;
    const previous = input.value;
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
      update(next);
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
        renderInputActions({
          value,
          disabled: uploading,
          draftRevision: draft,
          getSelection,
          setSelection,
          insertText,
        })}
    </>
  );
}
