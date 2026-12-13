function expectedScore(rating, opponentRating) {
  return 1 / (1 + 10 ** ((opponentRating - rating) / 400));
}

function actualScore(result) {
  if (result === 'A') return [1, 0];
  if (result === 'B') return [0, 1];
  return [0.5, 0.5];
}

function calculate({ ratingA, ratingB, result, kFactor }) {
  const expectedA = expectedScore(ratingA, ratingB);
  const expectedB = 1 - expectedA;

  const [scoreA, scoreB] = actualScore(result);

  const newRatingA = Math.round(ratingA + kFactor * (scoreA - expectedA));
  const newRatingB = Math.round(ratingB + kFactor * (scoreB - expectedB));

  return {
    newRatingA,
    newRatingB,
    changeA: newRatingA - ratingA,
    changeB: newRatingB - ratingB,
  };
}

module.exports = { calculate };
