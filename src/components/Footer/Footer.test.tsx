import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { company, developer } from "../../config/company";
import { footerContent } from "../../config/footer";
import type { NewsletterHandler } from "../../lib/subscribe";
import Footer from "./Footer";
import type { FooterLinkComponent } from "./shared";

afterEach(() => vi.useRealTimers());

describe("Footer", () => {
  it("renders the contentinfo landmark with the logo link, tagline and three labelled navigations", () => {
    render(<Footer />);

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: company.name })).toHaveAttribute("href", "/");
    expect(screen.getByText(company.tagline)).toBeInTheDocument();
    for (const name of ["Footer", "Social media", "Legal"]) {
      expect(screen.getByRole("navigation", { name })).toBeInTheDocument();
    }
  });

  it("builds the link columns from configuration and leaves out the disabled Resources column", () => {
    render(<Footer />);
    const nav = within(screen.getByRole("navigation", { name: "Footer" }));

    expect(nav.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Services",
      "Products",
      "Company",
    ]);
    expect(nav.getByRole("list", { name: "Services" }).querySelectorAll("li")).toHaveLength(4);
    expect(nav.getByRole("link", { name: "Mobile App Development" })).toHaveAttribute(
      "href",
      "/services/mobile-app-development",
    );
    expect(nav.getByRole("link", { name: "F.R.I.D.A.Y." })).toHaveAttribute("href", "/products/friday");
    expect(screen.queryByRole("link", { name: /^(FAQ|Documentation|Support)$/ })).not.toBeInTheDocument();
  });

  it("lists the four legal pages in the legal navigation", () => {
    render(<Footer />);
    const legal = within(screen.getByRole("navigation", { name: "Legal" }));

    expect(legal.getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Privacy Policy", "/privacy-policy"],
      ["Terms & Conditions", "/terms-and-conditions"],
      ["Disclaimer", "/disclaimer"],
      ["Cookie Policy", "/cookie-policy"],
    ]);
  });

  it("shows only configured social profiles, opening externally and safely", () => {
    render(<Footer />);
    const social = within(screen.getByRole("navigation", { name: "Social media" }));
    const links = social.getAllByRole("link");

    expect(links).toHaveLength(2);
    expect(social.getByRole("link", { name: "GitHub (opens in a new tab)" })).toHaveAttribute("href", developer.github);
    expect(social.getByRole("link", { name: "LinkedIn (opens in a new tab)" })).toHaveAttribute("href", developer.linkedin);
    for (const link of links) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("computes the copyright years from the clock", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-01T12:00:00Z"));
    render(<Footer />);

    expect(screen.getByText("© 2026–2027 Vexora Technology. All Rights Reserved.")).toBeInTheDocument();
  });

  it("describes the illustration once, for screen readers, with the logo tile left decorative", () => {
    render(<Footer />);

    expect(screen.getByRole("img", { name: /cube-headed developer/i })).toBeInTheDocument();
    expect(document.querySelector("footer .vx-tile")).toHaveAttribute("alt", "");
  });

  it("passes a valid address from the Start a Project field to the inquiry form", async () => {
    const onStartProject = vi.fn();
    const user = userEvent.setup();
    render(<Footer onStartProject={onStartProject} />);

    expect(screen.getByRole("heading", { level: 2, name: footerContent.cta.heading })).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: footerContent.cta.inputLabel }), "jay@example.com");
    await user.click(screen.getByRole("button", { name: footerContent.cta.submitLabel }));

    expect(onStartProject).toHaveBeenCalledExactlyOnceWith("jay@example.com");
  });

  it("rejects an invalid address with a message and does not continue", async () => {
    const onStartProject = vi.fn();
    const user = userEvent.setup();
    render(<Footer onStartProject={onStartProject} />);

    const input = screen.getByRole("textbox", { name: footerContent.cta.inputLabel });
    await user.type(input, "not-an-email");
    await user.click(screen.getByRole("button", { name: footerContent.cta.submitLabel }));

    expect(onStartProject).not.toHaveBeenCalled();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();

    await user.type(input, "!");
    expect(input).toHaveAttribute("aria-invalid", "false");
  });

  it("switches to a working newsletter form when a subscribe handler is provided", async () => {
    const onSubscribe = vi.fn<NewsletterHandler>().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<Footer onSubscribe={onSubscribe} />);

    expect(screen.getByRole("heading", { level: 2, name: footerContent.newsletter.heading })).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: footerContent.newsletter.inputLabel }), "jay@example.com");
    await user.click(screen.getByRole("button", { name: footerContent.newsletter.submitLabel }));

    expect(onSubscribe).toHaveBeenCalledWith("jay@example.com", expect.any(AbortSignal));
    expect(await screen.findByText("Thanks, you’re subscribed.")).toBeInTheDocument();
  });

  it("shows a retryable error when the newsletter request fails", async () => {
    const onSubscribe = vi.fn<NewsletterHandler>().mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();
    render(<Footer onSubscribe={onSubscribe} />);

    await user.type(screen.getByRole("textbox", { name: footerContent.newsletter.inputLabel }), "jay@example.com");
    await user.click(screen.getByRole("button", { name: footerContent.newsletter.submitLabel }));

    expect(await screen.findByText(/couldn’t subscribe you right now/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: footerContent.newsletter.submitLabel })).toBeEnabled();
  });

  it("renders internal links through a custom LinkComponent but keeps social links as plain anchors", () => {
    const CustomLink: FooterLinkComponent = ({ href, children, ...rest }) => (
      <a href={href} data-router-link="true" {...rest}>
        {children}
      </a>
    );
    render(<Footer LinkComponent={CustomLink} />);

    expect(screen.getByRole("link", { name: "About Us" })).toHaveAttribute("data-router-link", "true");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("data-router-link", "true");
    expect(screen.getByRole("link", { name: "GitHub (opens in a new tab)" })).not.toHaveAttribute("data-router-link");
  });
});
