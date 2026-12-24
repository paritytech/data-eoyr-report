export type CodeTokenKind = 'k' | 'f' | 'i' | 'c' | 'p'

export const CODE_EXCERPT: {
  repo: string
  path: string
  commit: string
  lines: [number, number]
  license: string
  tokens: [CodeTokenKind, string][][]
} = {
  repo: 'Polkadot-Community-Foundation/dotns',
  path: 'contracts/registrars/DotnsRegistrar.sol',
  commit: '1dd0510634a8fe29de5d85c070349712ddac7de2',
  lines: [127, 158],
  license: 'MIT',
  tokens: [
    [["p", "    "], ["c", "/// @inheritdoc IDotnsRegistrar"]],
    [["p", "    "], ["k", "function"], ["p", " "], ["f", "register"], ["p", "("]],
    [["p", "        "], ["k", "uint256"], ["p", " "], ["i", "id"], ["p", ","]],
    [["p", "        "], ["k", "address"], ["p", " "], ["i", "owner"], ["p", ","]],
    [["p", "        "], ["k", "string"], ["p", " "], ["k", "calldata"], ["p", " "], ["i", "label"]],
    [["p", "    )"]],
    [["p", "        "], ["k", "external"]],
    [["p", "        "], ["k", "override"]],
    [["p", "        "], ["i", "onlyController"]],
    [["p", "    {"]],
    [["p", "        "], ["c", "// `available` returns true both for unminted ids and for ids currently held by escrow"]],
    [["p", "        "], ["c", "// (so the controller can route through `escrow.reclaim`). `register` only handles the"]],
    [["p", "        "], ["c", "// fresh-mint branch; the escrow-held branch must use the reclaim path and is rejected"]],
    [["p", "        "], ["c", "// here with the typed error so callers do not see OZ's `ERC721InvalidSender(0)`."]],
    [["p", "        "], ["k", "require"], ["p", "(!"], ["f", "_exists"], ["p", "("], ["i", "id"], ["p", "), "], ["f", "NameNotAvailable"], ["p", "("], ["i", "id"], ["p", "));"]],
    [["p", "        "], ["k", "require"], ["p", "("], ["i", "owner"], ["p", " != "], ["i", "protocolRegistry"], ["p", "."], ["f", "get"], ["p", "("], ["i", "DotnsConstants"], ["p", "."], ["i", "NAME_ESCROW"], ["p", "), "], ["f", "InvalidOwner"], ["p", "());"]],
    [["p", "        "], ["c", "// Empty labels are an intentional gateway-cold path (substrate Root cannot deploy a"]],
    [["p", "        "], ["c", "// `LabelStore` under `pallet-revive`, so the controller stashes a pending claim and the"]],
    [["p", "        "], ["c", "// user settles via @custom:function IDotnsPopController.claimLabelStore later). Non-empty"]],
    [["p", "        "], ["c", "// labels must still be canonical so the transfer-floor lookup in `_quoteTransferFee`"]],
    [["p", "        "], ["c", "// cannot brick the token by reverting on a malformed label."]],
    [["p", "        "], ["k", "require"], ["p", "("], ["k", "bytes"], ["p", "("], ["i", "label"], ["p", ")."], ["i", "length"], ["p", " == "], ["i", "0"], ["p", " || "], ["i", "label"], ["p", "."], ["f", "isSingleLabel"], ["p", "(), "], ["f", "InvalidLabel"], ["p", "());"]],
    [["p", "        "], ["f", "_mint"], ["p", "("], ["i", "owner"], ["p", ", "], ["i", "id"], ["p", ");"]],
    [["p", "        "], ["c", "// Provenance is verified here rather than trusted from a caller-supplied flag: only the"]],
    [["p", "        "], ["c", "// canonical PoP controller mints soulbound names, so a compromised or buggy peer controller"]],
    [["p", "        "], ["c", "// cannot lock a public name and the PoP controller cannot mint an unlocked one. Written"]],
    [["p", "        "], ["c", "// only on the true branch to leave the public path free of a redundant zero write."]],
    [["p", "        "], ["k", "bool"], ["p", " "], ["i", "soulbound"], ["p", " = "], ["i", "msg"], ["p", "."], ["i", "sender"], ["p", " == "], ["i", "protocolRegistry"], ["p", "."], ["f", "get"], ["p", "("], ["i", "DotnsConstants"], ["p", "."], ["i", "POP_CONTROLLER"], ["p", ");"]],
    [["p", "        "], ["k", "if"], ["p", " ("], ["i", "soulbound"], ["p", ") "], ["i", "_soulbound"], ["p", "["], ["i", "id"], ["p", "] = "], ["i", "true"], ["p", ";"]],
    [["p", "        "], ["k", "if"], ["p", " ("], ["k", "bytes"], ["p", "("], ["i", "label"], ["p", ")."], ["i", "length"], ["p", " != "], ["i", "0"], ["p", ") "], ["f", "_writeOwnerLabel"], ["p", "("], ["i", "owner"], ["p", ", "], ["i", "id"], ["p", ", "], ["i", "label"], ["p", ");"]],
    [["p", "        "], ["k", "emit"], ["p", " "], ["f", "NameRegistered"], ["p", "("], ["i", "id"], ["p", ", "], ["i", "owner"], ["p", ", "], ["i", "soulbound"], ["p", ");"]],
    [["p", "    }"]],
  ],
}
