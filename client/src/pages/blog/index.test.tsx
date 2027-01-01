import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BlogPost } from "@/blog/schema";
import BlogIndex from "./index";

const { route, api } = vi.hoisted(() => ({
  route: { search: "?page=2" },
  api: {
    getAllPosts: vi.fn(),
    getAllTags: vi.fn(),
    setLocation: vi.fn(),
  },
}));

vi.mock("wouter", () => ({
  Link: ({
    children,
    href,
  }: {
    children: import("react").ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,

  useSearch: () => route.search,

  useLocation: () => [
    "/blog",
    (to: string) => {
      const searchIndex = to.indexOf("?");
      route.search =
        searchIndex === -1 ? "" : to.slice(searchIndex);

      api.setLocation(to);
    },
  ],
}));

vi.mock("@/blog/parse", () => ({
  getAllPosts: api.getAllPosts,
  getAllTags: api.getAllTags,
}));

vi.mock("@/lib/seo", () => ({
  updateSEO: vi.fn(() => () => undefined),
  seoConfigs: {
    blog: { description: "Blog description" },
  },
}));

vi.mock("@/components/blog/ArticleCard", () => ({
  ArticleCard: ({ post }: { post: BlogPost }) => (
    <article>{post.frontmatter.title}</article>
  ),
}));

vi.mock("@/components/blog/ArticleCardHero", () => ({
  ArticleCardHero: () => <div>Featured post</div>,
}));

vi.mock("@/components/Footer", () => ({
  default: () => <footer />,
}));

vi.mock("framer-motion", () => ({
  motion: {
    div: ({
      children,
    }: {
      children: import("react").ReactNode;
    }) => <div>{children}</div>,
  },
}));

const posts = Array.from({ length: 12 }, (_, index) => {
  const number = index + 1;

  return {
    slug: `post-${number}`,
    frontmatter: {
      title: number === 1 ? "Needle match" : `Post ${number}`,
      description: `Description for post ${number}`,
      tags: ["linux"],
      featured: false,
    },
  };
}) as unknown as BlogPost[];

describe("BlogIndex pagination", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    route.search = "?page=2";

    api.getAllPosts.mockResolvedValue(posts);
    api.getAllTags.mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
  });

  it("resets to page 1 when searching from page 2", async () => {
    const user = userEvent.setup();

    render(<BlogIndex />);

    expect(await screen.findByText("Post 11")).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText("Search posts…"),
      "needle"
    );

    expect(await screen.findByText("Needle match")).toBeInTheDocument();
    expect(screen.queryByText("Post 11")).not.toBeInTheDocument();

    expect(api.setLocation).toHaveBeenCalledWith("/blog");
  });

  it("treats an invalid page parameter as page 1", async () => {
    route.search = "?page=abc";

    render(<BlogIndex />);

    expect(await screen.findByText("Needle match")).toBeInTheDocument();
    expect(screen.queryByText("Post 11")).not.toBeInTheDocument();
  });

  it("clamps an out-of-range page to the last available page", async () => {
    route.search = "?page=99";

    render(<BlogIndex />);

    expect(await screen.findByText("Post 11")).toBeInTheDocument();
    expect(screen.queryByText("Needle match")).not.toBeInTheDocument();
  });
});

