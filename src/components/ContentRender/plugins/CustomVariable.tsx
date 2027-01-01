import React from "react";
import { normalizeVariableName } from "remark-flow";
import type { Components } from "react-markdown";
import { OnSendContentParams } from "../../types";
import { Button } from "../../ui/button";
import { Checkbox } from "../../ui/checkbox";
import MarkdownFlowInput from "../MarkdownFlowInput";
import { ImageInputGroup, type ImageInputOptions } from "../ImageInputGroup";
import { acceptPlaceholder } from "../utils/accept-placeholder";
import { DraftTextarea, type RenderInputActions } from "../InputActions";
import type { MarkdownFlowLocale } from "../../../lib/locale";
import { cn } from "../../../lib/utils";
import { getContentRenderLocaleTexts } from "../contentRenderI18n";

// Define custom variable node type
interface CustomVariableNode {
  tagName: "custom-variable";
  properties?: {
    variableName?: string;
    buttonTexts?: string[];
    buttonValues?: string[];
    placeholder?: string;
    isMultiSelect?: boolean;
  };
}

// Define custom variable component Props type
interface CustomVariableProps {
  showImageInput?: boolean;
  imageInput?: ImageInputOptions;
  renderInputActions?: RenderInputActions;
  /** Explicit direction for nested input controls. */
  dir?: React.HTMLAttributes<HTMLDivElement>["dir"];
  /** Explicit language for nested input controls. */
  lang?: string;
  node: CustomVariableNode;
  defaultButtonText?: string;
  defaultInputText?: string;
  defaultSelectedValues?: string[];
  locale?: MarkdownFlowLocale;
  readonly?: boolean;
  onSend?: (content: OnSendContentParams) => void;
  onPlaceholderAccepted?: () => void;
  // Multi-select confirm button text (i18n support)
  confirmButtonText?: string;
  beforeSend?: (param: OnSendContentParams) => boolean;
}

interface ComponentsWithCustomVariable extends Components {
  "custom-variable"?: React.ComponentType<CustomVariableProps>;
}

// Multi select section( with checkboxes and input)
interface MultiSelectSectionProps extends Pick<
  CustomVariableProps,
  "showImageInput" | "imageInput" | "renderInputActions"
> {
  inputKey?: string;
  node: CustomVariableNode;
  readonly?: boolean;
  selectedValues: string[];
  inputValue: string;
  confirmButtonText: string;
  handleCheckboxChange: (value: string, checked: boolean) => void;
  onValueChange: (value: string) => void;
  handleKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  handleConfirmClick: () => void;
  locale?: MarkdownFlowLocale;
}

const MultiSelectSection = ({
  node,
  readonly,
  selectedValues,
  inputValue,
  confirmButtonText,
  handleCheckboxChange,
  onValueChange,
  handleKeyDown,
  handleConfirmClick,
  showImageInput,
  imageInput,
  renderInputActions,
  inputKey,
  locale,
}: MultiSelectSectionProps) => {
  const placeholder = node.properties?.placeholder;
  const confirmDisabled =
    readonly ||
    imageInput?.uploading ||
    (selectedValues.length === 0 &&
      !inputValue?.trim() &&
      !(node.properties?.placeholder && imageInput?.images.length));

  const renderConfirmButton = (extraWrapperClassName?: string) => (
    <span
      className={cn(
        "multi-select-confirm-wrapper flex flex-col items-center",
        confirmDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        extraWrapperClassName
      )}
    >
      <button
        type="button"
        className="multi-select-confirm-button text-sm font-medium text-primary"
        disabled={confirmDisabled}
        onClick={handleConfirmClick}
      >
        {confirmButtonText}
      </button>
    </span>
  );

  return (
    <span className="multi-select-container flex w-full flex-col">
      <span className="flex flex-wrap gap-y-[9px] gap-x-6">
        {node.properties?.buttonTexts?.map((text, index) => {
          const value = node.properties?.buttonValues?.[index];
          const buttonValue = value !== undefined ? value : text;
          return (
            <Checkbox
              key={index}
              label={text}
              disabled={readonly}
              checked={selectedValues.includes(buttonValue)}
              onCheckedChange={(checked) =>
                handleCheckboxChange(buttonValue, checked)
              }
              className="text-sm"
            />
          );
        })}
      </span>
      {placeholder ? (
        <span className="block mb-1 w-full max-w-[500px]">
          <span className="multi-select-input-row flex w-full items-end gap-3">
            <ImageInputGroup
              disabled={readonly}
              locale={locale}
              showImageInput={showImageInput}
              imageInput={imageInput}
              className="flex-1"
            >
              <DraftTextarea
                renderInputActions={renderInputActions}
                actionKey={inputKey}
                imageInput={imageInput}
                disabled={readonly}
                placeholder={placeholder}
                value={inputValue}
                onValueChange={onValueChange}
                onKeyDown={handleKeyDown}
                className="text-sm px-3"
                title={placeholder}
              />
            </ImageInputGroup>
            {renderConfirmButton("shrink-0")}
          </span>
        </span>
      ) : (
        renderConfirmButton("self-start multi-select-confirm-wrapper--stacked")
      )}
    </span>
  );
};

// Single select section( with buttons and input)
interface SingleSelectSectionProps extends Pick<
  CustomVariableProps,
  "showImageInput" | "imageInput" | "renderInputActions"
> {
  inputKey?: string;
  dir?: CustomVariableProps["dir"];
  lang?: string;
  node: CustomVariableNode;
  readonly?: boolean;
  locale?: MarkdownFlowLocale;
  resolvedDefaultButtonText?: string;
  handleButtonClick: (value: string) => void;
  inputValue: string;
  onValueChange: (value: string) => void;
  handleSendClick: () => void;
  onAcceptPlaceholder: (value: string) => void;
}

const SingleSelectSection = ({
  dir,
  lang,
  node,
  readonly,
  locale,
  resolvedDefaultButtonText,
  handleButtonClick,
  inputValue,
  onValueChange,
  handleSendClick,
  onAcceptPlaceholder,
  showImageInput,
  imageInput,
  renderInputActions,
  inputKey,
}: SingleSelectSectionProps) => (
  <span className="single-select-container inline-flex w-full flex-col">
    <span className="flex flex-wrap gap-y-[9px] gap-x-2">
      {node.properties?.buttonTexts?.map((text, index) => {
        const value = node.properties?.buttonValues?.[index];
        const buttonValue = value !== undefined ? value : text;
        return (
          <Button
            key={index}
            disabled={readonly}
            variant="outline"
            type="button"
            size="sm"
            onClick={() => handleButtonClick(buttonValue)}
            className={cn(
              "max-w-full shrink whitespace-normal break-words text-start leading-5 h-auto min-h-8 px-3 py-1.5",
              "hover:bg-gray-200",
              resolvedDefaultButtonText === text && "select"
            )}
          >
            {text}
          </Button>
        );
      })}
    </span>
    {node.properties?.placeholder && (
      <span className="mt-[9px] mb-1">
        <MarkdownFlowInput
          renderInputActions={renderInputActions}
          inputKey={inputKey}
          showImageInput={showImageInput}
          imageInput={imageInput}
          dir={dir}
          lang={lang}
          disabled={readonly}
          locale={locale}
          placeholder={node.properties.placeholder}
          value={inputValue}
          onValueChange={onValueChange}
          onSend={handleSendClick}
          onAcceptPlaceholder={onAcceptPlaceholder}
          title={node.properties.placeholder}
        />
      </span>
    )}
  </span>
);

// Pure input
interface InputSectionProps extends Pick<
  CustomVariableProps,
  "showImageInput" | "imageInput" | "renderInputActions"
> {
  inputKey?: string;
  dir?: CustomVariableProps["dir"];
  lang?: string;
  readonly?: boolean;
  locale?: MarkdownFlowLocale;
  placeholder?: string;
  value: string;
  onValueChange: (value: string) => void;
  onSend: () => void;
  onAcceptPlaceholder: (value: string) => void;
}

const InputSection = ({
  dir,
  lang,
  readonly,
  locale,
  placeholder,
  value,
  onValueChange,
  onSend,
  onAcceptPlaceholder,
  showImageInput,
  imageInput,
  renderInputActions,
  inputKey,
}: InputSectionProps) => {
  if (!placeholder) {
    return null;
  }

  return (
    <MarkdownFlowInput
      renderInputActions={renderInputActions}
      inputKey={inputKey}
      showImageInput={showImageInput}
      imageInput={imageInput}
      dir={dir}
      lang={lang}
      disabled={readonly}
      locale={locale}
      placeholder={placeholder}
      value={value}
      onValueChange={onValueChange}
      onSend={onSend}
      onAcceptPlaceholder={onAcceptPlaceholder}
      title={placeholder}
    />
  );
};

// Define custom variable component
const CustomButtonInputVariable = ({
  dir,
  lang,
  node,
  readonly,
  locale,
  defaultButtonText,
  defaultInputText,
  defaultSelectedValues,
  onSend,
  confirmButtonText,
  beforeSend = () => true,
  onPlaceholderAccepted,
  showImageInput,
  imageInput,
  renderInputActions,
}: CustomVariableProps) => {
  const localeTexts = getContentRenderLocaleTexts(locale);
  const resolvedConfirmButtonText =
    confirmButtonText || localeTexts.confirmButtonText;
  const [inputValue, setInputValue] = React.useState(defaultInputText || "");
  const [selectedValues, setSelectedValues] = React.useState<string[]>(
    defaultSelectedValues || []
  );
  const interactionDefinitionKey = JSON.stringify({
    buttonTexts: node.properties?.buttonTexts,
    buttonValues: node.properties?.buttonValues,
    isMultiSelect: node.properties?.isMultiSelect,
    placeholder: node.properties?.placeholder,
    variableName: node.properties?.variableName,
  });
  const isMultiSelect = node.properties?.isMultiSelect ?? false;
  const baseButtonTexts = node.properties?.buttonTexts || [];
  const shouldUseFallbackButton =
    !isMultiSelect &&
    baseButtonTexts.length === 0 &&
    !node.properties?.placeholder;
  const fallbackButtonLabel =
    normalizeVariableName(node.properties?.variableName || "") ||
    defaultButtonText ||
    resolvedConfirmButtonText;

  const singleSelectNode = React.useMemo<CustomVariableNode>(() => {
    if (!shouldUseFallbackButton) {
      return node;
    }
    return {
      ...node,
      properties: {
        ...(node.properties || {}),
        buttonTexts: [fallbackButtonLabel],
        buttonValues: [fallbackButtonLabel],
      },
    };
  }, [fallbackButtonLabel, node, shouldUseFallbackButton]);

  const singleSelectButtonTexts =
    singleSelectNode.properties?.buttonTexts || [];
  const singleSelectButtonValues =
    singleSelectNode.properties?.buttonValues || [];
  const isSingleSelect = !isMultiSelect && singleSelectButtonTexts.length > 0;

  const send = (param: OnSendContentParams) => {
    if (readonly || imageInput?.uploading) return;
    const images =
      node.properties?.placeholder && imageInput?.images.length
        ? [...imageInput.images]
        : undefined;
    const submission = images
      ? {
          ...param,
          ...(param.buttonText !== undefined && inputValue
            ? { inputText: inputValue }
            : {}),
          images,
        }
      : param;
    if (!beforeSend?.(submission)) return;
    onSend?.(submission);
  };

  const handleButtonClick = (value: string) => {
    const param = {
      variableName: node.properties?.variableName || "",
      buttonText: value,
    };
    send(param);
  };

  const handleCheckboxChange = (value: string, checked: boolean) => {
    setSelectedValues((prev) => {
      if (checked) {
        return [...prev, value];
      } else {
        return prev.filter((v) => v !== value);
      }
    });
  };

  const handleConfirmClick = () => {
    const noSelection =
      selectedValues.length === 0 &&
      !inputValue?.trim() &&
      !(node.properties?.placeholder && imageInput?.images.length);
    const param = {
      variableName: node.properties?.variableName || "",
      selectedValues,
      inputText: inputValue?.trim() || undefined,
    };
    if (readonly || noSelection) return;
    send(param);
  };

  const inputKey = renderInputActions
    ? JSON.stringify([interactionDefinitionKey, selectedValues])
    : undefined;
  const handleAcceptPlaceholder = (value: string) => {
    setInputValue(value);
    // Observer failures must never prevent editing or submitting an answer.
    try {
      void Promise.resolve(onPlaceholderAccepted?.()).catch(() => {});
    } catch {}
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      acceptPlaceholder(
        e,
        node.properties?.placeholder,
        readonly,
        handleAcceptPlaceholder
      )
    ) {
      return;
    }
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isMultiSelect) {
        const noSelection =
          selectedValues.length === 0 &&
          !inputValue.trim() &&
          !imageInput?.images.length;
        if (!noSelection) handleConfirmClick();
      } else {
        handleSendClick();
      }
    }
  };
  const handleSendClick = () => {
    const param = {
      variableName: node.properties?.variableName || "",
      inputText: inputValue,
    };
    send(param);
  };

  const resolvedDefaultButtonText = React.useMemo(() => {
    if (!defaultButtonText) {
      return undefined;
    }
    const valueIndex = singleSelectButtonValues.indexOf(defaultButtonText);
    if (valueIndex > -1) {
      return singleSelectButtonTexts[valueIndex] ?? defaultButtonText;
    }
    const textIndex = singleSelectButtonTexts.indexOf(defaultButtonText);
    if (textIndex > -1) {
      return singleSelectButtonTexts[textIndex];
    }
    return undefined;
  }, [defaultButtonText, singleSelectButtonTexts, singleSelectButtonValues]);

  React.useEffect(() => {
    setInputValue(defaultInputText || "");
  }, [defaultInputText, interactionDefinitionKey]);

  React.useEffect(() => {
    setSelectedValues(defaultSelectedValues || []);
  }, [defaultSelectedValues, interactionDefinitionKey]);

  return (
    <span className="custom-variable-container inline-flex items-center flex-wrap">
      {isMultiSelect && (
        <MultiSelectSection
          locale={locale}
          showImageInput={showImageInput}
          imageInput={imageInput}
          node={node}
          readonly={readonly}
          selectedValues={selectedValues}
          inputValue={inputValue}
          confirmButtonText={resolvedConfirmButtonText}
          handleCheckboxChange={handleCheckboxChange}
          renderInputActions={renderInputActions}
          inputKey={inputKey}
          onValueChange={setInputValue}
          handleKeyDown={handleKeyDown}
          handleConfirmClick={handleConfirmClick}
        />
      )}

      {!isMultiSelect && isSingleSelect && (
        <SingleSelectSection
          showImageInput={showImageInput}
          imageInput={imageInput}
          dir={dir}
          lang={lang}
          node={singleSelectNode}
          readonly={readonly}
          locale={locale}
          resolvedDefaultButtonText={resolvedDefaultButtonText}
          handleButtonClick={handleButtonClick}
          inputValue={inputValue}
          renderInputActions={renderInputActions}
          inputKey={inputKey}
          onValueChange={setInputValue}
          handleSendClick={handleSendClick}
          onAcceptPlaceholder={handleAcceptPlaceholder}
        />
      )}

      {!isMultiSelect && !isSingleSelect && node.properties?.placeholder && (
        <InputSection
          showImageInput={showImageInput}
          imageInput={imageInput}
          dir={dir}
          lang={lang}
          readonly={readonly}
          locale={locale}
          placeholder={node.properties.placeholder}
          value={inputValue}
          renderInputActions={renderInputActions}
          inputKey={inputKey}
          onValueChange={setInputValue}
          onSend={handleSendClick}
          onAcceptPlaceholder={handleAcceptPlaceholder}
        />
      )}
    </span>
  );
};

export default CustomButtonInputVariable;
export type {
  ComponentsWithCustomVariable,
  CustomVariableNode,
  CustomVariableProps,
};
