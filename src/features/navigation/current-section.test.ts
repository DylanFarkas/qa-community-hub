import { expect, it } from "vitest";
import { ariaCurrent, currentSection } from "./current-section";

it.each([
  ["/", "/"],
  ["/posts/12", "/"],
  ["/posts/12/edit", "/"],
  ["/posts/new", null],
  ["/pending", "/pending"],
  ["/notifications", "/notifications"],
  ["/favorites", "/favorites"],
  ["/admin/accounts", "/admin/accounts"],
  ["/admin/activity", "/admin/accounts"],
  ["/members/ana.perez", null],
])("%s pertenece a %s", (pathname, section) => {
  expect(currentSection(pathname)).toBe(section);
});

it("distingue la página de lo que está dentro de ella", () => {
  expect(ariaCurrent("/", "/")).toBe("page");
  expect(ariaCurrent("/", "/posts/12")).toBe("true");
  expect(ariaCurrent("/pending", "/")).toBeUndefined();
});
