import React, { useEffect, useRef, useState } from "react";
import LoadingOverlayCard from "../ui/loading-overlay-card";
import {
  getMarkdownFlowDirection,
  getMarkdownFlowLanguage,
  type MarkdownFlowLocale,
} from "../../lib/locale";
import { getContentRenderLocaleTexts } from "./contentRenderI18n";
import { watchSandboxMotion } from "./sandbox-motion";
import type { ScalingWindow } from "./utils/iframe-scaling";
import {
  isAnchorElement,
  mergeAnchorRelValue,
  resolveClosestAnchor,
  shouldForceAnchorHrefToNewTab,
} from "./utils/link-targets";

export interface SandboxAppProps {
  html: string;
  /** Install annotations and drawing effects before running a screen's scripts. */
  visualsReady?: Promise<((container: HTMLElement) => () => void) | undefined>;
  locale?: MarkdownFlowLocale;
  /** Overrides the wrapper language without changing authored HTML language. */
  lang?: string;
  /** Overrides the wrapper direction while preserving explicit direction in authored HTML. */
  dir?: React.HTMLAttributes<HTMLDivElement>["dir"];
  loadingText?: string;
  styleLoadingText?: string;
  scriptLoadingText?: string;
  resetToken?: number;
  mode?: "content" | "blackboard";
  hasRootVhHeight?: boolean;
  stretchRootHeight?: boolean;
  enableScaling?: boolean;
  disableLoadingOverlay?: boolean;
}

type IconRenderer = (typeof import("./sandbox-icons"))["renderSandboxIcons"];
let iconsPromise: Promise<IconRenderer | undefined> | undefined;

// Share one request across frames. Later screens can retry a failed download.
const loadSandboxIcons = () => {
  iconsPromise ??= import("./sandbox-icons").then(
    (module) => module.renderSandboxIcons,
    () => {
      iconsPromise = undefined;
      return undefined;
    }
  );
  return iconsPromise;
};

const IMAGE_REUSE_ATTRIBUTES = [
  "src",
  "srcset",
  "sizes",
  "alt",
  "class",
  "width",
  "height",
  "style",
  "loading",
  "decoding",
  "crossorigin",
  "referrerpolicy",
  "fetchpriority",
];

const RESOURCE_SETTLE_MS = 400;
const SCRIPT_READY_TIMEOUT_MS = 5000;
const SCRIPT_CONTROL_SELECTOR =
  'button, input, select, textarea, [role="button"]:not(a[href]), [onclick][tabindex]:not(a[href])';

// The lesson owns each control's inert state, including changes made while
// scripts run. Only the renderer's container carries the temporary lock.
const holdScriptControls = (container: HTMLElement) => {
  const win = container.ownerDocument.defaultView;
  container.setAttribute("data-mf-scripts-pending", "");

  // Older engines lack CSS interactivity. Capture events on the container
  // so controls inserted during setup are covered without changing their DOM.
  const events = win?.CSS?.supports?.("interactivity", "inert")
    ? []
    : ["focus", "pointerdown", "mousedown", "click", "keydown", "keyup"];
  const block = (event: Event) => {
    const target = event.target as HTMLElement | null;
    const control = target?.closest?.(SCRIPT_CONTROL_SELECTOR);
    if (!control || !container.contains(control)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "focus") target?.blur?.();
  };
  events.forEach((type) => container.addEventListener(type, block, true));
  return () => {
    container.removeAttribute("data-mf-scripts-pending");
    events.forEach((type) => container.removeEventListener(type, block, true));
  };
};

const getImageReuseKey = (image: HTMLImageElement) =>
  IMAGE_REUSE_ATTRIBUTES.map(
    (attribute) => `${attribute}:${image.getAttribute(attribute) || ""}`
  ).join("|");

const collectReusableImages = (root: ParentNode) => {
  const imageMap = new Map<string, HTMLImageElement[]>();
  root.querySelectorAll("img").forEach((node) => {
    const image = node as HTMLImageElement;
    const key = getImageReuseKey(image);
    const bucket = imageMap.get(key) || [];
    bucket.push(image);
    imageMap.set(key, bucket);
  });
  return imageMap;
};

const syncImageAttributes = (
  sourceImage: HTMLImageElement,
  targetImage: HTMLImageElement
) => {
  const sourceAttributes = Array.from(sourceImage.attributes);
  const sourceAttributeNames = new Set(
    sourceAttributes.map((attribute) => attribute.name)
  );

  Array.from(targetImage.attributes).forEach((attribute) => {
    if (!sourceAttributeNames.has(attribute.name)) {
      targetImage.removeAttribute(attribute.name);
    }
  });

  sourceAttributes.forEach((attribute) => {
    targetImage.setAttribute(attribute.name, attribute.value);
  });
};

const reuseRenderedImages = (
  root: ParentNode,
  imageMap: Map<string, HTMLImageElement[]>
) => {
  if (!imageMap.size) return;

  root.querySelectorAll("img").forEach((node) => {
    const nextImage = node as HTMLImageElement;
    const key = getImageReuseKey(nextImage);
    const bucket = imageMap.get(key);
    const preservedImage = bucket?.shift();
    if (!preservedImage) return;

    syncImageAttributes(nextImage, preservedImage);
    nextImage.replaceWith(preservedImage);

    if (bucket && bucket.length === 0) {
      imageMap.delete(key);
    }
  });
};

const SandboxApp: React.FC<SandboxAppProps & { hasPendingHtml?: boolean }> = ({
  html,
  visualsReady,
  hasPendingHtml = false,
  locale,
  dir,
  lang,
  loadingText,
  styleLoadingText,
  scriptLoadingText,
  resetToken = 0,
  mode = "content",
  hasRootVhHeight = false,
  stretchRootHeight = false,
  enableScaling = false,
  disableLoadingOverlay = false,
}) => {
  const localeTexts = getContentRenderLocaleTexts(locale);
  const containerRef = useRef<HTMLDivElement>(null);
  const [loadingResource, setLoadingResource] = useState<
    "style" | "script" | null
  >(null);
  const [hasRenderedContent, setHasRenderedContent] = useState(false);
  const appendedStylesRef = useRef<HTMLStyleElement[]>([]);
  const appendedScriptsRef = useRef<HTMLScriptElement[]>([]);
  const prevResetTokenRef = useRef(resetToken);

  useEffect(() => {
    const doc = containerRef.current?.ownerDocument;
    if (!doc) return;
    const styleId = "sandbox-spinner-style";
    let styleEl = doc.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = doc.createElement("style");
      styleEl.id = styleId;
      doc.head?.appendChild(styleEl);
    }
    styleEl.textContent = `
      .sandbox-wrapper { align-items: center; }
      .sandbox-container { position: relative; width: 100%; }
      .sandbox-container[data-mf-scripts-pending] :is(${SCRIPT_CONTROL_SELECTOR}) {
        interactivity: inert !important;
      }
      .sandbox-container svg,
      .sandbox-container img { display: block; margin-left: auto; margin-right: auto; }
      /* Hide scroll UI without removing scroll semantics. Content roots with
         inline style="height:100vh; overflow-y:auto" are the signal that
         IframeSandbox.getInnerScrollableHeight relies on to grow the iframe
         when content exceeds the viewport. We must not change overflow-y,
         but sub-pixel rounding (1px below the +1 detection threshold) can
         still surface a phantom scrollbar on content that visually fits.
         Hide the scrollbar UI globally; when content truly overflows the
         iframe is resized and no scrollbar would render anyway. */
      .sandbox-container *::-webkit-scrollbar { display: none; }
      .sandbox-container * { scrollbar-width: none; -ms-overflow-style: none; }
      .justify-\\[safe_center\\]{
        justify-content: safe center;
      }
      .overflow-y-auto { overflow-y: visible !important; }
    `;
  }, []);

  useEffect(() => {
    if (resetToken !== prevResetTokenRef.current) {
      setHasRenderedContent(false);
      prevResetTokenRef.current = resetToken;
    }
    const container = containerRef.current;
    if (!container) return;
    const doc = container.ownerDocument;
    const body = doc?.body;
    if (!body) return;
    const reusableImages = collectReusableImages(container);

    appendedStylesRef.current.forEach((node) => node.remove());
    appendedStylesRef.current = [];
    appendedScriptsRef.current.forEach((node) => node.remove());
    appendedScriptsRef.current = [];

    const wrapper = doc.createElement("div");
    wrapper.innerHTML = html;
    wrapper.querySelectorAll("a[href]").forEach((node) => {
      if (!isAnchorElement(node)) {
        return;
      }

      if (!shouldForceAnchorHrefToNewTab(node.getAttribute("href"))) {
        return;
      }

      node.setAttribute("target", "_blank");
      node.setAttribute("rel", mergeAnchorRelValue(node.getAttribute("rel")));
    });

    const openScriptCount = (html.match(/<script[\s>]/gi) || []).length;
    const closeScriptCount = (html.match(/<\/script>/gi) || []).length;
    const shouldExecuteScripts =
      openScriptCount > 0 && openScriptCount === closeScriptCount;

    const resourceQueue: HTMLElement[] = [];

    Array.from(wrapper.querySelectorAll("style, script")).forEach((node) => {
      if (node.tagName.toLowerCase() === "style") {
        const cloned = doc.createElement("style");
        cloned.textContent = node.textContent || "";
        Array.from(node.attributes).forEach((attr) => {
          cloned.setAttribute(attr.name, attr.value);
        });
        resourceQueue.push(cloned);
      } else {
        const replacement = doc.createElement("script");
        Array.from(node.attributes).forEach((attr) => {
          replacement.setAttribute(attr.name, attr.value);
        });
        // Module-capable browsers skip classic nomodule scripts without
        // firing load or error, so they must not hold up lesson setup.
        if (
          !replacement.noModule ||
          replacement.type.trim().toLowerCase() === "module"
        ) {
          replacement.textContent = node.textContent || "";
          resourceQueue.push(replacement);
        }
      }
      node.remove();
    });
    reuseRenderedImages(wrapper, reusableImages);

    const hasStyles = resourceQueue.some(
      (node) => node.tagName.toLowerCase() === "style"
    );
    const hasScripts = resourceQueue.some(
      (node) => node.tagName.toLowerCase() === "script"
    );
    setLoadingResource(hasScripts ? "script" : hasStyles ? "style" : null);

    const contentNodes = Array.from(wrapper.childNodes);
    const hasInitialContent = contentNodes.length > 0;
    setHasRenderedContent(hasInitialContent);
    container.replaceChildren(...contentNodes);

    const handleLinkClick = (event: MouseEvent) => {
      const anchor = resolveClosestAnchor(event.target);
      if (!anchor) {
        return;
      }

      if (!shouldForceAnchorHrefToNewTab(anchor.getAttribute("href"))) {
        return;
      }

      anchor.setAttribute("target", "_blank");
      anchor.setAttribute(
        "rel",
        mergeAnchorRelValue(anchor.getAttribute("rel"))
      );
    };
    container.addEventListener("click", handleLinkClick, true);

    let scriptContentObserver: MutationObserver | null = null;
    const markRenderedContentFromContainer = () => {
      if (container.childNodes.length === 0) {
        return false;
      }

      setHasRenderedContent(true);
      scriptContentObserver?.disconnect();
      scriptContentObserver = null;
      return true;
    };
    if (!hasInitialContent && hasScripts && shouldExecuteScripts) {
      scriptContentObserver = new MutationObserver(() => {
        markRenderedContentFromContainer();
      });
      scriptContentObserver.observe(container, {
        childList: true,
        subtree: true,
      });
    }

    // Apply leading styles immediately. Later styles must not change the
    // layout seen by an earlier script while the toolkit loads.
    const appendStyle = (node: HTMLElement) => {
      doc.head?.appendChild(node);
      appendedStylesRef.current.push(node as HTMLStyleElement);
    };
    const pendingResources: HTMLElement[] = [];
    resourceQueue.forEach((node) => {
      if (node.localName === "script" && !shouldExecuteScripts) return;
      if (node.localName === "style" && !pendingResources.length) {
        appendStyle(node);
      } else {
        pendingResources.push(node);
      }
    });

    // Inline event handlers can add marked items even without a script tag.
    const stopMotion = watchSandboxMotion(container);
    // Leave static text, native links and authored inert states alone while
    // script-dependent controls wait for their handlers.
    const externalScripts = new Set(
      pendingResources.filter(
        (node): node is HTMLScriptElement =>
          node.localName === "script" && node.hasAttribute("src")
      )
    );
    let unlockControls: (() => void) | undefined;
    const forgetScript = (script: HTMLScriptElement) => {
      script.removeEventListener("load", onScriptSettled);
      script.removeEventListener("error", onScriptSettled);
      externalScripts.delete(script);
    };
    const onScriptSettled = (event: Event) => {
      forgetScript(event.currentTarget as HTMLScriptElement);
      if (!externalScripts.size) releaseControls();
    };
    const releaseControls = () => {
      window.clearTimeout(scriptTimer);
      externalScripts.forEach(forgetScript);
      unlockControls?.();
      unlockControls = undefined;
    };
    let scriptTimer: number | undefined;
    let cancelWait: (() => void) | undefined;
    let cancelled = false;
    let disposeVisuals: (() => void) | undefined;
    const activate = (
      prepare?: (root: HTMLElement) => () => void,
      renderIcons?: IconRenderer
    ) => {
      if (cancelled) return;
      window.clearTimeout(scriptTimer);
      cancelWait = undefined;
      try {
        renderIcons?.(container);
      } catch {
        // The visible labels and other effects still work without icons.
      }
      try {
        disposeVisuals = prepare?.(container);
      } catch {
        // A failed optional effect must not leave the screen inert.
      }
      externalScripts.forEach((script) => {
        script.addEventListener("load", onScriptSettled);
        script.addEventListener("error", onScriptSettled);
      });
      pendingResources.forEach((node) => {
        if (node.localName === "style") return appendStyle(node);
        const scriptNode = node as HTMLScriptElement;
        const scriptText = scriptNode.textContent || "";
        const shouldValidate = !scriptNode.src;

        if (shouldValidate) {
          try {
            // Validate script is syntactically complete before executing

            new Function(scriptText);
          } catch {
            scriptNode.remove();
            return;
          }
        }

        // Dynamic scripts default to async. Keep dependency order unless
        // the lesson explicitly opted into asynchronous execution.
        if (
          scriptNode.hasAttribute("src") &&
          !scriptNode.hasAttribute("async")
        ) {
          scriptNode.async = false;
        }
        try {
          body.appendChild(scriptNode);
          appendedScriptsRef.current.push(scriptNode);
        } catch {
          forgetScript(scriptNode);
          scriptNode.remove();
        }
      });
      if (externalScripts.size) {
        scriptTimer = window.setTimeout(
          releaseControls,
          SCRIPT_READY_TIMEOUT_MS
        );
      } else {
        releaseControls();
      }
      markRenderedContentFromContainer();
      if (enableScaling) {
        const win = container.ownerDocument
          ?.defaultView as ScalingWindow | null;
        win?.__mdf_triggerFitContent?.();
      }
    };
    // Leave ordinary lessons independent of the asynchronous toolkit import.
    const iconsReady = container.querySelector("i[data-lucide]:empty")
      ? loadSandboxIcons()
      : undefined;
    // Icon lessons can create annotations in inline handlers without a script tag.
    const needsToolkit =
      container.querySelector(
        "i[data-lucide], span[data-mf-mark], svg path[data-mf-draw]"
      ) ||
      pendingResources.some(
        (script) =>
          script.localName === "script" &&
          (script.hasAttribute("src") ||
            /\b(?:gsap|RoughNotation|DrawSVGPlugin|MotionPathPlugin|MorphSVGPlugin)\b/.test(
              script.textContent || ""
            ))
      );
    const toolkitReady = needsToolkit ? visualsReady : undefined;
    const waiting = iconsReady || toolkitReady;
    if (
      externalScripts.size ||
      (waiting && shouldExecuteScripts && hasScripts)
    ) {
      unlockControls = holdScriptControls(container);
    }
    if (waiting) {
      // Use one deadline for both imports. A stalled module must not discard
      // the other effects or run the lesson scripts a second time.
      const timeout = new Promise<undefined>((resolve) => {
        cancelWait = () => resolve(undefined);
        scriptTimer = window.setTimeout(cancelWait, SCRIPT_READY_TIMEOUT_MS);
      });
      void Promise.all([
        Promise.race([toolkitReady, timeout]).catch(() => undefined),
        Promise.race([iconsReady, timeout]),
      ]).then(([prepare, renderIcons]) => activate(prepare, renderIcons));
    } else {
      activate();
    }

    return () => {
      cancelled = true;
      cancelWait?.();
      releaseControls();
      stopMotion();
      disposeVisuals?.();
      // One GSAP instance belongs to this screen's iframe. Its timeline also
      // owns animations started later by event handlers in authored scripts.
      // The toolkit may have loaded after the setup timeout.
      const win = doc.defaultView as
        (Window & { gsap?: typeof import("gsap").gsap }) | null;
      if (win?.frameElement && win !== window) {
        win.gsap?.globalTimeline?.clear();
      }
      scriptContentObserver?.disconnect();
      container.removeEventListener("click", handleLinkClick, true);
    };
  }, [html, resetToken, enableScaling, visualsReady]);

  useEffect(() => {
    if (disableLoadingOverlay) {
      setLoadingResource(null);
      return;
    }
    if (!loadingResource || hasPendingHtml) return;

    // Dismiss after the last update, including any HTML held by the iframe.
    const timer = window.setTimeout(
      () => setLoadingResource(null),
      RESOURCE_SETTLE_MS
    );
    return () => window.clearTimeout(timer);
  }, [
    disableLoadingOverlay,
    enableScaling,
    hasPendingHtml,
    html,
    loadingResource,
    resetToken,
  ]);

  const overlayMessage = (() => {
    if (disableLoadingOverlay) {
      return null;
    }

    if (loadingResource === "script" && scriptLoadingText)
      return scriptLoadingText;
    if (loadingResource === "style" && styleLoadingText)
      return styleLoadingText;
    if (loadingResource || !hasRenderedContent)
      return loadingText || localeTexts.sandboxLoadingText;
    return null;
  })();

  const isBlackboard = mode === "blackboard";
  const shouldStretchRootHeight = isBlackboard && stretchRootHeight;
  const sandboxWrapperStyle: React.CSSProperties = {
    position: "relative",
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    // Keep blackboard scroll behavior while centering content in non-blackboard mode
    justifyContent: shouldStretchRootHeight
      ? "flex-start"
      : isBlackboard
        ? "space-around"
        : "flex-start",
  };
  const sandboxContainerStyle: React.CSSProperties = {
    pointerEvents: overlayMessage ? "none" : undefined,
    margin: isBlackboard ? undefined : "auto 0",
    width: "100%",
    height: shouldStretchRootHeight ? "100%" : undefined,
    minHeight: shouldStretchRootHeight ? 0 : undefined,
    flex: shouldStretchRootHeight ? "1 1 auto" : undefined,
  };

  return (
    <div
      data-root-vh={hasRootVhHeight ? "true" : "false"}
      className="sandbox-wrapper"
      dir={dir ?? getMarkdownFlowDirection(locale)}
      lang={lang ?? getMarkdownFlowLanguage(locale)}
      style={sandboxWrapperStyle}
      aria-busy={!!overlayMessage}
    >
      <div
        ref={containerRef}
        className="sandbox-container"
        style={sandboxContainerStyle}
      />
      {overlayMessage && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <LoadingOverlayCard message={overlayMessage} />
        </div>
      )}
    </div>
  );
};

export default SandboxApp;
