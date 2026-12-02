import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { Badge, Button, TextField, VirtualList } from "./index";

describe("TextField", () => {
  it("labels the input and links hint and error", () => {
    render(<TextField label="Search" hint="Name or SKU" error="Too short" />);
    const input = screen.getByLabelText("Search");
    expect(input).toHaveAccessibleDescription("Name or SKU Too short");
    expect(input).toBeInvalid();
  });
  it("has no axe violations", async () => {
    const { container } = render(<div><TextField label="Search" hint="h" /><Button>Go</Button><Badge tone="success">In stock</Badge></div>);
    expect(await axe(container, { rules: { "color-contrast": { enabled: false } } })).toHaveNoViolations();
  });
});

describe("Button", () => {
  it("defaults to type=button so it never submits a form by accident", async () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(<form onSubmit={onSubmit}><Button>Plain</Button></form>);
    await userEvent.click(screen.getByRole("button", { name: "Plain" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("VirtualList", () => {
  it("renders only the visible window out of a large list", () => {
    render(<VirtualList count={10000} rowHeight={40} height={200} label="rows" renderRow={(i) => <span>row {i}</span>} />);
    const items = screen.getAllByRole("listitem");
    expect(items.length).toBeLessThan(20);
    expect(items[0]).toHaveAttribute("aria-setsize", "10000");
  });
  it("moves the window on scroll and signals near-end", () => {
    const onNearEnd = vi.fn();
    render(<VirtualList count={100} rowHeight={40} height={200} label="rows" renderRow={(i) => <span>row {i}</span>} onNearEnd={onNearEnd} />);
    const list = screen.getByRole("list", { name: "rows" });
    fireEvent.scroll(list, { target: { scrollTop: 40 * 50 } });
    expect(screen.getByText("row 52")).toBeInTheDocument();
    expect(screen.queryByText("row 0")).not.toBeInTheDocument();
    expect(onNearEnd).not.toHaveBeenCalled();
    fireEvent.scroll(list, { target: { scrollTop: 40 * 90 } });
    expect(onNearEnd).toHaveBeenCalled();
  });
});
