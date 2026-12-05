import JSZip from "jszip";
import { DOMParser, XMLSerializer } from "@xmldom/xmldom";

const WORD_NAMESPACES = new Set([
  "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  "http://purl.oclc.org/ooxml/wordprocessingml/main",
]);
export const SOURCE_PAGE_STYLE = "LmsSourcePageBreak";

function isWord(node: Node, name: string): node is Element {
  return (
    node.nodeType === 1 &&
    (node as Element).localName === name &&
    WORD_NAMESPACES.has((node as Element).namespaceURI ?? "")
  );
}

function child(parent: Element | undefined, name: string) {
  return parent
    ? Array.from(parent.childNodes).find((node): node is Element =>
        isWord(node, name),
      )
    : undefined;
}

function attribute(element: Element | undefined, name: string) {
  return element?.getAttributeNodeNS(element.namespaceURI, name)?.value ?? null;
}

function enabled(element: Element | undefined): boolean | undefined {
  if (!element) return undefined;
  return !["0", "false", "off"].includes(
    (attribute(element, "val") ?? "1").toLowerCase(),
  );
}

function parseXml(source: string) {
  if (source.length > 25 * 1024 * 1024 || /<!DOCTYPE/i.test(source))
    throw new Error("DOCUMENT_TEXT_LIMIT");
  const fail = () => {
    throw new Error("DOCUMENT_XML_INVALID");
  };
  return new DOMParser({
    errorHandler: { warning: () => {}, error: fail, fatalError: fail },
  }).parseFromString(source, "application/xml");
}

/** Expose pagination metadata Mammoth otherwise discards. No layout guessing. */
export async function prepareDocxPagination(data: Uint8Array) {
  const zip = await JSZip.loadAsync(data);
  const main = zip.file("word/document.xml");
  if (!main) throw new Error("DOCUMENT_XML_INVALID");
  const document = parseXml(await main.async("string"));
  const namespace = document.documentElement.namespaceURI;
  if (!namespace || !WORD_NAMESPACES.has(namespace))
    throw new Error("DOCUMENT_XML_INVALID");
  const styles = new Map<string, { parent: string | null; before?: boolean }>();
  let defaultStyle: string | null = null;
  const styleFile = zip.file("word/styles.xml");
  if (styleFile) {
    const styleDocument = parseXml(await styleFile.async("string"));
    for (const style of Array.from(
      styleDocument.getElementsByTagNameNS(namespace, "style"),
    )) {
      if (attribute(style, "type") !== "paragraph") continue;
      const id = attribute(style, "styleId");
      if (!id) continue;
      styles.set(id, {
        parent: attribute(child(style, "basedOn"), "val"),
        before: enabled(child(child(style, "pPr"), "pageBreakBefore")),
      });
      if (["1", "true", "on"].includes(attribute(style, "default") ?? ""))
        defaultStyle = id;
    }
  }
  function styleBreak(id: string | null, seen = new Set<string>()): boolean {
    if (!id || seen.has(id)) return false;
    seen.add(id);
    const style = styles.get(id);
    return style?.before ?? styleBreak(style?.parent ?? null, seen);
  }
  const inferred = new Set<Node>();
  for (const paragraph of Array.from(
    document.getElementsByTagNameNS(namespace, "p"),
  )) {
    const properties = child(paragraph, "pPr");
    const before =
      enabled(child(properties, "pageBreakBefore")) ??
      styleBreak(attribute(child(properties, "pStyle"), "val") ?? defaultStyle);
    if (!before) continue;
    const run = document.createElementNS(namespace, "w:r");
    const marker = document.createElementNS(namespace, "w:br");
    marker.setAttributeNS(namespace, "w:type", "page");
    run.appendChild(marker);
    paragraph.insertBefore(
      run,
      properties ? properties.nextSibling : paragraph.firstChild,
    );
    inferred.add(marker);
  }

  // Adjacent cached/property markers and explicit breaks describe the same
  // boundary. Keep consecutive explicit breaks (intentional blank pages).
  const tokens: Node[] = [];
  const boundary = (node: Node) =>
    isWord(node, "lastRenderedPageBreak") ||
    (isWord(node, "br") && attribute(node, "type") === "page");
  function collect(node: Node) {
    if (node.nodeType !== 1) return;
    if (isWord(node, "pPr") || isWord(node, "rPr") || isWord(node, "sectPr"))
      return;
    if (
      boundary(node) ||
      isWord(node, "drawing") ||
      isWord(node, "pict") ||
      isWord(node, "object") ||
      isWord(node, "tab") ||
      isWord(node, "br") ||
      (isWord(node, "t") && node.textContent)
    ) {
      tokens.push(node);
      return;
    }
    const start = tokens.length;
    for (const entry of Array.from(node.childNodes)) collect(entry);
    // An empty paragraph still occupies space in Word. It must separate two
    // cached boundaries when the source deliberately contains a blank page.
    if (isWord(node, "p") && tokens.length === start) tokens.push(node);
  }
  collect(document.documentElement);
  let previous: Node | undefined;
  let hasContent = false;
  for (const token of tokens) {
    if (!boundary(token)) {
      previous = token;
      hasContent = true;
      continue;
    }
    const derived =
      isWord(token, "lastRenderedPageBreak") || inferred.has(token);
    if (derived && (!hasContent || (previous && boundary(previous)))) {
      token.parentNode?.removeChild(token);
      continue;
    }
    if (
      previous &&
      boundary(previous) &&
      (isWord(previous, "lastRenderedPageBreak") || inferred.has(previous))
    )
      previous.parentNode?.removeChild(previous);
    previous = token;
  }
  for (const cached of Array.from(
    document.getElementsByTagNameNS(namespace, "lastRenderedPageBreak"),
  )) {
    const marker = document.createElementNS(namespace, "w:br");
    marker.setAttributeNS(namespace, "w:type", "page");
    cached.parentNode?.replaceChild(marker, cached);
  }
  zip.file(
    "word/document.xml",
    new XMLSerializer().serializeToString(document),
  );
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export type WordElement = {
  type: string;
  breakType?: string;
  fontSize?: number;
  styleName?: string;
  children?: WordElement[];
};

/** Lift inline page breaks out of paragraphs/runs without losing their marks. */
export function splitWordPages(document: WordElement) {
  let skippedTableBreaks = 0;
  const isBreak = (element: WordElement) =>
    element.type === "break" && element.breakType === "page";
  function countBreaks(element: WordElement): number {
    return (
      Number(isBreak(element)) +
      (element.children ?? []).reduce(
        (count, item) => count + countBreaks(item),
        0,
      )
    );
  }
  function split(element: WordElement): WordElement[] {
    if (isBreak(element)) return [element];
    if (element.type === "table") {
      skippedTableBreaks += countBreaks(element);
      return [element];
    }
    if (!element.children) return [element];
    const children = element.children.flatMap(split);
    if (!children.some(isBreak)) return [{ ...element, children }];
    const result: WordElement[] = [];
    let fragment: WordElement[] = [];
    for (const item of children) {
      if (isBreak(item)) {
        if (fragment.length) result.push({ ...element, children: fragment });
        result.push(item);
        fragment = [];
      } else fragment.push(item);
    }
    if (fragment.length) result.push({ ...element, children: fragment });
    return result;
  }
  let pageBreaks = 0;
  const children = (document.children ?? []).flatMap(split).map((element) => {
    if (!isBreak(element)) return element;
    pageBreaks++;
    return { type: "paragraph", styleName: SOURCE_PAGE_STYLE, children: [] };
  });
  return {
    document: { ...document, children },
    pageBreaks,
    skippedTableBreaks,
  };
}
