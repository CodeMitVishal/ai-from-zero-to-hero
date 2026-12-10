// Quiz for lessons/data-pipeline-etl.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Which problems in these raw rows would make a report count wrongly?',
    show: 3, step: 3,
    a: 'A repeated order, a missing amount and mixed-case country codes',
    wrong: ['Orders from two different days in one table', 'Amounts stored with two decimal places', 'Order ids that are not sorted by amount'],
    why: 'Order 2 was delivered twice, order 3 has no amount, and country codes mix upper and lower case. A report or model fed this counts wrongly with no error.',
  },
  {
    q: 'Monday has order 1 (de, 20) and order 2 (DE, 35), which arrived twice. After cleaning and grouping by day and country, what is Monday DE revenue?',
    step: 5,
    num: 55, tol: 0,
    why: 'Cleaning drops the duplicate of order 2 and upper-cases "de", so both orders fall in the Monday DE group: 20 + 35 = 55.',
  },
  {
    q: 'What does ELT do differently from ETL?',
    step: 7,
    a: 'It loads the raw data first and transforms it inside the warehouse',
    wrong: ['It transforms in a separate engine before anything lands', 'It skips the transform and serves the raw rows', 'It extracts only rows that the source already cleaned'],
    why: 'In ETL only finished tables reach the warehouse. ELT loads raw rows untouched and runs the cleaning as SQL inside the warehouse, so the raw copy stays for re-runs.',
  },
  {
    q: 'This load task crashed after writing 2 of its 3 rows. If its retry simply appends rows, what happens?',
    show: 9, step: 10,
    a: 'Rows are duplicated and revenue is inflated, with no error',
    wrong: ['The retry fails because the rows already exist', 'The orchestrator re-runs the whole pipeline from extract', 'The two written rows are rolled back first'],
    why: 'An appending load is not idempotent: the retry adds 3 rows on top of 2, giving 5 rows and revenue of 225.00 instead of 120.00. Replace by partition or merge on a key instead.',
  },
  {
    q: 'For a report that people read once a day, a streaming pipeline is the better choice because its data is fresher.',
    step: 12,
    a: false,
    why: 'Choose by how fresh the data needs to be. Streaming for a daily report adds operational cost for freshness nobody uses; batch is simpler and easy to re-run.',
  },
];
