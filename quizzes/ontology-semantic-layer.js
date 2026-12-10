// Quiz for lessons/ontology-semantic-layer.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why do the three consumers in this step report different revenue from the same tables?',
    show: 5, step: 5,
    a: 'Each one writes its own query with its own definition',
    wrong: ['The tables hold different rows for each team', 'One of the three queries failed with an error', 'The ontology copied the tables three times'],
    why: 'The dashboard sums every order (600), the report drops the cancelled one (400), and the agent subtracts refunds but keeps the cancelled order (530). All run without error.',
  },
  {
    q: 'Net revenue is 330. A refund of 60 is applied to a paid order through the action. What net revenue does every consumer now see?',
    step: 9,
    num: 270, tol: 0,
    why: 'Net revenue is amount minus refund over paid orders, so 330 − 60 = 270. Because the metric is defined once, every consumer sees the new value at once.',
  },
  {
    q: 'In an ontology, what is a link type such as "Customer placed Order" mapped from?',
    step: 4,
    a: 'A foreign key between the two tables',
    wrong: ['A metric formula in the semantic layer', 'The permission rules of an action type', 'A decoded status code on the order'],
    why: 'Object types are backed by rows, properties by columns, and link types by foreign keys. Here cust_cd becomes the link, so nobody has to know the join.',
  },
  {
    q: 'Why does the agent\'s refund in this step go through an action instead of a write to the table?',
    show: 8, step: 8,
    a: 'The action carries the validation and permission rules itself',
    wrong: ['Actions run faster than writes to the table', 'The model is unable to generate any SQL', 'The action copies the table before changing it'],
    why: 'An action type checks who may run it and which order states allow it, then applies and logs the change. Rules there hold whatever the model is told; rules in a prompt do not.',
  },
  {
    q: 'Mapping tables to objects in an ontology also removes duplicates and bad values from the data.',
    step: 2,
    a: false,
    why: 'Nothing is copied or cleaned. The layer maps and names data, so duplicates and bad values pass straight through.',
  },
];
