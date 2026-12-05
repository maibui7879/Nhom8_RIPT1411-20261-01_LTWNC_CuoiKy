import { Mark } from "@tiptap/core";

export function validFontSize(value: unknown): number | null {
  const size = Number(value);
  return Number.isFinite(size) && size >= 8 && size <= 72
    ? Math.round(size * 2) / 2
    : null;
}

export const FontSize = Mark.create({
  name: "fontSize",
  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (element) => {
          const explicit = element.getAttribute("data-font-size");
          if (explicit) return validFontSize(explicit);
          const raw = element.style.fontSize;
          if (!/^\d+(?:\.\d+)?(?:pt|px)$/.test(raw)) return null;
          return validFontSize(
            parseFloat(raw) * (raw.endsWith("px") ? 0.75 : 1),
          );
        },
        renderHTML: (attributes) => {
          const size = validFontSize(attributes.size);
          return size === null
            ? {}
            : { "data-font-size": String(size), style: `font-size: ${size}pt` };
        },
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-font-size]" }, { tag: "span[style*=font-size]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", HTMLAttributes, 0];
  },
});
