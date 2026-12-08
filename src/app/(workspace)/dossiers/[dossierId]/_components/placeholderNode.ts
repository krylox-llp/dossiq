import { mergeAttributes, Node } from "@tiptap/react";

/**
 * A Placeholder (`[blister type]`) as an inline chip. It is an atom: clicking
 * selects it, and typing replaces it with the real value.
 */
export const PlaceholderNode = Node.create({
  name: "placeholder",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      label: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-label") ?? element.textContent?.replace(/^\[|\]$/g, "") ?? "",
        renderHTML: (attributes) => ({ "data-label": attributes.label as string }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-placeholder]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-placeholder": "",
        class: "dossiq-placeholder",
        title: "Placeholder: select and type to replace",
      }),
      `[${node.attrs.label as string}]`,
    ];
  },

  renderText({ node }) {
    return `[${node.attrs.label as string}]`;
  },
});
