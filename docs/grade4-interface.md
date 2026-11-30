# Grade-four shops and collections

The first implementation applies to Emberfall and its chapter-one vendors. It does not edit paused chapter branches.

- Keep each catalogue at ten items or fewer. Emberfall's existing southwest house is now a nine-item general store, with a sign and a shop-at-the-door interaction. Fennick carries ten specialties; Wren carries two bakery items. All nineteen former Fennick items remain available across the shops.
- Show a thumbnail beside each shop item. Current thumbnails are inline SVG illustrations using existing item colors; they do not depend on the proposed concept-art direction.
- Open Hero to the wardrobe. Six equipped slots surround the character; selecting a slot shows only its collection, six choices per page.
- Store finds automatically. Consumables stack; clothing stays in the collection. No weight, packing grid, overflow disposal, or manual storage transfer.
- Buying clothing adds it to the collection. The player explicitly chooses Wear, so a purchase does not unexpectedly replace their outfit.
- Increase the base UI font floor to 14px, panel text to 16px, and dialogue text to 17px. Shop and wardrobe buttons have a 40px minimum height. Smaller supporting text remains relative to the panel font.

## Review before release

Automated coverage checks catalogue size and preservation, thumbnail markup, purchase behavior, equipment selection, and collection pagination. TypeScript and the production build pass. Browser verification was blocked by a stalled browser-control connection; this remains a draft until desktop and narrow-screen layout, keyboard navigation, store-door access, and dialogue readability are checked in the running game.

The seven existing Hero tabs and underlying stats, dice, talents, and battle rules remain. Further reduction should follow a child playtest (issue #16): observe unprompted navigation, purchase/equip time, confusion between currencies, and whether students can resume a quest after using a menu. The aim is enjoyable collecting with very little administration. Future settlements should adopt the same general-store/specialist split as their chapter authors integrate them.
