# Craft transaction

Read-only validation rejects dead player, unknown recipe, missing ingredient, oversized output stack or overweight result. Check complete resulting carried weight before assigning inventory. No partial writes, ingredient reservations, reusable-tool wear, progress or resumable action in either currently supported recipe. A second legitimate click may craft again only if new valid inputs remain; a stale success preview is not authority. Future async commits need explicit exactly-once IDs.
