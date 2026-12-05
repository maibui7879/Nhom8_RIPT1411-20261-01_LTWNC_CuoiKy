import { Node } from "@tiptap/core";

export const PageBreak = Node.create({
  name: "pageBreak",
  priority: 1000,
  group: "block",
  atom: true,
  selectable: true,
  parseHTML: () => [{ tag: 'hr[data-page-break="true"]' }],
  renderHTML: () => ["hr", { "data-page-break": "true" }],
});

export const DefinitionList = Node.create({
  name: "definitionList",
  group: "block",
  content: "(definitionTerm | definitionDescription)+",
  parseHTML: () => [{ tag: "dl" }],
  renderHTML: () => ["dl", 0],
});

export const DefinitionTerm = Node.create({
  name: "definitionTerm",
  content: "inline*",
  defining: true,
  parseHTML: () => [{ tag: "dt" }],
  renderHTML: () => ["dt", 0],
});

export const DefinitionDescription = Node.create({
  name: "definitionDescription",
  content: "block+",
  defining: true,
  parseHTML: () => [{ tag: "dd" }],
  renderHTML: () => ["dd", 0],
});
