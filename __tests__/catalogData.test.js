// The test catalog against the schemas the site's types are written from
// (#124): catalog-schema.json, and each item's metadata against its HIP-412
// schema, as the catalog builder checks them (umina-achala-chain#44).
import fs from "fs";
import Ajv from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
const catalog = read("./__tests__/fixtures/catalog.json");

// the Umiña schema and each stone of an Achala use stone-schema.json (umina-achala-web#144)
const compile = (AjvClass, schema) => {
  const ajv = new AjvClass({ allErrors: true, allowUnionTypes: true });
  addFormats(ajv);
  ajv.addSchema(read("./schema/stone-schema.json"));
  return ajv.compile(schema);
};
const validateCatalog = compile(Ajv2020, read("./schema/catalog-schema.json"));
const validateUmina = compile(Ajv, read("./schema/hip412-umina-schema.json"));
const validateAchala = compile(Ajv, read("./schema/hip412-achala-schema.json"));

describe("__tests__/fixtures/catalog.json", () => {
  test("matches catalog-schema.json", () => {
    expect(validateCatalog(catalog) || validateCatalog.errors).toBe(true);
  });

  test("has both kinds, and an Achala with its stones in its metadata, one a group", () => {
    const kinds = catalog.items.map((i) => i.kind);
    expect(kinds).toEqual(expect.arrayContaining(["umina", "achala"]));
    const achala = catalog.items.find((i) => i.kind === "achala");
    const { uminas } = achala.metadata.properties;
    expect(uminas.length).toBeGreaterThan(1);
    expect(uminas.some((s) => s.properties.count >= 2)).toBe(true);
  });

  // schema/stone-types.json is a copy from umina-achala-chain (#14)
  test("every stone_type is in the stone-type list, not deprecated and not a fossil", () => {
    const { types } = read("./schema/stone-types.json");
    const byId = new Map(types.map((t) => [t.id, t]));
    const used = [];
    const stone = (record) => {
      const p = (record.metadata ?? record).properties;
      used.push(p.stone_type, ...(p.materials ?? []).map((m) => m.stone_type));
    };
    for (const item of catalog.items) {
      if (item.kind === "achala") item.metadata.properties.uminas.forEach(stone);
      else stone(item);
    }
    const bad = used.filter(
      (id) => !byId.has(id) || byId.get(id).deprecated || byId.get(id).kind === "fossil",
    );
    expect(used.length).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });

  test("contains no remnants of the old Rumi name", () => {
    expect(JSON.stringify(catalog)).not.toMatch(/rumi/i);
  });

  test("each item's metadata matches its HIP-412 schema", () => {
    const failures = [];
    for (const item of catalog.items) {
      const validate = item.kind === "achala" ? validateAchala : validateUmina;
      if (!validate(item.metadata)) failures.push({ id: item.item_id, errors: validate.errors });
    }
    expect(failures).toEqual([]);
  });
});
