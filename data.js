'use strict';
// Venture types and stages as they are stored (always these English values, whatever language the group used).
// The words groups see, in each language, are in lang/*.js as type.0, type.1… and stage.0, stage.1… in this order.
// Questions, score lines and next steps are in lang/en.js and its translations. No venture data belongs in this file.
const CARD = {
  lists: {
    types: ['Vegetable production', 'Livestock or poultry', 'Food processing', 'Trading or market link', 'Water or irrigation', 'Other'],
    stages: ['Idea / being set up', 'First harvest or first sales', 'Selling regularly', 'Growing (more buyers, more volume)', 'Running well without ARK help']
  },
  source: 'Adapted from the Invincible Company scorecard (Osterwalder, Pigneur, Etiemble & Smith, 2020).'
};
