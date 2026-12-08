import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UserAvatar, getAvatarInitial } from "./user-avatar";

describe("UserAvatar", () => {
  it("uses the first character when no avatar URL is available", () => {
    const { container } = render(<UserAvatar name=" Nguyễn An " />);

    expect(container.querySelector(".shell-avatar")).toHaveTextContent("N");
    expect(container.querySelector("img")).not.toBeInTheDocument();
  });

  it("falls back to the first character when the image fails", () => {
    const { container } = render(
      <UserAvatar
        name="Trường Nguyễn"
        avatarUrl="https://cdn.test/avatar.jpg"
      />,
    );
    const image = container.querySelector("img");

    expect(image).toBeInTheDocument();
    fireEvent.error(image!);

    expect(container.querySelector(".shell-avatar")).toHaveTextContent("T");
    expect(container.querySelector("img")).not.toBeInTheDocument();
  });

  it("rejects malformed avatar URLs before rendering an image", () => {
    const { container } = render(
      <UserAvatar name="Admin" avatarUrl="not-a-valid-avatar" />,
    );

    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(getAvatarInitial("Admin")).toBe("A");
  });
});
