import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";
import { AbiCoder, Signature, Wallet, dataLength } from "ethers";

const here = dirname(fileURLToPath(import.meta.url));
const contracts = resolve(process.argv[2] || join(here, "../../achswap-contracts"));
const project = join(contracts, "limit-orders");
const guide = readFileSync(join(here, "../docs/technical/limit-orders.md"), "utf8");
const section = guide.split("### A. Creating & signing")[1]?.split("### B. Filling")[0];
assert.ok(section, "Missing order example");
const blocks = [...section.matchAll(/^```ts\r?\n([\s\S]*?)^```/gm)];
assert.equal(blocks.length, 2, "Check the signing and submission examples together");
const example = blocks.map(m => m[1]).join("\n");
const sandbox = mkdtempSync(join(tmpdir(), "ach-guide-"));
try {
  // Compile the actual Markdown snippets. Never call the publishing function.
  const source = join(sandbox, "example.ts");
  writeFileSync(source, example);
  const require = createRequire(import.meta.url);
  const compiler = {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
    strict: true, skipLibCheck: true, types: [],
    paths: { ethers: [resolve(here, "../node_modules/ethers/lib.commonjs/index.d.ts")] },
  };
  const program = ts.createProgram([source], compiler);
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(errors.length, 0, errors.map(e => ts.flattenDiagnosticMessageText(e.messageText, "\n")).join("\n"));
  const api = {};
  const js = ts.transpileModule(example, { compilerOptions: compiler }).outputText;
  new Function("exports", "require", "fetch", js)(api, name => {
    assert.equal(name, "ethers");
    return require(name);
  }, () => assert.fail("Unexpected HTTP request"));
  const signer = Wallet.createRandom();
  async function fixtureFor(fee) {
    const { chainId, order, extension, signature } = await api.signArcOrder(signer, 0n, fee);
    assert.equal(chainId, 5042);
    assert.equal(order.maker, signer.address);
    assert.equal(dataLength(extension), 154);
    const sig = Signature.from(signature);
    return AbiCoder.defaultAbiCoder().encode(
      ["tuple(uint256 salt,address maker,address receiver,address makerAsset,address takerAsset,uint256 makingAmount,uint256 takingAmount,uint256 makerTraits)", "bytes", "bytes32", "bytes32"],
      [order, extension, sig.r, sig.yParityAndS],
    );
  }

  // Mirror the original Foundry paths in a disposable directory. All contracts
  // are compiled from the sibling checkout, never copied back or edited.
  const root = join(sandbox, "limit-orders");
  for (const path of ["foundry.toml", "src", "test/helpers", "node_modules/@openzeppelin/contracts", "node_modules/@1inch/solidity-utils", "../v4/lib/forge-std/src"]) {
    cpSync(join(project, path), join(root, path), { recursive: true });
  }
  cpSync(join(here, "GuideRoundTrip.t.sol"), join(root, "test/GuideRoundTrip.t.sol"));
  execFileSync("forge", ["test", "--offline", "--match-contract", "GuideRoundTrip", "-vv"], {
    cwd: root, stdio: "inherit", env: { ...process.env, GUIDE_FIXTURE: await fixtureFor(10n), GUIDE_REDUCED: await fixtureFor(5n) },
  });
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
