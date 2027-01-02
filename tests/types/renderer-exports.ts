import {
  ContentRender,
  IframeSandbox,
  MarkdownFlowInput,
  splitContentSegments,
} from "markdown-flow-ui/renderer";
import type {
  ContentRenderTypewriterPacing,
  ContentRenderTypewriterState,
  ContentRenderProps,
  InputActionProps,
  InputSelection,
  RenderInputActions,
  MarkdownFlowInputProps,
  MarkdownFlowProps,
  InteractionDefaultValueOptions,
  MarkdownFlowInputSendShortcut,
  OnSendContentParams,
  RenderSegment,
} from "markdown-flow-ui/renderer";

const runtimeExports = [
  ContentRender,
  IframeSandbox,
  MarkdownFlowInput,
  splitContentSegments,
];

let onSendContentParams: OnSendContentParams | undefined;
let renderSegment: RenderSegment | undefined;
let interactionDefaultValueOptions: InteractionDefaultValueOptions | undefined;
let sendShortcut: MarkdownFlowInputSendShortcut | undefined;
const typewriterPacing: ContentRenderTypewriterPacing = "content-aware";
let typewriterState: ContentRenderTypewriterState | undefined;

void runtimeExports;
void onSendContentParams;
void renderSegment;
void interactionDefaultValueOptions;
void sendShortcut;
const renderInputActions: RenderInputActions = ({
  disabled,
  insertText,
  getSelection,
  setSelection,
  draftRevision,
}: InputActionProps) => {
  if (!disabled) {
    const insert: (text: string) => boolean = insertText;
    void insert;
    const selection: InputSelection | null | undefined = getSelection?.();
    if (selection && draftRevision) {
      const restored: boolean | undefined = setSelection?.(selection);
      void restored;
    }
  }
  return null;
};
// Existing hosts can still construct the original action props.
renderInputActions({ value: "", disabled: false, insertText: () => true });
const completionInput: MarkdownFlowInputProps = {
  value: "",
  onValueChange: (value: string) => {
    void value;
  },
  renderInputActions,
  onAcceptPlaceholder: (value: string) => {
    void value;
  },
};
const completionRenderer: ContentRenderProps = {
  renderInputActions,
  content: "?[...Answer]",
  onPlaceholderAccepted: () => {},
};
const completionFlow: MarkdownFlowProps = {
  renderInputActions,
  onPlaceholderAccepted: () => {},
};
void completionInput;
void completionRenderer;
void completionFlow;
export { typewriterPacing, typewriterState };
