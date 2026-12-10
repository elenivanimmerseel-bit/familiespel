// Plaats voor het bewaren van scores (top 3 per spel).
// Nu nog bewust leeg: scores leven enkel zolang het tv-tabblad open is.
// Later kan hier een gratis online opslag in (bv. Firebase of Supabase),
// zonder dat de spellen zelf moeten veranderen.
//
// result = { gameId, at: Date.now(), scores: { [characterId]: 0..100 } }

export const storage = {
  async saveResult(result) {
    // TODO top 3: hier wegschrijven
  },
  async top3(gameId) {
    return []; // [{ char, score, at }]
  },
};
