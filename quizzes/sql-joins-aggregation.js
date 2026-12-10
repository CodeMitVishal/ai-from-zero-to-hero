// Quiz for lessons/sql-joins-aggregation.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why have Cy and order 104 dropped out of this result?',
    show: 3, step: 3,
    a: 'INNER JOIN keeps only the pairs that found a match',
    wrong: ['LEFT JOIN drops rows of the right-hand table', 'Rows with small amounts were filtered out', 'GROUP BY merged them into another bucket'],
    why: 'Cy has no order and order 104 has a NULL customer, so neither forms a matching pair. INNER JOIN drops them silently, and nothing warns you.',
  },
  {
    q: 'Order 104 has a NULL cust_id. Why does it match no customer at all?',
    step: 2,
    a: 'NULL means unknown, and unknown never equals anything',
    wrong: ['NULL keys match only other NULL keys', 'The join skips orders above a set amount', 'NULL is treated as 0, and no customer has id 0'],
    why: 'NULL is never equal to anything, not even another NULL, so a row with a NULL key matches nothing and vanishes from an inner join.',
  },
  {
    q: 'Why does Cy show 0 orders in this result, when COUNT(*) would have said 1?',
    show: 7, step: 7,
    a: 'Counting a right-hand column skips the NULL placeholder row',
    wrong: ['Cy was removed by the LEFT JOIN', 'COUNT(*) counts orders from every customer', 'SUM turned Cy\'s missing amount into 0'],
    why: 'After a LEFT JOIN, Cy has one placeholder row with NULL order columns. COUNT(*) counts that row; counting a right-hand column skips the NULL. The sum is NULL, not 0.',
  },
  {
    q: 'Ana\'s orders are 30 and 20. The customers table holds Ana twice by mistake. After the join, what does her revenue sum to?',
    step: 9,
    num: 100, tol: 0,
    why: 'Each of her orders now matches two customer rows, so 30 and 20 each appear twice: 2 × (30 + 20) = 100 instead of 50. This is fan-out, and no error is raised.',
  },
  {
    q: 'What does a window function do that GROUP BY does not?',
    step: 8,
    a: 'It computes across a bucket and keeps every row',
    wrong: ['It matches rows from two tables on a key', 'It collapses each bucket into a single row', 'It fills unmatched rows with NULL values'],
    why: 'GROUP BY collapses each bucket to one row. A window function such as SUM(amount) OVER (PARTITION BY customer ORDER BY order id) returns a value for every row: 4 rows in, 4 out.',
  },
];
