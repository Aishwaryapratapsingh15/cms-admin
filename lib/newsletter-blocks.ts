// Mirrors cms-backend/src/newsletter/blocks. The backend re-validates everything,
// so these types and field specs only drive the editing UI.

export type BlockType =
  | "header"
  | "text"
  | "heading"
  | "card"
  | "stats"
  | "image"
  | "button"
  | "divider"
  | "spacer"
  | "footer";

// Blocks are edited as loosely-typed records: the field specs below decide what
// each type exposes, and the server is the source of truth for what is valid.
export interface EmailBlock {
  id: string;
  type: BlockType;
  [field: string]: unknown;
}

export interface LayoutSettings {
  accentColor: string;
  backgroundColor: string;
}

export const DEFAULT_SETTINGS: LayoutSettings = {
  accentColor: "#0EA5E9",
  backgroundColor: "#ffffff",
};

export type FieldSpec =
  | {
      kind: "text" | "textarea" | "url" | "image" | "color" | "markdown";
      key: string;
      label: string;
      hint?: string;
      placeholder?: string;
    }
  | {
      kind: "number";
      key: string;
      label: string;
      min: number;
      max: number;
      hint?: string;
    }
  | {
      kind: "select";
      key: string;
      label: string;
      options: { value: string; label: string }[];
    }
  | {
      kind: "strings";
      key: string;
      label: string;
      addLabel: string;
      hint?: string;
    }
  | {
      kind: "list";
      key: string;
      label: string;
      addLabel: string;
      itemLabel: string;
      fields: FieldSpec[];
    };

export interface BlockDefinition {
  type: BlockType;
  label: string;
  description: string;
  defaults: Record<string, unknown>;
  fields: FieldSpec[];
  // Shown in the collapsed block header so a long layout stays scannable.
  summary: (block: EmailBlock) => string;
}

const str = (value: unknown) => (typeof value === "string" ? value : "");

export const BLOCK_DEFINITIONS: BlockDefinition[] = [
  {
    type: "header",
    label: "Header",
    description: "Logo with a website link",
    defaults: {
      logoUrl: "",
      logoAlt: "",
      logoWidth: 150,
      linkText: "",
      linkUrl: "",
    },
    fields: [
      {
        kind: "image",
        key: "logoUrl",
        label: "Logo image URL",
        hint: "https:// link; upload it in Media and paste its URL.",
      },
      { kind: "text", key: "logoAlt", label: "Logo description (alt text)" },
      {
        kind: "number",
        key: "logoWidth",
        label: "Logo width (px)",
        min: 40,
        max: 400,
      },
      {
        kind: "text",
        key: "linkText",
        label: "Link text",
        placeholder: "www.example.com",
      },
      {
        kind: "url",
        key: "linkUrl",
        label: "Link URL",
        placeholder: "https://...",
      },
    ],
    summary: (b) => str(b.linkText) || str(b.logoAlt) || "Logo",
  },
  {
    type: "text",
    label: "Text",
    description: "Paragraphs, lists, links",
    defaults: { markdown: "Write your message here." },
    fields: [{ kind: "markdown", key: "markdown", label: "Content" }],
    summary: (b) =>
      str(b.markdown)
        .replace(/[#*_>`\[\]]/g, "")
        .slice(0, 60),
  },
  {
    type: "heading",
    label: "Section heading",
    description: "Title with an optional “View all” link",
    defaults: { title: "Section title", linkText: "", linkUrl: "" },
    fields: [
      { kind: "text", key: "title", label: "Title" },
      {
        kind: "text",
        key: "linkText",
        label: "Link text",
        placeholder: "View All",
      },
      {
        kind: "url",
        key: "linkUrl",
        label: "Link URL",
        placeholder: "https://...",
      },
    ],
    summary: (b) => str(b.title),
  },
  {
    type: "card",
    label: "Card",
    description: "Image, title, link, description and tags — for a service or product",
    defaults: {
      variant: "light",
      imageUrl: "",
      imageAlt: "",
      imageWidth: 34,
      imageLinkUrl: "",
      title: "Card title",
      linkText: "Learn more",
      linkUrl: "",
      badgeImageUrl: "",
      badgeImageAlt: "",
      badgeLinkUrl: "",
      description: "",
      tags: [],
    },
    fields: [
      {
        kind: "select",
        key: "variant",
        label: "Background",
        options: [
          { value: "light", label: "Light grey" },
          { value: "white", label: "White" },
        ],
      },
      { kind: "image", key: "imageUrl", label: "Icon / logo URL" },
      { kind: "text", key: "imageAlt", label: "Icon description (alt text)" },
      {
        kind: "number",
        key: "imageWidth",
        label: "Icon width (px)",
        min: 16,
        max: 140,
      },
      { kind: "url", key: "imageLinkUrl", label: "Icon link URL (optional)" },
      { kind: "text", key: "title", label: "Title" },
      {
        kind: "text",
        key: "linkText",
        label: "Link text",
        placeholder: "Learn more",
      },
      { kind: "url", key: "linkUrl", label: "Link URL" },
      {
        kind: "image",
        key: "badgeImageUrl",
        label: "Badge image URL (optional)",
        hint: "e.g. a “Watch on YouTube” button",
      },
      {
        kind: "text",
        key: "badgeImageAlt",
        label: "Badge description (alt text)",
      },
      { kind: "url", key: "badgeLinkUrl", label: "Badge link URL" },
      { kind: "textarea", key: "description", label: "Description" },
      {
        kind: "strings",
        key: "tags",
        label: "Tags",
        addLabel: "Add tag",
        hint: "Shown in capitals, separated by |",
      },
    ],
    summary: (b) => str(b.title) || str(b.description).slice(0, 50),
  },
  {
    type: "stats",
    label: "Stats band",
    description: "Dark band with numbers and a certifications line",
    defaults: {
      title: "By the Numbers",
      subtitle: "",
      items: [
        { iconUrl: "", value: "10+", label: "Years" },
        { iconUrl: "", value: "50+", label: "Clients" },
      ],
      footerHeading: "",
      footerText: "",
      backgroundColor: "#09162A",
      backgroundImageUrl: "",
    },
    fields: [
      { kind: "text", key: "title", label: "Title" },
      { kind: "text", key: "subtitle", label: "Subtitle" },
      {
        kind: "list",
        key: "items",
        label: "Numbers",
        addLabel: "Add number",
        itemLabel: "Number",
        fields: [
          { kind: "image", key: "iconUrl", label: "Icon URL (optional)" },
          { kind: "text", key: "value", label: "Value", placeholder: "16+" },
          {
            kind: "text",
            key: "label",
            label: "Label",
            placeholder: "Years of Experience",
          },
        ],
      },
      {
        kind: "text",
        key: "footerHeading",
        label: "Line heading",
        placeholder: "PROUDLY CERTIFIED",
      },
      {
        kind: "text",
        key: "footerText",
        label: "Line text",
        placeholder: "ISO 9001 • ISO/IEC 27001",
      },
      { kind: "color", key: "backgroundColor", label: "Background colour" },
      {
        kind: "image",
        key: "backgroundImageUrl",
        label: "Background texture URL (optional)",
      },
    ],
    summary: (b) => str(b.title),
  },
  {
    type: "image",
    label: "Image",
    description: "Full-width picture, optionally with a title and link",
    defaults: { title: "", imageUrl: "", alt: "", linkUrl: "", maxWidth: 536 },
    fields: [
      { kind: "text", key: "title", label: "Title (optional)" },
      { kind: "image", key: "imageUrl", label: "Image URL" },
      { kind: "text", key: "alt", label: "Description (alt text)" },
      { kind: "url", key: "linkUrl", label: "Link URL (optional)" },
      {
        kind: "number",
        key: "maxWidth",
        label: "Max width (px)",
        min: 100,
        max: 536,
      },
    ],
    summary: (b) => str(b.title) || str(b.alt) || (str(b.imageUrl) ? "Image" : "No image yet"),
  },
  {
    type: "button",
    label: "Button",
    description: "Call-to-action button",
    defaults: { text: "Learn more", url: "", align: "center", color: "" },
    fields: [
      { kind: "text", key: "text", label: "Button text" },
      {
        kind: "url",
        key: "url",
        label: "Link URL",
        hint: "The button is hidden until it has a link.",
      },
      {
        kind: "select",
        key: "align",
        label: "Alignment",
        options: [
          { value: "left", label: "Left" },
          { value: "center", label: "Centre" },
          { value: "right", label: "Right" },
        ],
      },
      { kind: "color", key: "color", label: "Colour (blank = accent colour)" },
    ],
    summary: (b) => str(b.text),
  },
  {
    type: "divider",
    label: "Divider",
    description: "A thin line",
    defaults: {},
    fields: [],
    summary: () => "",
  },
  {
    type: "spacer",
    label: "Spacer",
    description: "Empty vertical space",
    defaults: { height: 24 },
    fields: [{ kind: "number", key: "height", label: "Height (px)", min: 8, max: 80 }],
    summary: (b) => `${b.height ?? 24}px`,
  },
  {
    type: "footer",
    label: "Footer",
    description: "Social icons, contact details and offices",
    defaults: {
      socialHeading: "Social Handles",
      socials: [],
      contactHeading: "Get in Touch:",
      email: "",
      phones: [],
      officesHeading: "OFFICES:",
      offices: [],
      backgroundColor: "#09162A",
      backgroundImageUrl: "",
    },
    fields: [
      { kind: "text", key: "socialHeading", label: "Social heading" },
      {
        kind: "list",
        key: "socials",
        label: "Social links",
        addLabel: "Add social link",
        itemLabel: "Link",
        fields: [
          { kind: "image", key: "iconUrl", label: "Icon image URL" },
          { kind: "url", key: "url", label: "Profile URL" },
          {
            kind: "text",
            key: "label",
            label: "Name (alt text)",
            placeholder: "LinkedIn",
          },
        ],
      },
      { kind: "text", key: "contactHeading", label: "Contact heading" },
      { kind: "text", key: "email", label: "Email" },
      {
        kind: "strings",
        key: "phones",
        label: "Phone numbers",
        addLabel: "Add phone",
      },
      { kind: "text", key: "officesHeading", label: "Offices heading" },
      {
        kind: "list",
        key: "offices",
        label: "Offices",
        addLabel: "Add office",
        itemLabel: "Office",
        fields: [
          {
            kind: "text",
            key: "name",
            label: "Country / name",
            placeholder: "India",
          },
          { kind: "textarea", key: "address", label: "Address" },
        ],
      },
      { kind: "color", key: "backgroundColor", label: "Background colour" },
      {
        kind: "image",
        key: "backgroundImageUrl",
        label: "Background texture URL (optional)",
      },
    ],
    summary: (b) => str(b.email) || "Contact & offices",
  },
];

export const BLOCK_DEFINITION_BY_TYPE = Object.fromEntries(
  BLOCK_DEFINITIONS.map((definition) => [definition.type, definition]),
) as Record<BlockType, BlockDefinition>;

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `b-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function createBlock(type: BlockType): EmailBlock {
  const definition = BLOCK_DEFINITION_BY_TYPE[type];
  return { id: newId(), type, ...structuredClone(definition.defaults) };
}

// Fresh ids so a preset loaded twice (or into two campaigns) never shares keys.
export function withFreshIds(blocks: EmailBlock[]): EmailBlock[] {
  return blocks.map((block) => ({ ...structuredClone(block), id: newId() }));
}

// Ready-made starting layout modelled on EICE's own newsletter. Images are left
// blank on purpose: they must be hosted https URLs (upload in Media), because
// inline base64 images are blocked or clipped by Gmail and Outlook.
export function eicePreset(): EmailBlock[] {
  const card = (
    variant: "light" | "white",
    title: string,
    linkText: string,
    linkUrl: string,
    description: string,
    tags: string[],
    extra: Record<string, unknown> = {},
  ): EmailBlock => ({
    ...createBlock("card"),
    variant,
    title,
    linkText,
    linkUrl,
    description,
    tags,
    ...extra,
  });

  return [
    {
      ...createBlock("header"),
      logoAlt: "EICE",
      linkText: "www.eicetechnology.com",
      linkUrl: "https://www.eicetechnology.com/",
    },
    {
      ...createBlock("text"),
      markdown:
        "Hi there,\n\nThe right technology can do more than digitize processes, it can make the way your organization works smarter, faster, and more connected.\n\nAt EICE Technology, we combine AI, enterprise software, cloud, and digital engineering to create solutions built around real business needs.\n\nTake a look at some of our products and services designed to help organizations modernize, optimize and grow.",
    },
    createBlock("divider"),
    {
      ...createBlock("heading"),
      title: "Our Services",
      linkText: "View All",
      linkUrl: "https://www.eicetechnology.com/services",
    },
    card(
      "light",
      "AI/ML & Generative AI",
      "Learn more",
      "https://www.eicetechnology.com/services/ai-ml",
      "Production-ready AI, machine learning, RAG, chatbots and AI agents tailored to business goals.",
      ["Chatbots & AI Agents", "RAG Solutions", "Machine Learning", "Predictive Analytics"],
    ),
    card(
      "light",
      "Digital Transformation",
      "Learn more",
      "https://www.eicetechnology.com/services/digital-transformation",
      "Modernize operations through process automation, legacy modernization and system integration.",
      ["Process Automation", "Legacy Modernization", "ERP & CRM Integration", "Data Analytics"],
    ),
    card(
      "light",
      "Cloud Services",
      "Learn more",
      "https://www.eicetechnology.com/services/cloud",
      "Secure, scalable AWS, Azure and GCP solutions, including migration and cost optimization.",
      [
        "Cloud Migration",
        "AWS, Azure & GCP",
        "Cost Optimization",
        "DevOps & CI/CD",
        "Cloud Security",
      ],
    ),
    {
      ...createBlock("heading"),
      title: "Our Products",
      linkText: "View All",
      linkUrl: "https://www.eicetechnology.com/products",
    },
    card(
      "white",
      "Hospitality ERP",
      "Watch demo",
      "https://www.youtube.com/watch?v=cg1qw-jNKvY",
      "Hospitality ERP uniting front desk, dining, billing and back-office operations.",
      ["Room Booking", "Member Suite", "Banquet Billing", "Account & Finance", "POS"],
    ),
    card(
      "white",
      "Container Load Optimizer",
      "Watch demo",
      "https://www.youtube.com/watch?v=T5DCCbJBq6M",
      "Optimizes container and cargo loading to maximize space and reduce wasted capacity.",
      ["Choose Container", "Enter Cargo", "Multi-Container Load"],
    ),
    card(
      "white",
      "Secure File Storage",
      "Watch demo",
      "https://www.youtube.com/watch?v=3anJ2Nt-jZ0",
      "Enterprise-grade file storage, centralized access and secure team collaboration.",
      ["Secure File Storage", "Team Collaboration", "Full Enterprise Control"],
    ),
    {
      ...createBlock("stats"),
      title: "EICE by the Numbers",
      subtitle: "A full-stack engineering partner, AI-led.",
      items: [
        { iconUrl: "", value: "16+", label: "Years of Experience" },
        { iconUrl: "", value: "60+", label: "Global Clients" },
        { iconUrl: "", value: "180+", label: "Successful Projects" },
        { iconUrl: "", value: "15+", label: "Countries Served" },
      ],
      footerHeading: "Proudly certified",
      footerText: "CMMI Level 3 • ISO 9001 • ISO/IEC 27001 • ISO/IEC 20000",
    },
    { ...createBlock("image"), title: "Our Clients", alt: "Our clients" },
    {
      ...createBlock("footer"),
      email: "info@eicetechnology.com",
      phones: ["+91-9871895200", "+1 832 280 4632"],
      offices: [
        {
          name: "India",
          address: "6th floor, Platina Heights, C-24, Sector 62, Noida, Uttar Pradesh 201301",
        },
        {
          name: "USA",
          address: "11011 Richmond Ave, Suite 715, Houston, TX 77042",
        },
      ],
    },
  ];
}

export interface LayoutPreset {
  id: string;
  label: string;
  description: string;
  build: () => { blocks: EmailBlock[]; settings: LayoutSettings };
}

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: "eice",
    label: "EICE company newsletter",
    description: "Header, intro, services, products, stats, clients, footer",
    build: () => ({ blocks: eicePreset(), settings: { ...DEFAULT_SETTINGS } }),
  },
  {
    id: "simple",
    label: "Simple announcement",
    description: "Header, a text section, a button and a footer",
    build: () => ({
      blocks: [
        createBlock("header"),
        {
          ...createBlock("text"),
          markdown: "Hi there,\n\nWrite your announcement here.",
        },
        createBlock("button"),
        createBlock("footer"),
      ],
      settings: { ...DEFAULT_SETTINGS },
    }),
  },
];
