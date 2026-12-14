// Mirrors cms-backend/src/newsletter/blocks. The backend re-validates everything,
// so these types and field specs only drive the editing UI.

export type BlockType =
  | "header"
  | "text"
  | "heading"
  | "card"
  | "stats"
  | "image"
  | "columns"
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
        hint: "Choose from Media, or paste an https:// link.",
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
      imagePosition: "left",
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
      {
        kind: "select",
        key: "imagePosition",
        label: "Image position",
        options: [
          { value: "left", label: "Left of the text" },
          { value: "top", label: "Above the text" },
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
    defaults: { title: "", imageUrl: "", alt: "", linkUrl: "", maxWidth: 240, align: "center" },
    fields: [
      { kind: "text", key: "title", label: "Title (optional)" },
      { kind: "image", key: "imageUrl", label: "Image URL" },
      { kind: "text", key: "alt", label: "Description (alt text)" },
      { kind: "url", key: "linkUrl", label: "Link URL (optional)" },
      {
        kind: "number",
        key: "maxWidth",
        label: "Width (px)",
        min: 40,
        max: 536,
        hint: "Small icon ≈ 80–120, medium ≈ 240, full width = 536.",
      },
      {
        kind: "select",
        key: "align",
        label: "Position",
        options: [
          { value: "left", label: "Left" },
          { value: "center", label: "Centre" },
          { value: "right", label: "Right" },
        ],
      },
    ],
    summary: (b) => str(b.title) || str(b.alt) || (str(b.imageUrl) ? "Image" : "No image yet"),
  },
  {
    type: "columns",
    label: "Image columns",
    description: "2–4 images side by side, each with a title, text and link",
    defaults: {
      imageWidth: 120,
      align: "center",
      items: [
        {
          imageUrl: "",
          imageAlt: "",
          imageLinkUrl: "",
          title: "First",
          text: "",
          linkText: "",
          linkUrl: "",
        },
        {
          imageUrl: "",
          imageAlt: "",
          imageLinkUrl: "",
          title: "Second",
          text: "",
          linkText: "",
          linkUrl: "",
        },
      ],
    },
    fields: [
      {
        kind: "number",
        key: "imageWidth",
        label: "Image width (px)",
        min: 40,
        max: 280,
        hint: "Never wider than its column. 2 columns ≈ up to 240, 4 columns ≈ 110.",
      },
      {
        kind: "select",
        key: "align",
        label: "Alignment",
        options: [
          { value: "center", label: "Centre" },
          { value: "left", label: "Left" },
        ],
      },
      {
        kind: "list",
        key: "items",
        label: "Columns (up to 4)",
        addLabel: "Add column",
        itemLabel: "Column",
        fields: [
          { kind: "image", key: "imageUrl", label: "Image" },
          { kind: "text", key: "imageAlt", label: "Image description (alt text)" },
          { kind: "url", key: "imageLinkUrl", label: "Image link URL (optional)" },
          { kind: "text", key: "title", label: "Title" },
          { kind: "textarea", key: "text", label: "Text" },
          { kind: "text", key: "linkText", label: "Link text" },
          { kind: "url", key: "linkUrl", label: "Link URL" },
        ],
      },
    ],
    summary: (b) => `${Array.isArray(b.items) ? b.items.length : 0} columns`,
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

// A generic, reusable skeleton: placeholder text everywhere and every image slot
// left empty. Upload your images in Media, paste their https URLs into the
// blocks, then replace the placeholder text.
export function skeletonPreset(): EmailBlock[] {
  const article = (n: number): EmailBlock => ({
    ...createBlock("card"),
    variant: "light",
    imagePosition: "top",
    title: `Article or update ${n}`,
    linkText: "Read more",
    linkUrl: "https://www.eicetechnology.com/blog",
    description: "One or two lines summarising this item. Replace this text.",
    tags: ["Topic one", "Topic two"],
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
        "Hi there,\n\nWrite a short, friendly introduction here: what this newsletter is about and why it matters to the reader.",
    },
    {
      ...createBlock("image"),
      alt: "Newsletter banner",
      maxWidth: 536,
      align: "center",
    },
    createBlock("divider"),
    {
      ...createBlock("heading"),
      title: "This month's highlights",
      linkText: "View all",
      linkUrl: "https://www.eicetechnology.com/blog",
    },
    article(1),
    article(2),
    article(3),
    {
      ...createBlock("button"),
      text: "Visit our website",
      url: "https://www.eicetechnology.com/",
      align: "center",
    },
    {
      ...createBlock("stats"),
      title: "At a glance",
      subtitle: "A line about your company or this edition.",
      items: [
        { iconUrl: "", value: "00+", label: "First number" },
        { iconUrl: "", value: "00+", label: "Second number" },
        { iconUrl: "", value: "00+", label: "Third number" },
        { iconUrl: "", value: "00+", label: "Fourth number" },
      ],
      footerHeading: "",
      footerText: "",
    },
    { ...createBlock("image"), title: "Our clients", alt: "Our clients" },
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
    id: "skeleton",
    label: "Newsletter skeleton (add your images)",
    description: "Header, intro, banner, 3 article cards, button, stats, clients, footer",
    build: () => ({ blocks: skeletonPreset(), settings: { ...DEFAULT_SETTINGS } }),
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
