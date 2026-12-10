// Quiz for lessons/pandas-dataframes.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'df[mask] is about to keep the True rows of this mask. What labels will the kept rows have?',
    show: 3, step: 4,
    a: 'Their original labels, so some numbers are skipped',
    wrong: ['New labels 0 to 5, renumbered in order', 'The True and False values of the mask', 'No labels until reset_index is called'],
    why: 'df[mask] builds a new table from the True rows, and they keep their original index labels, here 0, 1, 2, 4, 6, 7. df itself is unchanged.',
  },
  {
    q: 'The York group has the amounts 20, 15 and 10. What does groupby("city")["amount"].mean() give for York?',
    step: 7,
    num: 15, tol: 0,
    why: 'Apply runs mean on each group separately: (20 + 15 + 10) ÷ 3 = 45 ÷ 3 = 15.0. Combine then puts it in the row labelled York.',
  },
  {
    q: 'The rows have just been sorted into one pile per city. What happens in the next step?',
    show: 6, step: 7,
    a: 'The same calculation runs on the amount column of each pile separately',
    wrong: ['The piles are merged back into the original table', 'pandas sorts each pile by amount, largest first', 'Each pile is filtered with the boolean mask again'],
    why: 'groupby is split, apply, combine. Split only notes which rows belong together; apply runs the calculation, here mean, on each group on its own.',
  },
  {
    q: 'How should you join two conditions on whole columns in pandas?',
    step: 3,
    a: '(df["amount"] >= 10) & (df["city"] == "York")',
    wrong: ['df["amount"] >= 10 and df["city"] == "York"', 'df["amount"] >= 10 & df["city"] == "York"', '(df["amount"] >= 10) and (df["city"] == "York")'],
    why: 'On whole columns you must use & (and), | (or) and ~ (not), with each condition in its own parentheses. The words and / or do not work here.',
  },
  {
    q: 'df[mask]["amount"] = 0 sets the amount to 0 in the matching rows of df.',
    step: 4,
    a: false,
    why: 'df[mask] is a new table, so this changes a filtered copy and leaves df as it was. Write df.loc[mask, "amount"] = 0 to change the original.',
  },
];
