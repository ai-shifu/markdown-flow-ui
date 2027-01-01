// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ContentRender from "./ContentRender";
import MarkdownFlow from "../MarkdownFlow/MarkdownFlow";
import MarkdownFlowInput from "./MarkdownFlowInput";
import type { InputActionProps } from "./InputActions";

vi.mock("mermaid", () => ({ default: {} }));
vi.mock("./IframeSandbox", () => ({ default: () => null }));
afterEach(cleanup);

const actions = ({ disabled, insertText }: InputActionProps) => (
  <button type="button" disabled={disabled} onClick={() => insertText("new")}>
    Insert
  </button>
);

it.each([
  ["text", "?[{{answer}}...Describe]", "Send"],
  ["single", "?[{{answer}}First|Second|...Describe]", "Send"],
  ["multi", "?[{{answer}}First||Second||...Describe]", "Submit"],
])(
  "edits a %s draft at its selection and waits for submission",
  (_, content, submit) => {
    const onSend = vi.fn();
    const beforeSend = vi.fn(() => true);
    render(
      <ContentRender
        content={content}
        onSend={onSend}
        beforeSend={beforeSend}
        imageInput={{ images: ["/photo.png"] }}
        renderInputActions={actions}
      />
    );
    const field = screen.getByRole("textbox") as HTMLTextAreaElement;
    const choice = screen.queryByRole("checkbox", { name: "First" });
    if (choice) fireEvent.click(choice);
    fireEvent.change(field, { target: { value: "My old draft" } });
    field.setSelectionRange(3, 6, "backward");
    const button = screen.getByRole("button", { name: "Insert" });
    expect(button.closest('[data-slot="input-group"]')).toBe(
      field.closest('[data-slot="input-group"]')
    );
    button.focus();
    fireEvent.click(button);
    expect(field.value).toBe("My new draft");
    expect([field.selectionStart, field.selectionEnd]).toEqual([6, 6]);
    expect(document.activeElement).toBe(button);
    expect(beforeSend).not.toHaveBeenCalled();
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: submit }));
    expect(onSend).toHaveBeenCalledExactlyOnceWith({
      variableName: "answer",
      inputText: "My new draft",
      images: ["/photo.png"],
      ...(choice ? { selectedValues: ["First"] } : {}),
    });
  }
);

it("limits MarkdownFlow actions to active text fields and allows an item override", () => {
  const onSend = vi.fn();
  render(
    <MarkdownFlow
      renderInputActions={actions}
      onSend={onSend}
      initialContentList={[
        { content: "?[...Finished]", isFinished: true },
        { content: "?[...History]", readonly: true },
        { content: "?[First|Second]" },
        { content: "?[...One]" },
        {
          content: "?[...Two]",
          renderInputActions: ({ insertText }) => (
            <button type="button" onClick={() => insertText("two")}>
              Second input
            </button>
          ),
        },
      ]}
    />
  );
  expect(screen.getAllByText("Insert")).toHaveLength(1);
  fireEvent.click(screen.getByText("Second input"));
  expect(
    (screen.getByPlaceholderText("Two") as HTMLTextAreaElement).value
  ).toBe("two");
  expect(
    (screen.getByPlaceholderText("One") as HTMLTextAreaElement).value
  ).toBe("");
  expect(onSend).not.toHaveBeenCalled();
});

it("rejects late edits after typing, choice changes, upload, question replacement and unmount", () => {
  let current!: InputActionProps;
  const view = (content = "?[A || B || ...Explain]", uploading = false) => (
    <ContentRender
      content={content}
      imageInput={{ images: [], uploading }}
      renderInputActions={(props) => {
        current = props;
        return actions(props);
      }}
    />
  );
  const { rerender, unmount } = render(view());
  const field = screen.getByRole("textbox") as HTMLTextAreaElement;
  const original = current;
  fireEvent.change(field, { target: { value: "draft" } });
  expect(original.insertText("late")).toBe(false);
  const beforeChoice = current;
  fireEvent.click(screen.getByRole("checkbox", { name: "A" }));
  expect(beforeChoice.insertText("late")).toBe(false);
  const beforeUpload = current;
  rerender(view(undefined, true));
  expect(current.disabled).toBe(true);
  expect(current.insertText("late")).toBe(false);
  expect(beforeUpload.insertText("late")).toBe(false);
  expect(field.value).toBe("draft");
  rerender(view());
  const old = current;
  rerender(view("?[...Next]"));
  expect(old.insertText("late")).toBe(false);
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("");
  const last = current;
  unmount();
  expect(last.insertText("late")).toBe(false);
});

it("keeps a controlled standalone input editable with the same value callback", () => {
  const onSend = vi.fn();
  function Host() {
    const [value, setValue] = React.useState("");
    return (
      <MarkdownFlowInput
        value={value}
        onValueChange={setValue}
        renderInputActions={actions}
        onSend={onSend}
      />
    );
  }
  render(<Host />);
  const field = screen.getByRole("textbox") as HTMLTextAreaElement;
  fireEvent.change(field, { target: { value: "ab" } });
  field.setSelectionRange(1, 1);
  fireEvent.click(screen.getByText("Insert"));
  expect(field.value).toBe("anewb");
  expect(onSend).not.toHaveBeenCalled();
});

it("invalidates an edit when an identical question is replaced or an attachment changes", () => {
  let edit!: InputActionProps;
  const view = (inputKey: string, images: string[] = []) => (
    <MarkdownFlow
      initialContentList={[
        { inputKey, content: "?[...Explain]", imageInput: { images } },
      ]}
      renderInputActions={(props) => {
        edit = props;
        return actions(props);
      }}
    />
  );
  const { rerender } = render(view("one"));
  const first = edit;
  fireEvent.click(screen.getByText("Insert"));
  expect(edit.value).toBe("new");
  const pending = edit;
  rerender(view("two"));
  expect(edit.value).toBe("");
  expect(first.insertText("late")).toBe(false);
  expect(pending.insertText("late")).toBe(false);
  const empty = edit;
  rerender(view("two", ["/added.png"]));
  expect(empty.insertText("late")).toBe(false);
  expect(edit.value).toBe("");
});

it("uses the current controlled callback and hides actions for disabled or event-only fields", () => {
  let edit!: InputActionProps;
  const view = (onValueChange?: (value: string) => void, disabled = false) => (
    <MarkdownFlowInput
      value=""
      onChange={vi.fn()}
      disabled={disabled}
      onValueChange={onValueChange}
      renderInputActions={(props) => {
        edit = props;
        return actions(props);
      }}
    />
  );
  const first = vi.fn();
  const next = vi.fn();
  const { rerender } = render(view(first));
  const pending = edit;
  rerender(view(next));
  expect(pending.insertText("a\r\nb")).toBe(true);
  expect(first).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith("a\nb");
  rerender(view(next, true));
  expect(screen.queryByText("Insert")).toBeNull();
  expect(pending.insertText("late")).toBe(false);
  rerender(view());
  expect(screen.queryByText("Insert")).toBeNull();
});

it.each(["\r\n", "\r"])(
  "uses textarea offsets in a saved draft with %j line breaks",
  (lineBreak) => {
    const onSend = vi.fn();
    render(
      <ContentRender
        content="?[...Describe]"
        defaultInputText={"first" + lineBreak + "old end"}
        renderInputActions={actions}
        onSend={onSend}
      />
    );
    const field = screen.getByRole("textbox") as HTMLTextAreaElement;
    expect(field.value).toBe("first\nold end");
    field.setSelectionRange(6, 9);
    fireEvent.click(screen.getByText("Insert"));
    expect(field.value).toBe("first\nnew end");
    expect([field.selectionStart, field.selectionEnd]).toEqual([9, 9]);
    expect(onSend).not.toHaveBeenCalled();
  }
);

it("accepts only one change to a draft before React commits it", () => {
  const results: boolean[] = [];
  const onSend = vi.fn();
  render(
    <ContentRender
      content="?[...Describe]"
      onSend={onSend}
      renderInputActions={({ insertText }) => (
        <button
          type="button"
          onClick={() => {
            results.push(insertText("first"), insertText("second"));
          }}
        >
          Insert twice
        </button>
      )}
    />
  );
  const field = screen.getByRole("textbox") as HTMLTextAreaElement;
  const button = screen.getByText("Insert twice");
  fireEvent.click(button);
  expect(results).toEqual([true, false]);
  expect(field.value).toBe("first");
  fireEvent.click(button);
  expect(results).toEqual([true, false, true, false]);
  expect(field.value).toBe("firstfirst");
  expect(onSend).not.toHaveBeenCalled();
});
