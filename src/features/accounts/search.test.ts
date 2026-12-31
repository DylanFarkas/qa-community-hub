import { expect, it } from "vitest";
import type { AccountSummary } from "./queries";
import { searchAccounts } from "./search";

function account(fullName: string, jobTitle: string | null): AccountSummary {
  const username = fullName.toLowerCase().replace(" ", ".");
  return {
    id: username,
    fullName,
    username,
    avatarPath: null,
    jobTitle,
    email: `${username}@example.com`,
    role: "member",
    status: "active",
    mustChangePassword: false,
    registeredOn: "29 dic 2026",
  };
}

const accounts = [
  account("Valentina Ríos", "Líder técnica"),
  account("Mateo Salazar", null),
];

it.each([
  ["  ", ["Valentina Ríos", "Mateo Salazar"]],
  ["rios", ["Valentina Ríos"]],
  ["RÍOS val", ["Valentina Ríos"]],
  ["tecnica", ["Valentina Ríos"]],
  ["salazar@example", ["Mateo Salazar"]],
  ["rios mateo", []],
])("con “%s” encuentra %j", (text, names) => {
  expect(searchAccounts(accounts, text).map(({ fullName }) => fullName)).toEqual(
    names,
  );
});
