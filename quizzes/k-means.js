// Quiz for lessons/k-means.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Looking at these runs, k-means can stop at a grouping that is clearly worse than the best one it could find.',
    show: 8, a: true, step: 8,
    why: 'Three starts with k = 3 ended at inertia 26.7, 26.7 and 63.1. k-means finds a local optimum, so libraries use k-means++ and several starts and keep the lowest inertia.',
  },
  {
    q: 'What has just happened to the centroids in this step?',
    show: 4, step: 4,
    a: 'Each moved to the mean of the points assigned to it',
    wrong: ['Each jumped to the data point nearest to it', 'Each moved halfway towards its farthest point', 'Each was placed on a new random data point'],
    why: 'In the update step every centroid moves to the mean of its points. The mean minimises squared distance to a set, so inertia falls, here from 128.8 to 62.2.',
  },
  {
    q: 'Why do some points switch cluster in this step?',
    show: 5, step: 5,
    a: 'The centroids moved, so those points are now nearest a different one',
    wrong: ['Points are reassigned at random in each round', 'Those points were outliers and were removed', 'The number of clusters k went up by one'],
    why: 'After the update step the centroids are in new places, so 3 points are now closer to a different centroid and switch. Inertia falls to 51.7.',
  },
  {
    q: 'Best inertia for k = 1 to 6 is 180, 72, 27, 18, 15, 13. Using the elbow method, which k would you pick?',
    num: 3, step: 9,
    why: 'Inertia always falls as k grows, so you cannot simply minimise it. The big drops (180 to 72 to 27) end at k = 3; after that the gains flatten.',
  },
  {
    q: 'How does an IVF vector index use k-means?',
    step: 10,
    a: 'It files each vector under its nearest centroid, so a query searches a few cells',
    wrong: ['It labels each stored vector with its true class', 'It replaces every vector by the mean of all vectors', 'It sorts the vectors by inertia for exact search'],
    why: 'An IVF index runs k-means over the stored embeddings and files each one under its nearest centroid. A query then searches only the few clusters whose centroids are closest.',
  },
];
