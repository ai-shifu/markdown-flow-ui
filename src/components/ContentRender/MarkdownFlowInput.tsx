import React from "react";

import sendIconDisable from "@/assets/icons/send_disable.svg";
import sendIconEnable from "@/assets/icons/send_enable.svg";

import { InputGroupButton } from "../ui/inputGroup/input-group";
import {
  getMarkdownFlowDirection,
  getMarkdownFlowLanguage,
  type MarkdownFlowLocale,
} from "../../lib/locale";
import { getContentRenderLocaleTexts } from "./contentRenderI18n";
import { acceptPlaceholder } from "./utils/accept-placeholder";
import { DraftTextarea, type RenderInputActions } from "./InputActions";
import { ImageInputGroup, type ImageInputOptions } from "./ImageInputGroup";

type MarkdownFlowInputSendShortcut = "enter" | "none";

interface MarkdownFlowInputProps {
  /** Show the image picker inside the input. Hidden by default. */
  showImageInput?: boolean;
  /** Host-controlled image upload state and callbacks. */
  imageInput?: ImageInputOptions;
  /** Render actions for a controlled value with onValueChange. */
  renderInputActions?: RenderInputActions;
  /** Receive edits from typing and input actions, without submitting. */
  onValueChange?: (value: string) => void;
  /** Change when switching drafts with otherwise identical text. */
  inputKey?: string;
  /** Overrides locale-derived input direction. */
  dir?: React.HTMLAttributes<HTMLDivElement>["dir"];
  disabled?: boolean;
  locale?: MarkdownFlowLocale;
  /** Overrides the locale-derived language. */
  lang?: string;
  placeholder?: string;
  sendButtonLabel?: string;
  value?: string;
  title?: string;
  onChange?: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onSend?: () => void;
  /** Enables Tab completion of an empty input; the host must update its value. */
  onAcceptPlaceholder?: (value: string) => void;
  /**
   * Keyboard policy for sending a multi-line input. `enter` sends on Enter
   * while Shift+Enter keeps its native newline behavior. `none` leaves Enter
   * untouched, which lets mobile consumers reserve the keyboard return key
   * for newlines.
   */
  sendShortcut?: MarkdownFlowInputSendShortcut;
  className?: string;
  textareaClassName?: string;
}

const resolveAssetSrc = (asset: string | { src: string }) =>
  typeof asset === "string" ? asset : asset.src;

const MarkdownFlowInput: React.FC<MarkdownFlowInputProps> = ({
  disabled,
  locale,
  lang,
  dir,
  placeholder,
  sendButtonLabel,
  value,
  title,
  onChange,
  onSend,
  onAcceptPlaceholder,
  sendShortcut = "enter",
  className,
  textareaClassName,
  showImageInput = false,
  imageInput,
  renderInputActions,
  onValueChange,
  inputKey,
}) => {
  const localeTexts = getContentRenderLocaleTexts(locale);
  const resolvedSendButtonLabel =
    sendButtonLabel || localeTexts.sendButtonLabel;
  const isSendDisabled =
    disabled ||
    imageInput?.uploading ||
    (!value?.trim() && !imageInput?.images.length);
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (acceptPlaceholder(e, placeholder, disabled, onAcceptPlaceholder)) {
      return;
    }
    if (sendShortcut !== "enter" || !onSend) {
      return;
    }
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isSendDisabled) {
        onSend();
      }
    }
  };

  return (
    <ImageInputGroup
      showImageInput={showImageInput}
      imageInput={imageInput}
      disabled={disabled}
      locale={locale}
      dir={dir ?? getMarkdownFlowDirection(locale)}
      lang={lang ?? getMarkdownFlowLanguage(locale)}
      data-disabled={disabled}
      className={`input-container bg-white border-[#e5e5e5] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${className || ""}`}
    >
      <DraftTextarea
        onValueChange={onValueChange}
        renderInputActions={renderInputActions}
        actionKey={inputKey}
        imageInput={imageInput}
        disabled={disabled}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        className={`text-[16px] leading-5 font-normal text-[#0A0A0A] placeholder:text-[rgba(99,114,128,1)] bg-transparent border-0 shadow-none ps-3 pe-0 py-1.5 min-h-8 ${textareaClassName || ""}`}
        title={title}
      />
      <InputGroupButton
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onSend}
        disabled={isSendDisabled}
        aria-label={resolvedSendButtonLabel}
        style={{ cursor: isSendDisabled ? "not-allowed" : "pointer" }}
        className="mx-[3px]"
      >
        <img
          src={resolveAssetSrc(
            isSendDisabled ? sendIconDisable : sendIconEnable
          )}
          alt={resolvedSendButtonLabel}
          className="size-6"
        />
      </InputGroupButton>
    </ImageInputGroup>
  );
};

export type { MarkdownFlowInputProps, MarkdownFlowInputSendShortcut };
export default MarkdownFlowInput;
