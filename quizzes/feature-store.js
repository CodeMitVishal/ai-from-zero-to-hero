// Quiz for lessons/feature-store.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does a feature store keep both an offline store and an online store?',
    step: 1,
    a: 'Training reads history in bulk; serving needs the latest value in milliseconds',
    wrong: ['One store holds the features and the other holds the labels', 'The online store is a backup copy in case the offline one fails', 'The offline store serves batch models and the online one neural nets'],
    why: 'No single database does both well. The offline store keeps every timestamped value for training; the online store keeps the latest value per key for fast lookups.',
  },
  {
    q: 'This labelled event happened on day 4. Which feature value should a point-in-time join give it?',
    show: 4, step: 6,
    num: 5, tol: 0,
    why: 'The join takes the most recent value at or before day 4: 5, written on day 2. The values from day 5 and day 8 did not exist yet at the event.',
  },
  {
    q: 'A team computes a feature with a SQL query for training and with separate application code for the live service. What usually happens?',
    step: 8,
    a: 'Small differences become training-serving skew, with no error raised',
    wrong: ['The deployment fails with a schema mismatch error', 'Online lookups slow down to the speed of the warehouse', 'The model refuses inputs it did not see in training'],
    why: 'Two implementations drift apart in window boundaries, time zones or null handling. The model then gets inputs unlike its training data and quietly gets worse.',
  },
  {
    q: 'Why is the value this join put in the training row a problem?',
    show: 5, step: 5,
    a: 'It was written after the event, so it leaks the future',
    wrong: ['It came from the online store instead of the offline one', 'It is older than the event and so out of date', 'It belongs to a different user than the event'],
    why: 'Joining on user id alone returns today\'s value, 7, written on day 8, four days after the event. The model trains on information it will never have at prediction time.',
  },
  {
    q: 'In Feast, which call runs the point-in-time join to build a training set?',
    step: 6,
    a: 'get_historical_features',
    wrong: ['materialize', 'get_online_features'],
    why: 'get_historical_features runs the point-in-time join. materialize copies the latest values into an online store, and get_online_features reads them by key.',
  },
];
