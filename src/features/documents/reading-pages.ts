import type { Element, ElementContent, Root } from "hast";

/** Split only at top-level semantic markers: never cut a table or glossary. */
export function readingPages() {
  return (tree: Root) => {
    const pages: ElementContent[][] = [[]];
    for (const node of tree.children) {
      if (
        node.type === "element" &&
        node.tagName === "hr" &&
        node.properties.dataPageBreak === "true"
      ) {
        pages.push([]);
      } else if (node.type !== "doctype") {
        pages[pages.length - 1].push(node);
      }
    }
    if (pages.length === 1) return;
    tree.children = pages.map((children, index): Element => ({
      type: "element",
      tagName: "section",
      properties: { dataReadingPage: index, dataReadingTotal: pages.length },
      children,
    }));
  };
}
