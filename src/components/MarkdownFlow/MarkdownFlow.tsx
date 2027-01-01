import React from "react";
import type { InteractionDefaultValueOptions } from "../../lib/interaction-defaults";
import {
  getMarkdownFlowDirection,
  getMarkdownFlowLanguage,
  type MarkdownFlowLocale,
} from "../../lib/locale";
import ContentRender from "../ContentRender";
import type { RenderInputActions } from "../ContentRender/InputActions";
import type { ImageInputOptions } from "../ContentRender/ImageInputGroup";
import { CustomRenderBarProps, OnSendContentParams } from "../types";
import "./markdownFlow.css";

export interface MarkdownFlowProps {
  initialContentList?: {
    content: string;
    isFinished?: boolean;
    /** Stable, unique key for a draft when items move or reuse the same prompt. */
    inputKey?: string;
    userInput?: string;
    defaultInputText?: string;
    defaultButtonText?: string;
    defaultSelectedValues?: string[];
    readonly?: boolean;
    showImageInput?: boolean;
    imageInput?: ImageInputOptions;
    /** Render optional text editing actions beside the active input. */
    renderInputActions?: RenderInputActions;
    customRenderBar?: CustomRenderBarProps;
    onClickCustomButtonAfterContent?: () => void;
    dynamicInteractionFormat?: string;
  }[];
  /**
   * Locale used for built-in UI text when a more specific text prop is not provided.
   * Arabic sets RTL direction; other supported locales set LTR direction.
   * When omitted, direction is inherited from the host and UI text uses the default locale.
   */
  locale?: MarkdownFlowLocale;
  /** Overrides the locale-derived language. */
  lang?: string;
  /** Overrides the locale-derived direction. */
  dir?: React.HTMLAttributes<HTMLDivElement>["dir"];
  customRenderBar?: CustomRenderBarProps;
  onSend?: (content: OnSendContentParams) => void;
  /** Observes an accepted Tab completion without receiving authored text. */
  onPlaceholderAccepted?: () => void;
  // Multi-select confirm button text (i18n support)
  confirmButtonText?: string;
  // Copy button text for code blocks
  copyButtonText?: string;
  // Copied state text for code blocks
  copiedButtonText?: string;
  beforeSend?: (content: OnSendContentParams) => boolean;
  interactionDefaultValueOptions?: InteractionDefaultValueOptions;
  /** Show the image picker on unfinished text interactions. Hidden by default. */
  showImageInput?: boolean;
  /** Controlled images for unfinished interactions; history uses each item. */
  imageInput?: ImageInputOptions;
  /** Render optional text editing actions beside the active input. */
  renderInputActions?: RenderInputActions;
}

const MarkdownFlow: React.FC<MarkdownFlowProps> = ({
  initialContentList = [],
  locale,
  lang,
  dir,
  customRenderBar,
  onSend: onSendProp,
  onPlaceholderAccepted,
  confirmButtonText,
  copyButtonText,
  copiedButtonText,
  beforeSend: beforeSendProp,
  interactionDefaultValueOptions,
  showImageInput = false,
  imageInput,
  renderInputActions,
}) => {
  const imageDefaultsEnabled = showImageInput || Boolean(imageInput);
  const defaultValueOptions = React.useMemo(
    () =>
      imageDefaultsEnabled
        ? { ...interactionDefaultValueOptions, allowImages: true }
        : interactionDefaultValueOptions,
    [imageDefaultsEnabled, interactionDefaultValueOptions]
  );
  return (
    <div
      className="markdown-flow"
      dir={dir ?? getMarkdownFlowDirection(locale)}
      lang={lang ?? getMarkdownFlowLanguage(locale)}
    >
      {initialContentList.map((contentInfo, index) => {
        const isFinished = contentInfo.isFinished ?? false;
        const onSend = isFinished ? undefined : onSendProp;
        const beforeSend = beforeSendProp ?? (() => true);
        return (
          <ContentRender
            key={
              contentInfo.inputKey == null
                ? index
                : "input-" + contentInfo.inputKey
            }
            content={contentInfo.content}
            userInput={contentInfo.userInput}
            defaultInputText={contentInfo.defaultInputText}
            defaultButtonText={contentInfo.defaultButtonText}
            defaultSelectedValues={contentInfo.defaultSelectedValues}
            readonly={contentInfo.readonly}
            renderInputActions={
              isFinished
                ? undefined
                : (contentInfo.renderInputActions ?? renderInputActions)
            }
            showImageInput={
              contentInfo.showImageInput ?? (!isFinished && showImageInput)
            }
            imageInput={
              contentInfo.imageInput ?? (!isFinished ? imageInput : undefined)
            }
            customRenderBar={contentInfo.customRenderBar || customRenderBar}
            onSend={onSend}
            onPlaceholderAccepted={onPlaceholderAccepted}
            beforeSend={beforeSend}
            locale={locale}
            lang={lang}
            dir={dir}
            interactionDefaultValueOptions={defaultValueOptions}
            onClickCustomButtonAfterContent={
              contentInfo.onClickCustomButtonAfterContent
            }
            confirmButtonText={confirmButtonText}
            copyButtonText={copyButtonText}
            copiedButtonText={copiedButtonText}
            dynamicInteractionFormat={contentInfo.dynamicInteractionFormat}
          />
        );
      })}
    </div>
  );
};

export default MarkdownFlow;
