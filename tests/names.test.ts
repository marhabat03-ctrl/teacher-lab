import { test } from "node:test";
import assert from "node:assert/strict";
import { givenName } from "../src/lib/names";

test("given name from Kazakh full names", () => {
  assert.equal(givenName("Төлешова Мархабат Ержанқызы"), "Мархабат");
  assert.equal(givenName("Төлешова Мархабат"), "Мархабат");
  assert.equal(givenName("Мархабат Төлешова"), "Мархабат");
  assert.equal(givenName("Сейітов Нұрлан Болатұлы"), "Нұрлан");
  assert.equal(givenName("Әлия"), "Әлия");
  assert.equal(givenName("  "), "");
});
