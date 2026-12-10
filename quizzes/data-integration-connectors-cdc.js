// Quiz for lessons/data-integration-connectors-cdc.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Two of the source rows also changed, but did not travel in this sync. Why not?',
    show: 6, step: 6,
    a: 'One was deleted and the other changed without its timestamp moving',
    wrong: ['The connector ran out of time before reaching them', 'Upserts skip rows that already exist in the target', 'They changed before the 08:50 mark was saved'],
    why: 'A deleted row no longer exists, so no query can return it. Row 104 changed, but its updated_at did not, so the filter on the cursor passed over it.',
  },
  {
    q: 'The source had four changes: 102 updated, 107 inserted, 103 deleted and 104 corrected without a timestamp. How many events does log-based CDC move?',
    step: 10,
    num: 4, tol: 0,
    why: 'The log is the database\'s own record of every committed change, so all 4 become events, deletes included. Incremental moved 2, full refresh moved 6 rows.',
  },
  {
    q: 'Why is every write made an upsert keyed on the primary key?',
    step: 9,
    a: 'A change delivered twice then leaves the same result',
    wrong: ['It lets the target detect rows deleted at the source', 'It stops the source schema from changing', 'It lets the connector skip the initial snapshot'],
    why: 'Connections drop and connectors retry, so delivery is at least once. With idempotent upserts a repeated change does no harm; plain inserts would create duplicates.',
  },
  {
    q: 'What is wrong with the copy compared with the source in this step?',
    show: 8, step: 8,
    a: 'A deleted part is still there and one stock level is stale',
    wrong: ['Part 107 was inserted twice after a retry', 'Part 102 still shows its old stock level', 'The sync stopped with an error message'],
    why: '103 is a ghost, deleted at the source but still in the copy, and 104 still says 55. The assistant will quote stock that does not exist, and no error was raised.',
  },
  {
    q: 'What happens if a log-based CDC reader is left stopped?',
    step: 10,
    a: 'The database keeps the unread log, and the source disk fills up',
    wrong: ['The connector silently switches to a full refresh', 'The database deletes the unread changes', 'The target turns every row into a ghost'],
    why: 'The database holds on to the log the reader has not consumed yet. Left stopped, that log grows until the disk on the source system fills.',
  },
];
